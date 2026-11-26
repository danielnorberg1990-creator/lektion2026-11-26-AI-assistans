'use strict';
/*
 * KlassSocial – views.js
 * Alla vyer (start, anslagstavla, bibliotek, kalender, kanaler, filer,
 * planering, klasslista, AI-assistent, notiser, inställningar) samt
 * globala interaktioner (sök, notiser, profil, modaler).
 */

const Views = {
  current: 'start',
  title: '',
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  calSelected: todayStr(),
  channel: null,
  searchOpen: false,
  searchQ: ''
};

const NAV = [
  { id: 'start', label: 'Start', icon: '🏠' },
  { id: 'anslag', label: 'Anslagstavla', icon: '📌' },
  { id: 'bibliotek', label: 'Materialbibliotek', icon: '📚' },
  { id: 'kalender', label: 'Gemensam kalender', icon: '📅' },
  { id: 'kanaler', label: 'Kanaler', icon: '💬' },
  { id: 'filer', label: 'Fildelning', icon: '📎' },
  { id: 'planering', label: 'Planering', icon: '🗓️' },
  { id: 'klasslista', label: 'Klasslista', icon: '👥' },
  { id: 'ai', label: 'AI-assistent', icon: '🤖' },
  { id: 'notiser', label: 'Notiser', icon: '🔔' },
  { id: 'installningar', label: 'Inställningar', icon: '⚙️' }
];

function go(view) {
  if (!/^#/.test(location.hash)) history.replaceState(null, '', '#' + view);
  Views.current = view;
  if (view === 'kanaler' && !Views.channel) Views.channel = (Store.db.kanaler[0] || {}).id || null;
  if (view === 'kanaler') Store.setChannelRead(Views.channel);
  renderAll();
}

/* ---------- Toast ---------- */
function downloadDataUrl(dataUrl, name) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = name || 'fil';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function downloadUrl(url, name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name || 'fil';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Större filer laddas upp till servern (sparas i data/files, inte i db.json)
async function uploadToServer(dataUrl, name) {
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const r = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: b64, namn: name })
  });
  if (!r.ok) throw new Error('uppladdningen misslyckades (' + r.status + ')');
  const j = await r.json();
  if (!j || !j.url) throw new Error('oväntat svar från servern');
  return j.url;
}

function toast(msg, type) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    document.body.appendChild(root);
  }
  const t = document.createElement('div');
  t.className = 'toast ' + (type || 'ok');
  t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => {
    t.style.transition = 'opacity .4s';
    t.style.opacity = '0';
    setTimeout(() => t.remove(), 400);
  }, 3200);
}

/* ---------- Modaler ---------- */
function openModal(title, sub, bodyHtml, wide) {
  closeModal();
  const root = document.getElementById('modal-root');
  root.innerHTML =
    '<div class="modal-backdrop" id="modal-backdrop"></div>' +
    '<div class="modal' + (wide ? ' wide' : '') + '">' +
    '<button class="btn icon-btn m-close" data-close="1" title="Stäng">✕</button>' +
    '<h2>' + title + '</h2>' +
    (sub ? '<div class="m-sub">' + sub + '</div>' : '') +
    '<div class="modal-body">' + bodyHtml + '</div>' +
    '</div>';
  root.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  document.getElementById('modal-backdrop').addEventListener('click', closeModal);
  return root.querySelector('.modal');
}
function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

function confirmModal(msg, onYes) {
  const m = openModal('Är du säker?', msg,
    '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px">' +
    '<button class="btn" data-close="1">Avbryt</button>' +
    '<button class="btn danger" id="confirm-yes">Ja, fortsätt</button></div>');
  m.querySelector('#confirm-yes').addEventListener('click', () => { closeModal(); onYes(); });
}


/* ---------- Huvud-render ---------- */
setRenderHook(function () {
  renderChrome();
  const main = document.getElementById('main');
  const v = Views.current;
  const fn = {
    start: viewStart, anslag: viewAnslag, bibliotek: viewBibliotek, kalender: viewKalender,
    kanaler: viewKanaler, filer: viewFiler, planering: viewPlanering, klasslista: viewKlasslista,
    ai: viewAI, notiser: viewNotiser, installningar: viewInstallningar
  }[v] || viewStart;
  main.innerHTML = fn();
  bindView(v);
  bindView2(v);
  const el = document.getElementById('search-input');
  if (el && Views.searchQ) el.value = Views.searchQ;
});

function renderChrome() {
  const nav = NAV.map((n) => {
    let badge = '';
    if (n.id === 'notiser') {
      const c = Store.unreadNotifCount();
      if (c) badge = '<span class="badge">' + c + '</span>';
    }
    if (n.id === 'kanaler') {
      const c = Store.totalChannelUnread();
      if (c) badge = '<span class="badge">' + c + '</span>';
    }
    return '<button class="nav-item' + (Views.current === n.id ? ' active' : '') + '" data-nav="' + n.id + '">' +
      '<span class="icon">' + n.icon + '</span><span>' + n.label + '</span>' + badge + '</button>';
  }).join('');
  document.getElementById('nav-items').innerHTML = nav;
  const me = Store.me();
  document.getElementById('sidebar-user-label').textContent =
    me ? (me.name.split(' ')[0] + ' · ' + (me.rol || 'Elev')) : 'Välj elev';
  document.getElementById('sidebar-user-av').innerHTML = avatarHtml(Store.meName() || '–');

  const unread = Store.unreadNotifCount();
  const bb = document.querySelector('#bell-btn .badge');
  if (bb) { bb.textContent = unread; bb.classList.toggle('show', unread > 0); }
  const dot = document.getElementById('sync-dot');
  dot.className = 'dot ' + (Store.serverOk() ? 'on' : '');
  dot.title = Store.serverOk() ? 'Synkroniserad med servern' : 'Arbetar lokalt (server ej nåbar)';
  document.getElementById('top-profile').innerHTML =
    avatarHtml(Store.meName() || '–') + '<span>' + esc(Store.meName() || 'Välj elev') + '</span><span style="color:var(--muted);font-size:.8rem">▾</span>';
  document.getElementById('page-title').textContent =
    (NAV.find((n) => n.id === Views.current) || {}).label || 'Start';
}

/* ---------- Sök ---------- */
function doSearch(q) {
  Views.searchQ = q;
  Views.searchOpen = q.trim().length > 0;
  const box = document.getElementById('search-results');
  if (!Views.searchOpen) { box.innerHTML = ''; box.classList.remove('open'); return; }
  const d = Store.db;
  const ql = q.toLowerCase();
  const hits = [];
  (d.inlagg || []).filter((p) => (p.rubrik + ' ' + p.text).toLowerCase().includes(ql)).slice(0, 4)
    .forEach((p) => hits.push({ icon: '📌', label: p.rubrik, sub: 'Anslagstavla · ' + p.forfattare, view: 'anslag' }));
  (d.material || []).filter((m) => (m.rubrik + ' ' + m.ämne).toLowerCase().includes(ql)).slice(0, 4)
    .forEach((m) => hits.push({ icon: MAT_TYP_IKON[m.typ] || '📚', label: m.rubrik, sub: 'Bibliotek · ' + m.ämne, view: 'bibliotek' }));
  (d.handelser || []).filter((h) => h.rubrik.toLowerCase().includes(ql)).slice(0, 4)
    .forEach((h) => hits.push({ icon: '📅', label: h.rubrik, sub: 'Kalender · ' + fmtDay(h.datum), view: 'kalender' }));
  (d.filer || []).filter((f) => f.name.toLowerCase().includes(ql)).slice(0, 4)
    .forEach((f) => hits.push({ icon: '📎', label: f.name, sub: 'Filer', view: 'filer' }));
  (d.profiles || []).filter((p) => p.name.toLowerCase().includes(ql)).slice(0, 4)
    .forEach((p) => hits.push({ icon: '👤', label: p.name, sub: 'Klasslista', view: 'klasslista' }));
  (d.planer || []).filter((p) => p.rubrik.toLowerCase().includes(ql)).slice(0, 3)
    .forEach((p) => hits.push({ icon: '🗓️', label: p.rubrik, sub: 'Planering', view: 'planering' }));
  box.innerHTML = hits.length
    ? hits.map((h) => '<button class="search-hit" data-view="' + h.view + '"><span class="sh-icon">' + h.icon + '</span><span><b>' + esc(h.label) + '</b><small>' + esc(h.sub) + '</small></span></button>').join('')
    : '<div class="no-hits">Inget hittades för "' + esc(q) + '"</div>';
  box.classList.add('open');
}

