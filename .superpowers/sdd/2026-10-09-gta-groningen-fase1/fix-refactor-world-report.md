# fix-refactor-world — stap 5 'main.js opknippen': WorldLoader

Branch `wt/refactor-world` (worktree `../gta-grun-wt-refactor-world`), basis `95835e04`. fase1 (`6b9e69bc`, obs-57) erin gemerged. Niet naar fase1 gemerged, niet gepusht.

## Commits
1. `4a5243e` fix: `ab-render.mjs` vervangt dode symlinks in `../gta-grun-ab-ref` (wezen naar de opgeruimde refactor-player-worktree → EEXIST) en linkt naar het echte pad
2. `0fbe3c4` refactor: plak a — `loadCityData` + `src/lib/gameDate.js` (gameDayType één keer), test
3. `a173e17` refactor: plak b — `buildCity` (statische stad)
4. `27559a7` refactor: plak c — `cityWorld.attachDay` / `attachWater`
5. `d910d38` refactor: plak d — `cityWorld.attachFrame` / `update` / `updateMeshes`
6. `9b3a131` feat: `ab-render.mjs` standpunt `rijden` met frame-exacte toetsreeks
7. `7938442` merge fase1; daarna dit rapport + map.md + backlogregel

**main.js: 1082 → 676 regels** (−406). `src/worldLoader.js` 505 regels, `src/lib/gameDate.js` 15.

## Wat
- **Plak a** `loadCityData({ lt, paintLoading, showError })`: de vijf `load*`-helpers en het hele blok van `paintLoading(4)` t/m `combineWalkables` (workers/fetches, city.json + tegels, BGT, plaatsfixes, wegwijzers, GTFS/busvloot, gevelstijlen, straatref, interieurs, panden, bestrating, grondprofielen, `initSurface`, rijstroken-worker, Forum/toren). Geeft `data` of `null` (laadfout → `showError`, main stopt zoals vroeger). **Dubbel `gameDayType` opgelost**: pure `gameDateAtLoad(q, { dev, storage })` → `{ resume, gameDate, dayType }`, één keer aangeroepen op de oude plek (na `await gtfsP`); main.js hergebruikt `resume`/`gameDate` (vroeger opnieuw `loadResume(sessionStorage)` + `resumeDate`) en geeft `dayType` door aan de EnvironmentSystem.
- **Plak b** `buildCity({ scene, renderer, shadowCache, precompile, lt, paintLoading, showFault, data, contextAfter, dronkenAudio, extraObstacles })`: letterlijk het blok `await pavingP` t/m `lt('paint78')`, zelfde volgorde, alle `paintLoading`/`lt` mee. Wat later in main.js ontstaat gaat als closure mee: `dronkenAudio` (audio), `extraObstacles` (kroketdief), `contextAfter` (= `titleReady.promise`, contextring na 'Klaar'). `haltePaalen` en `softSets` horen nu bij de wereld. Geeft `cityWorld` terug; main.js destructureert alleen wat het nog gebruikt.
- **Plak c** `cityWorld.attachDay(day)` = de 14 regels `registerEmissive`/`registerHeadlights`/`verkiezing.useDay`/`ads.setDate` (zelfde plek, na `env.applyStartHours`; rainExtras + zijn koplampen blijven daarna in main.js). `cityWorld.attachWater({ sun, weather, snow, rainExtras, warmCam })` → `waterRefl` (exclude-lijst ongewijzigd).
- **Plak d** `cityWorld.attachFrame({ safe, game, day, camera, onFoot, car, audio, rainExtras, dieren, vliegtuig, snackcorner })` vlak na `player.attachFrame`; per frame `cityWorld.update(dt, now)` direct na `env.lateUpdate` (rosse-buurt-licht, roeken, regen, meeuwen, plantsoen, hoornseplas, markt, kerstmarkt, kerstsfeer, dronken, dieren, vliegtuig, snackcorner, meubilair, paard, lodCamera, tegels, pollen) en `cityWorld.updateMeshes(now, ps.acc / FIXED_DT)` na `render.followSun` (bomen, verkeer-mesh, mensen). Treinen/perron/env.lateUpdate en bruggen/panden blijven in main.js (ze raken speler/ov/omgeving). Zelfde `safe`-namen, dus `__perf.report()` is gelijk.
- **ab-render `rijden`** (optioneel uit het player-rapport): `auto` + `KEYS`-tabel `[frame, keydown|keyup, code]`, verstuurd in de nep-klok vóór de rAF-callbacks van dat frame. Eerste versie (gas vanaf frame 20) gaf twee mogelijke beelden (`--self` 1329 px / 0 px): de eerste missie start 3 s na het eerste gas en haar doelkeuze (`Math.random`) racet met de asynchrone geluidsstart (toets → `audio.start`). Gas nu vanaf frame 125 → missie na de laatste frame; `--self` 3× 0 px.

