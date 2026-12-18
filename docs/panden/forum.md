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

## Botsing en props

De OSM-footprint ligt meters naast het 3D BAG-volume (noordkant tot 7 m; de noordoosthoek steekt 11 m buiten OSM).
Daarom heeft het deel een eigen botsvlak `botsing` (3D BAG-footprint) met `botsingVervangt: true`:
`botsingVervangt()` (`src/lib/panden.js`) → `city.pandBotsingVervangt` (`main.js`) → `world.js` laat de
footprint-botsing van deze panden weg. Gevelspandoeken slaan `pand3d`-panden over (`src/lib/spandoek.js`; de twee
Forum-doeken hingen op de OSM-lijn). Prikbord *Forum (noord)* staat nu op de modelgevel; *Forum (west)* is vervallen
(geen plek die buiten zowel het model als de OSM-footprint valt, die de prikbordtest gebruikt). Bouwhek `forum-erf`
ligt nu langs de noordgevel (de oude plek viel in het model).

## Kosten

4 652 driehoeken, GLB 314 kB (natuursteen 2 142, glas 278, ijzer 2 232); één knoop, alleen bestaande materialen →
+0 draw calls (159 calls bij de noordgevel met `?stats=1`).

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
| 3D BAG, pand 0014100022188313 | CC BY 4.0 | AHN4 (2022) | — | volume |
| AHN4 DSM (PDOK) | CC0 | — | boven | controle dakrand en schuine vlakken |

**Gezien:** dakrand, schuine vlakken en dakterras (LiDAR), silhouet van de westkop vanaf de Nieuwe Markt en de straat,
de noordgevel met glasbanden vanaf de Martinitoren, raamrijen op de kopgevels, steenkleur, balustrade.

**Geschat:**
- de vorm onder de dakrand waar LiDAR niets ziet: 3D BAG trekt die wanden loodrecht naar beneden. Op de foto vanaf de
  Martinitoren loopt de noordoostrand schuin (de noordgevel helt daar waarschijnlijk over); niet nagebouwd;
- de plaats van de verspreide ramen (vast zaad per vlak; ritme en maten uit de foto's) en de glasbanden op de zuid- en
  zuidoostkant (minder goede foto's);
- plint/entrees, de plek van de pergola; de roltrappen achter het glas zijn niet gemodelleerd.

## Standpunten

```standpunten
1 foto:panden/forum/ref/c175308108.jpg campos=121.00,45.00,8.00 look=255.00,22.00,64.00 fov=46
2 foto:panden/forum/ref/c190602964-43.jpg campos=190.00,1.60,84.00 look=226.00,27.00,58.00 fov=60
3 foto:panden/forum/ref/c195990931-43.jpg campos=150.00,1.60,88.00 look=230.00,22.00,62.00 fov=50
```

De standpunten zijn op het oog gezet: PnP op de dakhoeken gaf geen sluitende pose (foto 2 is perspectiefgecorrigeerd,
foto 1 heeft te weinig vaste punten). Spawn (camera): Martinitoren `?campos=121,45,8&look=255,22,64&fov=46`,
Nieuwe Markt `?campos=190,1.6,84&look=226,27,58&fov=60`, straat westkop `?campos=150,1.6,88&look=230,22,62&fov=50`.
Oud: plus `&panden=0`.

## Rondes

Vergelijkingen in `.cache/panden/forum/ronde<n>/vergelijk-<standpunt>.png` (niet in git).

1. 3D BAG-volume met losse ramen en balustrade. Het silhouet vanaf de westkant en de straat klopt direct; glasbanden ontbreken, ramen te klein.
2. Glasbanden (noord, noordwestvlak, zuid, zuidoost) met stijlen, donkere strook onder de bovenste rij, plint; steen grijzer.
3. Ramen groter (1,5 m hoog, tot 3,6 m breed), glas blauwer, steen nog grijzer.
4. Kopgevels: rijen van 2–3 brede ramen gecentreerd (Commons 190602964). Restverschil: lichtval (zon maakt het steen roomkleurig), de overhellende noordoostrand en geen steenvoegen; de rest zit buiten het pand (bomen, generatorpanden). Gestopt.
