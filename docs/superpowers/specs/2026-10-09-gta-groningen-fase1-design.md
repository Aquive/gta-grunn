# GTA Groningen – fase 1: stad en rijden

Datum: 2026-10-09
Status: concept ter review

## Doel

Een browsergame in GTA 3-stijl waarin je met een auto door de Groningse binnenstad
rijdt. De stad wordt opgebouwd uit OpenStreetMap-data, de bekende landmarks zijn
handmatig uitgewerkt zodat Groningers ze direct herkennen. Fase 1 levert een
speelbare, herkenbare stad met goed rijgevoel. Verkeer en missies volgen in fase 2.

Succes: iemand uit Groningen opent de pagina, rijdt van de Grote Markt via de
Vismarkt naar de Der Aa-kerk en zegt "dat is 'm" zonder uitleg.

## Scope

**Gebied:** de binnenstad binnen de Diepenring, bbox
lon 6.5560–6.5760, lat 53.2130–53.2240 (circa 1,3 × 1,2 km). Een smalle rand
buiten de Diepenring wordt meegeladen zodat de grachten zichtbaar zijn.

**In fase 1:**
- Data-pipeline die OSM-data omzet naar één `public/city.json`.
- 3D-wereld: wegen, gebouwen met hoogte, water (Diepenring), groen, kinderkopjes-plein.
- Zes handgemaakte landmarks: Martinitoren, Forum, Academiegebouw, Der Aa-kerk,
  Stadhuis, Vismarkt-bestrating.
- Eén bestuurbare auto met arcade-fysica en botsingen tegen gebouwen en water.
- Chase-camera achter de auto, HUD met snelheid en minimap.
- Statische site, draait via `npm run dev` en als build op GitHub Pages.

**Niet in fase 1 (fase 2):** fietsers, bussen, voetgangers, politie, missies,
score, geluid, dag/nacht.

## Beslissingen

| Keuze | Besluit | Reden |
|---|---|---|
| Kaartbron | OSM-API `/api/0.6/map` in vier tegels, eenmalig bij build | Overpass was tijdens de verkenning twee keer overbelast; de OSM-API werkte direct (2039 wegen/gebouwen per tegel). |
| Kaart laden | Voorgebakken `city.json`, geen runtime fetch | Snel, geen externe afhankelijkheid tijdens demo. |
| Renderer | Three.js, geen game-engine | Voldoende voor blokkenstad, kleine bundel, veel voorbeelden. |
| Fysica | Eigen 2D arcade-model, geen fysica-engine | Rijgevoel is afstembaar met vijf parameters; echte fysica is overkill. |
| Camera | Schuine chase-camera (GTA 3-stijl) | Gebruikerskeuze; Martinitoren moet uitsteken. |
| Build | Vite + vanilla JS (ES modules) | Minimale opzet, snelle hot reload. |
| Tests | Vitest voor pipeline en fysica, Playwright-screenshots voor rendering | Logica is unit-testbaar; beeld wordt visueel beoordeeld. |

## Architectuur

```
scripts/build-city.mjs   OSM → public/city.json   (Node, draait eenmalig)
src/
  main.js         opstart: laadt city.json, maakt scene, start game-loop
  coords.js       projectie lon/lat → meters rond Grote Markt (gedeeld door script en game)
  world.js        bouwt meshes uit city.json
  landmarks.js    handgemaakte landmark-geometrie, vervangt OSM-footprint
  car.js          auto-state, input, fysica-stap
  collision.js    2D-botsingstest auto tegen polygonen
  camera.js       chase-camera
  hud.js          snelheid + minimap (canvas 2D)
  input.js        toetsenbord (WASD/pijltjes), touch later
public/city.json  gegenereerde kaart
tests/            Vitest
```

Elke module exporteert één fabrieksfunctie of pure functies en kent alleen
`city.json`-structuren en Three.js; geen module importeert `main.js`.

## Componenten

### 1. Data-pipeline (`scripts/build-city.mjs`)

