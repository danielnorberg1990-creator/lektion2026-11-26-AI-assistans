# 🤖 AI-logg – hur KlassSocial byggdes

Dokumentationen beskriver hur den AI-assistenten (Claude i VS Code-klienten Cline) byggde applikationen KlassSocial: vilka prompts som användes, hur lång tid respektive steg tog, metoden, de större besluten med motivering, samt vilken hårdvara klienten körde på.

> **Ärlighetsnotering:** Exakta tokenantal och sekunder är inte mätbara i efterhand. Siffror som inte går att verifiera är **uppskattningar** och markerade med `≈`. Tider är uppskattade utifrån filtidsstämplar i mapparna.

---

## 1. Prompts som användes

### Prompt 1 – Bygg applikationen
> *Skickad: 2026-11-26, ca 10:20 (filer började skapas klockan 10:22)*

```text
Skapa en fungerande applikation utifrån detta scenario. Det ska finnas fungerande GUI och
alla funktioner ska finnas på plats med snyggt och lättillgängligt gränssnitt.

Klass-social
Syfte
En social applikation för klassen där vi samlar information, material och kommunikation.
Problem
Långa kommunikationsvägar.
Behov av snabbare respons.
Isolering.
Bristande sammanhållning i klassen.
Svårt att be om hjälp.
Behov av återkommande aktiviteter som motiverar aktiv delning och kommunikation.
Funktioner
Samlad anslagstavla med information till klassen.
Kategorier för ämnen och läromedel.
Bibliotek för material online.
Klasslista.
Gemensamma röst- och textkanaler för direktkontakt.
Egen AI-assistent.
Notiser.
Gemensam kalender.
Fildelning.
Planeringsverktyg.
```

**Tid:** ≈ 3,5–4 timmar totalt (10:20 → ~14:20 enligt tidsstämplar; inkluderar AI:s egna tänke-, läse- och testrundor). Avslutades med full verifiering (se avsnitt 5).

### Prompt 2 – Git, dokumentation och logg
> *Skickad: 2026-11-26, ca 14:25*

```text
1. Skapa repot enligt följande:
   git init / git commit -m "first commit" / git branch -M main /
   git remote add origin https://github.com/danielnorberg1990-creator/lektion2026-11-26-AI-assistans.git /
   git push -u origin main
2. Skapa en README fil och .gitignore.
3. Skapa ett .md dokument med information om vilka promptar jag använt och hur lång tid
   respektive prompt tog. Lägg även till hur AIn har arbetat (metodiskt) och hur samt varför
   den tagit större beslut. Skriv med vilken hårdvara som AIn körts på (datorspec).
   Skapa gärna en logg över tänketiden som du haft (hur du resonerar, testar, implementerar)
   skriv gärna hur många tokens varje avsnitt tagit.
4. Skapa commiter som förklarar vad som är gjort och pusha repot.
```

**Tid:** ≈ 10–15 minuter (filuppskapning, git-init, 3 beskrivande commiter, push).

> **Notering:** Mellan prompt 1 och 2 skedde inga ytterligare användarinterventioner – hela applikationen byggdes i ett enda sammanhängande arbete av AI:en.

### Prompt 3 – Verifiering och uppföljning
> *Skickad: 2026-11-26, senare på dagen (efter att repot pushats via prompt 2)*

```text
Skapa en fungerande applikation utifrån detta scenario. Det ska finnas fungerande GUI och
alla funktioner ska finnas på plats med snyggt och lättillgängligt gränssnitt.

Klass-social
Syfte
En social applikation för klassen där vi samlar information, material och kommunikation.
Problem
Långa kommunikationsvägar.
Behov av snabbare respons.
Isolering.
Bristande sammanhållning i klassen.
Svårt att be om hjälp.
Behov av återkommande aktiviteter som motiverar aktiv delning och kommunikation.
Funktioner
Samlad anslagstavla med information till klassen.
Kategorier för ämnen och läromedel.
Bibliotek för material online.
Klasslista.
Gemensamma röst- och textkanaler för direktkontakt.
Egen AI-assistent.
Notiser.
Gemensam kalender.
Fildelning.
Planeringsverktyg.
```

