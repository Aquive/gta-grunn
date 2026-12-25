# fix-refactor-render — stap 3 'main.js opknippen': RenderSystem

Branch `wt/refactor-render` (worktree `../gta-grun-wt-refactor-render`), basis `23815cb`, fase1 (`af0aec7`) erin gemerged. Niet naar fase1 gemerged, niet gepusht.

## Commits
1. `6996b28` refactor: deterministisch A/B-beeldscript `scripts/ab-render.mjs` (+ `.superpowers/ab/` in .gitignore)
2. `18677f6` refactor: plak a — renderer, diepte, schaduwcache, voorcompileren, post/dynres/kwaliteit → `src/renderSystem.js`
3. `7e78a65` refactor: plak b — camera-toestand (`createCamState`) + spelcamera/volgcamera's/camClip (`render.attachCamera`)
4. `3e06fbb` refactor: plak c — per frame `updateCamera`/`followSun`/`drawFrame`/`captures`; test; docs/map.md
5. `3b0690b` merge: fase1 in wt/refactor-render (geen conflicten; fase1 raakte src/ niet)
6. (dit rapport + backlogregel, apart commit)

**main.js: 1292 → 1153 regels** (−139). `src/renderSystem.js` 247 regels.

## A/B-script (`scripts/ab-render.mjs`, gecommit)
`.superpowers/browserlock.sh node scripts/ab-render.mjs --ref-commit <sha> [--cur http://localhost:5486/] [--views …] [--frames 300]`
- Maakt/hergebruikt worktree `../gta-grun-ab-ref` (detached, symlinks node_modules/.cache/photo-facades), start daar vite op 5487 en stopt die weer. `--ref <url>` = eigen referentieserver, `--self` = huidige code tegen zichzelf.
- In de pagina: mulberry32-seed voor `Math.random`; nep-klok: tot de laadmeting `rest` loopt alles echt, daarna staan `performance.now` en de rAF-tijd op 1e7 ms en lopen precies 1/60 s per frame, N frames, dan stil; 4 s wachten (asynchrone laders), screenshot, `magick compare -metric AE` zonder fuzz. Exit 1 bij verschil.
- Standpunten: `dag`, `nacht` (regen) via `?campos=`, `toren` (`?cam=martinitoren`), `auto`, `lopen` (avond, regen), `fiets` (`fietscam=fp`). Bij lopen/fiets wordt de spelersfiguur verborgen (`?debug=1` → `__game.onFoot.group.visible=false`): de animatie start bij het asynchroon laden en gaf 100-600 px ruis op het lijf. Het fps/calls-label wordt verborgen: dat toont de calls van één frame en wisselt met een asynchrone schaduwhertekening (199 ↔ 185).
- Ruiscontrole: `--self` op alle standpunten 0 px (na de twee maatregelen hierboven). Zelden geeft een VAT-voetganger nog een paar pixels ruis; staat het verschil alleen op een figuur → nog eens draaien.
- Gebruik staat in docs/map.md (Werkwijze).

