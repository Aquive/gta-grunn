# fix-artefacten: renderartefacten bij het lopen

Melding: "veel bij het lopen zie ik artifacts, nu bij de wagens in het plantsoen". Ook gemeld: verticale zwarte lijn op
het Waagplein (agent ansicht) en dunne zwarte stippellijntjes in de hoeken van het Academiegebouw.

## Werkwijze
- Bekeken met een vaste camera via `?campos=…&look=…` en `__setCamPose`. Per standpunt zijn reeksen van 2 à 3 frames
  gemaakt met 3–4 cm camerastap, op 1280×720 met dpr 2 en `?dynres=0`. Daarbij werd de post-processing in dezelfde
  sessie omgeschakeld (`__post.configure`: volledig / zonder CAS / zonder AO / uit) en de AO-buffer los bekeken
  (`__post.debug = 'ao'`). Alles liep via browserlock met `GPU_ARGS`.
- Lijnen zijn opgespoord door in de browser alle LineSegments uit te zetten en daarna te zoeken welk segment op de
  schermpixel lag. Wagens: Wokwagen Wim (−715,3; −495,6), Poffertjes van Pien (−749,6; −499,9).
- Isolatie bij de wagens: zonder AO en met post uit was het beeld rustig. CAS gaf geen zichtbaar verschil. De
  artefacten kwamen dus vooral van de AO (plus enkele echte z-fights in de festivalgeometrie).

## Per artefact

### 1. AO-korrel en zwarte vlekken rond randen (hoofdoorzaak "bij het lopen")
- Plek: overal met contactschaduw, het sterkst bij het luik en toonbankje van de foodtrucks en de toonbanken van de
  kramen. `?campos=-720.5,1.7,-498.5&look=-715.3,1.8,-495.6`, te voet `?x=-724&z=-494&h=1.57`.
- Oorzaak: de draaiing van de 10 AO-monsters kwam per pixel uit een ruisfunctie (interleaved gradient noise) die niet
  periodiek is over 4×4 pixels. De 4×4-blur middelde die ruis daardoor niet uit. Met de hoge versterking
  (aoGain 3,2 × aoDay 1,5) bleef er een vlekkerige, korrelige halo over met zwarte stippen langs randen. Het patroon
  ligt vast op het scherm en kroop dus over de geometrie bij elke camerabeweging.
- Oplossing (`src/post.js`): de draaiing komt nu uit een 4×4-Bayerpatroon (`bayer4`). Elk 4×4-venster van de blur
  bevat alle 16 draaiingen precies één keer, dus op vlakke stukken blijft geen ruis over. Daarnaast wordt de
  contactschaduw nooit meer dan 80 % donker (`min((1-ao)*aoK, .8)`), zodat losse AO-pixels op dunne randen geen
  zwarte stippen meer worden. Pure tegenhanger: `aoRotationIndex` in `src/lib/post.js`, met een test.
  Kosten: gelijk (zelfde taps en passes).

### 2. Tekst en spiegelbeeld wisselend op festivalborden (z-fighting)
- Plek: naamborden boven kramen, bars, spiegeltent, tenten, podium en kassa. De gebruiker zag "Poffertjes van Pien"
  gespiegeld vanaf de voorkant (`?x=-743&z=-498&h=1.3`).
- Oorzaak: `sign()` in `src/festival.js` maakte voor- en achterplaat in exact hetzelfde vlak. Het materiaal is
  dubbelzijdig, dus beide platen vochten om de diepte.
- Oplossing: de achterplaat ligt nu `SIGN_GAP` (2 cm) naar achteren.

### 3. Coplanaire vlakken in festivalobjecten
- Plek: kopse kanten van de foodtrucks (chassis tegen laadbak en cabine, ook de zijkant van de cabine), hoeken van de
  podiumbalken en de bovenkant van de zijwanden onder het toonbankblad van de kramen.
- Oorzaak: dozen met dezelfde buitenmaat in hetzelfde vlak.
- Oplossing: het chassis ligt 5 cm naar binnen, de voor- en achterbalken van het podium lopen tussen de zijbalken, en
  de toonbank van de kraam past tussen de zijwanden. Bewaker: `tests/festivalDepth.test.js` zoekt met
  `lib/coplanar.js` in elk festivalobject naar vlakken die dezelfde kant op kijken en elkaar overlappen. Onderkanten
  op de grond tellen niet mee. De test controleert ook `SIGN_GAP` bij verschillende draaiingen.

### 4. Verticale zwarte lijn over het hele beeld op het Waagplein
- Plek: `?x=-8&z=60&h=0`, in de auto, en in de ansichtkaart. Lijn op schermkolom x≈740.
- Oorzaak: de hoeklijn (`gevel-randen`) van pand 0014100010927611 (Waagstraatcomplex, hoek (−7,32; 64,92), 0–19,6 m).
  De chasecamera stond ín dat pand. De muren (FrontSide) worden van binnen niet getekend, maar de randlijn wel.
  Gestippeld doordat de lijn half wegvalt achter de bestrating.
- Oplossing, generiek:
  - `FastEdgesGeometry(geo, 40, { faceNormals: true })` geeft per rand de normalen van beide vlakken mee (Int8, 6
    byte per hoekpunt).
  - `hideBackEdges(material)` in `src/depth.js` knipt een rand weg als beide vlakken van de camera af kijken.
  - Van buiten verandert er niets; van binnen in een pand verdwijnen de lijnen.
  - Toegepast op `gevel-randen` (world.js, nu met gedeeld materiaal per kleur), `gevel-topgevel-randen` (facades.js)
    en `landmark-randen` (landmarks.js).

  Sinds camClip (fase1) komt de chasecamera zelden nog in een pand. Vrije camera, ansichtkaart en inspectiecamera
  kunnen dat nog wel.