/* ---------- Notis-popup ---------- */
function toggleBellPanel() {
  const panel = document.getElementById('bell-panel');
  if (panel.classList.contains('open')) { panel.classList.remove('open'); return; }
  const nots = Store.notifForMe().slice(0, 30);
  const read = Store.readNotifs();
  panel.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
    '<b>Notiser</b><button class="btn sm" id="mark-all-read">Markera alla som lästa</button></div>' +
    (nots.length ? nots.map((n) =>
      '<div class="notif-item' + (read.includes(n.id) ? '' : ' unread') + '" data-notif="' + n.id + '">' +
      '<span class="n-ikon">' + n.ikon + '</span>' +
      '<span class="n-text">' + esc(n.text) + '<time>' + relTime(n.at) + '</time></span></div>'
    ).join('') : '<div class="no-hits">Inga notiser ännu.</div>');
  panel.classList.add('open');
  panel.querySelector('#mark-all-read').addEventListener('click', () => {
    Store.markAllNotifsRead();
    toggleBellPanel();
    toggleBellPanel();
  });
  panel.querySelectorAll('[data-notif]').forEach((el) => el.addEventListener('click', () => {
    Store.markNotifRead(el.dataset.notif);
    toggleBellPanel();
    toggleBellPanel();
  }));
}

/* ---------- Profilväljare ---------- */
function openProfileModal() {
  const m = openModal('Vem är du?', 'Välj en elev från klasslistan. Du kan byta när som helst.',
    (Store.db.profiles || []).map((p) =>
      '<button class="profile-opt' + (p.name === Store.meName() ? ' selected' : '') + '" data-pick="' + esc(p.name) + '">' +
      avatarHtml(p.name) +
      '<span class="info"><b>' + esc(p.name) + ' ' + (p.online ? '<span title="online" style="color:var(--ok)">●</span>' : '') + '</b>' +
      '<span>' + esc(p.titel || '') + ' · ' + esc(p.rol || 'Elev') + '</span></span></button>'
    ).join('') +
    '<div class="hint" style="margin-top:10px">Vill du ha ditt eget namn? Gå till Inställningar → Profil och skapa en egen profil.</div>', true);
  m.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    Store.setMe(b.dataset.pick);
    closeModal();
    renderAll();
    toast('Hej ' + b.dataset.pick + '! 👋', 'ok');
  }));
}

/* ---------- Start / översikt ---------- */
function viewStart() {
  const d = Store.db;
  const tim = new Date().getHours();
  const greet = tim < 10 ? 'God morgon' : (tim < 18 ? 'Hej' : 'God kväll');
  const week = (d.handelser || []).filter((h) => h.datum >= todayStr() && h.datum <= AI.datePlus(7));
  const pinned = (d.inlagg || []).filter((p) => p.pinned);
  const recent = (d.inlagg || []).filter((p) => !p.pinned).slice(0, 3);
  const latestMsgs = (d.meddelanden || []).slice(-4).reverse();
  const chanName = (id) => ((d.kanaler || []).find((k) => k.id === id) || {}).name || '';

  return '<div class="page-head"><div><h1>' + greet + ', ' + esc(Store.meName() || 'kompis') + '! 👋</h1>' +
    '<p class="muted">Här är vad som händer i klassen just nu.</p></div>' +
    '<button class="btn primary" data-nav="anslag">📌 Nytt på tavlan</button></div>' +
    '<div class="dash-grid">' +
    '<section class="card"><div class="card-head"><h2>📅 Nästa 7 dagar</h2><button class="btn sm" data-nav="kalender">Öppna kalender</button></div>' +
      (week.length ? week.sort((a, b) => (a.datum + a.tid).localeCompare(b.datum + b.tid)).slice(0, 5).map((h) =>
        '<div class="list-row"><span class="lr-ikon">' + (EVENT_IKON[h.kategori] || '📅') + '</span>' +
        '<span class="lr-main"><b>' + esc(h.rubrik) + '</b><span>' + fmtDay(h.datum) + (h.tid ? ' kl ' + h.tid : '') + ' · ' + esc(h.kategori || '') + '</span></span></div>'
      ).join('') : '<div class="empty">Inga händelser på 7 dagar. Lägg till en i kalendern! 📅</div>') +
      '</section>' +
    '<section class="card"><div class="card-head"><h2>📌 Senast på anslagstavlan</h2><button class="btn sm" data-nav="anslag">Alla inlägg</button></div>' +
      ((pinned.concat(recent)).length ? pinned.concat(recent).slice(0, 5).map((p) =>
        '<div class="list-row"><span class="lr-ikon">' + avatarHtml(p.forfattare) + '</span>' +
        '<span class="lr-main"><b>' + esc(p.rubrik) + (p.pinned ? ' <span class="pill">fastspädd</span>' : '') + '</b><span>' + esc(p.forfattare) + ' · ' + relTime(p.at) + '</span></span></div>'
      ).join('') : '<div class="empty">Tomt på tavlan just nu. Var först med att posta!</div>') +
      '</section>' +
    '<section class="card"><div class="card-head"><h2>💬 Senast i kanalerna</h2><button class="btn sm" data-nav="kanaler">Till kanalerna</button></div>' +
      (latestMsgs.length ? latestMsgs.map((m) =>
        '<div class="list-row"><span class="lr-ikon">' + avatarHtml(m.forfattare) + '</span>' +
        '<span class="lr-main"><b>' + esc(m.forfattare) + '</b><span>' +
        (m.typ === 'audio' ? '🎤 röstmeddelande' : esc(m.text).slice(0, 80)) +
        ' · #' + esc(chanName(m.kanal)) + ' · ' + relTime(m.at) + '</span></span></div>'
      ).join('') : '<div class="empty">Inga meddelanden ännu – säg hej i en kanal! 💬</div>') +
      '</section>' +
    '</div>';
}

/* ---------- Anslagstavla ---------- */
function postHtml(p) {
  const me = Store.meName();
  const liked = (p.likes || []).includes(me);
  const canDelete = me === p.forfattare || (Store.me() || {}).rol === 'Lärare';
  const comments = (p.comments || []).map((c) =>
    '<div class="cmt"><span class="avatar sm" style="background:' + avatarColor(c.who) + '">' + esc(initials(c.who)) + '</span>' +
    '<div class="cmt-body"><b>' + esc(c.who) + '</b> <time>' + relTime(c.at) + '</time>' +
    '<div>' + esc(c.text) + '</div></div></div>'
  ).join('');
  return '<article class="post-card' + (p.pinned ? ' pinned' : '') + '" data-post="' + p.id + '">' +
    '<div class="post-head">' + avatarHtml(p.forfattare, 'sm') +
    '<div class="meta"><b>' + esc(p.forfattare) + '</b>' +
    '<span>' + relTime(p.at) + ' · ' + esc(p.ämne || 'Allmän') + '</span></div>' +
    (p.pinned ? '<span class="pin-tag">📌 Fastspädd</span>' : '') + '</div>' +
    '<h3>' + esc(p.rubrik) + '</h3>' +
    (p.text ? '<p>' + esc(p.text).replace(/\n/g, '<br>') + '</p>' : '') +
    (p.file ? '<div class="file-link" data-dl-post="' + p.id + '">📎 ' + esc(p.filename || 'bilaga') +
      (p.filesize ? ' (' + (p.filesize / 1024).toFixed(0) + ' kB)' : '') + '</div>' : '') +
    '<div class="post-actions">' +
    '<button class="btn sm" data-like="' + p.id + '">' + (liked ? '❤️' : '🤍') + ' ' + (p.likes || []).length + ' gillar</button>' +
    '<button class="btn sm" data-cmt-toggle="' + p.id + '">💬 ' + (p.comments || []).length + ' kommentarer</button>' +
    (p.pinned ? '<button class="btn sm" data-pin="' + p.id + '">Lossa</button>' : '') +
    (canDelete ? '<button class="btn sm danger" data-del-post="' + p.id + '">🗑️</button>' : '') +
    '</div>' +
    (comments ? '<div class="comments">' + comments + '</div>' : '') +
    '<div class="cmt-input hidden" data-cmt-box="' + p.id + '"><input type="text" placeholder="Skriv en kommentar..." maxlength="300"><button class="btn sm primary">Svara</button></div>' +
    '</article>';
}

function viewAnslag() {
  const d = Store.db;
  const all = d.inlagg || [];
  const pinned = all.filter((p) => p.pinned);
  const rest = all.filter((p) => !p.pinned);
  const cards = pinned.map(postHtml).join('') + rest.map(postHtml).join('');
  const chips = ['Alla'].concat(SUBJECTS).map((s) =>
    '<button class="chip' + (Views.anslagFilter === s ? ' active' : '') + '" data-anslag-filter="' + esc(s) + '">' + (s === 'Alla' ? '🌟 ' : '') + esc(s) + '</button>'
  ).join('');
  return '<div class="page-head"><div><h1>📌 Anslagstavlan</h1>' +
    '<p class="muted">Allt klassen behöver veta – på en och samma plats.</p></div>' +
    '<button class="btn primary" id="btn-new-post">＋ Nytt inlägg</button></div>' +
    '<div class="filter-bar">' + chips + '</div>' +
    '<div id="posts-wrap">' + (cards || '<div class="empty">Tomt på tavlan. Tryck på "Nytt inlägg" och var först! 📌</div>') + '</div>';
}

Views.anslagFilter = 'Alla';

