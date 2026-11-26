# 🎒 KlassSocial – klassens mötesplats

En social webbapplikation för klassen där ni samlar **information, material och kommunikation** på ett och samma ställe. Applikationen är byggd för att korta kommunikationsvägarna, ge snabbare respons, minska isolering, öka sammanhållningen och göra det lättare att be om hjälp.

![Skärmavbildning av KlassSocial](img/screenshot.png)

## Funktioner

| Funktion | Beskrivning |
|---|---|
| 📌 **Anslagstavla** | Samlad information till klassen – inlägg per ämne, pinnade inlägg, gilla och kommentarer |
| 📚 **Materialbibliotek** | Gemensamt online-bibliotek med kategorier per ämne och typ (video, artikel, verktyg, kurs, e-bok) – länkar, spara och dela |
| 👥 **Klasslista** | Alla i klassen med roll, titel, kontaktuppgifter och online-status |
| 💬 **Kanaler** | Gemensamma text- och röstkanaler för direktkontakt (röst meddelanden spelas in i webbläsaren), olästa-markeringar per kanal |
| 🤖 **AI-assistent** | Klassens egna assistent som känner till kalendern, biblioteket, planeringen och klasslistan – svara, ställ frågor, byt namn på den |
| 🔔 **Notiser** | Automatiska notiser när det händer nytt i klassen (nytt inlägg, fil, händelse…) – med badge och panel |
| 📅 **Gemensam kalender** | Månadskalender med klassens händelser, färgkodade kategorier och dagvy |
| 📎 **Fildelning** | Ladda upp och dela filer (upp till 2,5 MB per fil), grupperade i mappar per ämne, med förhandsvisning och nedladdning |
| 🗓️ **Planeringsverktyg** | Gemensamma projektplaner med uppgifter, ansvariga och frister – alla kan ta sig an uppgifter |
| ⏱️ **Pomodoro** | Gemensam fokustimer (25/5 min) med larm och statistik |

Utöver det finns: **globalt sök** över alla delar av appen (genväg: `/`), **ljus/mörkt tema**, **profilverktyg** där du väljer vem du är, och **export/import** av all data.

## Kom igång

1. Installera **Node.js** (version 18 eller nyare) – [nodejs.org](https://nodejs.org)
2. **Windows:** dubbelklicka på `start.bat`
   **Annat OS:** kör `node server.js` i terminalen
3. Öppna **http://localhost:3000** i webbläsaren
4. Välj vem du är (nere i sidopanelen) – klart!

> Ingen `npm install` behövs. Applikationen använder endast inbyggda Node-moduler och ren vanilla JS i webbläsaren.

> 💡 Data sparas i `data/db.json` på datorn som kör servern, så alla som öppnar appen delar samma klassdata. Stänger du servern och startar den igen finns all data kvar.

## Projekstruktur

```
├── server.js          # Node-server: statiska filer + API, data-persistens
├── seed.js            # Demodata (delad mellan server och webbläsare)
├── package.json       # Projektinformation (inga beroenden)
├── start.bat          # Startskript för Windows
├── README.md
├── AI-LOGG.md         # Logg över hur AI-assistenten byggde appen
├── data/              # Skapas automatiskt: db.json + uppladdade filer
└── public/
    ├── index.html     # Applikations-skål
    ├── img/           # Skärmbilder
    ├── css/
    │   └── style.css  # All styling (ljus/mörk tema)
    └── js/
        ├── seed.js    # Servern serverar seed.js härifrån (alias till rot-seed)
        ├── store.js   # Klientstat, synkronisering och alla dataåtgärder
        ├── ai.js      # AI-assistenten (svarar ur klassens egna data)
        └── views.js   # Alla vyer och global interaktion
```

## Hur det fungerar

- **Enkelt tillstånd:** all klassdata (inlägg, händelser, filer, meddelanden, planer, profiler, notiser) ligger i en enda databasobjekt som synkas till servern.
- **Realtidssynk:** ändringar sprids till servern (debounced) och till andra öppna flikar via `BroadcastChannel` + polling, så alla ser uppdateringar direkt.
- **Fungerar offline:** om servern inte är nåbar faller appen tillbaka på `localStorage` i webbläsaren.
- **AI-assistenten** är regelbaserad: den söker i klassens egna data (kalender, bibliotek, planer, klasslista) och formulerar svar – ingen extern API-nyckel behövs.

## API

| Endpoint | Metod | Beskrivning |
|---|---|---|
| `/api/state` | GET | Hämta hela klassdatabasen |
| `/api/state` | PUT | Spara hela klassdatabasen |
| `/api/upload` | POST | Ladda upp en fil (base64), max 30 MB |
| `/api/reset` | POST | Återställ till demodata |
| `/health` | GET | Hälsokontroll |
| `/files/:namn` | GET | Hämta en uppladdad fil |

## Teknik

- **Backend:** Node.js – inbyggda moduler `http`, `fs`, `path`. Inga externa beroenden.
- **Frontend:** HTML, CSS och vanilla JavaScript (ES2020). Inga bibliotek, ingen build.
- **Webbläsar-API:** `localStorage`, `BroadcastChannel`, `FileReader`, `MediaRecorder` (röst), `fetch`.

## Krav

- Node.js ≥ 18
- En modern webbläsare (Chrome, Edge, Firefox, Safari)
