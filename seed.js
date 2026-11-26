'use strict';
/*
 * KlassSocial – demodata (seed)
 * Används både av servern (node) och av webbläsaren (offline-fallback).
 */
function makeSeed() {
  const now = new Date();
  const minsAgo = (n) => new Date(Date.now() - n * 60000).toISOString();
  const day = (offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  const b64 = (s) => {
    try {
      if (typeof btoa === 'function') return btoa(unescape(encodeURIComponent(s)));
    } catch (e) { /* fall through */ }
    if (typeof Buffer !== 'undefined') return Buffer.from(s, 'utf8').toString('base64');
    return btoa(unescape(encodeURIComponent(s)));
  };
  const txtFile = (text) => 'data:text/plain;charset=utf-8;base64,' + b64(text);

  return {
    rev: 1,
    klass: { namn: 'A2026', skola: 'Gymnasiet', termin: 'VT 2026/27' },
    meta: { notifiedEvents: [] },

    profiles: [
      { name: 'Erik Lindström', rol: 'Elev', titel: 'Klassrepresentant', farg: '#4f46e5', bio: 'Gillar matte och fotboll. Representerar klassen mot rektorn.', email: 'erik.lindstrom@klass.se', roll: '070-123 45 67', online: true },
      { name: 'Sara Johansson', rol: 'Elev', titel: 'Aktivitetansvarig', farg: '#e11d48', bio: 'Arrangerar klassens fester och aktiviteter.', email: 'sara.johansson@klass.se', roll: '070-234 56 78', online: true },
      { name: 'Mattias Berg', rol: 'Elev', titel: 'Mattekoll', farg: '#059669', bio: 'Kallas Matte. Hjälper gärna till med matteuppgifter.', email: 'matte.berg@klass.se', roll: '070-345 67 89', online: false },
      { name: 'Amina Khan', rol: 'Elev', titel: 'NO-entusiast', farg: '#d97706', bio: 'Intresserad av kemi och fysik, labb är min grej.', email: 'amina.khan@klass.se', roll: '070-456 78 90', online: true },
      { name: 'Johan Nilsson', rol: 'Elev', titel: '', farg: '#0891b2', bio: 'Läser historia och spelar gitarr på fritiden.', email: 'johan.nilsson@klass.se', roll: '070-567 89 01', online: false },
      { name: 'Linnea Andersson', rol: 'Elev', titel: 'Engelskareferens', farg: '#7c3aed', bio: 'Bytade ett år utomlands, hjälper gärna till med engelska.', email: 'linnea.andersson@klass.se', roll: '070-678 90 12', online: true },
      { name: 'Oskar Svensson', rol: 'Elev', titel: 'Tekniknörd', farg: '#db2777', bio: 'Bygger datamaskiner och gillar att koda.', email: 'oskar.svensson@klass.se', roll: '070-789 01 23', online: true },
      { name: 'Freja Holm', rol: 'Elev', titel: '', farg: '#4d7c0f', bio: 'Konst och musik är min grej. Håller koll på klassfestens musik.', email: 'freja.holm@klass.se', roll: '070-890 12 34', online: false },
      { name: 'Malin Söderberg', rol: 'Lärare', titel: 'Huvudlärare', farg: '#334155', bio: 'Huvudlärare för A2026. Ring eller skriva vid frågor!', email: 'malin.soderberg@skolan.se', roll: '070-901 23 45', online: true }
    ],

    kanaler: [
      { id: 'klass', name: 'klass', icon: '💬', desc: 'Allmän diskussion för hela klassen' },
      { id: 'matematik', name: 'matematik', icon: '➗', desc: 'Mattefrågor, grupper och koll på inlämningar' },
      { id: 'engelska', name: 'engelska', icon: '🇬🇧', desc: 'Engelska presentationer och övning' },
      { id: 'no', name: 'no', icon: '🧪', desc: 'Fysik, kemi och biologi' },
      { id: 'hjalp', name: 'hjalp', icon: '🆘', desc: 'Behöver du hjälp? Be här – någon svarar!' },
      { id: 'ro', name: 'ro', icon: '🎉', desc: 'Slö, memes och roliga grejer' }
    ],

    meddelanden: [
      { id: 'm1', kanal: 'klass', forfattare: 'Malin Söderberg', text: 'Hej alla! Välkomna till klassens nya gemensamma yta. Här kan ni skriva, dela filer, höra röster och be om hjälp. 🎓', at: minsAgo(3000), typ: 'text' },
      { id: 'm2', kanal: 'klass', forfattare: 'Sara Johansson', text: 'Tack Malin! Jag har startat planeringen av klassfesten – kolla in fliken Planering.', at: minsAgo(2900), typ: 'text' },
      { id: 'm3', kanal: 'klass', forfattare: 'Erik Lindström', text: 'Kom ihåg: matteuppgift 5 lämnas in imorgon kl 15.00 senast!', at: minsAgo(2800), typ: 'text' },
      { id: 'm4', kanal: 'klass', forfattare: 'Oskar Svensson', text: 'Jag la upp inskannade anteckningar i Filer, hämta dem innan ni glömmer.', at: minsAgo(1900), typ: 'text' },
      { id: 'm5', kanal: 'matematik', forfattare: 'Amina Khan', text: 'Går det att förklara hur man löser 2x + 5 = 13 igen?', at: minsAgo(400), typ: 'text' },
      { id: 'm6', kanal: 'matematik', forfattare: 'Mattias Berg', text: 'Jag drar 5 från båda sidor och delar sen med 2. x = 4. 🎯', at: minsAgo(390), typ: 'text' },
      { id: 'm7', kanal: 'matematik', forfattare: 'Amina Khan', text: 'Tack Matte! 💪', at: minsAgo(380), typ: 'text' },
      { id: 'm8', kanal: 'hjalp', forfattare: 'Johan Nilsson', text: 'Någon som har en laddare till projektorn? Den ligger kvar i sal 3.', at: minsAgo(700), typ: 'text' },
      { id: 'm9', kanal: 'engelska', forfattare: 'Linnea Andersson', text: 'Vi byter par för presentationerna. Grupperna ligger i kalendern.', at: minsAgo(500), typ: 'text' },
      { id: 'm10', kanal: 'ro', forfattare: 'Freja Holm', text: 'Någon som vill hänga i fikarummet efter skolan? 🎨', at: minsAgo(150), typ: 'text' }
    ],

    inlagg: [
      {
        id: 'p1', rubrik: 'Kom ihåg: Uppgift 5 i matte lämnas in',
        text: 'Inlämning av uppgift 5 sker senast i torsdag kl 15.00. Lämna in via klassens gemensamma mapp. Har du fastnat? Ring Matte i kanalen #matematik eller be om hjälp i #hjalp.',
        ämne: 'Matematik', forfattare: 'Malin Söderberg', at: minsAgo(2880), pinned: true,
        likes: ['Erik Lindström', 'Sara Johansson', 'Amina Khan'],
        comments: [
          { id: 'c1', who: 'Erik Lindström', text: 'Tack för påminnelsen!', at: minsAgo(2800) },
          { id: 'c2', who: 'Oskar Svensson', text: 'Jag har redan lämnat in min. ✅', at: minsAgo(1200) }
        ]
      },
      {
        id: 'p2', rubrik: 'Klassfest i december – planeringen är igång!',
        text: 'Vi planerar en klassfest i december! Se fliken Planering för vad som behöver göras. Alla får en uppgift så vi kan fira tillsammans.',
        ämne: 'Klass', forfattare: 'Sara Johansson', at: minsAgo(4000), pinned: true,
        likes: ['Erik Lindström', 'Amina Khan', 'Johan Nilsson', 'Linnea Andersson', 'Oskar Svensson', 'Freja Holm', 'Malin Söderberg'],
        comments: [{ id: 'c3', who: 'Freja Holm', text: 'Jag tar musik och spel! 🎵', at: minsAgo(3500) }]
      },
      {
        id: 'p3', rubrik: 'Bokrekommendation till svenska',
        text: 'Läste "Fröken Petterson" som rekommenderas för läsåret. Kan verkligen rekommendera den – fin och rolig. Finns gratis som e-bok via Litteraturbanken (se Bibliotek).',
        ämne: 'Svenska', forfattare: 'Johan Nilsson', at: minsAgo(1500), pinned: false,
        likes: ['Linnea Andersson'],
        comments: []
      },
      {
        id: 'p4', rubrik: 'Behöver tips inför NO-labbet',
        text: 'Har ni tips på hur vi gör experimentet med den kemiska reaktionen? Vi ska vara i labb om ett par dagar och jag vill vara förberedd.',
        ämne: 'NO', forfattare: 'Amina Khan', at: minsAgo(600), pinned: false,
        likes: ['Mattias Berg'],
        comments: [{ id: 'c4', who: 'Malin Söderberg', text: 'Kom förbi på lektion 2, så går vi igenom det tillsammans.', at: minsAgo(500) }]
      },
      {
        id: 'p5', rubrik: 'Inskannade anteckningar från kapitel 4',
        text: 'Har skannat alla mina anteckningar från mattekapitel 4. De ligger i Filer – hämta gärna en kopia.',
        ämne: 'Matematik', forfattare: 'Oskar Svensson', at: minsAgo(2000), pinned: false,
        likes: ['Erik Lindström', 'Amina Khan', 'Mattias Berg'],
        comments: []
      }
    ],


    material: [
      { id: 'b1', rubrik: 'Khan Academy – Algebra', url: 'https://www.khanacademy.org/math/algebra', typ: 'Video', ämne: 'Matematik', forfattare: 'Malin Söderberg', at: minsAgo(5000), sparade: ['Erik Lindström', 'Amina Khan'], beskrivning: 'Perfekt för att öva på ekvationer och funktioner.' },
      { id: 'b2', rubrik: 'SVT Play – Mattebyrån', url: 'https://www.svtplay.com', typ: 'Video', ämne: 'Matematik', forfattare: 'Mattias Berg', at: minsAgo(4500), sparade: [], beskrivning: 'Kortisar om matte, bra inför prov.' },
      { id: 'b3', rubrik: 'Nationalencyklopedin: Fotosyntesen', url: 'https://ne.se', typ: 'Artikel', ämne: 'Biologi', forfattare: 'Amina Khan', at: minsAgo(4200), sparade: [], beskrivning: 'Bra grundtext inför NO-provet.' },
      { id: 'b4', rubrik: 'Oxford Dictionary', url: 'https://dictionary.oxfordlearners.com', typ: 'Verktyg', ämne: 'Engelska', forfattare: 'Linnea Andersson', at: minsAgo(3800), sparade: ['Sara Johansson'], beskrivning: 'Ordlistor och uttal till engelskan.' },
      { id: 'b5', rubrik: 'Codecademy – JavaScript-grundkurs', url: 'https://www.codecademy.com/learn/learn-javascript', typ: 'Kurs', ämne: 'Informatik', forfattare: 'Oskar Svensson', at: minsAgo(3000), sparade: [], beskrivning: 'Gör kursen om du vill ha bonuspoäng i informatik.' },
      { id: 'b6', rubrik: 'Litteraturbanken.se', url: 'https://litteraturbanken.se', typ: 'E-bok', ämne: 'Svenska', forfattare: 'Johan Nilsson', at: minsAgo(2500), sparade: [], beskrivning: 'Fria e-böcker för svenska läsåret.' },
      { id: 'b7', rubrik: 'Historia i siffror – tidslinjer', url: 'https://historia.se', typ: 'Artikel', ämne: 'Historia', forfattare: 'Johan Nilsson', at: minsAgo(2200), sparade: [], beskrivning: 'Tidslinjer och kartor för att öva inför prov.' }
    ],

    handelser: [
      { id: 'e1', rubrik: 'Matte: inlämning uppgift 5', datum: day(1), tid: '15:00', kategori: 'Inlämning', beskrivning: 'Senast tid att lämna in uppgift 5.', forfattare: 'Malin Söderberg' },
      { id: 'e2', rubrik: 'NO-labb: kemireaktioner', datum: day(2), tid: '10:00', kategori: 'Lektion', beskrivning: 'Labbur i sal 204. Kom med laborationsdräkt och skyddsglasögon.', forfattare: 'Amina Khan' },
      { id: 'e3', rubrik: 'Klassmöte', datum: day(3), tid: '12:15', kategori: 'Möte', beskrivning: 'Kort klassmöte i fikarummet: terminsplanering och val av representanter.', forfattare: 'Erik Lindström' },
      { id: 'e4', rubrik: 'Engelska: muntliga presentationer', datum: day(6), tid: '08:15', kategori: 'Lektion', beskrivning: 'Presentationer i grupper à tre. Grupperna lottas på plats.', forfattare: 'Linnea Andersson' },
      { id: 'e5', rubrik: 'Skrivprov i svenska', datum: day(9), tid: '13:00', kategori: 'Prov', beskrivning: 'Kort skrivprov, kapitel 1–3.', forfattare: 'Malin Söderberg' },
      { id: 'e6', rubrik: 'Klassfest 🎉', datum: day(10), tid: '18:00', kategori: 'Aktivitet', beskrivning: 'Klassfest i gymnasiet! Dresskod: festligt. Se planeringen för detaljer.', forfattare: 'Sara Johansson' },
      { id: 'e7', rubrik: 'Idrott: fotboll i skolgården', datum: day(0), tid: '11:15', kategori: 'Lektion', beskrivning: 'Tänk på skor. Vi utser lag på plats.', forfattare: 'Erik Lindström' }
    ],

    filer: [
      { id: 'f1', name: 'Matte-kapitel-4-anteckningar.txt', typ: 'Dokument', folder: 'Matematik', size: 512, forfattare: 'Oskar Svensson', at: minsAgo(2000), data: txtFile('Anteckningar – Matematik kapitel 4\n=================================\n\n1. Ekvationer\n   - Flytta termer till samma sida\n   - Isolera okändan (x)\n   - Kolla alltid svaret genom att sätta in x\n\n2. Funktioner\n   - Linjär: y = kx + d\n   - Tolkning: lutning k, skärning d\n\n3. Olikheter\n   - Vänder olikhetstecknet vid multiplikation med negativt tal\n\nTips: Öva alltid med minst 5 uppgifter per avsnitt!\n') },
      { id: 'f2', name: 'Klassfest-checklista.txt', typ: 'Dokument', folder: 'Klass', size: 300, forfattare: 'Sara Johansson', at: minsAgo(1500), data: txtFile('Klassfest – checklista\n=====================\n\n[x] Boka lokal (gymnasiet, kl 18-23)\n[ ] Planera menyn (buffé?)\n[ ] Köpa dekorationer\n[ ] Musik & spel (Freja)\n[ ] Snack & dryck (Johan)\n[ ] Inbjudan till klassen (klar!)\n\nBudget: 150 kr per elev\n') },
      { id: 'f3', name: 'Engelska-presentationer-grupper.txt', typ: 'Dokument', folder: 'Engelska', size: 220, forfattare: 'Linnea Andersson', at: minsAgo(500), data: txtFile('Muntliga presentationer – grupper\n==================================\n\nGrupp 1: Erik, Amina, Oskar\nGrupp 2: Sara, Johan, Freja\nGrupp 3: Linnea, Matte, + gästlärare\n\nTid: 5 min per grupp + 2 min frågor.\n') }
    ],


    planer: [
      {
        id: 'plan1', rubrik: 'Klassfest i december', mål: 'Gemensam planering av klassfesten. Alla tar en uppgift!',
        deadline: day(10), forfattare: 'Sara Johansson', at: minsAgo(3800),
        tasks: [
          { id: 't1', text: 'Boka lokal', who: 'Sara Johansson', done: true, at: minsAgo(3700) },
          { id: 't2', text: 'Planera menyn', who: 'Sara Johansson', done: false, at: minsAgo(3600) },
          { id: 't3', text: 'Köpa dekorationer', who: 'Erik Lindström', done: false, at: minsAgo(3500) },
          { id: 't4', text: 'Musik & spel', who: 'Freja Holm', done: false, at: minsAgo(3400) },
          { id: 't5', text: 'Snack & dryck', who: 'Johan Nilsson', done: false, at: minsAgo(3300) },
          { id: 't6', text: 'Inbjudan till klassen', who: 'Erik Lindström', done: true, at: minsAgo(3200) }
        ]
      },
      {
        id: 'plan2', rubrik: 'Matteprov – veckans planering', mål: 'Gemensam studieplan inför matteprovet. Vi hjälps åt!',
        deadline: day(4), forfattare: 'Mattias Berg', at: minsAgo(2400),
        tasks: [
          { id: 't7', text: 'Gå igenom kapitel 4', who: 'Mattias Berg', done: true, at: minsAgo(2300) },
          { id: 't8', text: 'Lös övningsuppgifter 1–10', who: 'Amina Khan', done: false, at: minsAgo(2200) },
          { id: 't9', text: 'Gör en sammanfattning', who: 'Oskar Svensson', done: false, at: minsAgo(2100) },
          { id: 't10', text: 'Frågestund med Malin', who: 'Erik Lindström', done: false, at: minsAgo(2000) }
        ]
      }
    ],

    notiser: [
      { id: 'n1', ikon: '📌', text: 'Malin Söderberg lade upp: "Kom ihåg: Uppgift 5 i matte lämnas in" på anslagstavlan', at: minsAgo(2880), for: 'all' },
      { id: 'n2', ikon: '📎', text: 'Oskar Svensson laddade upp filen "Matte-kapitel-4-anteckningar.txt"', at: minsAgo(2000), for: 'all' },
      { id: 'n3', ikon: '📅', text: 'Matte: inlämning uppgift 5 är imorgon kl 15:00', at: minsAgo(1200), for: 'all' },
      { id: 'n4', ikon: '🤖', text: 'Välkommen till KlassSocial! Skriv "hjälp" i AI-assistenten för att se vad den kan.', at: minsAgo(600), for: 'all' }
    ]
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { makeSeed };
if (typeof window !== 'undefined') window.makeSeed = makeSeed;
