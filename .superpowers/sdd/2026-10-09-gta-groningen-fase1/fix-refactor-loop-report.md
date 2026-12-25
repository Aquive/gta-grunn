# fix-refactor-loop — stap 6 'main.js opknippen': GameLoop (laatste stap)

Branch `wt/refactor-loop` (worktree `../gta-grun-wt-refactor-loop`), basis `dac561ef`. fase1 (`c473a25a`) erin gemerged (geen conflicten). Niet naar fase1 gemerged, niet gepusht.

## Commits
1. `791de8b` feat: `ab-render.mjs` opwarmrun per kant (eerste standpunt één keer per kant laden, beeld weg; `--no-warmup` = overslaan)
2. `f4c2933` refactor: plak a — missies en score → `src/missionSystem.js`, test
3. `528135c` refactor: plak b — toetsen/overlays → `src/gameInput.js`, `respawnCar` één keer, test
4. `a756dd7` refactor: plak c — vaste stap + omgereden meubilair → `src/gameLoop.js`, test
5. `ba7b166` refactor: plak d — hele framelus → `src/gameLoop.js`
6. `6ad980f` refactor: plak e — laadscherm/foutmeldingen → `src/loadingScreen.js`, kop in main.js; docs/map.md
7. `3a32cc4` merge fase1; daarna dit rapport + backlog

**main.js: 676 → 389 regels** (−287; begin stap 1: 1337). Nieuw: `src/gameLoop.js` 227, `src/missionSystem.js` 101, `src/gameInput.js` 82, `src/loadingScreen.js` 55.

## Wat
- **Plak a** `createMissions({ city, ui, hud, onFoot, car })` → `{ active, score, prevHit, addScore, maybeStart(now, inp, input), trackMove(actor, hit), pedHits(n), endStep(hit, dt), inRing(actor), update(now, actor, inRing) }`. Elke methode staat precies op de plek van de oude regels (startMission/`Math.random` op hetzelfde moment). Overal waar main.js `mission`/`score` las (navigatie, vervoer-waypoint, grote kaart, vliegtuig-ctx, HUD) leest nu `missions.active`/`missions.score`.
- **Plak b** `createGameKeys()` op de plek van de oude Esc-luisteraar (vóór `createChangelog`, zodat hij eerder ziet of de changelog open stond) → `{ clOpen, attachFrame(deps), overlays(), actions(dt) → { inp0, inp }, late(now, inp0) }`; `consume*`-volgorde ongewijzigd. **`respawnCar` wordt niet meer per frame toegewezen**: één `const` in main.js (menu, R, politie). Enige verschil: vóór de eerste frame deed de menuknop Respawn niets, nu wel (menu is dan nog niet te openen).
- **Plak c/d** `createGameLoop(deps)` → `{ frame, worldStep, fixedSteps }`. `frame` = de oude `frameStep` regel voor regel, opgedeeld in `fixedSteps` (vaste stap), `gameView` (alles binnen `render.updateCamera`), `worldFrame` (env … `cityWorld.update`) en `drawFrame` (zon … fps). Lokale toestand van de lus (`last`, `lodTick`, `tidyAt`, `shadowRedoAt`, `terrasTick`, `audioOn`, `ecoPrev`, `lastResumeSave`, `lastStats`) en `carTop`/`geluidVoertuig`/`eco` verhuisden mee. `startTime` (= oude `last = performance.now()`) wordt op de oude plek in main.js genomen, zodat de eerste dt gelijk blijft. main.js: `requestAnimationFrame(guardedLoop(loop.frame, …))`.
- **Plak e** laadbalk/'Klaar'/laadfout/`showFault` → `src/loadingScreen.js` (alleen DOM). Kop in main.js die naar de architectuurschets verwijst.
- **docs/map.md**: nieuwe regel *Framelus, toetsen, missies in main.js (GameLoop)* en een sectie **Architectuur main.js** (welke module wat doet, per-frame-methoden, volgorde-valkuilen: aanmaakvolgorde three-objecten, `Math.random`-volgorde, toetsranden/Esc-luisteraar, open `attach`-zakken incl. de deps van `createGameLoop`). Verwijzingen naar `frameStep` bijgewerkt.

## Keuzes
- Geen three-object van plek of volgorde veranderd. `terrasDir` (Vector3) en `roofBox` (Box3) worden nu in `createGameLoop` gemaakt (geen ids, niet in de scène). Module-evaluatievolgorde iets anders (collision/breakable/softHit/knockdown/wrongWay/hoogkerk nu via gameLoop.js) — A/B 0 px.
- `createGameLoop` krijgt één platte deps-lijst (~75 namen) i.p.v. een `Game`-klasse: zelfde patroon als `attachFrame` van speler/wereld/render, geen allocatie per frame. Main.js houdt de opbouw in vaste volgorde; de UI-opbouw (HUD/menu/verken/navigatie/vervoer, ±150 regels) heb ik bewust niet verplaatst (veel onderlinge callbacks, weinig winst; staat als optioneel punt op de backlog).
- `ecoOn` leest `deps.q` (zelfde URLSearchParams als main.js) zodat gameLoop.js zonder `location` te testen is.

