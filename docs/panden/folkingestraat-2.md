# Folkingestraat, plak 2: nr. 11, 13, 15a, 15 (westwand) en 12b, 14 (oostwand)

Script `scripts/bake/folkingestraat-2.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/folkingestraat-2.glb`: zes gevelknopen
(`f11-voor`, `f13-voor`, `f15-voor`, `f15a-voor`, `f12b-voor`, `f14-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Westwand: gevels kijken naar het oosten, links = zuid (11 → 13 → 15a → 15 loopt van noord naar zuid). Oostwand: gevels kijken naar het westen, links = noord.

## Standpunten

```standpunten
1 foto:panden/folkingestraat-2/ref/c30714627-43.jpg campos=-133.5,2.8,364.0 look=-141,4.8,367.8 fov=58
2 mapillary:776696813030774
3 mapillary:484830702578189
```

Vite `--url http://localhost:5478/`.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f11-voor` | 0014100010934682 (11, 11a; 1650) | De Jurkenwinkel: houten pui, roze fries en pilaster, erboven één bakstenen verdieping | 5,69 m | Mapillary 484830702578189, 4076247595730054 (schuin) |
| `f13-voor` | 0014100010937341 (13, 13a, 13b; 1750) | XO: donkere baksteen, drie hoge boogvensters, crème pui | 6,26 m | Mapillary 4076247595730054, 2952096431728267 (schuin) |
| `f15a-voor` | 0014100010948946 (15a-e; 1865, gemeentelijk monument) | rechterhelft van de bakstenen gevel: etalage, helft winkeldeur, groene deur 15a, dakkapel met fronton | 5,20 m | Commons 'Folkingestraat 15.jpg' (2014) |
| `f15-voor` | 0014100010927694 (15; 1865, gemeentelijk monument) | linkerhelft: drie assen, twee etalageramen, helft winkeldeur | 5,28 m | idem |
| `f12b-voor` | 0014100010930345 (12b, 12c; 1985) | groot bakstenen blok, zwarte pui, twee bouwlagen met hoge ramen | 13,73 m | Mapillary 484830702578189 (schuin) |
| `f14-voor` | 0014100010955982 (14, 14a; 1650) | witgeschilderd, rustica-hoeken, crème pui | 4,97 m | Mapillary 3713903508739125 (grazend) |

15 en 15a vormen op de foto één gevel met zes gelijke vensterassen; de grens tussen de BAG-panden valt precies in de winkeldeur (die is in twee helften over beide knopen verdeeld).
De steek van 1,55 m is uit het perspectief gerekend (kruisverhouding van de zes assen; 132 px/m aan de rechterkant van de foto).
OSM 2026 (`.cache/osm`): 11 De Jurkenwinkel, 12a byOni, 12b Heksenketel, 12c Fris!, 13 XO (restaurant), 14 de Wijde Wereld (boeken), 15 My Jewellery.

## Bronnen (alleen kijkmateriaal, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Wikimedia Commons 'File:Folkingestraat 15.jpg' (pageid 30714627) | CC BY-SA 3.0 | 2014-01 | 15/15a: assen, hoogtes, kleuren (standpunt 1) |
| Mapillary 776696813030774, 484830702578189, 4076247595730054, 2952096431728267 | CC BY-SA 4.0 | 2020-06 | 11, 13, 15 (standpunt 2, 3) |
| Mapillary 156575836421566, 217530443182447 | CC BY-SA 4.0 | 2018-09-04 | 15 baksteen (schaduw + wit anker), 12b |
| BAG, OSM (`.cache/osm`) | CC0 / ODbL | 2026 | footprints, namen |

## Opschriften

**De Jurkenwinkel** (11, foto 2020 + OSM): groen bord met rode letters, `playfair`. **XO** (13): klein bord, geschat. **my** (15, foto 2020 'my', OSM My Jewellery): roze letters, geschat. **HEKSENKETEL** (12b): wit vlaggetje op de foto → eenvoudig opschrift boven de pui.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw --wit <vak>]`)

| Pand | Foto | Meetvak | Modus | wit-/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 15/15a baksteen | Mapillary 156575836421566 (2018-09-04, GoPro, west­wand in schaduw) | 400,20,30,200 (tweede vak 20,300,60,300: #5c4942) | `--schaduw --wit` | **208,10,22,170** (wit kozijn, zelfde schaduw; raw #8d9ea7) | **#69534d** |
| 15 (controle) | Commons Folkingestraat 15 (2014, bewolkt avond) | 935,1300,60,300 | bewolkt + `--wb 800,920,300,70` (kroonlijst) | — | #615452 (te donker: kroonlijst meet L 0,69 = onderbelicht; niet gebruikt) |
| 11 fries (roze) | Mapillary 484830702578189 (2020-06, zon) | 1700,310,150,50 | `--zon` | geen (witte kozijnen in de schaduw/overbelicht) | **#8e8391** |
| 12b baksteen | Mapillary 484830702578189 | 40,260,80,70 | `--zon` | geen | **#5a5052** (andere vakken raakten ruiten: vakken met h 250–280 weggelaten) |
| 14 wit | Commons Folkingestraat 19 (2014, bewolkt) | 1010,1250,140,350 | bewolkt + `--wb 1195,1250,30,450` (wit kozijn) | zie links | **#bfc0bf** (geschat voor 14: zelfde witte verf) |
Geschat (niet gemeten): baksteen van 11, 13 (zelfde #69534d als 15: Mapillary-vakken raakten steeds ruiten/schaduw), crème pui 13 (#cdc6b0), slaten daken (#3a3f44), kozijnen, houten pui 11, zwarte pui 12b, oranje balkondeuren.

## Gezien vs geschat

**Gezien:** 15/15a (assen, kroonlijst, dakkapel met fronton, winkelpui, deuren), 13 (drie boogvensters, pui-indeling), 11 (pui, fries, naambord), 12b (zwarte pui, rijen hoge ramen), 14 (alleen rand en bovenste verdiepingen, grazend).
**Geschat:** alle daken, 11 en 13 bovenverdiepingen (BAG + foto's), 14 vrijwel geheel, 12b balkondeuren en het gebogen dakrandje (niet gebakken), verdiepingshoogtes, ramen van 12b.
