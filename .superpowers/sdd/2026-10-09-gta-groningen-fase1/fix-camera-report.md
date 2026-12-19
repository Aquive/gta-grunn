# fix-camera: camera niet door gebouwen

Vraag gebruiker: "kan je de camera zo maken dat het niet door gebouwen gaat?"

## Wat
- **`src/lib/camClip.js`** (nieuw, puur): prisma-index over `city.buildings` (footprint × [grond, grond + hoogte + 0,6 m dakmarge]) plus de botsvlakken van gebakken panden (`botsingPolygons`, 1,5 m hoog; ringen met `open`/`minY`/`maxY` overgeslagen). Index in cellen van 32 m, opnieuw opgebouwd zodra `cityEpoch()` verandert (tegels). Grondhoogte lui per pand (`ringBase` met `groundLowY`).
  - `clipDistance`: 3 stralen van het draaipunt (schouder te voet, dak van de auto/bus: `chase.pivot`) naar de gewenste camera, midden + ±0,35 m dwars. Analytisch: muurdoorsnijding met hoogtecheck per gebouw, plus dakinval van boven. Kortste raakpunt − 0,4 m marge.
  - `smoothDistance`: inkorten direct (geen doorkijkframe), na 0,35 s vrij zicht langzaam terug (`1 − e^(−1,6·dt)`): geen pompen bij hoeken.
  - Near-vlak: 1 m (≈ 1 m breed aan elke kant) gaf doorkijk door zijmuren in stegen. Bij inkorten of een gevel < 1,4 m van de camera gaat `camera.near` naar 0,2 m, daarna terug. Werkt samen met `ov.js`/`torenUitzicht.js`, die near ook tijdelijk zetten: we zetten alleen terug als de waarde nog van ons is.
  - Het pand waarin de speler staat telt niet (Forum, torenomloop, dak). Daar doet `walk.clampCamera` (lib/walkables) zoals eerst de gevel en het plafond; die draait na de occlusie.
- **`src/camera.js`**: volgcamera geeft `pivot` (draaipunt zonder vooruitkijken) en `look` (kijkpunt) prijs.
- **`src/main.js`** (~10 regels): `camClip.restore` vóór de volgcamera (zijn eigen demping loopt ongeklemd door, zodat we niet in elkaar grijpen), `apply` erna, `idle` bij freecam/zweefvliegen. Geldt voor te voet, auto, bus, fiets en boot (allemaal via `chase`/`walkChase`). `?debug=1` → `__game.camClip`.
- **`?camclip=0`** = oud gedrag.
- `docs/map.md`: rij toegevoegd.

## Wat telt niet
Bomen, lantaarns, borden en andere props tellen niet (zat niet in de index). Er is dus ook geen half-doorzichtig maken nodig. Bruggen en luifels tellen ook niet mee (zie open punten).

## Metingen (echte GPU, poort 5360)
- Zwanestraat, auto: `apply` gemiddeld **0,009 ms**/frame (slechtste 0,1 ms = timerresolutie); camera 241/241 frames buiten elk gebouwprisma; 9416 prisma's.
- Kleine Kromme Elleboog, te voet met muis rondslepen: **0,015 ms**/frame, 0 frames in een gebouw; camera ingekort tot ~3–4 m, near 0,2. Controleshot: speler in beeld tegen de gevel, zijmuur netjes dichtbij zonder doorkijk.
- Geen consolefouten.

## Tests
`tests/camClip.test.js` (14): inkorten bij een muur, vrij zicht, hoek (dikte via zijstralen), boven een laag pand vs. ertegen, dakinval van boven, speler binnen een pand, wallClearance, smoothing (direct in, langzaam uit), createCamClip (verplaatsen, lookAt, near, restore/idle), invoer, `?camclip=0`. Samen met camera/forumBinnen/torenUitzicht/martinitorenPand: 65 groen. De volledige suite heb ik niet gedraaid; die draait bij het landen.

## Spawn-URL's (stegen en binnenplaatsen)
- Kleine Kromme Elleboog (te voet E): http://localhost:5173/?fresh=1&x=-311&z=97&h=90
- Zwanestraat: http://localhost:5173/?fresh=1&x=-150&z=121&h=0
- Haaksgang: http://localhost:5173/?fresh=1&x=-415&z=272&h=0
- Speldemakersgang: http://localhost:5173/?fresh=1&x=-534&z=143&h=0
- Rectorsgang: http://localhost:5173/?fresh=1&x=-227&z=101&h=0
- Donkersgang: http://localhost:5173/?fresh=1&x=172&z=245&h=0
- Hopmansgang / Brouwersgang (hofjes): http://localhost:5173/?fresh=1&x=484&z=149&h=0
- Grote Gang / Kleine Gang (gangen met hofjes): http://localhost:5173/?fresh=1&x=571&z=183&h=0
- Kruithuisgang: http://localhost:5173/?fresh=1&x=-320&z=515&h=0
- Vergelijken met het oude gedrag: zelfde URL + `&camclip=0`.

## Open punten / zorgen
- **Bruggen**: niet meegenomen. Varend onder een brug blijft de bestaande `surfaceY`-klem de camera boven het dek zetten (al zo vóór deze fix). Oplossing: brugdekken als dunne prisma's met onder- en bovenkant toevoegen.
- **Luifels van gebakken panden**: niet meegenomen; ze staan laag en dicht op de gevel, dus de camera komt er zelden in.
- **Winkels** zijn niet betreedbaar (alleen etalage-interieur), dus daar valt niets te doen. In het Forum en op de toren werkt het: het eigen pand telt niet en `clampCamera` doet de rest.
- **Dakvorm**: de top is `height + 0,6 m`. Bij hoge zadeldaken kan de camera vlak boven de nok nog net door het dakvlak. Wil je het exacter, gebruik dan de dakgeometrie uit buildings.bin.
- **Forum-footprint** wijkt af van het model (`pandBotsingVervangt`). Buiten bij het Forum kan de camera daardoor iets te vroeg inkorten.
- **Heel kort ingekort** (rug tegen de muur, < ~1 m): de camera zit dan vlak achter het hoofd. Een volgende stap kan zijn dat de camera dan omhoog schuift (over de schouder).
