# Groninger Forum (Nieuwe Markt 1)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/forum.mjs` → `public/models/forum.glb`.
Eén knoop `forum` op de landmark-footprints `5143` en `6329` (OSM, beide `landmark: 'forum'`); geen BAG-schil.
`markPanden` zet `pand3d`, waardoor `buildLandmarks` de oude extrusie (`forum` in `src/landmarks.js`) overslaat.
Met `?panden=0` komt de oude extrusie terug (gecontroleerd: `.cache/panden/forum/nul-1.png`).
Test: `tests/forumPand.test.js`.

NL Architects, 2019. Gestapeld volume met schuine vlakken, bekleed met beige-grijze natuursteen, verspreide ramen,
trapsgewijze glasbanden langs het roltrappenatrium, dakterras met glazen balustrade en cortenstalen pergola.

## Volume

Het volume is de **3D BAG LoD2.2-geometrie** van pand `0014100022188313` (CC BY 4.0), uitgepakt naar
`scripts/bake/forum-3dbag.json` (lokale meters, y boven maaiveld 3,81 m NAP; 92 vlakken).

| Onderdeel | Maat | Bron |
|---|---|---|
| Dakrand | 48,4 m, parallellogram (220,4; 61,0) – (222,8; 70,3) – (257,6; 63,2) – (288,8; 43,1) – (284,9; 28,0) – (250,5; 41,7) | 3D BAG, AHN4-DSM (48–50 m incl. balustrade) |
| Schuin noordwestvlak | van de dakrand tot ~3 m bij de noordwesthoek, helling ~71° | 3D BAG (LiDAR-dakvlak), DSM-gradiënt |
| Schuin zuidoostvlak | van de dakrand tot de grond bij (298; 63) | 3D BAG, DSM |
| Dakterras | verdiept deel op 44 m met trap (de "NOK") | 3D BAG, Commons 85793501, 175308106 |
| Balustrade | glas 1,25 m rond de dakrand | Commons 175308108 |
| Pergola | ~6 × 4 × 3,6 m, cortenstaal | Commons 175308108, 85793501 (plaats geschat) |
| Ramen | rijen op 6,4 / 10,4 / … / 45,4 m, 1,5 m hoog, 1,8–3,6 m breed; kopgevels 2–3 per rij | Commons 175308108, 190602964, 195990931 |
| Glasbanden | noord: 5 banden 12–40 m plus plint; noordwestvlak schuin vervolg; zuid gespiegeld; zuidoostvlak één schuine band | Commons 175308108, 128520956, 101762837 |

## Tweede ronde (forum2)

- **Vorm** (`scripts/bake/forum-vorm.mjs`, `forumLod()`): de onderste noordoosthoek ligt `LEAN` = 9 m naar binnen,
  langs de oostkop (vlak 14). Vlak 65 (noordgevel) knikt daardoor langs de diagonaal NO-boven → W-onder: driehoek 92
  helt over, driehoek 65 blijft loodrecht. Het botsvlak (3D BAG-footprint) schuift mee, zodat je onder de overhang
  kunt lopen. Maat geschat: silhouet van de noordoostrand en de linkereinden van de glasbanden op 175308108 liggen
  bij 9 m allebei recht boven elkaar (terugprojectie); Commons 77136967 toont dezelfde knik vanaf de straat.
- **Glasbanden** (`BANDS2` in `forum.mjs`): één doorlopend figuur per lange zijde in een gevelvlak (u, h)
  (`groepFrame`: u langs vlak 65/72, h = hoogte), per LoD-vlak bijgesneden (Sutherland–Hodgman op de driehoeken) en
  3 cm vóór de steen gelegd, met donker kader en stijlen om de ~1,75 m. Zo lopen de banden over de knik naar het
  schuine vlak door en gaan de stijlen daar scheef staan, zoals op de foto. Per stijlvak × verdieping één ruit (eigen
  kamer in de glasshader). Noordmaten: terugprojectie van 175308108 op het volume, afgerond op de verdiepingen:
  A 35,4–39,6 m (u 5–64), trap A→B, B 27,2–31,4 (u 6–57), daaronder u 33–53 tot 22,9, trap B→C, C 14,4–21,6
  (dubbelhoog), schuine band D rechtsonder, plint (glaspui tot de grond) u 10–33 tot 14,4 m, donkere strook
  41,4–42,8 m. Zuid: geen sluitende pose; figuur gespiegeld naar Commons 128520956 (geschat), plint 0,3–5,4 m.