function openPostModal() {
  const subjectOpts = SUBJECTS.map((s) => '<option>' + esc(s) + '</option>').join('');
  const m = openModal('Nytt inlägg', 'Dela med hela klassen',
    '<form id="form-post">' +
    '<label>Rubrik</label><input id="post-rubrik" required maxlength="100" placeholder="T.ex. Ny bokenlämning fredag!">' +
    '<div class="form-row"><div><label>Kategori</label><select id="post-amne">' + subjectOpts + '</select></div>' +
    '<div><label>Fastspänn på tavlan</label><select id="post-pinned"><option value="0">Nej</option><option value="1">Ja, spänns upp högst</option></select></div></div>' +
    '<label>Meddelande</label><textarea id="post-text" rows="4" maxlength="2000" placeholder="Skriv vad klassen behöver veta..."></textarea>' +
    '<label>Bilaga (valfritt, max 1,5 MB)</label><input type="file" id="post-file" accept="*/*" class="hidden">' +
    '<button type="button" class="btn" id="post-file-btn">📎 Välj fil</button>' +
    '<span id="post-file-name" class="hint"></span>' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">Publicera</button></div>' +
    '</form>');
  let fileData = null, fileName = '', fileSize = 0;
  const fileInput = m.querySelector('#post-file');
  m.querySelector('#post-file-btn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files[0];
    if (!f) return;
    if (f.size > 1.5 * 1024 * 1024) { toast('Filen är för stor (max 1,5 MB)', 'err'); fileInput.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => { fileData = reader.result; fileName = f.name; fileSize = f.size; m.querySelector('#post-file-name').textContent = '📎 ' + f.name + ' (' + (f.size / 1024).toFixed(0) + ' kB)'; };
    reader.readAsDataURL(f);
  });
  m.querySelector('#form-post').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      rubrik: m.querySelector('#post-rubrik').value.trim(),
      text: m.querySelector('#post-text').value.trim(),
      ämne: m.querySelector('#post-amne').value,
      pinned: m.querySelector('#post-pinned').value === '1'
    };
    if (!data.rubrik) return;
    if (fileData) { data.file = fileData; data.filename = fileName; data.filesize = fileSize; }
    Store.addPost(data);
    closeModal();
    toast('Inlägget publicerades! 📌', 'ok');
  });
}

/* ---------- Materialbibliotek ---------- */
function materialHtml(m) {
  const me = Store.meName();
  const saved = (m.sparade || []).includes(me);
  const canDelete = me === m.forfattare || (Store.me() || {}).rol === 'Lärare';
  return '<article class="mat-card" data-mat="' + m.id + '">' +
    '<div class="mat-head">' +
    '<span class="mat-ikon">' + (MAT_TYP_IKON[m.typ] || '📎') + '</span>' +
    '<div><b>' + esc(m.rubrik) + '</b>' +
    '<div class="mat-meta">' + esc(m.ämne) + ' · ' + esc(m.typ) + ' · av ' + esc(m.forfattare) + '</div></div>' +
    '</div>' +
    (m.beskrivning ? '<p class="mat-desc">' + esc(m.beskrivning) + '</p>' : '') +
    (m.url ? '<a class="mat-url" href="' + esc(m.url) + '" target="_blank" rel="noopener">🔗 Öppna länken</a>' : '') +
    '<div class="mat-actions">' +
    '<button class="btn sm" data-spara="' + m.id + '">' + (saved ? '⭐ Sparat' : '☆ Spara') + '</button>' +
    ((m.sparade || []).length > 1 ? '<span class="hint">+' + ((m.sparade || []).length - 1) + ' kompisar sparade</span>' : '') +
    (canDelete ? '<button class="btn sm danger" data-del-mat="' + m.id + '">🗑️</button>' : '') +
    '</div></article>';
}

function viewBibliotek() {
  const d = Store.db;
  const all = d.material || [];
  const chips = ['Alla', 'Sparade av mig'].concat(SUBJECTS).map((s) =>
    '<button class="chip' + (Views.matFilter === s ? ' active' : '') + '" data-mat-filter="' + esc(s) + '">' + esc(s) + '</button>'
  ).join('');
  return '<div class="page-head"><div><h1>📚 Materialbiblioteket</h1>' +
    '<p class="muted">Gemensamt material online – delat av klassen och lärarna.</p></div>' +
    '<button class="btn primary" id="btn-new-mat">＋ Lägg till material</button></div>' +
    '<div class="filter-bar">' + chips + '</div>' +
    '<div class="mat-grid" id="mat-wrap">' +
    (all.length ? all.map(materialHtml).join('') : '<div class="empty">Inget material ännu. Dela din första länk, video eller e-bok! 📚</div>') +
    '</div>';
}

Views.matFilter = 'Alla';

function openMatModal() {
  const subjectOpts = SUBJECTS.map((s) => '<option>' + esc(s) + '</option>').join('');
  const typeOpts = MAT_TYPER.map((t) => '<option>' + esc(t) + '</option>').join('');
  const m = openModal('Lägg till material', 'Hjälp klassen att hitta bra material online',
    '<form id="form-mat">' +
    '<label>Rubrik *</label><input id="mat-rubrik" required maxlength="100" placeholder="T.ex. Kalle Anka läser – kapitel 3">' +
    '<div class="form-row"><div><label>Ämne</label><select id="mat-amne">' + subjectOpts + '</select></div>' +
    '<div><label>Typ</label><select id="mat-typ">' + typeOpts + '</select></div></div>' +
    '<label>Webbplats</label><input id="mat-url" type="url" placeholder="https://... (valfritt)">' +
    '<label>Beskrivning</label><textarea id="mat-desc" rows="3" placeholder="Varför är det här material bra?"></textarea>' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">Lägg till i biblioteket</button></div>' +
    '</form>');
  m.querySelector('#form-mat').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = m.querySelector('#mat-url').value.trim();
    if (url && !/^https?:\/\//i.test(url)) { toast('Länken börjar med http:// eller https://', 'err'); return; }
    Store.addMaterial({
      rubrik: m.querySelector('#mat-rubrik').value.trim(),
      ämne: m.querySelector('#mat-amne').value,
      typ: m.querySelector('#mat-typ').value,
      url: url,
      beskrivning: m.querySelector('#mat-desc').value.trim()
    });
    closeModal();
    toast('Materialet lades till! 📚', 'ok');
  });
}

/* ---------- Gemensam kalender ---------- */
const MÅNADER = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const VARDAGAR = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];

function calGrid() {
  const y = Views.calYear, mo = Views.calMonth;
  const first = new Date(y, mo, 1);
  const startDow = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, mo + 1, 0).getDate();
  const events = Store.db.handelser || [];
  const byDay = {};
  events.forEach((h) => { byDay[h.datum] = (byDay[h.datum] || 0) + 1; });
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell out"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    const n = byDay[ds] || 0;
    const isToday = ds === todayStr();
    const isSel = ds === Views.calSelected;
    cells += '<button class="cal-cell' + (isToday ? ' today' : '') + (isSel ? ' selected' : '') + '" data-day="' + ds + '">' +
      '<span class="d-num">' + d + '</span>' +
      (n ? '<span class="cal-dots">' + '<i></i>'.repeat(Math.min(n, 3)) + (n > 3 ? '<small>+' + (n - 3) + '</small>' : '') + '</span>' : '') +
      '</button>';
  }
  return cells;
}

function viewKalender() {
  const y = Views.calYear, mo = Views.calMonth;
  const sel = Views.calSelected;
  const dayEvents = (Store.db.handelser || []).filter((h) => h.datum === sel)
    .sort((a, b) => (a.tid || '').localeCompare(b.tid || ''));
  const evHtml = dayEvents.map((h) =>
    '<div class="cal-ev">' +
    '<span class="k-ikon k-' + slug(h.kategori) + '">' + (EVENT_IKON[h.kategori] || '📅') + '</span>' +
    '<div class="cal-ev-body"><b>' + esc(h.rubrik) + '</b>' +
    '<span>' + (h.tid ? 'kl ' + h.tid + ' · ' : '') + esc(h.kategori || '') + ' · ' + esc(h.forfattare || '') + '</span>' +
    (h.beskrivning ? '<div class="cal-ev-desc">' + esc(h.beskrivning) + '</div>' : '') +
    '</div>' +
    ((Store.meName() === h.forfattare || (Store.me() || {}).rol === 'Lärare') ? '<button class="btn icon-btn" data-del-ev="' + h.id + '" title="Ta bort">🗑️</button>' : '') +
    '</div>'
  ).join('');
  const chips = ['Alla'].concat(EVENT_KATEGORIER).map((k) =>
    '<button class="chip' + (Views.kalFilter === k ? ' active' : '') + '" data-kal-filter="' + esc(k) + '">' + (EVENT_IKON[k] || '') + ' ' + esc(k) + '</button>'
  ).join('');
  return '<div class="page-head"><div><h1>📅 Gemensam kalender</h1>' +
    '<p class="muted">Schemat, inlämningar och aktiviteter för hela klassen.</p></div>' +
    '<button class="btn primary" id="btn-new-ev">＋ Ny händelse</button></div>' +
    '<div class="filter-bar">' + chips + '</div>' +
    '<div class="cal-wrap">' +
    '<div class="card"><div class="cal-head">' +
    '<button class="btn icon-btn" id="cal-prev">‹</button>' +
    '<b id="cal-title">' + MÅNADER[mo] + ' ' + y + '</b>' +
    '<button class="btn icon-btn" id="cal-next">›</button>' +
    '<button class="btn sm" id="cal-today">Idag</button>' +
    '</div>' +
    '<div class="cal-grid">' + VARDAGAR.map((v) => '<div class="cal-dow">' + v + '</div>').join('') + calGrid() + '</div>' +
    '</div>' +
    '<aside class="card cal-side"><div class="card-head"><h2>' + fmtStoraTid(sel) + '</h2></div>' +
    '<div class="cal-side-body">' + (evHtml || '<div class="empty">Ingenting schemalagt. Tryck på "Ny händelse"! 📅</div>') + '</div>' +
    '</aside></div>';
}