- Controle: `?campos=-8,4.2,68.6&look=-8,2.5,40` (camera in het pand) geeft geen lijn meer.

### 5. Dunne gestippelde verticale lijntjes in hoeken (Academiegebouw, Herestraat van binnen)
- Plek: `?x=-214&z=40&h=-0.44`.
- Oorzaak, twee mechanismen:
  - Panden met een gebakken model (`b.pand3d`) houden hun BAG-schil (fitShells duwt hem net achter het model). De
    randlijnen van die schil prikten door het model heen.
  - Hetzelfde verschijnsel als bij 4 wanneer je van binnen kijkt.
- Oplossing:
  - `world.js` maakt randlijnen alleen nog van panden zonder gebakken model (`edgeSourceGeometry`). Dat geldt voor de
    gevelstijlen en voor de Grote Markt-wand; de daklijsten en trapgevels van de Grote Markt houden hun randen.
  - Daarnaast `hideBackEdges` (zie 4).
- Controle: bij de academie (na het landen in fase1) zijn in de hoeken geen stippellijnen meer te zien.

### 6. Knipperende randen bij alpha-test (letters, borden, haar, vleugels)
- Plek: gevelletters (`signs.js`, Herestraat-opschriften), NDW-borden (`verkeersborden.js`), haar/kaarten van de
  voetgangers (`peopleLeuven.js`), vleugels (`dieren.js`).
- Oorzaak: ondoorzichtige `alphaTest` zonder alpha-to-coverage. Bij MSAA (kwaliteit hoog) kruipen die harde randen
  bij beweging.
- Oplossing: `alphaToCoverage: true`. Zonder MSAA is dat gelijk aan de gewone alphaTest (zelfde drempel), dus geen
  regressie op standaard/laag. Bewaker: `tests/artefacten.test.js` (bronscan). Bladeren (`treeModels`) en impostors
  hadden het al.

## Niet veranderd / bekeken
- CAS (sharp 0,55): bij de wagens geen zichtbaar verschil met en zonder. Niet verzwakt.
- Schaduw: met VSM en de schaduwcache (statisch + dynamisch) zag ik op deze plekken geen acne of flikkering. De
  bias-instellingen zijn niet aangeraakt.
- Anisotropie staat al op 4–8 voor grond-, gevel- en atlastexturen.
- MSAA: hoog = 4 samples in het post-doel. Standaard heeft geen MSAA. Dat is bewust (kosten) en niet aangepast.

## Draw calls / fps
- Geen nieuwe meshes of passes: draw calls gelijk. Waagplein-standpunt: 187 calls, 60 fps (`?stats=1`).
- Extra geheugen: randlijnen 6 byte per hoekpunt (Int8-normalen).
- Shader: AO even duur (Bayer i.p.v. hash). De lijnvertexshader heeft 2 dot-producten meer.
- De fps-waarden op de screenshots na een teleport (27–36 fps, traagst 333 ms) komen van het streamen en compileren
  na de sprong, niet van deze wijziging.

## Veranderd in post.js en depth.js
- `post.js`: AO-draaiing via `bayer2`/`bayer4` (4×4-Bayer) en contactschaduw hoogstens 80 % in de grade-pass.
- `depth.js`: nieuwe export `hideBackEdges(material)`. `pullTowardCamera` is ongewijzigd.

## Tests
- `npx vitest run tests/fastEdges.test.js tests/depth.test.js tests/layers.test.js tests/festival.test.js tests/festivalDepth.test.js tests/post.test.js tests/artefacten.test.js tests/facades.test.js tests/monumenten.test.js tests/streetRef.test.js`:
  allemaal groen. Nieuw: festivalDepth (14), artefacten (1), fastEdges faceNormals (3), post AO-patroon (1).

## Testen op http://localhost:5173
- Wagens: `?x=-724&z=-494&h=1.57` (uitstappen, langzaam langs het luik). Contactschaduw onder het toonbankje is
  egaal, zonder korrel of zwarte vlekken. Kraam: `?x=-745&z=-501&h=1.87` (bord leest goed, toonbank zonder vlekken).
- Waagplein: `?x=-8&z=60&h=0`; ansichtkaart (I) en vrije camera in een pand: geen zwarte lijn meer.
- Academiegebouw: `?x=-214&z=40&h=-0.44`, hoeken voorbouw/binnenplaats.
- Kerstmarkt: `?x=121&z=78`. Herestraat: `?x=44&z=228&h=-0.47` (letters op de gevels).

## Zorgen / open
- "Herestraat `?x=20&z=150`" uit de docs spawnt nu ín een pand (camera ziet vloer en achterkanten); spawnlink in docs
  verouderd.
- Op de Grote Markt-wand vallen de randlijnen van panden met een gebakken model nu weg. Dat is bedoeld: het model
  heeft eigen detail.
- Kwaliteit standaard heeft geen MSAA. Daar blijven geometrieranden en alpha-randen trapjes vertonen. Een goedkope
  FXAA/SMAA-pass zou daar helpen (+1 pass) en staat niet in deze taak.
- AO-sterkte (aoGain 3,2) is niet aangepast. Na de ruisfix ziet hij er egaal uit; zwakker zetten is een smaakkeuze.