- **Steen**: nieuw materiaal `steenplaat` (`scripts/bake/kit.mjs`) met patroon 3 in `src/panden.js`: platen
  1,2 × 0,6 m, stootvoegen per laag willekeurig verspringend, open voeg 12 mm, per plaat een eigen tint
  (±10 %), zelfde box-filter tegen moiré als de baksteen. Kleur warmer (`9d917f`). Andere panden houden
  `natuursteen` zonder patroon.
- **Balustrade**: licht groenblauw (`b4e3d6`, `schrijnwerk`, niet metaalachtig) 1,3 m met dunne bovenregel: van ver
  zichtbaar als de lichte band op de foto's.
- **Entrees** op de koppen (vlak 10 en 14) passen zich aan de breedte onderaan aan (vlak 14 is smaller geworden).
- Standpunt 1 opnieuw gezet: de drie zichtbare dakhoeken passen nu binnen ~5 px (fov 41, look 265,24,64).

## Binnen (forum-binnen)

Het Forum is betreedbaar: `src/lib/forumBinnen.js` (puur: plattegrond, vloerkeuze, botsvlakken, lift, camera) en
`src/forumBinnen.js` (mesh). `?forumbinnen=0` = oud gedrag (dicht botsvlak, geen interieur). Test:
`tests/forumBinnen.test.js`.

- **Assen:** u langs het gebouw vanaf de westkop (O = 221,6; 65,65 → oostkop), v dwars (positief = zuid). Hoogtes
  boven de voet van het model (`forumBaseY`, zelfde rekensom als `buildPanden`).
- **Binnenring:** dakrand (3D BAG vlak 90) ∩ footprint met overhang, 1,2 m ingesprongen. De binnenwanden staan dus
  loodrecht binnen de schuine/overhellende gevels.
