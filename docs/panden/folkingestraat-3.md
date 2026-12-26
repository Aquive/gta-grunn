# Folkingestraat, plak 3: nr. 17, 19, 21, 23 (westwand) en 16, 18, 20 (oostwand)

Script `scripts/bake/folkingestraat-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/folkingestraat-3.glb`: zeven gevelknopen
(`f17-voor`, `f19-voor`, `f21-voor`, `f23-voor`, `f16-voor`, `f18-voor`, `f20-voor`). Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Westwand: gevels kijken naar het oosten, links = zuid (17 → 19 → 21 → 23 loopt van noord naar zuid). Oostwand: links = noord (16 → 18 → 20).

## Standpunten

```standpunten
1 foto:panden/folkingestraat-3/ref/c30714713-43.jpg campos=-131.8,3.0,377.0 look=-136.3,5.5,378.8 fov=58
2 mapillary:378822233443811
3 mapillary:419639779654124
4 mapillary:369375814504934
```

Vite `--url http://localhost:5478/`.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f17-voor` | 0014100010934681 (17, 17a-c; 1600) | Folk Concept Store (2020 Fashion Outlet): baksteen, witte kozijnen, zwarte pui met luifel | 5,65 m | Mapillary 378822233443811, 961847327977027 (schuin) |
| `f19-voor` | 0014100010916236 (19, 19a; gem. monument, neorenaissance) | witte halsgevel 1893 met pinakel, twee hoge ramen, donkere pui (El Maida) | 4,66 m | Commons 'Folkingestraat 19.jpg' (2014, frontaal) |
| `f21-voor` | 0014100010920577 (21, 21a) | Le Souk: crème/oker gepleisterd, ronde ingangsboog, twee hoge ramen | 4,62 m | Mapillary 369375814504934 (2018, zon) |
| `f23-voor` | 0014100010906588 (23, 23a; gem. monument, eclecticisme) | Antiquariaat Albert Hogeveen: wit, drie hoge ramen, kroonlijst + dakkapel, zwarte pui met gietijzer | 5,74 m | Commons 'Folkingestraat 23.jpg' (2014, frontaal) |
| `f16-voor` | 0014100010944522 (16, 16a, 16b; 1939) | Belluci: gele baksteen met erker, zwarte pui met witte banden | 6,08 m | Mapillary 3713903508739125, 154716443278511, 419639779654124 |
| `f18-voor` | 0014100010937339 (18, 18a, 18b; gem. monument) | Just in Beer: crème pui met rustica-pilasters, wit bovenstuk met bruine banden | 5,78 m | Mapillary 419639779654124 (2018), 3713903508739125 |
| `f20-voor` | 0014100010913527 (20, 20a) | antiquariaat ISIS: baksteen, drie slanke boogvensters, crème pui met marineblauwe kozijnen | 6,20 m | Mapillary 154716443278511, 369375814504934 |

BAG-hoogtes kloppen hier niet voor 16 (10,1), 18 (4,1), 20 (5,5) en 23 (3,2); de hoogtes komen uit de foto's (18 ± 9 m, 20 ± 8,4 m, 23 ± 7,7 m).
Volgorde oostwand van noord naar zuid: 14 (plak 2) → 16 gele erker → 18 crème/wit → 20 baksteen → 22 Het KadoCafé. OSM 2026: 16 Belluci, 17 Folk Concept Store, 18 Just in Beer, 19 El Maida, 20 Antiquariaat ISIS, 21 Le Souk, 23 Albert Hogeveen.

## Bronnen (alleen kijkmateriaal, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Wikimedia Commons 'File:Folkingestraat 19.jpg' (30714713), 'File:Folkingestraat 23.jpg' (30714807) | CC BY-SA 3.0 | 2014-01 | 19 en 23: assen, hoogtes, kleuren (standpunt 1) |
| Mapillary 378822233443811, 961847327977027, 3713903508739125, 154716443278511 | CC BY-SA 4.0 | 2020-06 | 17, 16, 18, 20 (standpunt 2) |
| Mapillary 419639779654124, 369375814504934, 156575836421566 | CC BY-SA 4.0 | 2018-09-04 | 16/18 (standpunt 3), 21 en 20 (standpunt 4) |
| BAG, OSM (`.cache/osm`) | CC0 / ODbL | 2026 | footprints, namen |

## Opschriften

FOLK (17, OSM Folk Concept Store; luifelfries), LE SOUK (21, letters op de boog; foto 2018), ALBERT HOGEVEEN (23, klein op de etalage), BELLUCI (16, luifel), ISIS (20, antiquariaat), geen bord op 19 (El Maida, OSM) en 18.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw --wit <vak>] [--wb <vak>]`)

| Pand | Foto | Meetvak | Modus | wit-/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 19 wand (wit) | Commons Folkingestraat 19 (1920×3072, bewolkt) | 1010,1250,140,350 | bewolkt + `--wb` | **1195,1250,30,450** (wit kozijn) | **#bfc0bf** (zonder wb #b1c1d6) |
| 19 pui | idem | 700,2100,200,60 | bewolkt | — | **#0e0e12** |
| 23 wand (wit) | Commons Folkingestraat 23 (1920×2880, bewolkt) | 700,1150,60,200 | bewolkt + `--wb` (zelfde vak: wand is het witte vlak) | zelfde vak | **#d7d7d7** (geschat: eigen wb) |
| 21 gevel | Mapillary 369375814504934 (2018, GoPro, zon) | 20,250,60,110 en 400,380,60,100 | `--zon` | geen (witte vlakken in de zon of schaduw) | **#646460** (gemiddelde van #5d5d5b en #696a63) |
| 18 crème pui | Mapillary 154716443278511 (2020, zon) | 165,520,40,300 (rustica-pilaster) | `--zon` | geen | **#656365** |
| 16 gele baksteen | Mapillary 3713903508739125 | 140,350,90,110 | `--zon` | geen | meting #4c4d4e is grijs (vak raakte mortel/schaduw): niet gebruikt, **geschat #9a9068** |
| 20 baksteen | Mapillary 154716443278511 | 245,120,65,250 | `--schaduw --wit 398,160,10,250` | wit-kozijn te donker (#767b81, geen echt wit) | #a59e96 grauw en onbetrouwbaar: niet gebruikt, **geschat #69534d** (= 15, plak 2) |
| 17 baksteen | Mapillary 378822233443811 | 1558,140,38,160 | bewolkt | geen | vak raakte ruiten (h 250): niet gebruikt, **geschat #69534d** |

Geschat (niet gemeten): bruine banden en kozijnen, marineblauw (#1d2740), daken, ijzerwerk, 17/20 baksteen, 16 gele steen.

## Gezien vs geschat

**Gezien:** 19 en 23 frontaal (assen, hoogtes, gevelvorm, pui-indeling), 21 (boog, ramen, kleur), 16 (erker, pui), 18 (pui, kleur), 20 (ramen, pui), 17 (assen, pui).
**Geschat:** alle daken en dakkapellen (behalve het dakkapelletje van 23), 17 tweede bouwlaag, 18 bovenverdiepingen (bruine banden), 20 en 17 steenkleur, hoogtes van 16/18/20 (BAG klopt niet).
