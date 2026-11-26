'use strict';
/*
 * KlassSocial – store.js
 * Tillstånd, datahantering, synkronisering med servern (polling + BroadcastChannel)
 * samt alla åtgärder (posts, material, händelser, meddelanden, filer, planer ...).
 */
/* ---------- Konstanter ---------- */
const LS = {
  db: 'klassesocial_db_v1',
  me: 'klassesocial_me_v1',
  theme: 'klassesocial_theme_v1',
  asstName: 'klassesocial_asst_name_v1',
  asstLog: 'klassesocial_asst_log_v1'
};
const SUBJECTS = ['Matematik', 'Svenska', 'Engelska', 'Fysik', 'Kemi', 'Biologi', 'Historia', 'Geografi', 'Informatik', 'Idrott', 'Musik', 'Konst', 'Samhällskunskap', 'NO', 'Klass'];
const EVENT_KATEGORIER = ['Lektion', 'Inlämning', 'Prov', 'Möte', 'Aktivitet', 'Annat'];
const EVENT_IKON = { 'Lektion': '📖', 'Inlämning': '📤', 'Prov': '📝', 'Möte': '👥', 'Aktivitet': '⚽', 'Annat': '📌' };
const MAT_TYPER = ['Video', 'Artikel', 'E-bok', 'Kurs', 'Verktyg', 'Annat'];
const MAT_TYP_IKON = { 'Video': '🎬', 'Artikel': '📰', 'E-bok': '📖', 'Kurs': '🎓', 'Verktyg': '🛠️', 'Annat': '📎' };
const FILE_TYPER = ['Dokument', 'Bild', 'Film', 'Ljud', 'Kod', 'Annat'];
const FILE_IKON = { 'Dokument': '📄', 'Bild': '🖼️', 'Film': '🎬', 'Ljud': '🎵', 'Kod': '💻', 'Annat': '📎' };
const PALETTER = ['#4f46e5', '#e11d48', '#059669', '#d97706', '#0891b2', '#7c3aed', '#db2777', '#4d7c0f', '#334155', '#9333ea'];

/* ---------- Hjälpare ---------- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function nowISO() { return new Date().toISOString(); }
function sameDay(a, b) {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}
function todayStr() { return new Date().toISOString().slice(0, 10); }
function fmtDate(iso, opts) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('sv-SE', opts || { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtDay(iso) {
  if (!iso) return '';
  return new Date(iso + 'T00:00:00').toLocaleDateString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short' });
}
function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
}
function fmtStoraTid(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  const dag = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'][d.getDay()];
  const man = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'][d.getMonth()];
  return dag + ' ' + d.getDate() + ' ' + man + ' ' + d.getFullYear();
}
function relTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just nu';
  if (m < 60) return 'sen ' + m + ' min';
  const h = Math.floor(m / 60);
  if (h < 24) {
    if (sameDay(iso, nowISO())) return 'sen ' + h + ' h';
    return 'igår ' + fmtTime(iso);
  }
  const d = Math.floor(h / 24);
  if (d < 7) return 'sen ' + d + ' dag' + (d > 1 ? 'ar' : '');
  return fmtDate(iso);
}
function initials(name) {
  return String(name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}
function profilFor(name) {
  if (!db) return null;
  return (db.profiles || []).find((p) => p.name === name) || null;
}
function avatarColor(name) {
  const p = profilFor(name);
  if (p && p.farg) return p.farg;
  let h = 0;
  for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTER[h % PALETTER.length];
}
function avatarHtml(name, cls) {
  return '<span class="avatar ' + (cls || '') + '" style="background:' + avatarColor(name) + '">' + esc(initials(name)) + '</span>';
}
function slug(s) {
  return String(s || 'annat').toLowerCase().replace(/[^a-z0-9]/g, '');
}
function lsGet(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch (e) { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* fullt/otillgängligt */ }
}


/* ---------- Tillstånd ---------- */
let db = null;
let dirty = false;
let serverOk = false;
let meName = null;
let renderHook = null;
let pushTimer = null;
let bc = null;
let pushChain = Promise.resolve();

function setRenderHook(fn) { renderHook = fn; }
function renderAll() { if (renderHook) renderHook(); }