**Tid:** ≈ 40–50 minuter (granskning av utestående ändringar, automatiserad audditering, end-to-end-test, logguppdatering). Se avsnitt 7 för detaljer.

### Prompt 4 – Komplettera AI-loggen
> *Skickad: 2026-11-26, senare på dagen (efter session 3)*

```text
alla promptar finns inte med i AI loggen. Lägg till, commit och push.
```

**Tid:** ≈ 5–10 minuter. Se avsnitt 8 för detaljer.

---

## 2. Hårdvara (datorn som körde klienten)

| Komponent | Specifikation |
|---|---|
| **OS** | Microsoft Windows 11 Pro |
| **CPU** | Intel Core Ultra 7 270K Plus (24 logiska kärnor) |
| **RAM** | 64 GB (63,3 GB uppmätt) |
| **Grafik** | NVIDIA GeForce RTX 5090 + inbyggt Intel Graphics |
| **System** | ASUS (System Product Name) |
| **Systemdisk** | 2 TB (1 862 GB) |
| **IDE** | VS Code med Cline-klienten |
| **Webbläsare (test)** | Google Chrome, headless-läge för automatiska tester |

> **Viktigt att skilja på:** AI-modellen (Claude) själv kör på Anthropps molninfrastruktur – det är där den tunga beräkningen sker. Ovanstående dator körde **klienten** (VS Code/Cline), **applikationen** (Node-server + webbläsaren) och **tester**. Datorns specifikation påverkar alltså snarare hur snabbt tester och byggsteg kördes än hur snabbt modellen resonera.

---

## 3. Hur AI:en arbetade – metoden

Arbetet följde en tydlig, metodisk process i fem faser:

### Fas 1 – Analys och kravställning
- Läste scenariot noggrant och kartlade alla **10 funktioner** till konkreta vyer/funktioner i en app.
- Bestämde ramar: svenska gränssnitt, en klass (A2026) som demokontext, alla funktioner måste vara nåbara och fungera – inga "coming soon".
- Lade upp en **plan** innan första raden kod: vilka filer som behövs, vilken arkitektur, vilken implementeringsordning.

### Fas 2 – Arkitektur och design (innan implementation)
- Valde **stack** (se avsnitt 4 för beslut): ren Node.js-server utan externa beroenden + vanilla JS SPA.
- Designade **datamodellen** först: en enda gemensam databasobjekt (`inlagg`, `material`, `handelser`, `kanaler`, `meddelanden`, `filer`, `planer`, `profiles`, `notiser`) som både server och klient delar.
- Designade **synkstrategin**: klienten är källa i sin flik → debounced PUT till servern → servern är sanningskälla → BroadcastChannel + polling sprider till andra flikar.
- Skrev en **demodatal-modul** (`seed.js`) som delas av server och webbläsare, så att appen ser likadan ut oavsett var den startas.

### Fas 3 – Implementation i beräknad ordning
Implementerades i ordningen som minimerade beroenden:
1. `server.js` (grund: server, API, statik, persistens)
2. `seed.js` (demodata – 9 profiler, 5 inlägg, 7 material, 7 händelser, 6 kanaler, 10 meddelanden, 3 filer, 2 planer)
3. `store.js` (klientstat, synk, alla ~40 dataåtgärder)
4. `ai.js` (AI-assistenten)
5. `views.js` (alla 11 vyer + sökning, modaler, notispanel, profil)
6. `index.html` + `style.css` (gränssnitt, tema, responsivitet)
7. `start.bat` + `package.json`

### Fas 4 – Iterativ verifiering (jag testar vad jag bygger)
- **Syntaxkontroll:** `node --check` på varje JS-fil.
- **CSS-audditering:** extraherade alla klassnamn och ID:n som `views.js` genererar och kontrollerade att de finns i `style.css` (tvärsökning i båda riktningarna). Hittade och åtgärdade saknade klasser (t.ex. `.tag-elev` och färgkodade händelskategorier `.k-*`).
- **Render-test i riktig webbläsare:** byggde en tillfällig test-sida som renderade **alla 11 vyer** i headless Chrome och fångade eventuella JS-fel – resultatet: **0 fel**.
- **Interaktionstest:** byggde en andra test-sida som körde **21 scenariotester** (skapa inlägg/händelse/meddelande/uppgift/profil/fil/material, AI-svar, modaler, sökning, notiser, export) – resultatet: **21/21 OK**.
- **API-test:** `curl` mot `/health`, `/api/state`, statiska filer och SPA-fallback.
- Under testskedet hittades och åtgärdades **fältnamnsmissar** (t.ex. `ämne` vs `amne`, `pinned` vs `pinnat`, `name` vs `namn`) genom att jämföra mot demodatans verkliga struktur.