## Keuzes
- Geen three-object van plek of volgorde veranderd. Wel is de module-evaluatievolgorde iets anders: modules die main.js niet meer zelf importeert (o.a. props/canals/market/world-libs) worden nu via `worldLoader.js` (laatste import van main.js) geëvalueerd. A/B 0 px.
- Eén wereld-object `cityWorld` met methoden, geen klasse; `update` destructureert de per-frame-deps uit `attachFrame` (geen allocatie). `rainExtras`/`dieren`/`vliegtuig`/`snackcorner` worden in main.js gemaakt (hangen aan audio/ui/speler) maar lopen per frame in de wereldlus mee, omdat ze in de oude volgorde tussen de wereldonderdelen stonden.
- `scene` en `renderer` in `attachDay/attachWater/update` komen uit de closure van `buildCity` (zelfde objecten).
- `gameDateAtLoad` is puur gemaakt (`src/lib/gameDate.js`, test) i.p.v. in worldLoader.js, zodat hij zonder three getest kan worden.

## Controle
- `npx vite build` na elke plak groen; eslint `no-undef`/`no-unused-vars` op main.js + worldLoader.js: alleen de bestaande `b` in main.js.
- Unit: `tests/gameDate.test.js` (URL-datum gaat voor, dev-datum vorige sessie, geen dev/`?fresh=1`/`?x=&z=` → geen stand, zonder storage).
- **A/B tegen `95835e04`** (5489 vs 5487), alle zes standpunten na plak a, b, c en d **0 px**; plak d ook het nieuwe `rijden` **0 px** (2×). Ruis: als *eerste* opname van een run gaf `toren` (plak a, 48 px) en `dag` (plak b en c, 20 px, telkens hetzelfde patroon op een boom) verschil op boomkruinen; herhaald telkens 0 px (2×). Lijkt impostor-timing bij de koud gestarte ref-server.
- **Laadtijd** (eigen script, 4–5 runs afwisselend, ref = basis op 5490, mediaan, ms sinds navigatie, `?x=-10&z=69`): na plak b 'Klaar' (`rest`) 7807 → 7774; eindstand na merge: `data` 764 → 763, `paint78` 7449 → 7445, `paint90` 7773 → 7789, **'Klaar' 7905 → 7909**, `raf2` 8366 → 8380 — gelijk binnen ruis (spreiding per kant ~±300 ms). Stapnamen in `__loadTimes` identiek. Volgorde rijstroken-worker / contextring na Klaar / vroeg ophalen ongewijzigd.
- `node scripts/e2e-vervoer.mjs --url http://localhost:5489` (browserlock, GPU): A0–A9 en B1–B7 **ok** (45 s).
- Rooktest (5489, `date=2026-06-23&debug=1&fresh=1` + …): `''`, `time=night`, `x=252&z=53&fy=44`, `boat=1`, `toren=omloop`, `vervoer=board`, `fietsen=0`, `kerst=1&kerstmarkt=1`, `trains=0&water=0&plantsoen=0&boten=0`, `bgt=0&worker=0&roadworker=0`, `x=164&z=-285&h=0` alle ok: geen console-/paginafouten, lopen, verkeer 228, voetgangers 120, waterreflectie aan (uit bij `water=0`). Dev-hervatten: `?date=2026-12-27` → herladen zonder datum houdt 27-12 (zelfde plek, titel weg).
- Volledige suite na merge fase1: **360 bestanden, 4006 tests groen**.

