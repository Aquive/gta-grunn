# fix-vschaduw2: alles-aan-controle + dynamische schaduw in de depth-array

Branch `wt/vschaduw2`, commit `bd0c60fe` (+ dit rapport). Unit-tests groen, volledige suite 374 bestanden / 4143 tests
groen.

## 1. Alles aan tegenover alles uit

Opzet: eigen Playwright-script met `GPU_ARGS` + `--disable-gpu-vsync --disable-frame-rate-limit` (ongecapt), 1280×720,
dpr 1, `fresh=1&clock=0&date=2026-06-23&dynres=1&perf=1&weer=droog&time=12:00`. Per plek 8 s inregelen, 8 s meten.
Herestraat: in de auto, gas tot ~50 km/u (spoor bevestigd, 47–52 km/u). Alles aan = `licht=2&slijt=1&grond=2&spiegel=2&schaduw=2`.
"Oud" = fase1 `dedb7c69` (aparte vite in een scratch-worktree), "nieuw" = deze branch. De machine wordt gedeeld met
andere agents: frametijden schommelen per run ±1–2 ms, de verhoudingen binnen één batch zijn betrouwbaarder dan de absolute
getallen.

| plek | stand | ms (gem.) | p95 | max | draw calls/frame | max samplers | units-waarsch. | shaderfouten | Feedback loop |
|---|---|---|---|---|---|---|---|---|---|
| Grote Markt `x=47&z=113.5&h=0.14` | uit (nieuw) | 10,90 | 25,5 | 29,5 | 238 | 15 | 0 | 0 | 0 |
| | aan (oud) | 11,33 | 14,5 | 46,7 | 208 | 16 | 0 | 0 | 0 |
| | aan (nieuw) | 9,50 | 11,8 | 15,6 | 205 | 15 | 0 | 0 | 0 |
| Folkingestraat `x=-125&z=400&h=2.9` | uit (nieuw) | 11,20 | 25,9 | 31,4 | 237 | 15 | 0 | 0 | 0 |
| | aan (oud) | 11,13 | 14,8 | 49,3 | 179 | 16 | 0 | 0 | 0 |
| | aan (nieuw) | 10,31 | 13,5 | 41,1 | 176 | 15 | 0 | 0 | 0 |
| Hoge der A `x=-545&z=84&h=-2.2` | uit (oud) | 9,79 | 16,4 | 29,3 | 231 | 16 | 0 | 0 | **256** (afgekapt) |
| | uit (nieuw, vóór waterfix) | 11,14 | 26,4 | 29,9 | 255 | 15 | 0 | 0 | 256 |
| | uit (nieuw, mét waterfix) | – | – | – | – | 15 | 0 | 0 | **0** |
| | aan (oud) | 11,93 | 26,7 | 47,2 | 236 | 16 | 0 | 0 | 0 |
| | aan (nieuw) | 10,95 | 17,3 | 33,3 | 224 | 15 | 0 | 0 | 0 |
| Herestraat rijdend `x=44&z=228&h=-0.47&vervoer=auto` | uit (nieuw) | 14,14 | 29,8 | 107 | 315 | 15 | 0 | 0 | 0 |
| | aan (oud) | 13,33 | 28,3 | 112 | 214 | 16 | 0 | 0 | 0 |
| | aan (nieuw) | 12,73 | 17,8 | 319 ¹ | 211 | 15 | 0 | 0 | 0 |

¹ eenmalige piek (laden/compileren tijdens het rijden; oud en uit hebben er ook een: 112 / 107 en in een eerdere run 671 ms).

Schaduwlagen tijdens het rijden (Herestraat, ~50 km/u, 8 s):

| | tegels | calls lagen | calls lagen/frame (gemeten fps) | bij 60 fps |
|---|---|---|---|---|
| oud (2×2 tegels, go 0,2) | 116 | 7272 | 9,52 | ~12 |
| nieuw (1 tegel, go 0,25 / 0,3) | 23 | 1517 | 1,98 | ~2,6 |

Dynamische pass: 10 → 7 calls/frame (geen grondproxy en geen 2 VSM-blurpasses meer).

**Wat er bij alles aan kapotging** (texture units per programma, gemeten uit `getActiveUniform`, alle combinaties op de
Grote Markt plus de Hoge der A):
- `?licht=2` (los of met `schaduw=2` / `spiegel=2`, zonder `grond=2`): bgt-bestrating op **17** units, ~600
  waarschuwingen "Trying to use 17 texture units" per run. `licht=2` voegt `uTownSky` toe aan elk belicht materiaal.