## Wat (src/renderSystem.js)
- **Plak a**: `createRenderer()` → `{ renderer, postParam }` (WebGLRenderer, reversed depth, VSM, canvas, contextguard) — vóór `new THREE.Scene()`, zoals eerst. `createRenderSystem({ renderer, postParam, scene, sun })` direct na `createAtmosphere`: `setupDepth`, `sunOffset` (= `sun.userData.offset`), schaduwcache + `__shadowcache`, `skyEnv` + `scene.environment`, `warmCam`, `precompile`. Op de oude plek van het dyn/post-blok: `render.attachPost({ camera, game, waterRefl, debug })` → `{ post, dyn, draw, setQuality }`; `dyn.fixed` vervangt de losse `dynFixed` (eco-regel); video-opname via `render.afterDraw`.
- **Plak b**: `createCamState({ q, city, dev })` → `cs = { inspect, carFront, camPose, fpCam, shake, shakeOff }` (de vier gedeelde `let`s; `__setCamPose` in dev muteert `cs`). main.js houdt `const { inspect, carFront } = cs` (nooit hertoegewezen) en het verbergen van figuur/auto/HUD. `render.attachCamera({ city, placements, chaseParams })` → `{ camera, chase, walkChase, dragOrbit, camClip }` op precies de oude plek (de camera is een Object3D: id-volgorde gelijk).
- **Plak c**: `render.attachFrame({ cs, q, freecam, onFoot, glijden, ride, walk, interact, car, safe, waterRefl, perf, gpuTimer, verken, ansicht })` vlak vóór de framelus. Per frame:
  - `render.updateCamera(dt, view, pose, footY)` = het hele oude camerablok (campos/inspectie → `false`; anders slepen, schok eraf, camClip.restore, volgcamera of glijden/vrije camera, fiets-FP, camClip, binnen-klem, schok, `interact.applyCamera` → `true`). In main.js: `if (render.updateCamera(...)) { ov, toren, interact.update, carFront, hud, … }` — de rest van de oude else-tak ongewijzigd.
  - `render.followSun(fx, fz)` (2 m-raster zonder cache), `render.drawFrame(dt)` (water + draw met ?perf=1/GPU-timer), `render.captures()` (ansichtkaart, kadermodus, foto-PNG op volle resolutie).

## Keuzes
- Geen enkele aanmaakaanroep van three-objecten verplaatst: alle delen worden aangeroepen waar de code stond (renderer → scene → atmosfeer → depth/cache/env/warmCam; camera na het inspectieblok; post na de changelog). Imports van depth/post/sky/… zitten nu in renderSystem.js; module-evaluatievolgorde is daardoor iets anders, A/B bevestigt 0 px.
- Mesh-LOD-updates (bomen, verkeer-mesh, mensen) en `shadowCache.update(fx, fz)` blijven in de framelus: het zijn wereldsystemen (horen bij WorldLoader/GameLoop), en hun volgorde t.o.v. de camera is hier vastgelegd. `fx/fz` blijven in main.js (hebben `pose` nodig).
- `resize`-handler (camera.aspect + `dyn.apply`) bleef in main.js: volgorde van resize-listeners niet aangeraakt.
- `cs.fpCam`/`cs.shake` zijn gewone velden (geen getters), zodat de botsingscode `cs.shake = Math.max(cs.shake, …)` letterlijk hetzelfde doet.

## Controle
- `npx vite build` na elke plak groen; eslint `no-undef`/`no-unused-vars` op main.js en renderSystem.js: geen nieuwe meldingen.
- Unit: `tests/renderSystem.test.js` (5 tests: `?cam=x,z`, `?cam=car`, `?campos=`, `?cam=` gaat voor, onbekend landmark, dev `__setCamPose`); post/dynRes/shadowCache/camPose/camClip-tests groen.
- **A/B tegen `23815cb`**: plak a: dag, nacht, auto = 0 px. Plak b: dag, toren, auto, lopen = 0 px; fiets eerst 227 px (figuurruis) → figuur verborgen → 2× 0 px. Plak c: dag, nacht, toren, auto, lopen = 0 px; fiets 9,6 px = calls-label + één voetganger → label verborgen → 2× 0 px.
- Volledige suite (na merge fase1): **357 bestanden, 3991 tests groen**.
- Rooktest (vite 5486, GPU): `''`, `?time=night`, `?weer=regen`, `?vervoer=fiets&fietscam=fp` ok. `?cam=martinitoren` geeft 'niet geladen in 90 s': de smoke wacht op 'Klaar · 100%' maar in inspectiemodus wordt het titelscherm direct verwijderd (bestond al; A/B-standpunt `toren` laadt en rendert wel).
- Extra (Playwright, geen screenshots): kwaliteit `laag` en `hoog` via localStorage → `setQuality` bij het laden (schaduw uit/aan, 182/396 calls), viewport-resize → canvas 1000×600 (dyn.apply), P → vrije camera aan, Esc; geen consolefouten.