async function fetchState() {
  const r = await fetch('/api/state?ts=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('status ' + r.status);
  return r.json();
}

async function pushState() {
  if (!serverOk || !dirty || !db) return;
  pushChain = pushChain.then(async () => {
    if (!dirty) return;
    try {
      const r = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(db)
      });
      if (!r.ok) throw new Error('status ' + r.status);
      dirty = false;
    } catch (e) {
      serverOk = false;
    }
  });
  await pushChain;
}

const Store = {
  get db() { return db; },

  async init() {
    if ('BroadcastChannel' in window) {
      bc = new BroadcastChannel('klassesocial');
      bc.onmessage = async (ev) => {
        if (ev.data && ev.data.type === 'state') this.syncFromServer();
      };
    }
    try {
      db = await fetchState();
      serverOk = true;
    } catch (e) {
      serverOk = false;
      db = lsGet(LS.db, null) || (typeof makeSeed === 'function' ? makeSeed() : null);
    }
    if (!db) db = makeSeed();
    meName = lsGet(LS.me, null);
  },

  setMe(name) {
    meName = name;
    lsSet(LS.me, name);
  },
  meName() { return meName; },
  me() { return profilFor(meName); },
  serverOk() { return serverOk; },
  setServerOk(v) { serverOk = v; },

  /* Kärna: ändra databasen och sprida förändringen till alla flikar */
  commit(render) {
    if (render === undefined) render = true;
    db.rev = (db.rev || 0) + 1;
    dirty = true;
    lsSet(LS.db, db);
    if (bc) { try { bc.postMessage({ type: 'state' }); } catch (e) {} }
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushState(); }, 350);
    if (render) renderAll();
  },

  async syncFromServer() {
    try {
      const d = await fetchState();
      serverOk = true;
      if (dirty) await pushState();
      if (d.rev > (db.rev || 0)) {
        db = d;
        lsSet(LS.db, db);
        renderAll();
      }
    } catch (e) {
      serverOk = false;
    }
  },

  startPolling() {
    setInterval(() => {
      if (location.protocol === 'file:') return;
      this.syncFromServer();
    }, 3000);
  }
};

/* ---------- Notiser & läst-status ---------- */
Object.assign(Store, {
  notify(ikon, text, forUser) {
    db.notiser = db.notiser || [];
    db.notiser.unshift({ id: uid(), ikon: ikon, text: text, at: nowISO(), for: forUser || 'all' });
    if (db.notiser.length > 80) db.notiser = db.notiser.slice(0, 80);
  },

  readNotifs() {
    return lsGet('klassesocial_read_' + (meName || 'okänd'), []);
  },
  markNotifRead(id) {
    const r = this.readNotifs();
    if (!r.includes(id)) {
      r.push(id);
      lsSet('klassesocial_read_' + (meName || 'okänd'), r);
      renderAll();
    }
  },
  markAllNotifsRead() {
    const list = (db.notiser || []).map((n) => n.id);
    lsSet('klassesocial_read_' + (meName || 'okänd'), list);
    renderAll();
  },
  notifForMe() {
    return (db.notiser || []).filter((n) => !n.for || n.for === 'all' || n.for === meName);
  },
  unreadNotifCount() {
    const read = this.readNotifs();
    return this.notifForMe().filter((n) => !read.includes(n.id)).length;
  },

  autoEventReminders() {
    if (!db) return;
    db.meta = db.meta || { notifiedEvents: [] };
    let changed = false;
    const cutoff = Date.now() + 48 * 3600 * 1000;
    (db.handelser || []).forEach((h) => {
      const t = new Date(h.datum + 'T' + (h.tid || '08:00') + ':00').getTime();
      if (t >= Date.now() - 3600 * 1000 && t <= cutoff && !db.meta.notifiedEvents.includes(h.id)) {
        db.meta.notifiedEvents.push(h.id);
        this.notify('📅', h.rubrik + ' är ' + (sameDay(h.datum, nowISO()) ? 'idag' : 'kommande') + ' kl ' + (h.tid || '–'), 'all');
        changed = true;
      }
    });
    if (changed) this.commit(false);
  },

  /* ---------- Kanaler: läst-status ---------- */
  channelLastRead(chId) {
    const m = lsGet('klassesocial_readch_' + (meName || 'okänd'), {});
    return m[chId] || 0;
  },
  setChannelRead(chId) {
    const m = lsGet('klassesocial_readch_' + (meName || 'okänd'), {});
    m[chId] = Date.now();
    lsSet('klassesocial_readch_' + (meName || 'okänd'), m);
  },
  channelUnread(chId) {
    const last = this.channelLastRead(chId);
    return (db.meddelanden || []).filter((m) => m.kanal === chId && new Date(m.at).getTime() > last && m.forfattare !== meName).length;
  },
  totalChannelUnread() {
    return (db.kanaler || []).reduce((sum, k) => sum + this.channelUnread(k.id), 0);
  }
});