- `?schaduw=2`: bgt-bestrating op 17 (`directionalShadowMap[0]×2` + `gtaKept`) volgens het vorige rapport. In mijn eigen
  oud-run met alleen `schaduw=2` op de Grote Markt: ~3900 waarschuwingen.
- Alles samen bleef toevallig op 16: `grond=2` haalt 4 procedurele samplers weg.
- Zonder vlaggen, bij de Hoge der A: **Feedback loop** (`glMultiDrawArraysANGLE`, 75–256 per run). Een tweede watermesh
  (BatchedMesh `water`, MeshStandardMaterial) werd in zijn eigen spiegelbeeld getekend.
- Geen shaderfouten, geen pagina-fouten.

Na de fixes (zelfde meting): elke geteste combinatie ≤ 16. De combinaties: standaard 15, `licht=2` 16,
`schaduw=2` 15, `licht=2&schaduw=2` 16, `licht=2&spiegel=2` 16, `licht=2&grond=2&schaduw=2` 15,
`slijt=1&licht=2&spiegel=2&schaduw=2` 16, alles 15, Hoge der A 15 / 16 (licht=2). Overal 0 waarschuwingen, 0 shaderfouten
en 0 Feedback loops. De gevels zitten op hoogstens 15.

Per vlag apart (nieuw, Grote Markt, zelfde opzet; één batch, ruis ±1–2 ms):

| stand | ms | p95 | calls | max samplers |
|---|---|---|---|---|
| uit | 11,65 | 24,9 | 225 | 15 |
| `licht=2` | 11,89 | 26,6 | 268 (+43, bakpasses in de inregeltijd) | 16 |
| `slijt=1` | 12,15 | 17,8 | 225 | 15 |
| `grond=2` | 11,43 | 25,6 | 238 | 14 |
| `spiegel=2` | 10,47 | 13,4 | 208 | 15 |
| `schaduw=2` | 12,02 | 17,0 | 219 | 15 |
| alles aan (2 herhalingen) ² | 10,06 / 9,56 | 12,4 / 12,1 | 205 | 15 |

² Een eerste alles-aan-run in deze batch gaf 26,9 ms met een stilstand van 3 s (2805 frames in een venster van 8 s: de
machine hing). Twee herhalingen direct daarna gaven 10,1 en 9,6 ms, met uit 12,6 ms ertussen. Ik houd het op een storing
van de gedeelde machine (eerder ook één keer gezien met alleen `schaduw=2`).

Alles aan is hier dus niet zwaarder dan alles uit; de goedkopere waterspiegeling van `spiegel=2` (geen tweede stadsrender
om het andere frame: p95 25 → 13 ms) maakt de rest goed. Alles gemeten op dpr 1 en de echte GPU (Metal). Op dpr 2 weegt
de per-pixel-prijs van `schaduw=2` en `licht=2` zwaarder (vorig rapport: `schaduw=2` +0,65 ms op dpr 2).

## 2. Schaduw-vervolg (`?schaduw=2`)

- **Dynamische kaart als laag in de depth-array.**
  - Bewegende werpers (`addDynamic`: speler, spelerauto, politie, paard, treinen, boten, fiets) worden elk frame in een
    eigen laag van dezelfde `DEPTH_COMPONENT16`-array getekend (`levels.drawDyn`: ±80 m rond de speler, 2048² = 7,8 cm
    per texel, op het texelrooster, dus geen kruipende randen).
  - De hulpzon 'zon-dynamisch' komt bij `schaduw=2` niet meer in de scène. Daarmee verdwijnen `directionalShadowMap[1]`
    (één sampler), de VSM-blur (2 volbeeldpasses) en de grondproxy.
  - De shaderchunks gelden nu voor precies één schaduwzon (`LEVELS_COND`). `gtaSunShadow` neemt het minimum van
    statisch (dichtbij → midden → VSM) en de dynamische laag.
  - De dynamische laag gebruikt dezelfde contact-hardening als de laag dichtbij: scherp aan voeten en banden, zachter
    verderop (controleshot: voetschaduw en autoschaduw zichtbaar, aansluitend op de voet).
  - Array: 5 lagen = 40 MB, tegen 24 MB voorheen. Daar staat tegenover dat de VSM-kaart van de hulpzon (1024² RG16F +
    blur, ~16 MB) wegvalt.