## Zorgpunten
- Ruis in de A/B-methode bij figuren (speler, VAT-voetgangers) door asynchroon laden; opgelost door verbergen/herhalen, niet bij de wortel (animatiestart ligt niet vast). Wie A/B op figuren zelf wil, moet dat eerst deterministisch maken.
- `render.attachFrame` krijgt veel deps (15). Dat krimpt vanzelf als PlayerController (stap 4) `onFoot/glijden/ride/walk/car` als één `player` aanbiedt.
- Smoke-script kan `?cam=` niet controleren (zie boven); kan met een kleine aanpassing (wachten op `__loadTimes` 'rest' i.p.v. de titeltekst).
- `public/changelog.json` wordt in de worktree door vite aangepast; niet gecommit.

## Test lokaal (na landen)
- http://localhost:5173/?x=-10&z=69 → rijden (volgcamera), uitstappen (E), fiets bij een rek + Q (first person), P (fotomodus) + Enter (PNG), venster schalen
- http://localhost:5173/?cam=martinitoren · http://localhost:5173/?campos=-10,1.7,70&look=-10,5,0 (inspectie) · http://localhost:5173/?time=night&weer=regen
- Menu → Instellingen → kwaliteit laag/standaard/hoog (schaduw, post, pixelratio)

## Plan stap 4: PlayerController (`src/playerController.js`; regelnummers in de nieuwe main.js op wt/refactor-render)
Zelfde aanpak: plakken, na elke plak build + A/B (`--views auto,lopen,fiets` plus `dag`) + commit.
a. **Toestand verpakken** (geen gedrag): `prev`, `acc`, `footY` (≈785-786, 819) in één `ps = { prev, acc, footY }`; alle schrijvers (`onVehicleChanged` ≈800, `placeWalker` ≈804-809, `resync` ≈832, teleport ≈847/881, respawn ≈912-923, ov/bruggen ≈1044/1096, vaste stap ≈957-1004) gaan via `ps.*`. Eén helper `ps.resync(actor, { snap, clearFoot })` vervangt de vele regels `prev = {…}; acc = 0; chase.snap(); walkChase.snap()`. Pure test: de resync-varianten.
b. **Aanmaak**: `car` (≈563), `onFoot` (≈570), `boten` (≈572), `vehicles` (≈575), `ride` (≈646), `glijden`/`bewegen` (≈731-733) → `createPlayer({...})` op de oude plekken (aanmaakvolgorde! `onFoot.group`, `boten.group`, ride-meshes zijn scene-objecten — eventueel `player.attachX` per plek, zoals hier). Spawn/resume/`forumSpawn`/`placeWalker` (≈539-560, 787, 804-810, 927) mee.
c. **Vaste stap**: de `while (!game.paused && acc >= FIXED_DT)`-lus (≈957-1004) splitsen in `player.step(inp, FIXED_DT, ctx)` (≈958-974: ov/boot/zip/fiets/glijden/lopen/auto + botsing) en de rest (verkeer, politie, score, missies, spookrijden blijven in de lus — die horen bij GameLoop). Daarna `player.pose(dt)` voor ≈1014-1042 (interpolatie, carMesh-vering, voethoogte, figuur/fiets/glijden-updates) → geeft `{ pose, view, footY, carFoot }` terug; dan kan `onVehicleChanged` in de InteractionSystem-deps weg en krimpt `render.attachFrame` (`player` i.p.v. onFoot/glijden/ride/walk/car).
Let op: `Math.random`-volgorde (schok, voetgangers) en `safe()`-namen gelijk houden; A/B met `lopen` en `fiets` is hier de belangrijkste, plus een rijtest (`--frames` hoger en `?vervoer=auto`, eventueel met een vaste toetsreeks in het A/B-script als uitbreiding).