## Zorgpunten
- `cityWorld` is net als `player.attach` een open zak: wie een nieuw wereldonderdeel toevoegt moet het in `buildCity` aanmaken, in `return` zetten en (per frame) in `update` opnemen op de plek die de Math.random-volgorde niet verstoort. Staat in docs/map.md.
- `attachFrame` krijgt objecten uit main.js (car, onFoot, day, …); die mogen niet opnieuw toegewezen worden (zijn nu allemaal `const`).
- A/B-ruis bij de eerste opname van een run (boomimpostors); eventueel in ab-render een opwarmrun per kant toevoegen.
- `rijden` dekt geen missies (bewust buiten beeld); een vaste toetsreeks die ook de missie toetst vergt dat de geluidsstart niet meer met `Math.random` racet (bv. noise-buffers met een eigen seed).
- `public/changelog.json` wordt door vite aangepast; niet gecommit.

## Test lokaal (na landen)
- http://localhost:5173/?x=-10&z=69 (Grote Markt: verkeer, voetgangers, terras, bomen) · http://localhost:5173/?x=-10&z=69&time=night (lantaarns, reclame, koplampen)
- http://localhost:5173/?kerst=1 · http://localhost:5173/?boat=1 (grachtwater met spiegeling) · http://localhost:5173/?x=164&z=-285&h=0 (Hoogkerk-tegels)
- Herladen in dev met `?date=2026-12-27` en daarna zonder: speldatum blijft 27-12 (zondag: zondagsdienst bussen)

## Plan stap 6: GameLoop / Game.js (regelnummers in main.js op wt/refactor-world)
Na stap 5 staat in main.js: laadscherm (≈80–125), opbouw in `main()` (≈129–465: renderer/scène, `loadCityData`/`buildCity`, speler/env/treinen, camera, HUD/menu/UI, interact, missies, ov, E-acties, navigatie/vervoer/verken, geluid, vliegtuig, ansicht/video) en `frameStep` (≈466–654). Zelfde aanpak: plakken, build + A/B 7 standpunten (incl. `rijden`) + e2e-vervoer per plak.
a. **Missies/score** (≈311–349 + in de vaste stap ≈534–557 en in de frame ≈594–606): `createMissions({ city, ui, hud, onFoot, car, police })` → `{ score, addScore, maybeStart(now, inp), step(hit, pedHits, caught), update(now, actor, inRing) }`; `startMission` gebruikt `Math.random` (pickTarget) → aanroepmomenten exact gelijk houden. Pure delen (`lib/missions.js`) bestaan al.
b. **Toetsen/overlays** (≈472–526: changelog/help/Esc/kaart/foto/highscores/video/ansicht/verken/respawn/vastzitten/E/F/mute/bel/fietsblik) → `handleKeys(input, { … })` in `src/gameInput.js` met dezelfde volgorde van `consume*`-aanroepen (`input` heeft randjes: volgorde maakt uit). `respawnCar` niet meer per frame opnieuw toewijzen.
c. **Vaste stap** (≈527–560): `fixedStep(inp)` = `player.step` + verkeer/politie/botsingen/voetgangers/levend/rosse buurt/spookrijden/voetgangersstraat/drift/rijgrens; in `src/gameLoop.js` met `ps`, `cityWorld`, `player`, missies.
d. **Frame** (≈561–654): pose → HUD/kaart/pijl/geluid → env → bruggen/panden/treinen → `cityWorld.update` → schaduw/tekenen → dynres/eco/devNotes/stats → `createGameLoop({...}).frame(now)`; main.js houdt alleen de opbouw en `requestAnimationFrame(frame)`. Optioneel daarna: UI-opbouw (HUD/menu/verken/navigatie/vervoer, ≈219–460) naar `src/gameUi.js`.