- **Minder draw calls bij het rijden.**
  - Elke kaart is nu één tegel (`tiles: 1`). Per tegel tekende three grotendeels dezelfde grote Batched/Instanced meshes
    (~62 calls per tegel, ~70 voor het hele vlak), dus 2×2 kostte ~4× zoveel.
  - Later hertekenen: dichtbij na 10 m (was 8 m), midden na 39 m (was 26 m).
  - Gemeten 1,98 calls/frame bij 50 km/u, ~2,6 bij 60 fps (doel ≤ 4). Unit-test op het budget.
  - Prijs: een hertekening kost nu ~70 calls en ~0,7–1,6 ms CPU in één frame, in plaats van 4 frames van ~0,6 ms.
  - Dev-knoppen om af te stemmen: `?lagenk=2` (oude tegels) en `?lagengo=`.
- **Zonstap over frames.**
  - Kleine lichtstap (≤ `ZON_JUMP_DEG` 5°): de lagen worden eerst met de nieuwe lichtrichting in reservelagen getekend
    (`prepare`, 1 kaart per frame). Pas als beide klaar zijn, wordt de lichtstap toegepast. In dat frame hertekent alleen
    de statische kaart, en de lagen wisselen zonder te tekenen (`stats.swaps`).
  - Grote stap (T, middernacht) en "na 40 frames nog niet klaar": zoals voorheen alles meteen.
  - Pure beslisfunctie `zonStepPlan` (getest).
  - Gemeten (14 zonstappen in 14 s, Grote Markt): oud 5× sync (statisch + beide lagen in één frame, 138 calls),
    nieuw 0× sync, 5× klaarzetten, 5× wisselen.
  - Let op: met de oude drempel (1°) zou de klaarzet-tak bij een lopende klok nooit lopen. De opgespaarde lichtstap is
    dan al > 1° op het moment dat hij moet, daarom 5°.
- **Spelerauto zonder schaduw (bestond al, ook zonder `?schaduw=2`).**
  - Oorzaak: de VSM-blurstraal van de dynamische kaart. `dynRadius` rekent 2 texel × 25 cm / 15,6 cm = 3,3 texel, en
    daarbij was de autoschaduw in de VSM vrijwel weg.
  - Proef in de browser: met straal 0,6 / 1 / 1,5 / 2,2 staat er een duidelijke schaduw. De grondproxy en de bias
    maakten geen verschil.
  - Fix: `DYN_RADIUS_MAX` = 2 texel (`lib/shadowCache.js`). Controleshot zonder `schaduw=2`: autoschaduw zichtbaar.
  - Bij `schaduw=2` speelt dit niet meer (PCF-laag).

## 3. Fixes buiten de schaduw (kleine haken, gemeld)

- `src/groundPaving.js` (+ `src/lib/groundPbrShader.js`, tests):
  - kinderkopjes (`koppen`, was `map`) en boogverband (`waaier`), beide 512², zitten nu in één `sampler2DArray uPaveKW`
    (`textureArray()`);
  - het reliëfmateriaal heeft geen `map` meer;
  - bgt-bestrating gaat van 16 naar 15 units, en met `licht=2` naar 16;
  - het `grond=2`-anker voor de kinderkopjes is mee aangepast;
  - `tests/textureUnits.test.js` rekent nu met `licht=2` erbij.
- `src/waterReflection.js`: de spiegelpass verbergt ook ander water met het spiegelbeeld (`material.userData.waterPatched`,
  bv. de BatchedMesh `water` met een eigen/gekloond materiaal). Daarmee is de Feedback loop bij de Hoge der A weg
  (gecontroleerd met een `renderBufferDirect`-hook: 0 GL-fouten).
- Niet aangeraakt: facadegen/facades/facade3d/buildingDetails (vstijl), post.js en bomen (vblur).

## Test-URL's (http://localhost:5173)

- Alles aan, Grote Markt: `?x=47&z=113.5&h=0.14&time=12:00&licht=2&slijt=1&grond=2&spiegel=2&schaduw=2`
- Alles aan, Hoge der A (water, eerst Feedback loop): `?x=-545&z=84&h=-2.2&time=12:00&licht=2&slijt=1&grond=2&spiegel=2&schaduw=2`;
  zonder vlaggen `?x=-545&z=84&h=-2.2&time=12:00` (console moet schoon zijn)
- Autoschaduw (auto rijdt naar het zuiden, schaduw valt naar de camera):
  - zonder lagen: `?x=47&z=113.5&h=3.14&time=12:00&vervoer=auto`
  - met lagen: `?x=47&z=113.5&h=3.14&time=12:00&vervoer=auto&schaduw=2`