/* ---------- Åtgärder: anslagstavla ---------- */
Object.assign(Store, {
  addPost(data) {
    const post = Object.assign({
      id: uid(), at: nowISO(), likes: [], comments: [], pinned: false,
      forfattare: meName || 'Okänd'
    }, data);
    db.inlagg = db.inlagg || [];
    db.inlagg.unshift(post);
    this.notify('📌', (meName || 'Någon') + ' lade upp: "' + data.rubrik + '" på anslagstavlan', 'all');
    this.commit(true);
    return post;
  },
  togglePin(id) {
    const p = (db.inlagg || []).find((x) => x.id === id);
    if (!p) return;
    p.pinned = !p.pinned;
    this.commit(true);
  },
  unpinPost(id) {
    const p = (db.inlagg || []).find((x) => x.id === id);
    if (!p) return;
    p.pinned = false;
    this.commit(true);
  },
  toggleLike(id) {
    const p = (db.inlagg || []).find((x) => x.id === id);
    if (!p || !meName) return;
    const i = p.likes.indexOf(meName);
    if (i >= 0) p.likes.splice(i, 1); else p.likes.push(meName);
    this.commit(true);
  },
  addComment(postId, text) {
    const p = (db.inlagg || []).find((x) => x.id === postId);
    if (!p || !text || !text.trim()) return;
    p.comments = p.comments || [];
    p.comments.push({ id: uid(), who: meName || 'Okänd', text: text.trim(), at: nowISO() });
    this.commit(true);
  },
  deletePost(id) {
    const p = (db.inlagg || []).find((x) => x.id === id);
    if (!p) return;
    const can = meName === p.forfattare || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.inlagg = db.inlagg.filter((x) => x.id !== id);
    this.notify('🗑️', 'Inlägget "' + p.rubrik + '" togs bort', 'all');
    this.commit(true);
  },

  /* ---------- Åtgärder: bibliotek ---------- */
  addMaterial(data) {
    const m = Object.assign({ id: uid(), at: nowISO(), sparade: [] }, data, { forfattare: meName || 'Okänd' });
    db.material = db.material || [];
    db.material.unshift(m);
    this.notify('📚', (meName || 'Någon') + ' lade till material: "' + data.rubrik + '"', 'all');
    this.commit(true);
  },
  toggleSpara(mId) {
    const m = (db.material || []).find((x) => x.id === mId);
    if (!m || !meName) return;
    m.sparade = m.sparade || [];
    const i = m.sparade.indexOf(meName);
    if (i >= 0) m.sparade.splice(i, 1); else m.sparade.push(meName);
    this.commit(true);
  },
  deleteMaterial(id) {
    const m = (db.material || []).find((x) => x.id === id);
    if (!m) return;
    const can = meName === m.forfattare || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.material = db.material.filter((x) => x.id !== id);
    this.commit(true);
  },

  /* ---------- Åtgärder: kalender ---------- */
  addEvent(data) {
    const h = Object.assign({ id: uid(), at: nowISO() }, data, { forfattare: meName || 'Okänd' });
    db.handelser = db.handelser || [];
    db.handelser.push(h);
    this.notify('📅', 'Ny händelse: "' + h.rubrik + '" ' + fmtDay(h.datum), 'all');
    this.commit(true);
  },
  deleteEvent(id) {
    const h = (db.handelser || []).find((x) => x.id === id);
    if (!h) return;
    const can = meName === h.forfattare || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.handelser = db.handelser.filter((x) => x.id !== id);
    this.commit(true);
  }
});