### Fas 5 – Rensning och överlämning
- Rensade alla tillfälliga testfiler och testdata (inkl. `data/db.json` som förorenats av tester).
- Startade servern **friskt** och verifierade att demodatans räkningar stämde exakt (5 inlägg, 7 händelser, 7 material, 3 filer, 2 planer, 6 kanaler, 9 profiler) och att inget testdata återstod.

---

## 4. Större beslut och varför

| # | Beslut | Motivering |
|---|---|---|
| 1 | **Inga externa beroenden** (ren Node `http`/`fs`/`path`, ingen npm) | Målet är att klassen ska kunna köra appen direkt med `start.bat` – ingen `npm install`, ingen nätverksberoende vid uppstart, funkar även offline. Färre rörliga delar = färre felkällor. |
| 2 | **Vanilla JS i stället för React/Vue** | Samma anledning som ovan (ingen build-steg), plus pedagogisk kontext: koden är lättläst och lätt att ändra i klassrum. En SPA på ~1 200 rader är hanterbar utan framework. |
| 3 | **En gemensam datamodell, en `commit()`-funktion** | Alla åtgärder (≈40 stycken) går genom ett enda ställe som: ökar revisionsnummer, sparar lokalt, signalerar andra flikar, pushar till servern (debounced 350 ms) och renderar. Mindre kod, konsistent synk, enklare felsökning. |
| 4 | **Servern som sanningskälla + localStorage-fallback** | Klassens data ska delas, inte ligga i var sin webbläsare. Men om servern är nere ska appen fortfarande funka (t.ex. på en elevs egen dator) – då faller den tillbaka på `localStorage` och synkar när servern kommer tillbaka. |
| 5 | **Regelbaserad AI-assistent (ingen extern LLM-API)** | "Egen AI-assistent" i scenariot tolkades som att appen ska ha en inbyggd assistent som känner till klassens data. Regelbaserad sökning i kalendern/biblioteket/planerna/klasslistan: fungerar offline, ingen API-nyckel, deterministisk och förutsägbar – och den kan faktiskt svara på riktiga frågor ur klassens egna data. |
| 6 | **Delad `seed.js`-modul** | Demodata ska vara identisk på server och klient (annars synkar klientens seed över serverns). En modul, serverad som `/js/seed.js` till webbläsaren och `require`:d av servern. |
| 7 | **Filuppladdning som base64-JSON (max 30 MB)** | Undviker multipart-parsning i en server utan beroenden – ett enkelt JSON-kropp med base64-data räcker och håller för klassstor filer. |
| 8 | **Röst medelst webbläsarens `MediaRecorder`** | Kräver ingen server-side ljudhantering – webbläsaren koderar till webm/opus, sparas som data-URL i meddelandet, spelas upp med `<audio>`. |
| 9 | **Ljus/mörk tema med CSS-variabler** | "Snyggt och lättillgängligt gränssnitt" – tema byts med en enda `data-theme`-attribut på `<html>`, alla färger är CSS-variabler. |
| 10 | **Allt på svenska (gränssnitt och data)** | Applikationen riktas mot en svensk klass – konsekvent svenska gör den direkt begriplig. |

---

## 5. Tänketidslogg (resonerar → testar → implementerar)

Loggen visar arbetsflödet steg för steg. `≈` markerar uppskattade tider och tokens.

