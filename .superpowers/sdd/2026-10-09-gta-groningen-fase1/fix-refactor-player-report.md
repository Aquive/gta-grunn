# fix-refactor-player — stap 4 'main.js opknippen': PlayerController

Branch `wt/refactor-player` (worktree `../gta-grun-wt-refactor-player`), basis `b89346f`. Niet naar fase1 gemerged, niet gepusht.

## Commits
1. `00c648f` refactor: plak a — speler-toestand `prev/acc/footY` in `ps` + `ps.resync` (src/playerController.js), test
2. `c7ee911` refactor: plak b — spawn (`src/lib/playerSpawn.js`), auto/figuur/voertuigwissel via `player.attachX` op de oude plekken, placeWalker/walkTo/respawn/Forum-spawn in de speler, test
3. `490cb4d` refactor: plak c — `player.step` / `player.pose` / `mode` / `inCar`; `render.attachFrame` krijgt `player` (15 → 11 deps)
4. (dit rapport + map.md + backlogregel) en merge fase1

**main.js: 1153 → 1082 regels** (−71). `src/playerController.js` 205 regels, `src/lib/playerSpawn.js` 30.

## Wat
- **Plak a** `createPlayerState(start, cams)` → `ps = { prev, acc, footY, resync(pose, { keepAcc, clearFoot, snap }) }`. Alle 13 plekken die `prev = {…}; acc = 0; footY = null; chase.snap(); walkChase.snap()` in een eigen mengvorm uitschreven gaan nu via `ps.resync` met precies hun oude variant (respawn houdt `acc`, vaste stap snapt niet, F-longboard snapt niet, Verken/teleport/lift alleen walkChase, enz.). Volgorde chase → walkChase gelijk.
- **Plak b** `createPlayerController({ spawn, forumSpawn, walk })`. Aanmaak op de oude regels: `attachCar` (createCar + tuning + verwisselbare mesh + scene/schaduwcache), `attachOnFoot`, `attachVehicles`; boten/fiets/glijden/bewegen blijven waar ze gemaakt worden en melden zich met `player.attach({...})`. `attachState({ chase, walkChase })` maakt `ps` op de oude plek (na de camera). Spawnvolgorde (?x=&z= → dev-hervatten → terugkeerpunt → city.spawn; Forum `&fy`; `?toren=omloop`) is de pure `resolveSpawn` in `src/lib/playerSpawn.js`. In de speler: `startPlacement` (te voet beginnen / `?boat=1`), `placeWalker` (lift, Forum), `walkTo` (Verken 'erheen', dev Alt+klik-teleport), `applyForumSpawn`, `respawn` (figuur + glijden/bewegen + auto; de wereld-resets van props/borden/meubilair blijven in `respawnCar`).
- **Plak c** `player.attachFrame({ ov, interact, torenFx, safe, game, carKind })` vlak vóór de framelus. `player.step(inp, FIXED_DT)` = de besturingsketen van de vaste stap (bus > boot > tokkel > fiets > longboard/paraglider > lopen > auto + botsing), geeft `hit`; verkeer, politie, score, missies, spookrijden enz. blijven in de lus. `player.pose(dt, inp)` → `{ pose, view, carFoot }` = interpolatie, autovering, voethoogte, figuur/fiets/glijden/springen en `surfY`. `player.mode()` vervangt de twee gelijke modus-ternaries (HUD + vliegtuig), `player.inCar()` de twee in-auto-expressies. `FIXED_DT` en de `rideSmooth`-instantie verhuisden naar playerController.js. `render.attachFrame({ cs, q, freecam, player, interact, safe, waterRefl, perf, gpuTimer, verken, ansicht })`: onFoot/glijden/ride/walk/car komen uit `player`.

## Keuzes
- Geen three-object van plek veranderd: `attachCar`/`attachOnFoot` staan op de regel waar de aanmaak stond. Wel is de module-evaluatievolgorde iets anders (car-mesh/player/vehicles worden nu via playerController.js geïmporteerd) — A/B 0 px.
- Eén bewuste herordening in de frame: `geparkeerd-lod`, `voetgangers-mesh`, `politie-mesh` lopen nu ná `footY = carFoot.y` en de `surfY`-toewijzing (zaten ertussen); die lezen geen van beide. `forum-binnen` krijgt dezelfde `footY`. A/B 0 px.
- Eén kleine gedragswijziging: `inCar()` gebruikt `ride?.active` (de geluid-variant deed dat al, `audio.update` niet). Met `?fietsen=0` (geen fiets) zou `ride.active` een TypeError geven; smoke `?fietsen=0` loopt nu foutloos.
- `onVehicleChanged`/`placeWalker`/`footY` in de InteractionSystem-deps zijn nu one-liners op `ps`/`player`; ik heb interactionSystem.js zelf niet aangepast (dan zou `player` daar ook moeten binnenkomen; kan in GameLoop).
- `ov.takeChanged`, de bruggen-kick, vastzitten (U) en F-longboard roepen `ps.resync` direct in main.js aan: ze horen bij resp. ov/bruggen/unstuck en verzetten alleen de speler.