Input: bbox, vier tegels van de OSM-API, User-Agent `gta-grun/0.1`.
Stappen:
1. Download elke tegel naar `.cache/osm/` (overslaan als aanwezig).
2. Parse XML (`fast-xml-parser`), voeg nodes en ways van alle tegels samen op id.
3. Projecteer elke node met `coords.project()` naar `{x, z}` in meters;
   oorsprong Grote Markt (53.2194, 6.5665), noorden = -z.
4. Classificeer ways:
   - `road`: `highway` in {primary, secondary, tertiary, residential,
     unclassified, living_street, service}. Breedte per type (service 4 m,
     residential 6 m, tertiary 8 m, primary 10 m).
   - `pedestrian`: `highway` in {pedestrian, footway}; breedte 3 m; eigen kleur.
   - `cycleway`: `highway=cycleway`; breedte 2 m.
   - `building`: tag `building`. Hoogte: `height` (meters) → anders
     `building:levels × 3,2 m` → anders 9,6 m. Dak: `roof:shape` onthouden.
   - `water`: `natural=water` of `waterway=canal/river` (gesloten of als strook 10 m).
   - `green`: `leisure=park`, `landuse=grass`, `natural=wood`.
   - `plaza`: `highway=pedestrian` met `area=yes` of `place=square`.
5. Gesloten polygonen controleren (eerste node = laatste node), anders overslaan.
6. Landmark-footprints markeren op basis van OSM `name` (zie landmarks).
7. Schrijf `public/city.json`:

```json
{
  "origin": {"lat": 53.2194, "lon": 6.5665},
  "bounds": {"minX": -700, "maxX": 700, "minZ": -650, "maxZ": 650},
  "roads":     [{"id": 1, "kind": "residential", "width": 6, "name": "Oude Boteringestraat", "points": [[x,z], ...]}],
  "buildings": [{"id": 2, "height": 12.8, "landmark": null, "footprint": [[x,z], ...]}],
  "water":     [{"id": 3, "polygon": [[x,z], ...]}],
  "green":     [{"id": 4, "polygon": [[x,z], ...]}],
  "plazas":    [{"id": 5, "name": "Vismarkt", "polygon": [[x,z], ...]}],
  "spawn":     {"x": 0, "z": 30, "heading": 0}
}
```

Doelgrootte onder 2 MB; coördinaten afgerond op 0,1 m.

### 2. Wereld (`world.js`)

- Grond: één groot vlak in asfaltgrijs-beige (trottoirkleur).
- Wegen: elke polyline → `ShapeGeometry`-strook van gegeven breedte, iets boven
  de grond (y = 0,02) tegen z-fighting; `road` donkergrijs, `pedestrian` lichter
  met klinkertint, `cycleway` roodbruin (Gronings fietspad).
- Gebouwen: `ExtrudeGeometry` per footprint, hoogte uit data. Kleur per gebouw
  uit een palet van 8 baksteen- en pleistertinten, deterministisch op id, zodat
  de stad niet knippert bij herladen. Gebouwen met `landmark` worden
  overgeslagen en door `landmarks.js` geplaatst.
- Water: polygonen op y = -0,3, blauwgroen, lichte transparantie.
- Groen: polygonen op y = 0,01, grasgroen; Noorderplantsoen ligt deels buiten
  bbox en valt dus weg, Martinikerkhof en kleine plantsoenen blijven.
- Plazas: Vismarkt en Grote Markt krijgen een kinderkopjes-materiaal
  (procedurele textuur via canvas: donkere voegen op steentint).
- Licht: hemisferisch + één directioneel met schaduw op laag niveau.

Prestatiegrens: onder 300 draw calls door gebouwen per kleur te mergen met
`BufferGeometryUtils.mergeGeometries`.

### 3. Landmarks (`landmarks.js`)

Elke landmark heeft een OSM-naam om te matchen, een handgemaakte mesh en een
positie uit de footprint-centroid. Als een naam niet in de data gevonden wordt,
wordt de landmark op een hardcoded coördinaat gezet en gelogd.