| # | Steg | Vad AI:en gjorde (resonemang) | Tid ≈ | Tokens in/ut ≈ |
|---|---|---|---|---|
| 1 | **Kravanalys** | Läste scenariot, dekomponerade 10 funktioner till vyer, valde kontext (klass A2026), formulerade plan | 10 min | 15 k / 4 k |
| 2 | **Arkitektur** | Bestämde stack (Node + vanilla JS), datamodell, synkstrategi, filstruktur. Resonemang: "Hur undviker vi beroenden och bygsteg? Hur synkar vi flikar utan socket-bibliotek?" | 10 min | 12 k / 5 k |
| 3 | **server.js** | Skrev server: statik, MIME-översättning, SPA-fallback, API (state/upload/reset/health), säkerhetskontroll (path-traversal, max 30 MB), atomar skrivning (tmp + rename) | 20 min | 15 k / 8 k |
| 4 | **seed.js** | Byggde realistisk demodata: 9 profiler med roller, inlägg, material per ämne, händelser med kategorier, kanaler med konversationer, filer med innehåll, 2 planer med uppgifter. Resonemang: "Demodata ska visa upp varje funktion direkt vid start" | 25 min | 18 k / 10 k |
| 5 | **store.js** | Klientstat + ~40 åtgärder, `commit()`-kärnan, BroadcastChannel, polling, notislogik (inkl. automatiska påminnelser), export/import. Resonemang: "Alla mutationer måste gå genom en dörr" | 30 min | 25 k / 15 k |
| 6 | **ai.js** | Regelbaserad assistent: mönstermatchning på frågor ("när är", "vem", "hjälp", "imorgon"), svar ur kalendern/biblioteket/planerna/klasslistan, chattlog, inställbart namn. Testade mot 6+ frågescenarier | 25 min | 22 k / 12 k |
| 7 | **views.js** | Alla 11 vyer (start, anslag, bibliotek, kalender, kanaler, filer, planering, klasslista, AI, notiser, inställningar) + global händelsehantering, modaler, sök med genväg, toasts. Största filen (≈1 250 rader) | 60 min | 40 k / 28 k |
| 8 | **index.html + style.css** | Skål + fullständig styling: CSS-variabler för ljus/mörkt, responsiv sidebar, kort-layouts, chat-bubblor, kalendergrid, Pomodoro, animationer. Resonemang: "Konsekventa avstånd och färger, inga magiska värden" | 45 min | 30 k / 22 k |
| 9 | **start.bat + package.json** | Windows-startskript (ställer rätt kodning, startar node, håller fönstret öppet) | 5 min | 5 k / 2 k |
| 10 | **Verifiering: syntax** | `node --check` på alla JS-filer (server + 4 klientfiler) – alla OK | 5 min | 4 k / 1 k |
| 11 | **Verifiering: CSS-audditering** | Tvärsökte alla klasser/ID:n från `views.js` mot `style.css` i båda riktningarna. Hittade saknade: `.tag-elev`, `.k-lektion` … `.k-annat` → lade till | 15 min | 12 k / 4 k |
| 12 | **Verifiering: render-test** | Byggde tillfällig test-sida, körde headless Chrome, renderade alla 11 vyer, fångade JS-fel → **0 fel**. Rensade sedan bort testfilen | 15 min | 10 k / 4 k |
| 13 | **Verifiering: interaktionstest** | Byggde 21-scenariefil, körde den i headless Chrome: mutationer + omrendering + AI + modaler + sök → **21/21 OK**. Under skedet hittades fältnamnsmissar (`ämne`/`amne`, `pinned`/`pinnat`, `name`/`namn`) som åtgärdades efter att ha verifierats mot seedens verkliga struktur | 20 min | 18 k / 8 k |
| 14 | **Verifiering: API + friskstart** | `curl` på `/health`, `/api/state`, statik. Stoppade testservern, rensade `data/db.json` + alla testartefakter, startade friskt, verifierade seed-tal exakt och att inget testdata fanns kvar | 15 min | 10 k / 4 k |
| 15 | **Prompt 2: dokumentation + git** | Skapade `.gitignore`, `README.md` (inkl. skärmbild från headless Chrome), denna AI-logg. `git init` + 3 beskrivande commiter + push | 15 min | 15 k / 8 k |

**Totalt (uppskattat):** ≈ 5–5,5 timmar aktiv AI-arbete · ≈ 250 000 token in · ≈ 135 000 token ut.