## Controle
- `npx vite build` na elke plak groen; eslint `no-undef`/`no-unused-vars` op main.js en de nieuwe modules: geen meldingen (ook de oude ongebruikte `b` in main.js is weg).
- Unit: `tests/missionSystem.test.js` (score laden/bewaren, pedHits, eerste missie na 3 s, botsingen/prevHit, aankomen + highscore), `tests/gameInput.test.js` (Esc met open changelog → geen menu, Esc → menu + acc 0, stilstaan tijdens bekijken, `?vervoer=` één keer + volgorde, geen respawn in pauze), `tests/gameLoop.test.js` (stapvolgorde = oude volgorde, rest in acc, pauze, gepakt → −500 + respawn, fout in subsysteem).
- **A/B tegen `dac561ef`** (5489 vs 5487, met opwarmrun), 7 standpunten `dag,nacht,toren,auto,lopen,fiets,rijden`: plak a, b, e alle **0 px**; plak c en d zes standpunten 0 px, `toren` 16 px (c) / 55 px (d) op boomkruinen, herhaald c: 0, 0 px; d: 39, 16, 0 px. **`--self toren` (cur tegen zichzelf, zelfde code) gaf ook 16, 0, 0 px** → ruis van de methode (impostor-timing), geen gedragsverschil; staat als Licht-punt op de backlog.
- **Laadtijd** (5 runs afwisselend na opwarmen, ref = `dac561ef` op 5490, mediaan, `?x=-10&z=69`): 'Klaar' 7846 → 7915 ms, `raf2` 8290 → 8293, `data` 771 → 761, `paint78` 7408 → 7466 (vóór mijn code: dus ruis van ~±60 ms), spreiding per kant ~130 ms → gelijk binnen ruis. Stapnamen in `__loadTimes` identiek.
- Rooktest (5489, `date=2026-06-23&debug=1&fresh=1` + `''`, `time=night`, `x=252&z=53&fy=44`, `boat=1`, `toren=omloop`, `vervoer=board`, `fietsen=0`, `kerst=1&kerstmarkt=1&date=2026-12-20`, `trains=0&water=0&plantsoen=0&boten=0`, `bgt=0&worker=0&roadworker=0`, `x=164&z=-285&h=0`, `date=2026-06-21`): alle **ok**, geen fouten, verkeer 228, voetgangers 120.
- `node scripts/e2e-vervoer.mjs --url http://localhost:5489` (browserlock, GPU): A0–A9 en B1–B7 **ok** (45 s).
- Extra missiecheck in de browser: gas → na 4 s missie 'Rij naar Hofstraat', N → 'Bezorg bij het Academiegebouw', Esc → menu open, geen fouten.
- Volledige suite na merge fase1 (`3a32cc4`): **364 bestanden, 4030 tests groen**.

## Zorgpunten
- De deps van `createGameLoop` (en `keys.attachFrame`) zijn net als `player.attach`/`cityWorld.attachFrame` een open zak: een ontbrekende naam geeft pas in de frame een fout (in `safe` → subsysteem uit, of in `guardedLoop` → 'frame'-melding). Nieuw per-frame-systeem: in main.js aanmaken, meegeven, in `frame` op de juiste plek aanroepen (map.md).
- `toren`-standpunt in ab-render is niet ruisvrij (ook `--self`); bij refactors dus 2–3× herhalen tot 0 px, of de opname stabiliseren (backlog Licht).
- `rijden` dekt nog steeds geen missies (doelkeuze racet met de asynchrone geluidsstart); de missiecheck hierboven is functioneel, niet pixel-exact.
- `public/changelog.json` wordt door vite aangepast; niet gecommit.

## Test lokaal (na landen)
- http://localhost:5173/?x=-10&z=69 → W (gas): begroeting, na 3 s een missie; N = volgende missie; Esc = menu; R = respawn; U = vastzitten
- http://localhost:5173/?x=-10&z=69&time=night · http://localhost:5173/?boat=1 · http://localhost:5173/?toren=omloop · http://localhost:5173/?vervoer=board (F)
- http://localhost:5173/?x=-10&z=69&stats=1 (calls/triangles in de helpregel) · http://localhost:5173/?x=-10&z=69&perf=1 (`__perf.report()`, zelfde `safe`-namen)