/* ---------- Åtgärder: kanaler & meddelanden ---------- */
Object.assign(Store, {
  addChannel(name, beskrivning) {
    const ch = { id: uid(), name: name, icon: '💬', desc: beskrivning || '', at: nowISO() };
    db.kanaler = db.kanaler || [];
    db.kanaler.push(ch);
    this.commit(true);
    return ch;
  },
  addMessage(kanalId, text, typ, dataUrl) {
    const m = {
      id: uid(), kanal: kanalId, forfattare: meName || 'Okänd',
      text: text || '', typ: typ || 'text', at: nowISO()
    };
    if (dataUrl) m.data = dataUrl;
    db.meddelanden = db.meddelanden || [];
    db.meddelanden.push(m);
    if (db.meddelanden.length > 400) db.meddelanden = db.meddelanden.slice(-400);
    this.commit(true);
    return m;
  },

  /* ---------- Åtgärder: filer ---------- */
  addFile(data) {
    const f = Object.assign({ id: uid(), at: nowISO(), forfattare: meName || 'Okänd' }, data);
    db.filer = db.filer || [];
    db.filer.unshift(f);
    this.notify('📎', (meName || 'Någon') + ' laddade upp filen "' + data.name + '"', 'all');
    this.commit(true);
    return f;
  },
  deleteFile(id) {
    const f = (db.filer || []).find((x) => x.id === id);
    if (!f) return;
    const can = meName === f.forfattare || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.filer = db.filer.filter((x) => x.id !== id);
    this.commit(true);
  },

  /* ---------- Åtgärder: planering ---------- */
  addPlan(data) {
    const p = Object.assign({ id: uid(), at: nowISO(), forfattare: meName || 'Okänd', tasks: [] }, data);
    db.planer = db.planer || [];
    db.planer.unshift(p);
    this.commit(true);
    return p;
  },
  deletePlan(id) {
    const p = (db.planer || []).find((x) => x.id === id);
    if (!p) return;
    const can = meName === p.forfattare || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.planer = db.planer.filter((x) => x.id !== id);
    this.commit(true);
  },
  addTask(planId, text, who) {
    const p = (db.planer || []).find((x) => x.id === planId);
    if (!p || !text || !text.trim()) return;
    p.tasks = p.tasks || [];
    p.tasks.push({ id: uid(), text: text.trim(), who: who || meName || '', done: false, at: nowISO() });
    this.commit(true);
  },
  toggleTask(planId, taskId) {
    const p = (db.planer || []).find((x) => x.id === planId);
    if (!p) return;
    const t = (p.tasks || []).find((x) => x.id === taskId);
    if (!t) return;
    t.done = !t.done;
    this.commit(true);
  },
  deleteTask(planId, taskId) {
    const p = (db.planer || []).find((x) => x.id === planId);
    if (!p) return;
    p.tasks = (p.tasks || []).filter((x) => x.id !== taskId);
    this.commit(true);
  },

  /* ---------- Åtgärder: profiler ---------- */
  upsertProfile(prof) {
    db.profiles = db.profiles || [];
    const i = db.profiles.findIndex((p) => p.name === prof.name);
    if (i >= 0) db.profiles[i] = prof; else db.profiles.push(prof);
    this.commit(true);
  },
  deleteProfile(name) {
    const can = name === meName || (profilFor(meName) || {}).rol === 'Lärare';
    if (!can) return;
    db.profiles = (db.profiles || []).filter((p) => p.name !== name);
    this.commit(true);
  },
  isOnline(name) {
    if (name === meName) return true;
    const p = profilFor(name);
    return !!(p && p.online);
  },

  /* ---------- Export / import / reset ---------- */
  exportData() {
    return JSON.stringify(db, null, 2);
  },
  importData(jsonStr) {
    const d = JSON.parse(jsonStr);
    if (!d || !Array.isArray(d.inlagg) || !Array.isArray(d.profiles)) throw new Error('Ogiltig fil');
    db = d;
    this.commit(true);
  },
  async resetData() {
    if (serverOk) {
      try {
        await fetch('/api/reset', { method: 'POST' });
      } catch (e) { /* fortsätt lokalt */ }
    }
    db = makeSeed();
    this.commit(true);
  },
  clearNotifs() {
    db.notiser = [];
    this.commit(true);
  },
  removeNotif(id) {
    db.notiser = (db.notiser || []).filter((n) => n.id !== id);
    this.commit(true);
  },
  async resetAll() { return this.resetData(); }
});