Views.kalFilter = 'Alla';

function openEventModal(presetDate) {
  const catOpts = EVENT_KATEGORIER.map((k) => '<option>' + esc(k) + '</option>').join('');
  const m = openModal('Ny händelse', 'Schemalägg för hela klassen',
    '<form id="form-ev">' +
    '<label>Rubrik *</label><input id="ev-rubrik" required maxlength="100" placeholder="T.ex. Prov i matematik">' +
    '<div class="form-row"><div><label>Datum</label><input id="ev-datum" type="date" value="' + (presetDate || todayStr()) + '"></div>' +
    '<div><label>Tid</label><input id="ev-tid" type="time" value="08:00"></div></div>' +
    '<div class="form-row"><div><label>Kategori</label><select id="ev-kat">' + catOpts + '</select></div>' +
    '<div><label>Påminnelse</label><select id="ev-pa"><option value="1">Ja, påminner klassen</option><option value="0">Nej</option></select></div></div>' +
    '<label>Beskrivning</label><textarea id="ev-desc" rows="3" placeholder="Valfri detalj..."></textarea>' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">Schemalägg</button></div>' +
    '</form>');
  m.querySelector('#form-ev').addEventListener('submit', (e) => {
    e.preventDefault();
    Store.addEvent({
      rubrik: m.querySelector('#ev-rubrik').value.trim(),
      datum: m.querySelector('#ev-datum').value || todayStr(),
      tid: m.querySelector('#ev-tid').value,
      kategori: m.querySelector('#ev-kat').value,
      beskrivning: m.querySelector('#ev-desc').value.trim(),
      pa: m.querySelector('#ev-pa').value === '1'
    });
    closeModal();
    toast('Händelsen schemalades! 📅', 'ok');
  });
}

/* ---------- Kanaler (text + röst) ---------- */
function msgHtml(m, chan) {
  const isMine = m.forfattare === Store.meName();
  const chanName = (chan || {}).name || 'kanal';
  if (m.typ === 'audio' && m.data) {
    return '<div class="msg-row' + (isMine ? ' mine' : '') + '"><span class="avatar sm" style="background:' + avatarColor(m.forfattare) + '">' + esc(initials(m.forfattare)) + '</span>' +
      '<div class="msg-bubble"><div class="msg-who">' + esc(m.forfattare) + ' <time>' + fmtTime(m.at) + '</time></div>' +
      '<div class="audio-row"><button class="btn icon-btn" data-play="' + m.id + '" title="Spela upp">▶</button>' +
      '<audio src="' + m.data + '" preload="auto" style="width:220px"></audio>' +
      '<span class="hint">🎤 röst · #' + esc(chanName) + '</span></div></div></div>';
  }
  return '<div class="msg-row' + (isMine ? ' mine' : '') + '"><span class="avatar sm" style="background:' + avatarColor(m.forfattare) + '">' + esc(initials(m.forfattare)) + '</span>' +
    '<div class="msg-bubble"><div class="msg-who">' + esc(m.forfattare) + ' <time>' + fmtTime(m.at) + '</time></div>' +
    '<div class="msg-text">' + esc(m.text).replace(/\n/g, '<br>') + '</div></div></div>';
}

let recState = { active: false };

async function toggleVoice(btn) {
  if (recState.active) {
    if (recState.media) { try { recState.media.stop(); } catch (e) {} }
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      recState.active = false;
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onload = () => {
        Store.addMessage(Views.channel, '', 'audio', reader.result);
        toast('Röstmeddelandet skickades! 🎤', 'ok');
      };
      reader.readAsDataURL(blob);
      if (btn) { btn.textContent = '🎤'; btn.classList.remove('rec'); }
    };
    rec.start();
    recState.active = true;
    recState.media = rec;
    if (btn) { btn.textContent = '⏹'; btn.classList.add('rec'); }
    toast('Lyssnar... tryck igen för att skicka', 'ok');
  } catch (e) {
    toast('Kunde inte öppna mikrofonen. Kontrollera webbläsarens behörigheter.', 'err');
  }
}

function viewKanaler() {
  const d = Store.db;
  const chans = d.kanaler || [];
  const list = chans.map((k) => {
    const unread = Store.channelUnread(k.id);
    const last = [...(d.meddelanden || [])].reverse().find((m) => m.kanal === k.id);
    return '<button class="chan-item' + (Views.channel === k.id ? ' active' : '') + '" data-chan="' + k.id + '">' +
      '<span class="ch-ikon">' + k.icon + '</span>' +
      '<span class="ch-main"><b>' + esc(k.name) + '</b>' +
      '<span>' + (last ? (last.typ === 'audio' ? '🎤 röst' : esc(last.text).slice(0, 40)) : (k.desc || 'Inga meddelanden ännu')) + '</span></span>' +
      (unread ? '<span class="badge">' + unread + '</span>' : '') +
      '</button>';
  }).join('');
  const chan = chans.find((k) => k.id === Views.channel) || chans[0] || null;
  if (chan && Views.channel !== chan.id) Views.channel = chan.id;
  const msgs = (d.meddelanden || []).filter((m) => m.kanal === Views.channel);
  const msgsHtml = msgs.map((m) => msgHtml(m, chan)).join('');
  return '<div class="chan-wrap">' +
    '<aside class="card chan-list"><div class="card-head"><h2>Kanaler</h2><button class="btn sm" id="btn-new-chan">＋</button></div>' +
    '<div class="chan-items">' + (list || '<div class="empty">Inga kanaler</div>') + '</div>' +
    '<div class="hint" style="padding:10px 14px">Direktkontakt med klassen – text och röst. 📡</div></aside>' +
    '<section class="card chat-card">' +
    (chan ? '<div class="chat-head"><span class="ch-ikon big">' + chan.icon + '</span>' +
      '<div><h2>' + esc(chan.name) + '</h2><span class="muted">' + esc(chan.desc || 'Klassens gemensamma kanal') + ' · ' + (Store.db.profiles || []).length + ' i klassen</span></div>' +
      '</div>' +
      '<div class="chat-msgs" id="chat-msgs">' + (msgsHtml || '<div class="empty">Inga meddelanden i den här kanalen ännu. Säg hej! 👋</div>') + '</div>' +
      '<div class="chat-composer"><input id="chat-input" placeholder="Skriv ett meddelande till #' + esc(chan.name) + '..." maxlength="500">' +
      '<button class="btn icon-btn" id="btn-voice" title="Spela in röstmeddelande">🎤</button>' +
      '<button class="btn primary" id="btn-send">Skicka</button></div>' +
      '<div class="chat-foot hint">Meddelanden syns omedelbart för alla i klassen (öppna flera flikar och prova!).</div>'
      : '<div class="empty">Skapa en kanal för att komma igång. 💬</div>') +
    '</section></div>';
}