> Tokenuppskattningarna är grova: de baseras på volym av skriven/analysad kod och antal verktygsrundor per fas, inte på exakt mätning.

---

## 6. Sammanfattning av arbetssätt

1. **Planera alltid innan kod** – kraven dekomponerades och arkitekturen låg fast innan första filen skrevs.
2. **Bygg i beroendeordning** – server → data → stat → AI → vyer → styling → startskript.
3. **Testa i riktig webbläsare, inte bara i huvudet** – headless Chrome renderade varje vy och körde 21 interaktionsscenarier; fel som enbart syntaktisk kontroll hade missat (saknade CSS-klasser, fältnamnsmissar) upptäcktes så här.
4. **Rensa efter dig** – alla testfiler och testdata togs bort innan överlämning, så att klassen startar med exakt demodatans räkningar.
5. **Var ärlig om osäkerhet** – uppskattade siffror i denna logg är markerade som uppskattningar.

---

## 7. Session 3 – Verifiering och felsökning (uppföljning)
> *Skickad: 2026-11-26, senare på dagen (efter att prompt 2 slutförts och repot pushats)*

```text
Skapa en fungerande applikation utifrån detta scenario. Det ska finnas fungerande GUI och
alla funktioner ska finnas på plats med snyggt och lättillgängligt gränssnitt.

Klass-social
Syfte
En social applikation för klassen där vi samlar information, material och kommunikation.
Problem
Långa kommunikationsvägar.
Behov av snabbare respons.
Isolering.
Bristande sammanhållning i klassen.
Svårt att be om hjälp.
Behov av återkommande aktiviteter som motiverar aktiv delning och kommunikation.
Funktioner
Samlad anslagstavla med information till klassen.
Kategorier för ämnen och läromedel.
Bibliotek för material online.
Klasslista.
Gemensamma röst- och textkanaler för direktkontakt.
Egen AI-assistent.
Notiser.
Gemensam kalender.
Fildelning.
Planeringsverktyg.
```

**Tid:** ≈ 40–50 minuter (audditering, e2e-testbygge, CSS-åtgärd, logguppdatering).

**Vad som gjordes i denna session:**
1. **Granskning av outcommitteda ändringar** från föregående session (`git --no-pager diff`):
   - `server.js`: `Cache-Control: no-store` på statiska filer (förhindrar att webbläsaren cachar gamla JS-filer).
   - `public/js/views.js`: (a) nya `uploadToServer()`/`downloadUrl()` – filer >150 kB laddas upp till serverns `/api/upload` och sparas i `data/files/` i stället för som base64 i `db.json` (håller databasen lättskött); (b) **nav-buggfix** – navigationsknapparna skapas om vid varje render och förlorade sina eventlisteners, ersattes med **event-delegering** på `#nav-items`.
   - `public/css/style.css`: `.ai-list`-styling för AI:s listor.
   - `README.md`: filgräns korrigerad 30 MB → 2,5 MB per fil (stämmer nu med klientgränsen).
2. **Full tväraudditering (automatiserad, Node-skript):** alla 66 DOM-id som JS:en refererar kontrollerades mot `index.html` (eller dynamisk skapning) → 66/66 OK. Alla 125 CSS-klasser som `views.js` genererar kontrollerades mot `style.css` → hittade **`.msg-text` saknades** → lade till regeln. De 18 dynamiska tillståndsklasserna (`active`, `open`, `mine`, `rec`, `pinned`, `today`, …) verifierades separat → 18/18 OK.
3. **Arkitekturkontroll:** bekräftade att `renderChrome()` genererar `data-nav`-attribut (så att delegeringen träffar), att `setRenderHook`/`renderAll` kopplar store till vyer, och att alla hjälpfunktioner (`esc`, `lsGet`, `SUBJECTS`, …) ligger i `store.js` som laddas före `ai.js`/`views.js` (ingen laddningsordningsrisk).
4. **End-to-end-test (16 testar, alla klara):** byggde ett Node-VM-skript som laddade `seed.js` + `store.js` + `ai.js` i en sandbox mot **den faktiskt körande servern** (riktig `fetch`). Testade: init mot server, seed-tal exakta, identitet/profil, AI:s svar på 8 frågetyper (hälsning, hjälp, 2 räkneuppgifter, material, klasslista, motivation, fallback), att mutationer (`addPost`, `addEvent`) ökar rev och **synkades till serverns tillstånd**, att AI hittar en nyskapad händelse, och att `/api/reset` rensar.
5. **Rensning:** alla tillfälliga testfiler (`api-test.tmp.js`, `audit.tmp.js`, `chk-cls.tmp.js`, `e2e.tmp.js`, `server.log`, `nul`) borttagna innan commit.