- Voetschaduw/contactschaduw: `?x=47&z=113.5&h=3.14&time=12:00&vervoer=lopen&schaduw=2`
- Rijden (calls): `?x=44&z=228&h=-0.47&time=12:00&vervoer=auto&schaduw=2&stats=1`; vergelijk `&lagenk=2&lagengo=0.2` (oude instelling)
- Zonstap: `?x=47&z=113.5&h=0.14&time=15:00&schaduw=2` met lopende klok; `__shadowcache.levels.swaps` loopt op, `sync` niet
- Alleen licht (was 17 units): `?x=47&z=113.5&h=0.14&time=12:00&licht=2`

## Zorgpunten

- **Eén tegel per kaart**: de hertekening valt in één frame (~70 calls, 0,7–1,6 ms CPU, gemeten op een gedeelde
  machine). Gemiddeld veel goedkoper, de piek is iets hoger. Is dat op een zwakkere machine zichtbaar, dan kan dichtbij
  in 1×2 stroken (2 frames) zonder veel extra calls. Niet gebouwd.
- **Dynamische laag ±80 m**: werpers verder weg (trein, politie) geven daarbuiten geen schaduw, net als voorheen. Elk frame
  wordt 2048² gewist en gevuld. De fill-kosten zijn klein, maar niet apart gemeten.
- **Van de zon afgekeerde vlakken** krijgen bij `schaduw=2` geen dynamische schaduw meer (alleen de VSM). Daar valt geen
  direct licht, behalve op blad met omslaand licht.
- **Kartelrand dichtbij**: de rand van harde schaduwen dichtbij (bv. de reclamezuil op de Grote Markt) toont een trapje
  op texelschaal. Dat zat er al bij `schaduw=2` (straal 1,2 texel aan de voet). Niet aangepakt.
- **Budget textuureenheden**: bgt-bestrating zit met `licht=2` weer op precies 16. Elke nieuwe sampler op belichte
  materialen (bv. een volgende Volta-vlag) breekt het weer; de test vangt alleen bgt-bestrating. Kandidaat om nog een
  eenheid te sparen: `uTownSky` en `uCityLight` (allebei een venster van 768 m rond de camera) in één textuur.
- **cellCull kloont materialen** (`userData.cellCullSource`). Wijzigingen op het origineel na het klonen
  (`defines.GTA_WATER_V2`, `setWaterOld`) gaan niet mee naar de kloon. Niet onderzocht of dat bij het water zichtbaar
  is. De Feedback loop is wel weg.
- `?lagen=0` tekent nu ook de dynamische laag niet (geen bewegende schaduwen in die meetstand).
- `shadow.isPointLightShadow = true` op het hulplicht blijft een three-r186-hack (zie het vorige rapport).

## Advies: welke vlaggen standaard aan

- **`spiegel=2`: aan.** Het is de enige vlag die duidelijk goedkoper is: minder calls (225 → 208), p95 25 → 13 ms
  (geen hik meer van de spiegelpass), en geen Feedback-loop-gevoeligheid.
- **`schaduw=2`: aan**, mits de gebruiker de lagen in het echt goed vindt.
  - Na deze ronde: ≤ 16 units (één sampler minder dan voorheen), +0 calls in stilstand, ~2,6 calls/frame bij 50 km/u,
    geen sync-hik bij een zonstap, en de spelerauto en voetgangers krijgen een scherpe contactschaduw.
  - GPU: ~+0,4–0,7 ms op dpr 2 (vorig rapport).
- **`licht=2`: pas aan na een meting op dpr 2 / een zwakkere GPU.** Units zijn nu in orde (16). Het kost een textuurlookup
  per pixel op elk belicht materiaal en bakpasses bij het verschuiven. Hier niet meetbaar duurder (+0,2 ms), maar het
  zit precies op de 16-grens.
- **`grond=2`: aan kan.** Neutraal in tijd, haalt juist samplers weg (14). Wel 2 scanarrays aan geheugen.
- **`slijt=1`: aan kan.** Geen samplers en geen calls erbij. +0,5 ms in deze meting is binnen de ruis, maar het zit in
  elke gevelpixel; eventueel eerst met de gebruiker op dpr 2 bekijken.

Mijn volgorde om standaard aan te zetten: `spiegel=2` → `schaduw=2` → `grond=2` → `slijt=1` → `licht=2`.