## Controle
- `npx vite build` na elke plak groen; eslint `no-undef`/`no-unused-vars` op main.js/playerController.js/playerSpawn.js: geen nieuwe meldingen (alleen de bestaande `b` in main.js).
- Unit: `tests/playerController.test.js` (resync-varianten, cams als functie, step-voorrang, mode/inCar incl. zonder fiets), `tests/playerSpawn.test.js` (voorrang spawn, Forum &fy, toren-omloop); plus interactionSystem/vervoer/renderSystem/vehicleInteraction groen.
- **A/B tegen `b89346f`** (`scripts/ab-render.mjs`, 5488 vs 5487): na plak a, b én c alle zes standpunten (dag, nacht, toren, auto, lopen, fiets) **0 px**, geen herhaling nodig.
- `node scripts/e2e-vervoer.mjs --url http://localhost:5488` (browserlock, GPU): A0–A9 en B1–B7 **ok** (lopen ↔ fiets ↔ auto, respawn R, autorijden, auto terugroepen, bus in/uit, teleport uit de bus, bus → fiets).
- Rooktest (5488): `''`, `?time=night`, `?x=252&z=53&fy=44`, `?boat=1`, `?toren=omloop`, `?vervoer=board`, `?fietsen=0`, `?vervoer=fiets&fietscam=fp` ok. Extra (`?debug=1`): Forumdak te voet op 44,1 m, `?boat=1` aan boord (`boten.driving`), toren-omloop te voet op 40,1 m, `?fietsen=0` in de auto, geen foutmeldingen.
- Volledige suite na merge fase1 (`da11acb4`): **359 bestanden, 4002 tests groen**.

## Zorgpunten
- A/B dekt geen rijden met input; dat dekt e2e-vervoer (posities/modus, geen pixels). Een vaste toetsreeks in `ab-render.mjs` zou de vaste stap ook pixel-exact toetsen.
- `player.attach(...)` is een open zak: onderdelen die er niet in zitten geven pas in `step`/`pose` een fout. Alles wordt vóór de framelus gezet (`attachFrame`); bij een nieuw vervoermiddel daar ook aanmelden.
- `respawnCar` wordt nog elk frame opnieuw toegewezen in `frameStep` (bestond al; onschuldig, maar hoort bij GameLoop).
- `public/changelog.json` wordt door vite aangepast; niet gecommit.

## Test lokaal (na landen)
- http://localhost:5173/?x=-10&z=69 → rijden, E uitstappen, 3 fiets, 2 auto terug, R respawn
- http://localhost:5173/?x=252&z=53&fy=44 (Forumdak te voet) · http://localhost:5173/?boat=1 · http://localhost:5173/?toren=omloop
- http://localhost:5173/?vervoer=board (longboard, F) · http://localhost:5173/?vervoer=fiets&fietscam=fp · http://localhost:5173/?fietsen=0

## Plan stap 5: WorldLoader (`src/worldLoader.js`; regelnummers in main.js op wt/refactor-player)
Zelfde aanpak: plakken, na elke plak build + A/B alle zes standpunten + commit. Hier zit de meeste aanmaak van three-objecten: **niets herordenen**, alleen in één functie verpakken in dezelfde volgorde.
a. **Data** (≈250–330): workers/fetches starten (`preparePavingTextures`, graffiti-atlas, rijstroken, NDW, treinen, GTFS), tegels laden + `applyPaving`/`applyGroundProfiles`/`initSurface` → `loadCityData({ lt, paintLoading })` → `{ city, positions, ndwP, trainsP, gtfsP, gameDayType, fleetLabels, … }`. Hier ook het dubbele `gameDayType` (≈294–303) oplossen: één keer uit de speldatum, doorgeven aan EnvironmentSystem.
b. **Statische stad** (≈358–527, `buildWorld` t/m obstakels/`traffic.setHolds`): `buildCity({ scene, renderer, city, positions, shadowCache, precompile, lt, paintLoading })` → `world = { group, collisionPolygons, grid, props, furniture, market, kerstmarkt, traffic, trafficMeshes, peds, boys, students, redLight, parked, police, horse, softSets, … }`. Alle `await paintLoading(...)`/`lt(...)` mee in dezelfde volgorde (laadbalk en `__loadTimes` gelijk). `softSets` hoort hierbij.
c. **Avond/water** (≈575–605): emissives registreren (`day.registerEmissive` voor grachten/lantaarns/abri/plantsoen/reclame/panden, koplampen) → `world.attachDay(day)`; waterreflectie (`createWaterReflection` + exclude) → `world.attachWater(...)` (let op: `waterRefl.exclude` heeft `getPeople().group`, `gulls`, `weather.points`, `snow.mesh`, `rainExtras` nodig).
d. **Per frame** (de lange regel ≈1035 en ≈1036–1046: treinen, perron, regen, meeuwen, plantsoen, hoornseplas, markt, kerstmarkt, kerstsfeer, dronken, dieren, vliegtuig, snackcorner, meubilair, paard, tegels, pollen, bomen, verkeer-mesh, mensen): `world.update(dt, { camera, player, day, paused, safe })` — volgorde exact aanhouden (Math.random-volgorde!). Kan ook naar GameLoop (stap 6); kies wat het kleinst landt.
Na stap 5 blijft in main.js: UI/menu/HUD-opbouw, missies/score en de framelus = stap 6 GameLoop/Game.js.