function openChannelModal() {
  const m = openModal('Ny kanal', 'Skapa en gemensam kanal för klassen',
    '<form id="form-chan"><label>Namn *</label><input id="chan-name" required maxlength="40" placeholder="T.ex. Hjälp & stöd">' +
    '<div class="form-row"><div><label>Ikon (emoji)</label><input id="chan-icon" maxlength="4" placeholder="💬"></div></div>' +
    '<label>Beskrivning</label><input id="chan-desc" maxlength="80" placeholder="Vad handlar kanalen om?">' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">Skapa kanal</button></div></form>');
  m.querySelector('#form-chan').addEventListener('submit', (e) => {
    e.preventDefault();
    const ch = Store.addChannel(m.querySelector('#chan-name').value.trim(), m.querySelector('#chan-desc').value.trim());
    if (m.querySelector('#chan-icon').value.trim()) ch.icon = m.querySelector('#chan-icon').value.trim();
    Views.channel = ch.id;
    Store.commit(true);
    closeModal();
    toast('Kanalen "' + ch.name + '" skapades!', 'ok');
  });
}

/* ---------- Fildelning ---------- */
function guessType(name, mime) {
  mime = mime || '';
  if (mime.indexOf('image/') === 0) return 'Bild';
  if (mime.indexOf('video/') === 0) return 'Film';
  if (mime.indexOf('audio/') === 0) return 'Ljud';
  if (/\.(js|py|ts|html|css|json|md|java|c|cpp|cs|go|rs|sh)$/i.test(name)) return 'Kod';
  return 'Dokument';
}

function fileCardHtml(f) {
  const canDelete = f.forfattare === Store.meName() || (Store.me() || {}).rol === 'Lärare';
  const src = f.data || f.url;
  const preview = (f.typ === 'Bild' && src)
    ? '<img class="file-preview" src="' + src + '" alt="">'
    : '<div class="file-big-ikon">' + (FILE_IKON[f.typ] || '📎') + '</div>';
  return '<article class="file-card">' +
    '<div class="file-top">' + preview +
    '<div class="file-info"><b>' + esc(f.name) + '</b>' +
    '<span class="muted">' + esc(f.folder || 'Allmän') + ' · ' + (f.size ? (f.size / 1024).toFixed(0) + ' kB' : '') + ' · ' + esc(f.forfattare) + '</span>' +
    '<span class="hint">' + relTime(f.at) + '</span></div></div>' +
    '<div class="file-actions">' +
    (src ? '<button class="btn sm primary" data-dl-file="' + f.id + '">⬇ Ladda ner</button>' : '<span class="hint">Filen försvann (för stor)</span>') +
    (canDelete ? '<button class="btn sm danger" data-del-file="' + f.id + '">🗑️</button>' : '') +
    '</div></article>';
}

async function uploadFiles(fileList, folder) {
  let n = 0;
  for (const f of fileList) {
    if (f.size > 2.5 * 1024 * 1024) {
      Store.notify('⚠️', '"' + f.name + '" var för stor (max 2,5 MB) och kunde inte lagras.', 'all');
      continue;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(f);
      });
      if (f.size > 150 * 1024) {
        // Större filer sparas på servern så att db.json hålls lättskött
        const url = await uploadToServer(dataUrl, f.name);
        Store.addFile({ name: f.name, size: f.size, folder: folder, typ: guessType(f.name, f.type), url: url });
      } else {
        Store.addFile({ name: f.name, size: f.size, folder: folder, typ: guessType(f.name, f.type), data: dataUrl });
      }
      n++;
    } catch (e) {
      Store.notify('⚠️', 'Kunde inte lagra "' + f.name + '": ' + e.message, 'all');
    }
  }
  if (n) toast(n + ' fil' + (n > 1 ? 'er' : '') + ' delades med klassen! 📎', 'ok');
  else toast('Ingen fil kunde delas.', 'err');
}

function viewFiler() {
  const d = Store.db;
  const all = d.filer || [];
  const folders = ['Alla', 'Allmän', ...new Set(all.map((f) => f.folder).filter(Boolean))];
  const chips = folders.map((s) =>
    '<button class="chip' + (Views.fileFilter === s ? ' active' : '') + '" data-file-filter="' + esc(s) + '">' + esc(s) + '</button>'
  ).join('');
  return '<div class="page-head"><div><h1>📎 Fildelning</h1>' +
    '<p class="muted">Delade filer för klassen – dokument, bilder, film och ljud.</p></div>' +
    '<button class="btn primary" id="btn-upload">⬆ Dela fil</button></div>' +
    '<div class="dropzone" id="dropzone"><div style="font-size:1.8rem">📤</div>' +
    '<b>Släpp filer här</b> eller tryck på "Dela fil" (max 2,5 MB per fil)</div>' +
    '<div class="filter-bar" style="margin-top:14px">' + chips + '</div>' +
    '<div class="file-grid" id="file-wrap">' +
    (all.length ? all.map(fileCardHtml).join('') : '<div class="empty">Inga filer ännu. Dela klassens första fil! 📎</div>') +
    '</div>';
}

Views.fileFilter = 'Alla';

/* ---------- Planering ---------- */
const POMO = { running: false, timer: null, mode: 'arbete', left: 25 * 60, total: 25 * 60 };

function pomoRender() {
  const el = document.getElementById('pomo-display');
  if (!el) return;
  const m = Math.floor(POMO.left / 60), s = POMO.left % 60;
  el.textContent = m + ':' + String(s).padStart(2, '0');
  const label = POMO.mode === 'arbete' ? '🍅 Fokuspass' : '☕ Paus';
  document.getElementById('pomo-label').textContent = label;
  document.getElementById('pomo-btn').textContent = POMO.running ? '⏸ Pausa' : (POMO.left === POMO.total ? '▶ Starta' : '▶ Fortsätt');
}

function pomoTick() {
  if (!POMO.running) return;
  POMO.left--;
  if (POMO.left <= 0) {
    POMO.running = false;
    if (POMO.mode === 'arbete') {
      POMO.mode = 'paus'; POMO.total = 5 * 60; POMO.left = POMO.total;
      toast('Pass klart! Ta en kort paus. ☕', 'ok');
    } else {
      POMO.mode = 'arbete'; POMO.total = 25 * 60; POMO.left = POMO.total;
      toast('Pausen är över – tillbaka till fokus! 🍅', 'ok');
    }
    pomoRender();
  }
  pomoRender();
}

function pomoToggle() {
  if (POMO.running) {
    POMO.running = false;
    clearInterval(POMO.timer);
  } else {
    POMO.running = true;
    POMO.timer = setInterval(pomoTick, 1000);
  }
  pomoRender();
}

function planCardHtml(p) {
  const tasks = p.tasks || [];
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const me = Store.meName();
  const canDelete = p.forfattare === me || (Store.me() || {}).rol === 'Lärare';
  return '<article class="plan-card">' +
    '<div class="plan-head"><div><h3>' + esc(p.rubrik) + '</h3>' +
    '<span class="muted">Deadline: ' + fmtDay(p.deadline) + ' · ' + (p.mål ? 'Mål: ' + esc(p.mål) + ' · ' : '') + 'skapad av ' + esc(p.forfattare) + '</span></div>' +
    (canDelete ? '<button class="btn icon-btn" data-del-plan="' + p.id + '">🗑️</button>' : '') + '</div>' +
    '<div class="plan-progress"><div class="plan-progress-bar" style="width:' + pct + '%"></div></div>' +
    '<div class="plan-count hint">' + done + '/' + tasks.length + ' uppgifter klara (' + pct + '%)</div>' +
    '<ul class="plan-tasks">' +
    (tasks.map((t) =>
      '<li class="' + (t.done ? 'done' : '') + '"><button class="chk" data-task="' + p.id + ':' + t.id + '" title="Slå av/av">' + (t.done ? '✓' : '') + '</button>' +
      '<span class="task-text">' + esc(t.text) + '</span>' +
      (t.who ? '<span class="pill" style="margin-left:auto">' + esc(t.who.split(' ')[0]) + '</span>' : '') +
      '<button class="icon-btn task-x" data-del-task="' + p.id + ':' + t.id + '" title="Ta bort">✕</button></li>'
    ).join('') || '<li class="hint" style="list-style:none">Inga uppgifter ännu – lägg till under.</li>') +
    '</ul>' +
    '<div class="plan-add"><input data-task-input="' + p.id + '" placeholder="Ny uppgift... (t.ex. Skapa presentation)"><button class="btn sm primary" data-task-add="' + p.id + '">＋ Lägg till</button></div>' +
    '</article>';
}

function viewPlanering() {
  const d = Store.db;
  const planer = d.planer || [];
  return '<div class="page-head"><div><h1>🗓️ Planering</h1>' +
    '<p class="muted">Gemensamma planer – dela uppgifter, följ deadlines och håll koll.</p></div>' +
    '<button class="btn primary" id="btn-new-plan">＋ Ny plan</button></div>' +
    '<div class="plan-grid">' +
    (planer.length ? planer.map(planCardHtml).join('') : '<div class="empty">Inga planer ännu. Skapa t.ex. en plan för kommande projekt! 🗓️</div>') +
    '<div class="card pomo-card"><div class="card-head"><h2>🍅 Pomodoro</h2><span class="hint">25 min fokus / 5 min paus</span></div>' +
    '<div class="pomo-body"><div id="pomo-display">25:00</div>' +
    '<div id="pomo-label">🍅 Fokuspass</div>' +
    '<button class="btn primary" id="pomo-btn">▶ Starta</button>' +
    '<button class="btn sm" id="pomo-reset">Återställ</button></div>' +
    '<div class="hint" style="padding:0 16px 16px">Perfekt inför prov – lägg in ett fokuspass i din plan!</div></div></div>';
}

