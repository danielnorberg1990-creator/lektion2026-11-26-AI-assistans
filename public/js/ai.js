'use strict';
/*
 * KlassSocial – ai.js
 * "Klassassistenten": en regelbaserad AI-assistent på svenska som förstår
 * klassens data (händelser, material, planer, personer) och hjälper med
 * vardagsfrågor. Svaras i HTML (säkra taggar) och visas i chattvyn.
 */

const AI = {
  name() { return lsGet(LS.asstName, 'Klassassistenten'); },
  setName(n) { lsSet(LS.asstName, n || 'Klassassistenten'); },

  logKey() { return LS.asstLog + '_' + (Store.meName() || 'okänd'); },
  loadLog() { return lsGet(this.logKey(), []); },
  saveLog(log) { lsSet(this.logKey(), log.slice(-60)); },

  /* ---------- Data-hjälpare ---------- */
  eventsFor(dateStr) {
    return (Store.db.handelser || [])
      .filter((h) => h.datum === dateStr)
      .sort((a, b) => (a.tid || '').localeCompare(b.tid || ''));
  },
  eventHtml(h) {
    return '<li><b>' + esc(h.rubrik) + '</b>' +
      (h.tid ? ' kl ' + esc(h.tid) : '') +
      ' · ' + esc(h.kategori || 'Annat') +
      (h.beskrivning ? '<br><small style="color:var(--muted)">' + esc(h.beskrivning) + '</small>' : '') +
      '</li>';
  },
  listEvents(events) {
    if (!events.length) return '<p>Inga händelser hittades. 🤷</p>';
    return '<ul class="ai-list">' + events.map(this.eventHtml).join('') + '</ul>';
  },
  datePlus(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  },
  weekEvents() {
    const out = [];
    for (let i = 0; i < 7; i++) out.push(...this.eventsFor(this.datePlus(i)));
    return out;
  },

  /* ---------- Svarsmotor ---------- */
  respond(raw) {
    const q = String(raw || '').toLowerCase().trim();
    if (!q) return '<p>Vad undrar du? Fråga t.ex. <i>"Vad händer imorgon?"</i> eller <i>"Hjälp!"</i></p>';

    if (/^(hej|hei|hallå|hej hej|god morgon|god kväll|hej då|titi)[!. ]*$/.test(q)) {
      const tim = new Date().getHours();
      const g = tim < 10 ? 'God morgon' : (tim < 18 ? 'Hej' : 'God kväll');
      return '<p>' + g + ', ' + esc(Store.meName() || 'kompis') + '! 👋<br>Jag är ' + esc(this.name()) + ', din klasskompis. Fråga mig om <b>imorgon</b>, <b>inlämningar</b>, <b>material</b>, <b>planering</b> eller <b>klassen</b>!</p>';
    }
    if (/^(tack|tack så mycket|super|bra|snyggt)[!. ]*$/.test(q)) {
      return '<p>De vill gärna! 😊 Kom igen om något.</p>';
    }

    if (/(^|\b)(hjälp|help|kan du|vad kan du|instruktioner)(\b|$)/.test(q)) {
      return '<p>Detta kan jag hjälpa dig med: 🎓</p>' +
        '<ul class="ai-list">' +
        '<li><b>"Vad händer idag / imorgon / denna vecka?"</b> – kollar kalendern</li>' +
        '<li><b>"Vilka inlämningar är det?"</b> – påminner om deadlines</li>' +
        '<li><b>"Vilka prov kommer?"</b> – kommande prov</li>' +
        '<li><b>"Visa material för matematik"</b> – letar i biblioteket</li>' +
        '<li><b>"Vem är [namn]?"</b> – klasslistan</li>' +
        '<li><b>"Vilka planer finns?"</b> – gemensam planering</li>' +
        '<li><b>Räkneuppgifter</b> – t.ex. "vad är 12*8+5?"</li>' +
        '<li><b>"Motivationsfrasa!"</b> – lite energi ☕</li>' +
        '</ul>';
    }

    if (/imorgon/.test(q)) {
      const d = this.datePlus(1);
      return '<p>Här är det som händer <b>imorgon</b>, ' + fmtDay(d) + ':</p>' + this.listEvents(this.eventsFor(d));
    }
    if (/idag|denna dag/.test(q)) {
      return '<p>På schemat <b>idag</b> (' + fmtDay(todayStr()) + '):</p>' + this.listEvents(this.eventsFor(todayStr()));
    }
    if (/denna vecka|veckan|kommande veckan/.test(q)) {
      return '<p>Här är det som händer <b>de kommande 7 dagarna</b>:</p>' + this.listEvents(this.weekEvents());
    }
    if (/schemat|kalender|hur ser veckan ut/.test(q)) {
      return '<p>Här är de kommande händelserna (närmast 7 dagar):</p>' + this.listEvents(this.weekEvents()) +
        '<p style="margin-top:8px">Vill du se allt? Gå till <b>📅 Gemensam kalender</b>!</p>';
    }

    if (/inlämning|inlämna|deadline|leverans|leverera/.test(q)) {
      const ev = (Store.db.handelser || []).filter((h) => h.kategori === 'Inlämning' && h.datum >= todayStr());
      if (!ev.length) return '<p>Bara lugnt – jag hittar <b>inga kommande inlämningar</b> i kalendern. 🎉 Kolla med läraren om du är osäker.</p>';
      ev.sort((a, b) => a.datum.localeCompare(b.datum));
      return '<p>Kommande <b>inlämningar</b> – håll koll: ⏰</p>' + this.listEvents(ev);
    }
    if (/prov|tentamen/.test(q)) {
      const ev = (Store.db.handelser || []).filter((h) => h.kategori === 'Prov' && h.datum >= todayStr());
      if (!ev.length) return '<p>Inget prov i sikte enligt kalendern. Lycka till ändå! 🍀</p>';
      ev.sort((a, b) => a.datum.localeCompare(b.datum));
      return '<p>Kommande <b>prov</b>:</p>' + this.listEvents(ev) +
        '<p style="margin-top:8px">Tip: ställ en <b>🍅 Pomodoro</b> i Planering och plugga i pass!</p>';
    }

    if (/material|läromedel|video om/.test(q)) {
      const match = SUBJECTS.filter((s) => q.includes(s.toLowerCase()));
      const list = (Store.db.material || []).filter((m) => !match.length || match.includes(m.ämne));
      if (!list.length) {
        return '<p>Inget material hittades' + (match.length ? ' för <b>' + esc(match[0]) + '</b>' : '') + '.<br>Tip: klicka <b>"+ Lägg till material"</b> i Biblioteket så kan du och klassen dela tips! 📚</p>';
      }
      return '<p>Hittade ' + list.length + ' material' + (match.length ? ' för <b>' + esc(match[0]) + '</b>' : '') + ':</p>' +
        '<ul class="ai-list">' + list.slice(0, 6).map((m) =>
          '<li><b>' + esc(m.rubrik) + '</b> · ' + (MAT_TYP_IKON[m.typ] || '📎') + ' ' + esc(m.typ || 'Annat') + (m.url ? '<br><small><a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + esc(m.url) + '</a></small>' : '') + '</li>'
        ).join('') + '</ul>' +
        '<p style="margin-top:8px">Allt finns i <b>📚 Materialbiblioteket</b>.</p>';
    }

    // Personer
    if (/vem är/.test(q)) {
      const namn = q.replace(/vem är|vem vet du om|som heter|gäller|\?/g, '').trim();
      const p = (Store.db.profiles || []).find((x) => x.name.toLowerCase().startsWith(namn.slice(0, 4)));
      if (p) {
        return '<p><b>' + esc(p.name) + '</b> är ' + (p.titel || 'kompis i klassen') + '.<br>' +
          (p.bio ? '<br>' + esc(p.bio) + '<br>' : '') +
          '<small style="color:var(--muted)">' + esc(p.email) + ' · ' + esc(p.roll) + (p.online ? ' · <b style="color:var(--ok)">online</b>' : '') + '</small></p>';
      }
      return '<p>Jag hittar ingen som heter likadant. Kolla <b>👥 Klasslistan</b> – där finns alla!</p>';
    }
    if (/kontakta|mail|mejl|e-post|telefon/.test(q) && /vem|någon|lärare/.test(q)) {
      const lärare = (Store.db.profiles || []).filter((p) => p.rol === 'Lärare');
      return '<p>Här är de som kan hjälpa dig:</p>' +
        '<ul class="ai-list">' + lärare.map((p) => '<li><b>' + esc(p.name) + '</b> – ' + esc(p.titel || 'Lärare') + ' · ' + esc(p.email) + '</li>').join('') + '</ul>';
    }

    // Planering
    if (/planer|planering|uppgift|uppgifter|att göra|todo/.test(q)) {
      const planer = Store.db.planer || [];
      if (!planer.length) return '<p>Inga gemensamma planer just nu. Skapa en i <b>🗓️ Planering</b> så kan hela klassen dela på uppgifterna!</p>';
      return '<p>Det finns ' + planer.length + ' plan' + (planer.length > 1 ? 'er' : '') + ':</p>' +
        '<ul class="ai-list">' + planer.slice(0, 5).map((p) => {
          const tasks = p.tasks || [];
          const done = tasks.filter((t) => t.done).length;
          return '<li><b>' + esc(p.rubrik) + '</b><br><small>' + done + '/' + tasks.length + ' uppgifter klara · deadline ' + fmtDay(p.deadline) + '</small></li>';
        }).join('') + '</ul>';
    }

    // Räkning
    if (/(^|\s)(\d[\d\s.,]*[\+\-*/^%×÷]\s*[\d\s.,\+\-*/^%×÷().]*\d)/.test(q) || /^vad är \d/.test(q)) {
      const m = q.match(/([\d\s.,+\-*/^%×÷()]+(?:\s*=\s*)?\d[\d\s.,+\-*/^%×÷()]*\d)/);
      const expr = (m ? m[1] : q)
        .replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').replace(/=/g, '').replace(/\s+/g, '');
      if (/^[\d+\-*/^%().]+$/.test(expr) && /\d/.test(expr)) {
        try {
          const val = Function('"use strict";return (' + expr.replace(/\^/g, '**') + ')')();
          if (isFinite(val)) return '<p>' + esc(expr) + ' = <b>' + (Math.round(val * 10000) / 10000) + '</b> 🧮</p>';
        } catch (e) { /* falla igenom */ }
      }
      return '<p>Jag förstår räkning men inte riktigt den här: t.ex. <i>"vad är 12*8+5?"</i></p>';
    }

    // Motivation / ro
    if (/motivations|motivera|trött|svårt|stress|orolig|tråkigt/.test(q)) {
      const f = [
        'Kom ihåg: varje steg räknas. Du är inte ensam om det här – vi är en klass! 💪',
        'Ta en kort paus, drick vatten och återkom. Fokus kommer tillbaka. ☕',
        'Börja med 10 minuter. Oftast fortsätter man av sig själv. 🚀',
        'Be om hjälp – det är precis vad klassen finns för. Du är inte ensam. 🤝',
        'Stora mål är bara små steg lagda ovanpå varandra. Du klarar av det! ⭐'
      ];
      return '<p>' + f[Math.floor(Math.random() * f.length)] + '</p>';
    }
    if (/vädret|väder/.test(q)) {
      return '<p>Jag håller mig inomhus, men kika ut genom fönstret – det är det mest pålitliga vädret som finns! 🌦️</p>';
    }

    // Fallback
    const tips = [
      'Fråga mig om <b>imorgon</b> eller <b>inlämningar</b>',
      'Be mig visa <b>material</b> för ett ämne',
      'Fråga <b>"vem är …?"</b> om någon i klassen',
      'Be mig räkna: <i>"vad är 144/12?"</i>'
    ];
    return '<p>Hm, jag är inte helt säker på den där. 🤔<br>Men jag kan t.ex. hjälpa dig att ' +
      tips[Math.floor(Math.random() * tips.length)] + '.</p>';
  }
};

/* ---------- Chatt-drivare (används av AI-vyn) ---------- */
AI.ask = function (text) {
  const log = this.loadLog();
  log.push({ who: 'user', text: esc(text), at: nowISO() });
  this.saveLog(log);
  const reply = this.respond(text);
  const delay = 550 + Math.min(900, reply.length * 2);
  setTimeout(() => {
    const l = this.loadLog();
    l.push({ who: 'ai', html: reply, at: nowISO() });
    this.saveLog(l);
    if (typeof renderAll === 'function') renderAll();
  }, delay);
  return new Promise((resolve) => setTimeout(resolve, delay));
};
AI.resetLog = function () {
  lsSet(this.logKey(), []);
};
AI.welcome = function () {
  const log = this.loadLog();
  if (log.length) return log;
  const first = {
    who: 'ai',
    html: '<p>Hej ' + esc(Store.meName() || 'kompis') + '! 👋 Jag är <b>' + esc(this.name()) + '</b>, klassens egna AI-assistent.</p>' +
      '<p>Jag har koll på kalendern, biblioteket, planeringen och klasslistan. Fråga mig fritt – eller testa en av knapparna nedan!</p>',
    at: nowISO()
  };
  const l = [first];
  this.saveLog(l);
  return l;
};