- **Ingangen:** west (kop aan de Martinitoren-kant, het bestaande deurgat in vlak 10), noord (glaspui aan de Nieuwe
  Markt, plint u 40–62, waar de echte glazen pui tot de grond loopt) en oost (kop aan de Schoolstraat, deurgat in
  vlak 14). Elke ingang heeft een echte schuifdeur (ronde 3, `DOOR` in `lib/forumBinnen.js`: opening 2,6 × 2,6 m midden op de ingangsas, kozijn, twee open deurbladen voor het zijglas, bovenlicht); de glaswand ernaast is een botsvlak (`forumColliders` 2b), dus alleen door de deur kom je binnen. Het bakscript sneed hem uit het glas van west (vlak 10) en oost (vlak 14) in `glazing()` en uit de noordelijke plintband (`bandOverlay`, `dd`); de binnenpui aan de noordkant is bij de ingang open. Achter elke deur
  staan een even aantal paaltjes (de deur staat tussen de middelste twee): te voet kun je erdoor, met de auto niet. De plaats van de deuren op de gevel (west = Nieuwe Markt-kant/Martinitoren, noord = Nieuwe Markt, oost = Schoolstraat-/Oude Kijk in 't Jatstraat-kant) is geschat; de maten van de deur zijn geschat (schuifdeuren, Commons 130175241 toont de westentree). **Oude Boteringestraat:** die ligt in de data ~350 m
  westelijk (x ≈ −100), niet aan het Forum; de westkop aan het plein bij de Martinitoren is gekozen.
- **Botsing:** de footprint-ring van het model krijgt `open(actor)` (`lib/collision.js` `inBand`): binnen de
  binnenring/een ingang of boven de begane grond botst hij niet; dan gelden de binnenwanden (0,6 m achter de
  binnenring, met deuropeningen en een latei voor wie hoger staat), balustrades rond het atrium (hoogteband per
  verdieping, open waar een roltrap aankomt), roltrapzijden, lift, balie, bar, dakbalustrade en de wanden van het
  verdiepte dakterras.
- **Vloeren:** begane grond (0,25 m boven y0, boven de straatlagen), 1e (5,4 m) en 2e verdieping (10,2 m) beloopbaar;
  14,6 / 19,0 / 23,4 / 27,8 m alleen beeld; atriumplafond met daklicht op 32,2 m. `floorY(x, z, yHint)`: het hoogste
  oppervlak hooguit 0,8 m boven je voeten (roltrap/trede op), anders het dichtstbijzijnde (vallen, met zwaartekracht
  via `fallStep`). Dak en interieur lopen nooit door elkaar (grens 38 m).
- **Atrium en roltrappen:** gat [u 22–40] × [v −5…3] op elke verdieping, met om en om een bordes aan de west- en
  oostkant. E1 gaat van de begane grond (u 35,3) naar het westbordes van de 1e (u 26), E2 van daar naar het
  oostbordes van de 2e (u 36), daarboven zigzaggen E3–E6 (beeld) tot 27,8 m: van opzij een kriskras zoals op de
  foto's. Witte dichte zijkanten, glazen balustrade met zwarte leuning.
- **Lift** (u 35, v 5,5; deur aan de noordkant): **E** bij de deur → dakterras (44 m), daar E → begane grond. De
  prompt komt via `interact.setExtra` (`src/interactions.js`).
- **Dakterras:** het verdiepte terras (3D BAG vlak 81, 44 m) met de tribune op het schuine vlak 83 (10 treden van
  0,44 m tot de dakrand op 48,4 m), terrastafeltjes en een donker lifthuis. Boven: glazen balustrade (model).
- **Inrichting:** balie bij de westingang, café met bar en tafeltjes achter de glaspui (oostkant), op de 1e
  donkergroene boekenkasten en een leeshoek op bruin tapijt, op de 2e banken, een lamellenwand langs de zuidkant van
  het atrium, lichtlijnen in de plafonds.
- **Licht en kosten:** één opake mesh met emissie uit de vertexkleur (binnenlicht, ook 's nachts) en één glasmesh:
  +2 draw calls, alleen zichtbaar als de speler binnen of op het dak is; buiten 0. ~3,8k driehoeken, bouwen ~7 ms.
  Binnenmodus (binnen, onder het dak): `camera.far` 1500 → 260 m, de stad daarachter valt weg.
  Meting (headless, echte GPU, 12:00): atrium 170 calls, 60 fps; zelfde plek met `?forumbinnen=0` 295 calls, 46 fps;
  dakterras 165–290 calls, 45–53 fps (volle stad in beeld); buiten bij de westingang 60 fps, interieur onzichtbaar.
- **Spawn:** een spawn in het Forum zet de auto buiten de westingang en de speler te voet op de plek;
  `&fy=<m>` = hoogte boven de begane grond (5.4, 10.2, 44 = dakterras).

**Gezien** (Commons, zie bronnen): het hoge witte atrium met kriskras-roltrappen (dichte witte zijkanten, glazen
balustrade, zwarte leuning), de lamellenwand, lichtlijnen in de plafonds, de grote glaspui met witte stijlen,
donkergroene boekenkasten en bruin tapijt, het verdiepte dakterras met de tribune, glazen balustrade en
terrastafeltjes.
**Geschat:** de hele plattegrond (plaats en maat van het atrium, de roltrappen, bordessen, lift, balie, café),
de verdiepingshoogtes (afgerond op de raamrijen), de plaats van de noordingang in de plint, en dat de lift op het
terras uitkomt (op de foto zijn het glazen deuren in de terraswand).

**Inrichting (ronde 2, geschat naar Commons-foto's):** balie met hangend bord en lichtlijn, café (10 tafeltjes, 4 barkrukken, achterwand met licht), twee loungebanken en een leestribune (3 houten treden, niet beloopbaar) op de begane grond, 5 expo-panelen, 9 boekenkasten op verdieping 1 en 2, 19 stilstaande bezoekers (VAT-idle; zittende figuren bestaan niet in de set). Roltrappen: witte zijpanelen, lichtlijn, warm licht onder het vakwerk, gele kamplaten. Alles in de bestaande 2 meshes; botsvlakken voor alle meubels. Spawn: café `?x=266&z=44&h=1.13`, balie `?x=227.7&z=64.5&h=1.13`.

Spawn-URL's (te voet): buiten bij de westingang `?x=213.4&z=69.5&h=1.138`, atrium `?x=263.0&z=45.5&h=-2.0`,
1e verdieping `?x=236.6&z=57.6&h=1.138&fy=5.4`, bij de lift `?x=255.0&z=54.5&h=2.709`, dakterras
`?x=250.4&z=52.9&h=1.138&fy=44`.

## Botsing en props

De OSM-footprint ligt meters naast het 3D BAG-volume (noordkant tot 7 m; de noordoosthoek steekt 11 m buiten OSM).
Daarom heeft het deel een eigen botsvlak `botsing` (3D BAG-footprint) met `botsingVervangt: true`:
`botsingVervangt()` (`src/lib/panden.js`) → `city.pandBotsingVervangt` (`main.js`) → `world.js` laat de
footprint-botsing van deze panden weg. Gevelspandoeken slaan `pand3d`-panden over (`src/lib/spandoek.js`; de twee
Forum-doeken hingen op de OSM-lijn). Prikbord *Forum (noord)* staat nu op de modelgevel; *Forum (west)* is vervallen
(geen plek die buiten zowel het model als de OSM-footprint valt, die de prikbordtest gebruikt). Bouwhek `forum-erf`
ligt nu langs de noordgevel (de oude plek viel in het model).

## Kosten

Ronde 4: 4 652 driehoeken, 314 kB. Na forum2: 5 033 driehoeken, GLB 409 kB (steenplaat 754, natuursteen 925,
glas 1 493, ijzer 1 817, schrijnwerk 44); één knoop, `steenplaat` valt in de bestaande emmer `steen` → +0 draw calls.

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/forum/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 175308108](https://commons.wikimedia.org/?curid=175308108) (OlafJanssen) | CC BY-SA 4.0 | 2022-08-23 | vanaf de Martinitoren (WNW), van boven | noordgevel, glasbanden, bovenste raamrij, balustrade, pergola; standpunt 1 |
| [Commons 190602964](https://commons.wikimedia.org/?curid=190602964) (Matthias Süßen) | CC BY-SA 4.0 | 2026-04-23 | Nieuwe Markt (WZW), perspectiefgecorrigeerd | westkop, raamrijen, plint; standpunt 2 |
| [Commons 195990931](https://commons.wikimedia.org/?curid=195990931) (JAHensens) | CC BY 4.0 | 2026-07-21 | straat ten westen (Naberstraat-kant) | silhouet westkop; standpunt 3 |
| [Commons 128520956](https://commons.wikimedia.org/?curid=128520956) (Anneke Meulenaar) | CC BY-SA 4.0 | 2022-10-17 | vanaf het zuiden, hoog | zuidgevel, glasbanden |
| [Commons 101762796, 101762815, 101762837, 103047484](https://commons.wikimedia.org/?curid=101762837) (Bruno Rijsman) | CC BY-SA 2.0 | 2020-08-08 | hoeken, omhoog | ramen, schuine band, steen |
| [Commons 130175241](https://commons.wikimedia.org/?curid=130175241) (BlankeVla) | CC BY-SA 4.0 | 2023-03-04 | westkant, avond | plint, entree |
| Commons 77136967, 151995090, 175308097–175308110, 190714436, 195995923, 198418860, 85793501 | CC BY-SA 4.0 / 3.0 / CC BY 4.0 | 2019–2026 | diverse | controle, dakterras |
| [Commons 151995091](https://commons.wikimedia.org/?curid=151995091) (TravelPhotosNL) | CC BY-SA 4.0 | 2024-01-27 | atrium, omhoog | kriskras-roltrappen, witte zijkanten, lamellen, lichtlijnen, glaspui (binnen) |
| [Commons 84587576](https://commons.wikimedia.org/?curid=84587576) (Rob Koster) | CC BY-SA 4.0 | 2019-11-30 | atrium, omlaag | zigzag van de roltrappen, bordessen, balustrades (binnen) |
| [Commons 85792647](https://commons.wikimedia.org/?curid=85792647) en 85792697, 85793545–85793693 (hardscarf) | CC BY-SA 3.0 | 2019-12 | verdiepingen | boekenkasten, tapijt, meubels (binnen) |
| [Commons 195952700](https://commons.wikimedia.org/?curid=195952700) (JAHensens) | CC BY 4.0 | 2026-07-20 | dakterras | tribune, terras, balustrade (binnen) |
| 3D BAG, pand 0014100022188313 | CC BY 4.0 | AHN4 (2022) | — | volume |
| AHN4 DSM (PDOK) | CC0 | — | boven | controle dakrand en schuine vlakken |

**Gezien:** dakrand, schuine vlakken en dakterras (LiDAR), silhouet van de westkop vanaf de Nieuwe Markt en de straat,
de noordgevel met glasbanden vanaf de Martinitoren, raamrijen op de kopgevels, steenkleur, balustrade.

**Geschat:**
- de vorm onder de dakrand waar LiDAR niets ziet: 3D BAG trekt die wanden loodrecht naar beneden. De overhellende
  noordoostrand is nagebouwd (9 m, geschat uit 175308108 en 77136967, zie *Tweede ronde*); de rest blijft loodrecht;
- de plaats van de verspreide ramen (vast zaad per vlak; ritme en maten uit de foto's) en de glasbanden op de zuid- en
  zuidoostkant (minder goede foto's);
- plint/entrees, de plek van de pergola; het interieur (zie *Binnen*) is een geschatte plattegrond;
- het glasfiguur op de zuidkant (geen sluitende pose) en de plaatmaat van de natuursteen (~1,2 × 0,6 m, geteld op 175308108).

## Standpunten

```standpunten
1 foto:panden/forum/ref/c175308108.jpg campos=121.00,45.00,8.00 look=265.00,24.00,64.00 fov=41
2 foto:panden/forum/ref/c190602964-43.jpg campos=190.00,1.60,84.00 look=226.00,27.00,58.00 fov=60
3 foto:panden/forum/ref/c195990931-43.jpg campos=150.00,1.60,88.00 look=230.00,22.00,62.00 fov=50
```

De standpunten zijn op het oog gezet: PnP op de dakhoeken gaf geen sluitende pose (foto 2 is perspectiefgecorrigeerd,
foto 1 heeft te weinig vaste punten). Spawn (camera): Martinitoren `?campos=121,45,8&look=265,24,64&fov=41`,
Nieuwe Markt `?campos=190,1.6,84&look=226,27,58&fov=60`, straat westkop `?campos=150,1.6,88&look=230,22,62&fov=50`.
Oud: plus `&panden=0`.

## Rondes

Vergelijkingen in `.cache/panden/forum/ronde<n>/vergelijk-<standpunt>.png` (niet in git).

1. 3D BAG-volume met losse ramen en balustrade. Het silhouet vanaf de westkant en de straat klopt direct; glasbanden ontbreken, ramen te klein.
2. Glasbanden (noord, noordwestvlak, zuid, zuidoost) met stijlen, donkere strook onder de bovenste rij, plint; steen grijzer.
3. Ramen groter (1,5 m hoog, tot 3,6 m breed), glas blauwer, steen nog grijzer.
4. Kopgevels: rijen van 2–3 brede ramen gecentreerd (Commons 190602964). Restverschil: lichtval (zon maakt het steen roomkleurig), de overhellende noordoostrand en geen steenvoegen; de rest zit buiten het pand (bomen, generatorpanden). Gestopt.
5. (forum2) Overhang noordoostrand, doorlopend glasfiguur over de knik (meten door terugprojectie op het volume), steenplaten, warmere steen, lichte balustrade, standpunt 1 nauwkeuriger. Banden A, B, C en het silhouet vallen op de foto.
6. (forum2) Strook onder B tot de knik, donkere strook langer (tot u 41), glas blauwer, plaattint rustiger. Restverschil: het glas spiegelt op de foto de lucht (lichter), lichtval; onder de overhang ligt een lichte grondvlek (BGT, buiten het pand); standpunt 2 en 3 zijn perspectiefgecorrigeerd/de straatwanden wijken af (buiten het pand). Gestopt.