function openPlanModal() {
  const m = openModal('Ny plan', 'Skapa en gemensam plan för klassen',
    '<form id="form-plan"><label>Rubrik *</label><input id="plan-rubrik" required maxlength="80" placeholder="T.ex. Grupparbete: Digital tidning">' +
    '<div class="form-row"><div><label>Deadline</label><input id="plan-deadline" type="date" value="' + AI.datePlus(7) + '"></div>' +
    '<div><label>Slutgiltig målsättning</label><input id="plan-mal" maxlength="120" placeholder="T.ex. Färdig prototyp + presentation"></div></div>' +
    '<label>Första uppgiften (valfri)</label><input id="plan-task" maxlength="120" placeholder="T.ex. Boka möte i kalendern">' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">Skapa plan</button></div></form>');
  m.querySelector('#form-plan').addEventListener('submit', (e) => {
    e.preventDefault();
    const plan = Store.addPlan({
      rubrik: m.querySelector('#plan-rubrik').value.trim(),
      deadline: m.querySelector('#plan-deadline').value || todayStr(),
      mål: m.querySelector('#plan-mal').value.trim()
    });
    const t = m.querySelector('#plan-task').value.trim();
    if (t) Store.addTask(plan.id, t);
    closeModal();
    toast('Planen skapades! 🗓️', 'ok');
  });
}

/* ---------- Klasslista ---------- */
function personCardHtml(p, i) {
  const isMe = p.name === Store.meName();
  const canDelete = isMe || (Store.me() || {}).rol === 'Lärare';
  return '<article class="person-card">' +
    '<div class="person-top">' + avatarHtml(p.name) +
    '<div class="person-name"><b>' + esc(p.name) + (isMe ? ' <span class="pill">(du)</span>' : '') + '</b>' +
    '<span class="muted">' + esc(p.titel || 'Kompis i klassen') + '</span></div>' +
    '<span class="online-dot' + (Store.isOnline(p.name) ? ' on' : '') + '" title="' + (Store.isOnline(p.name) ? 'online' : 'borta') + '"></span></div>' +
    '<div class="person-tags"><span class="tag ' + (p.rol === 'Lärare' ? 'tag-teacher' : 'tag-elev') + '">' + esc(p.rol || 'Elev') + '</span>' +
    '<span class="tag">Årskurs 9</span></div>' +
    '<p class="person-bio">' + esc(p.bio || '') + '</p>' +
    '<div class="person-contact"><span>✉️ ' + esc(p.email) + '</span><span>📞 ' + esc(p.roll) + '</span></div>' +
    '<div class="person-actions">' +
    '<button class="btn sm primary" data-msg-person="' + esc(p.name) + '">💬 Skicka meddelande</button>' +
    (canDelete ? '<button class="btn sm danger" data-del-person="' + esc(p.name) + '">🗑️</button>' : '') +
    '</div></article>';
}

function viewKlasslista() {
  const d = Store.db;
  const profs = d.profiles || [];
  const lärare = profs.filter((p) => p.rol === 'Lärare');
  const elever = profs.filter((p) => p.rol !== 'Lärare');
  const online = profs.filter((p) => Store.isOnline(p.name)).length;
  const card = (p) => personCardHtml(p);
  return '<div class="page-head"><div><h1>👥 Klasslistan</h1>' +
    '<p class="muted">' + profs.length + ' personer · ' + online + ' online just nu · direktkontakt till alla.</p></div>' +
    '<button class="btn primary" id="btn-new-person">＋ Ny person</button></div>' +
    '<h3 class="sec-title">👩‍🏫 Lärare</h3><div class="person-grid">' + (lärare.map(card).join('') || '<div class="empty">Inga lärare registrerade.</div>') + '</div>' +
    '<h3 class="sec-title">🎒 Elever</h3><div class="person-grid">' + (elever.map(card).join('') || '<div class="empty">Inga elever registrerade.</div>') + '</div>';
}

function openPersonModal(existing) {
  const p = existing || { name: '', titel: '', email: '', roll: '', bio: '', rol: 'Elev' };
  const isEdit = !!existing;
  const m = openModal(isEdit ? 'Redigera person' : 'Ny person', isEdit ? 'Uppdatera profilen' : 'Lägg till någon i klasslistan',
    '<form id="form-person">' +
    (isEdit ? '<input type="hidden" id="person-orig" value="' + esc(p.name) + '">' : '') +
    '<label>Namn *</label><input id="person-name" required maxlength="50" value="' + esc(p.name) + '" placeholder="För- och efternamn">' +
    '<div class="form-row"><div><label>Titel / roll</label><input id="person-titel" maxlength="50" value="' + esc(p.titel) + '" placeholder="T.ex. Matlärare"></div>' +
    '<div><label>Kategori</label><select id="person-rol"><option' + (p.rol !== 'Lärare' ? ' selected' : '') + '>Elev</option><option' + (p.rol === 'Lärare' ? ' selected' : '') + '>Lärare</option></select></div></div>' +
    '<div class="form-row"><div><label>E-post</label><input id="person-email" maxlength="60" value="' + esc(p.email) + '" placeholder="namn@skola.se"></div>' +
    '<div><label>Telefonnummer</label><input id="person-tel" maxlength="20" value="' + esc(p.roll) + '" placeholder="070-123 45 67"></div></div>' +
    '<label>Bio</label><textarea id="person-bio" rows="2" maxlength="200" placeholder="Kort om personen...">' + esc(p.bio) + '</textarea>' +
    '<div class="modal-actions"><button type="button" class="btn" data-close="1">Avbryt</button>' +
    '<button type="submit" class="btn primary">' + (isEdit ? 'Spara' : 'Lägg till') + '</button></div></form>');
  m.querySelector('#form-person').addEventListener('submit', (e) => {
    e.preventDefault();
    const prof = {
      name: m.querySelector('#person-name').value.trim(),
      titel: m.querySelector('#person-titel').value.trim(),
      email: m.querySelector('#person-email').value.trim(),
      roll: m.querySelector('#person-tel').value.trim(),
      bio: m.querySelector('#person-bio').value.trim(),
      rol: m.querySelector('#person-rol').value,
      online: Store.isOnline(p.name)
    };
    if (!prof.name) return;
    const orig = m.querySelector('#person-orig');
    if (orig && orig.value && orig.value !== prof.name) {
      Store.deleteProfile(orig.value);
    }
    Store.upsertProfile(prof);
    if (Store.meName() === (orig && orig.value)) Store.setMe(prof.name);
    closeModal();
    toast('Profilen sparades!', 'ok');
  });
}

/* ---------- AI-assistent ---------- */
function aiMsgHtml(m) {
  const isAI = m.who === 'ai';
  const av = isAI ? '<span class="avatar sm ai-avatar">🤖</span>' : avatarHtml(m.text, 'sm');
  return '<div class="ai-row' + (isAI ? ' ai' : ' user') + '">' + av +
    '<div class="ai-bubble">' + (isAI ? m.html : '<div class="ai-user-text">' + m.text + '</div>') + '<time>' + fmtTime(m.at) + '</time></div></div>';
}

function viewAI() {
  const log = AI.welcome();
  const chips = ['Vad händer imorgon?', 'Vilka inlämningar är det?', 'Visa material för matematik', 'Motivationsfrasa!', 'Vad är 144/12?'];
  return '<div class="page-head"><div><h1>🤖 ' + esc(AI.name()) + '</h1>' +
    '<p class="muted">Din egen AI-assistent – den har koll på kalendern, biblioteket, planerna och klasslistan.</p></div>' +
    '<div><button class="btn sm" id="ai-rename">✏️ Byt namn</button>' +
    '<button class="btn sm" id="ai-reset">🗑️ Rensa chatten</button></div></div>' +
    '<div class="chat-card ai-card"><div class="chat-msgs ai-msgs" id="ai-msgs">' +
    (log.map(aiMsgHtml).join('')) +
    '</div>' +
    '<div class="ai-chips">' + chips.map((c) => '<button class="chip" data-ai-chip="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
    '<div class="chat-composer"><input id="ai-input" placeholder="Fråga Klassassistenten om något..." maxlength="300">' +
    '<button class="btn primary" id="ai-send">Skicka</button></div>' +
    '<div class="chat-foot hint">Assistenten är regelbaserad och körs direkt i din webbläsare – inget skickas någonstans.</div></div>';
}

/* ---------- Notiser ---------- */
function viewNotiser() {
  const nots = Store.notifForMe();
  const read = Store.readNotifs();
  return '<div class="page-head"><div><h1>🔔 Notiser</h1>' +
    '<p class="muted">' + nots.length + ' notiser · ' + (Store.unreadNotifCount() || 0) + ' olästa</p></div>' +
    '<div style="display:flex;gap:8px"><button class="btn" id="btn-mark-all">Markera alla som lästa</button>' +
    '<button class="btn danger" id="btn-clear-nots">Rensa alla</button></div></div>' +
    '<div class="notif-list">' +
    (nots.map((n) =>
      '<div class="notif-item' + (read.includes(n.id) ? '' : ' unread') + ' big" data-notif="' + n.id + '">' +
      '<span class="n-ikon">' + n.ikon + '</span>' +
      '<span class="n-text">' + esc(n.text) + '<time>' + relTime(n.at) + '</time></span>' +
      '<button class="icon-btn" data-del-notif="' + n.id + '">✕</button></div>'
    ).join('') || '<div class="empty">Inga notiser ännu. De dyker upp här när saker händer! 🔔</div>') +
    '</div>';
}

/* ---------- Inställningar ---------- */
function viewInstallningar() {
  const theme = lsGet(LS.theme, 'ljus');
  const me = Store.me() || {};
  return '<div class="page-head"><div><h1>⚙️ Inställningar</h1><p class="muted">Tema, profil och data.</p></div></div>' +
    '<div class="set-grid">' +
    '<section class="card"><div class="card-head"><h2>🎨 Tema</h2></div><div class="set-body">' +
    '<div class="theme-row"><label class="theme-opt' + (theme === 'ljus' ? ' active' : '') + '"><input type="radio" name="theme" value="ljus" ' + (theme === 'ljus' ? 'checked' : '') + '><span>☀️ Ljust</span></label>' +
    '<label class="theme-opt' + (theme === 'mork' ? ' active' : '') + '"><input type="radio" name="theme" value="mork" ' + (theme === 'mork' ? 'checked' : '') + '><span>🌙 Mörkt</span></label></div>' +
    '<div class="hint" style="margin-top:10px">Teman sparas lokalt och byts direkt.</div></div></section>' +
    '<section class="card"><div class="card-head"><h2>👤 Ditt profil</h2></div><div class="set-body">' +
    '<div class="set-row"><div><b>' + esc(Store.meName() || '–') + '</b><span class="muted">' + esc(me.titel || '') + ' · ' + esc(me.rol || '–') + '</span></div>' +
    '<button class="btn sm" id="btn-edit-me">✏️ Redigera</button></div>' +
    '<div class="hint" style="margin-top:10px">Profilen används när du postar, kommenterar och skickar meddelanden.</div></div></section>' +
    '<section class="card"><div class="card-head"><h2>💾 Data</h2></div><div class="set-body">' +
    '<p class="muted" style="margin-bottom:12px">All data lagras i din webbläsare (localStorage) och synkroniseras automatiskt mellan öppna flikar. Öppna t.ex. ett fönster i inkognitoläge för att se en "annan elev" – men datan delas via servern så länge den är igång.</p>' +
    '<div class="set-row"><div><b>Exporterar data</b><span class="muted">Hämta all klassens data som en fil</span></div>' +
    '<button class="btn sm" id="btn-export">⬇ Ladda ner</button></div>' +
    '<div class="set-row"><div><b>Rensa allt</b><span class="muted">Ta bort all data och börja om med standardinnehåll</span></div>' +
    '<button class="btn sm danger" id="btn-reset-data">🗑️ Rensa</button></div></div></section>' +
    '</div>';
}

/* ---------- Event-bindning per vy ---------- */
function bindView(v) {
  const main = document.getElementById('main');
  main.onclick = (e) => {
    const t = e.target;
    const hit = (sel) => { const el = t.closest(sel); return (el && main.contains(el)) ? el : null; };
    let el;

    // Start
    if (el = hit('[data-nav]')) { go(el.dataset.nav); return; }

    // Anslagstavla
    if (el = hit('#btn-new-post')) { openPostModal(); return; }
    if (el = hit('[data-anslag-filter]')) {
      Views.anslagFilter = el.dataset.anslagFilter;
      const wrap = main.querySelector('#posts-wrap');
      const all = Store.db.inlagg || [];
      const f = Views.anslagFilter;
      const show = all.filter((p) => f === 'Alla' || (p.ämne || 'Allmän') === f);
      wrap.innerHTML = (show.filter((p) => p.pinned).map(postHtml).join('') + show.filter((p) => !p.pinned).map(postHtml).join('')) || '<div class="empty">Inga inlägg i den kategorin.</div>';
      main.querySelectorAll('[data-anslag-filter]').forEach((c) => c.classList.toggle('active', c.dataset.anslagFilter === f));
      return;
    }
    if (el = hit('[data-like]')) { Store.toggleLike(el.dataset.like); return; }
    if (el = hit('[data-cmt-toggle]')) {
      const box = main.querySelector('[data-cmt-box="' + el.dataset.cmtToggle + '"]');
      if (box) { box.classList.toggle('hidden'); const inp = box.querySelector('input'); if (inp && !box.classList.contains('hidden')) inp.focus(); }
      return;
    }
    if (el = hit('[data-pin]')) { Store.unpinPost(el.dataset.pin); return; }
    if (el = hit('[data-del-post]')) {
      const p = (Store.db.inlagg || []).find((x) => x.id === el.dataset.delPost);
      confirmModal('Vill du ta bort inlägget "' + (p ? p.rubrik : '') + '"?', () => Store.deletePost(el.dataset.delPost));
      return;
    }
    if (el = hit('[data-dl-post]')) {
      const p = (Store.db.inlagg || []).find((x) => x.id === el.dataset.dlPost);
      if (p && p.file) downloadDataUrl(p.file, p.filename || 'bilaga');
      return;
    }

    // Bibliotek
    if (el = hit('#btn-new-mat')) { openMatModal(); return; }
    if (el = hit('[data-mat-filter]')) {
      Views.matFilter = el.dataset.matFilter;
      const wrap = main.querySelector('#mat-wrap');
      const f = Views.matFilter;
      const show = (Store.db.material || []).filter((m) =>
        f === 'Alla' ? true : f === 'Sparade av mig' ? (m.sparade || []).includes(Store.meName()) : m.ämne === f);
      wrap.innerHTML = show.map(materialHtml).join('') || '<div class="empty">Inget material i den vyn.</div>';
      main.querySelectorAll('[data-mat-filter]').forEach((c) => c.classList.toggle('active', c.dataset.matFilter === f));
      return;
    }
    if (el = hit('[data-spara]')) { Store.toggleSpare(el.dataset.spara); return; }
    if (el = hit('[data-del-mat]')) {
      const m = (Store.db.material || []).find((x) => x.id === el.dataset.delMat);
      confirmModal('Ta bort materialet "' + (m ? m.rubrik : '') + '"?', () => Store.deleteMaterial(el.dataset.delMat));
      return;
    }

    // Kalender
    if (el = hit('#btn-new-ev')) { openEventModal(Views.calSelected); return; }
    if (el = hit('#cal-prev')) {
      Views.calMonth--; if (Views.calMonth < 0) { Views.calMonth = 11; Views.calYear--; }
      renderAll(); return;
    }
    if (el = hit('#cal-next')) {
      Views.calMonth++; if (Views.calMonth > 11) { Views.calMonth = 0; Views.calYear++; }
      renderAll(); return;
    }
    if (el = hit('#cal-today')) {
      const n = new Date(); Views.calYear = n.getFullYear(); Views.calMonth = n.getMonth(); Views.calSelected = todayStr();
      renderAll(); return;
    }
    if (el = hit('[data-day]')) { Views.calSelected = el.dataset.day; renderAll(); return; }
    if (el = hit('[data-kal-filter]')) {
      Views.kalFilter = el.dataset.kalFilter;
      const f = Views.kalFilter;
      const side = main.querySelector('.cal-side-body');
      const evs = (Store.db.handelser || []).filter((h) => h.datum === Views.calSelected && (f === 'Alla' || h.kategori === f))
        .sort((a, b) => (a.tid || '').localeCompare(b.tid || ''));
      side.innerHTML = evs.map((h) =>
        '<div class="cal-ev"><span class="k-ikon">' + (EVENT_IKON[h.kategori] || '📅') + '</span>' +
        '<div class="cal-ev-body"><b>' + esc(h.rubrik) + '</b><span>' + (h.tid ? 'kl ' + h.tid + ' · ' : '') + esc(h.kategori || '') + '</span>' +
        (h.beskrivning ? '<div class="cal-ev-desc">' + esc(h.beskrivning) + '</div>' : '') + '</div>' +
        ((Store.meName() === h.forfattare || (Store.me() || {}).rol === 'Lärare') ? '<button class="btn icon-btn" data-del-ev="' + h.id + '">🗑️</button>' : '') + '</div>'
      ).join('') || '<div class="empty">Inga händelser i den kategorin.</div>';
      main.querySelectorAll('[data-kal-filter]').forEach((c) => c.classList.toggle('active', c.dataset.kalFilter === f));
      return;
    }
    if (el = hit('[data-del-ev]')) {
      const h = (Store.db.handelser || []).find((x) => x.id === el.dataset.delEv);
      confirmModal('Ta bort händelsen "' + (h ? h.rubrik : '') + '"?', () => Store.deleteEvent(el.dataset.delEv));
      return;
    }
  };
  main.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t.matches && t.matches('[data-cmt-box] input')) {
      e.preventDefault();
      const box = t.closest('[data-cmt-box]');
      const pid = box ? box.dataset.cmtBox : null;
      const val = t.value.trim();
      if (pid && val) { Store.addComment(pid, val); }
      return;
    }
    if (t.matches && t.matches('[data-task-input]')) {
      e.preventDefault();
      const pid = t.dataset.taskInput;
      const val = t.value.trim();
      if (pid && val) Store.addTask(pid, val);
      return;
    }
  };
}