| Landmark | Vorm | Opvallend |
|---|---|---|
| Martinitoren | Vierkante schacht 20 m breed, drie trappen smaller, totaal 97 m, groene spits | Hoogste object, oriëntatiepunt |
| Martinikerk | Footprint uit OSM, hoogte 25 m, zadeldak | Verbonden aan toren |
| Forum Groningen | Footprint uit OSM, 45 m, schuine zijvlakken via taps toelopende extrude | Lichtgrijs beton |
| Academiegebouw | Footprint uit OSM, 20 m, twee torentjes 32 m, roodbruin | Op Broerstraat |
| Der Aa-kerk | Footprint uit OSM, 22 m, toren 76 m met gele bakstenen en groene spits | Tegenover Vismarkt |
| Stadhuis | Footprint uit OSM, 18 m, witte pleisterkleur, pilaren als cilinders aan voorkant | Grote Markt westzijde |

### 4. Auto en fysica (`car.js`, `collision.js`)

State: `{x, z, heading, speed, steer}`. Stap per frame met vaste dt (1/60 s,
accumulator):

- Gas/rem: `speed += accel × dt`, max 28 m/s (100 km/u), achteruit max 8 m/s.
- Rolweerstand en rem: `speed -= drag × speed × dt`, handrem verdubbelt drag.
- Sturen: `steer` interpoleert naar input met maximaal 35°, afnemend bij
  snelheid (`maxSteer / (1 + speed/20)`). `heading += speed/wheelbase × tan(steer) × dt`.
- Drift: laterale snelheid als aparte component, afgebouwd met `grip`; handrem
  verlaagt grip tijdelijk.
- Botsing: auto als rechthoek 4,2 × 1,9 m, tegen gebouw-footprints en water
  via separating-axis test op polygonen binnen een grid-cel van 50 m. Bij raak:
  terugzetten naar vorige positie, snelheid × -0,3. Dit houdt de auto uit
  gebouwen en uit het water.
- Parameters in één `TUNING`-object zodat afstemmen snel gaat.

### 5. Camera, HUD, input

- `camera.js`: positie 7 m achter en 3,5 m boven de auto, kijkpunt 1 m boven
  de auto, zachte interpolatie (lerp 0,1 per frame) zodat bochten vloeiend volgen.
- `hud.js`: snelheid in km/u rechtsonder; minimap linksonder op een 2D-canvas
  van 200 × 200 px die wegen en water tekent uit `city.json` en de auto als
  driehoek.
- `input.js`: WASD en pijltjes, spatie handrem, R respawn op `spawn`.

## Foutafhandeling

- Pipeline: ontbrekende tegel of HTTP ≠ 200 → stop met duidelijke melding en
  bbox; nooit een half `city.json` schrijven (schrijf eerst naar tmp, dan rename).
- Pipeline: ongeldige polygonen (minder dan 3 punten, niet gesloten) overslaan
  en tellen; teller in de samenvatting aan het eind.
- Game: `city.json` laadt niet → tekst op scherm "Kaart kon niet laden, draai
  `npm run build:city`"; geen stille lege wereld.
- Game: landmark niet gevonden → fallback-coördinaat en `console.warn`.
- Auto buiten `bounds` → onzichtbare muur (positie clampen).

## Testen

**Vitest (`tests/`):**
- `coords.test.js`: Grote Markt → (0,0); 1 km noord → z ≈ -1000 ± 2 m.
- `classify.test.js`: tags → kind en breedte; hoogte uit `height`,
  `building:levels`, fallback.
- `polygon.test.js`: gesloten-check, centroid.
- `car.test.js`: gas → snelheid stijgt, nooit boven max; sturen bij snelheid 0
  verandert heading niet; botsing zet terug en keert snelheid om.
- `collision.test.js`: rechthoek tegen polygoon raak/niet raak.

**Visueel (Playwright):** script dat de dev-server start, screenshot maakt vanaf
spawn en vanaf drie vaste punten (Vismarkt, Academieplein, Forum). Screenshots
in `docs/screenshots/` ter beoordeling; geen automatische pixelvergelijking.

**Prestatie:** 60 fps op een MacBook in Chrome, gemeten met `stats.js` in
dev-modus.

## Fase 2 (buiten deze spec)

Fietsers en bussen die het wegennet volgen, voetgangers in de Herestraat,
bezorgmissies tussen landmarks met timer en score, geluid. Fase 2 bouwt op
`city.json` en `car.js` zonder die te wijzigen; het wegennet in `city.json`
bevat al de puntenlijsten die verkeer nodig heeft.