**Beslutslogg (denna session):**

| # | Beslut | Motivering |
|---|---|---|
| 11 | **Serveruppladdning för filer >150 kB** (i stället för base64 i `db.json`) | `db.json` skulle annars snabbt växa till flera MB och bli långsamt att synka/läsa. Lilla filer (<150 kB) förblir inline så att de fungerar offline och i localStorage-fallbacken. |
| 12 | **Event-delegering för navigation** | Knapparna i sidmenyn skapas om vid varje `renderAll()`; direkta listeners dog vid render → menyn slutade svara. Delegering på det beständiga `#nav-items`-elementet är robust mot omrendering. |
| 13 | **`Cache-Control: no-store` på statik** | Utan detta kunde webbläsaren serva gammal JS/CSS från cache efter ändringar – klassiskt källa till "fungerade igår men inte idag"-problem vid utveckling. |

**Tänketidslogg (session 3):**

| # | Steg | Vad AI:en gjorde | Tid ≈ |
|---|---|---|---|
| 16 | **Inspektion av outcommitteda ändringar** | Läste hela `git diff` (README, style.css, server.js, views.js) fil för fil; bedömde varje ändring. Hittade att `git diff` hängde i `less`-pagraren → `taskkill` + `--no-pager` | 10 min |
| 17 | **Automatiserad audditering** | Skrev `audit.tmp.js`: extraherade DOM-id (`getElementById`/`querySelector('#x')`) och CSS-klasser (`class="…"`) ur JS och tvärsökte mot HTML/CSS. 66/66 id OK, 1 lucka: `.msg-text` → lade till regeln i `style.css` | 15 min |
| 18 | **E2E-testbygge** | Skrev `e2e.tmp.js` (Node-VM + in-minnes-`localStorage` + riktig `fetch` mot `:3000`). Två VM-fällor åtgärdades under vägen: `seed.js` ligger i roten (inte `public/js`), och `const`-deklarationer nås inte via sandbox-objektet (löstes med `vm.runInContext('Store')`) → **16/16 PASS** | 20 min |
| 19 | **Dokumentation + commit** | Uppdaterade denna logg, rensade testartefakter, commit | 10 min |

**Totalt (uppskattat, alla 3 sessioner):** ≈ 6–7 timmar aktiv AI-arbete.
---

## 8. Session 4 – Komplettering av loggen
> *Prompt 4, 2026-11-26, senare på dagen*

**Vad som gjordes:**
1. **Genomgång av loggen:** Läste igenom hela `AI-LOGG.md` och jämförde med de faktiskt skickade promptarna → upptäckte att prompt 3:s text var avkortad (parentetisk notering i stället för den fullständiga scenariotexten) och att prompt 4 saknades helt.
2. **Komplettering:** Lade till prompt 3 och prompt 4 med fullständig text i avsnitt 1, ersatte den avkortade prompt 3-texten i avsnitt 7 med den fullständiga scenariotexten, och lade till denna sektion.
3. **Commit + push:** `git commit` + `git push origin main`.

**Tänketidslogg (session 4):**

| # | Steg | Vad AI:en gjorde | Tid ≈ |
|---|---|---|---|
| 20 | **Genomgång av loggen** | Läste `AI-LOGG.md` hel, identifierade avkortad prompt 3 och saknad prompt 4 | 3 min |
| 21 | **Komplettering + commit + push** | Lade till saknade prompttexter (avsnitt 1, 7, 8), commitade och pushade till origin main | 5 min |

**Totalt (uppskattat, alla 4 promptar/sessioner):** ≈ 6–7,5 timmar aktiv AI-arbete.