/* ---------- Bindning: kanaler, filer, planering, klasslista, AI, notiser, inställningar ---------- */
function bindView2(v) {
  const main = document.getElementById('main');
  const prevClick = main.onclick;
  main.onclick = (e) => {
    const t = e.target;
    const hit = (sel) => { const el = t.closest(sel); return (el && main.contains(el)) ? el : null; };
    let el;

    // Kanaler
    if (el = hit('#btn-new-chan')) { openChannelModal(); return; }
    if (el = hit('[data-chan]')) {
      Views.channel = el.dataset.chan;
      Store.setChannelRead(Views.channel);
      renderAll();
      const box = main.querySelector('#chat-msgs');
      if (box) box.scrollTop = box.scrollHeight;
      return;
    }
    if (el = hit('#btn-send')) {
      const inp = main.querySelector('#chat-input');
      if (inp && inp.value.trim()) {
        Store.addMessage(Views.channel, inp.value.trim());
        renderAll();
        const box = main.querySelector('#chat-msgs');
        if (box) box.scrollTop = box.scrollHeight;
      }
      return;
    }
    if (el = hit('#btn-voice')) { toggleVoice(el); return; }
    if (el = hit('[data-play]')) {
      const m = (Store.db.meddelanden || []).find((x) => x.id === el.dataset.play);
      if (m && m.data) { const a = new Audio(m.data); a.play().catch(() => toast('Kunde inte spela upp ljudet.', 'err')); }
      return;
    }

    // Filer
    if (el = hit('#btn-upload')) {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.multiple = true;
      inp.onchange = () => { if (inp.files.length) uploadFiles(inp.files, 'Allmän'); };
      inp.click();
      return;
    }
    if (el = hit('[data-file-filter]')) {
      Views.fileFilter = el.dataset.fileFilter;
      const wrap = main.querySelector('#file-wrap');
      const f = Views.fileFilter;
      const show = (Store.db.filer || []).filter((x) => f === 'Alla' || (x.folder || 'Allmän') === f);
      wrap.innerHTML = show.map(fileCardHtml).join('') || '<div class="empty">Inga filer i den mappen.</div>';
      main.querySelectorAll('[data-file-filter]').forEach((c) => c.classList.toggle('active', c.dataset.fileFilter === f));
      return;
    }
    if (el = hit('[data-dl-file]')) {
      const f = (Store.db.filer || []).find((x) => x.id === el.dataset.dlFile);
      if (f && f.data) downloadDataUrl(f.data, f.name);
      else if (f && f.url) downloadUrl(f.url, f.name);
      return;
    }
    if (el = hit('[data-del-file]')) {
      const f = (Store.db.filer || []).find((x) => x.id === el.dataset.delFile);
      confirmModal('Ta bort filen "' + (f ? f.name : '') + '"?', () => Store.deleteFile(el.dataset.delFile));
      return;
    }

    // Planering
    if (el = hit('#btn-new-plan')) { openPlanModal(); return; }
    if (el = hit('#pomo-btn')) { pomoToggle(); return; }
    if (el = hit('#pomo-reset')) {
      POMO.running = false; clearInterval(POMO.timer);
      POMO.mode = 'arbete'; POMO.total = 25 * 60; POMO.left = POMO.total;
      pomoRender(); return;
    }
    if (el = hit('[data-del-plan]')) {
      const p = (Store.db.planer || []).find((x) => x.id === el.dataset.delPlan);
      confirmModal('Ta bort planen "' + (p ? p.rubrik : '') + '"?', () => Store.deletePlan(el.dataset.delPlan));
      return;
    }
    if (el = hit('[data-task]')) {
      const parts = el.dataset.task.split(':');
      Store.toggleTask(parts[0], parts[1]);
      return;
    }
    if (el = hit('[data-del-task]')) {
      const parts = el.dataset.delTask.split(':');
      Store.deleteTask(parts[0], parts[1]);
      return;
    }
    if (el = hit('[data-task-add]')) {
      const pid = el.dataset.taskAdd;
      const inp = main.querySelector('[data-task-input="' + pid + '"]');
      if (inp && inp.value.trim()) Store.addTask(pid, inp.value.trim());
      return;
    }

    // Klasslista
    if (el = hit('#btn-new-person')) { openPersonModal(null); return; }
    if (el = hit('[data-msg-person]')) {
      go('kanaler');
      toast('Skriv till ' + el.dataset.msgPerson + ' i kanalen Hjälp & stöd! 💬', 'ok');
      return;
    }
    if (el = hit('[data-del-person]')) {
      confirmModal('Ta bort "' + el.dataset.delPerson + '" från klasslistan?', () => {
        Store.deleteProfile(el.dataset.delPerson);
        if (Store.meName() === el.dataset.delPerson) { const first = (Store.db.profiles[0] || {}).name || 'Elev 1'; Store.setMe(first); }
      });
      return;
    }

    // AI
    if (el = hit('#ai-send')) { sendAI(); return; }
    if (el = hit('[data-ai-chip]')) { sendAI(el.dataset.aiChip); return; }
    if (el = hit('#ai-rename')) {
      const n = prompt('Vad ska vi kalla assistenten?', AI.name());
      if (n && n.trim()) { AI.setName(n.trim()); renderAll(); }
      return;
    }
    if (el = hit('#ai-reset')) { AI.resetLog(); renderAll(); return; }

    // Notiser
    if (el = hit('#btn-mark-all')) { Store.markAllNotifsRead(); return; }
    if (el = hit('#btn-clear-nots')) { Store.clearNotifs(); return; }
    if (el = hit('[data-notif]')) { Store.markNotifRead(el.dataset.notif); return; }
    if (el = hit('[data-del-notif]')) { Store.removeNotif(el.dataset.delNotif); return; }

    // Inställningar
    if (el = hit('#btn-edit-me')) { openPersonModal(Store.me()); return; }
    if (el = hit('#btn-export')) {
      const blob = new Blob([JSON.stringify(Store.db, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'klassocial-data.json';
      a.click();
      return;
    }
    if (el = hit('#btn-reset-data')) {
      confirmModal('Vill du ta bort ALL data och börja om? Detta kan inte ångras.', () => {
        Store.resetAll();
        toast('All data har rensats.', 'ok');
      });
      return;
    }
    if (prevClick) prevClick(e);
  };
  const prevKey = main.onkeydown;
  main.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t.matches && t.matches('#chat-input')) {
      e.preventDefault();
      if (t.value.trim()) Store.addMessage(Views.channel, t.value.trim());
      renderAll();
      const box = main.querySelector('#chat-msgs');
      if (box) box.scrollTop = box.scrollHeight;
      return;
    }
    if (t.matches && t.matches('#ai-input')) { e.preventDefault(); sendAI(t.value.trim()); return; }
    if (prevKey) prevKey(e);
  };
}

function sendAI(text) {
  const inp = document.getElementById('ai-input');
  const val = (text !== undefined ? text : (inp ? inp.value.trim() : '')) || '';
  if (!val) return;
  if (inp) inp.value = '';
  AI.ask(val);
}

/* ---------- Global bindning + start ---------- */
function bindGlobal() {
  // Delegering på #nav-items: knapparna skapas om vid varje render,
  // så de får egna listeners som dör. Kärnan finns alltid kvar.
  document.getElementById('nav-items').addEventListener('click', (e) => {
    const el = e.target.closest('[data-nav]');
    if (el) go(el.dataset.nav);
  });
  const search = document.getElementById('search-input');
  search.addEventListener('input', () => doSearch(search.value));
  document.getElementById('search-results').addEventListener('click', (e) => {
    const el = e.target.closest('[data-view]');
    if (el) {
      go(el.dataset.view);
      search.value = '';
      doSearch('');
    }
  });
  document.getElementById('bell-btn').addEventListener('click', (e) => { e.stopPropagation(); toggleBellPanel(); });
  document.getElementById('top-profile').addEventListener('click', openProfileModal);
  document.getElementById('sidebar-user').addEventListener('click', openProfileModal);
  document.getElementById('menu-btn').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  document.addEventListener('click', (e) => {
    const panel = document.getElementById('bell-panel');
    if (panel.classList.contains('open') && !e.target.closest('#bell-panel') && !e.target.closest('#bell-btn')) panel.classList.remove('open');
    const sr = document.getElementById('search-results');
    if (sr.classList.contains('open') && !e.target.closest('#search-box')) sr.classList.remove('open');
    const sb = document.getElementById('sidebar');
    if (sb.classList.contains('open') && !e.target.closest('#sidebar') && !e.target.closest('#menu-btn')) sb.classList.remove('open');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === '/' && !e.target.matches('input,textarea')) { e.preventDefault(); search.focus(); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.name === 'theme') {
      lsSet(LS.theme, e.target.value);
      document.documentElement.dataset.theme = e.target.value;
      renderAll();
    }
  });
}

function init() {
  document.documentElement.dataset.theme = lsGet(LS.theme, 'ljus');
  if (!lsGet(LS.me, null)) {
    const first = (Store.db.profiles.find((p) => p.rol !== 'Lärare') || Store.db.profiles[0] || {}).name;
    if (first) Store.setMe(first);
  }
  bindGlobal();
  const h = location.hash.replace('#', '');
  go(NAV.some((n) => n.id === h) ? h : 'start');
  toast('Välkommen till KlassSocial! 🎒', 'ok');
}