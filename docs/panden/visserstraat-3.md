# Visserstraat, plak 3 (Visserstraat 37, 41-4/43, 50, 52, 54 en het blok BAG 0014100010935109)

Script `scripts/bake/visserstraat-3.mjs` (hulpjes `huisKit.mjs`) → `public/models/visserstraat-3.glb`: zes gevelknopen, 4,4k driehoeken, 97 kB, +0 draw calls; glb-coplanar 3,4 m² totaal (grootste vlak 0,04 m²).
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd). 50, 52 en 54 zijn rijksmonumenten (18730-18732); 37 en 41-43 gemeentelijk.

## BAG ↔ gevel
| Knoop | BAG | Adres | Breedte | Gevel | Bron |
|---|---|---|---|---|---|
| `v37-voor` | 0014100010942217 | Visserstraat 37 (1650) | 5,10 m | laag wit huis met halsgevel | Mapillary 2512537415558229, schuin; **alles geschat** |
| `v41-voor` | 0014100010916341 | 41-4, 43, 43a (1880) | 6,13 m | rode baksteen, drie smalle hoge ramen per laag, crème kroonlijst | Mapillary 217091653265106, schuin; maten **geschat** |
| `v50-voor` | 0014100010921052 | 50 (Zeylsgasthuis, 1650) | 11,92 m | donkere baksteen, lage vleugel + klokgevel, okergele kozijnen en twee cartouches | **Commons** 'Groningen Visserstraat 50 RM.jpg' (2013-09-08, CC BY-SA 3.0) en 11918508: gezien; hoogtes geschat (BAG-h 5,87 m = goot, top ± 9,8 m) |
| `v52-voor` | 0014100010935133 | 52 (1850) | 4,92 m | laag baksteenhuis, garagedeuren, deur met zijraam, twee ramen | **Commons** 'Groningen Visserstraat 52-54.jpg' (2013-09-08, pageid 28208590, frontaal): gezien |
| `v54-voor` | 0014100010907025 | 54 (1850) | 5,19 m | baksteen met trapgeveltje, twee ramen + deur met bovenlicht | idem: gezien |
| `vx-voor` | 0014100010935109 | **adres onbekend** (niet in BAG-cache/OSM; 1915) | 21,73 m | lang bakstenen blok, twee lagen, 9 assen, witte omlijsting, zwarte plint, kroonlijst met consoles | Mapillary 289911319422027 / 160191292720842, schuin; aantal assen **geschat** |

Zeylsgasthuis: het opschrift '1668' op het rechter cartouche is niet gebouwd (blok). Geen andere opschriften.

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wit/wb-vak | hex |
|---|---|---|---|---|---|
| 50 baksteen | Commons 28208604 (1920×2944) | 905,1300,70,250 | `--schaduw --wit` | **1758,2000,25,450** (witte stijl garagepoort, zelfde schaduw) | **#ac897e** |
| 50 geel kozijn | idem | 1005,1340,18,300 | idem | idem | klemt (LET OP #ffeaad) → **geschat #d9b872** |
| 52/54 baksteen | Commons 28208590 (1920×2115) | 1010,1250,35,380 | `--schaduw --wit` | **862,1250,22,250** (crème kozijnstijl; geen zuiver wit → hex mogelijk iets te licht) | **#b99c90** |
| 52/54 crème lijst | idem | 1300,960,200,40 | idem | idem | **#dcc3a4** |
| 41 baksteen | Mapillary 217091653265106 | 600,70,45,140 | `--zon` | geen wit anker (smalle stijl gaf L 0,72) | **#826262** (geschat) |
| vx baksteen | Mapillary 289911319422027 (bewolkt) | 405,500,60,90 | `--bewolkt` | geen | **#695951** (geschat; zon-/schaduwmeting 160191292720842 met anker onbetrouwbaar: kozijn te donker) |
Geschat: 37 (#e4ddd0), kozijnen, daken, plint vx, cartouches.
Open: de schaduwhexen (50, 52, 54, ook 28/30 in plak 2) renderen in het referentielicht lichter en roziger-bruin dan de donkerbruine foto's; niet op het oog bijgesteld (zie ook het herijk-werk aan `--schaduw`).

## Bronnen (alleen kijkmateriaal, niet in git)
Commons (categorie 'Visserstraat (Groningen)' en 'Zeylsgasthuis' gecontroleerd): File:Groningen Visserstraat 50 RM.jpg, 50.JPG, 52-54.jpg (CC BY-SA 3.0), RCE-foto's als oriëntatie. Mapillary (CC BY-SA 4.0): 2512537415558229, 217091653265106, 289911319422027, 160191292720842 (2020-03/05). Geen Street View.

## Standpunten
```standpunten
1 foto:panden/visserstraat-3/ref/c28208604.jpg campos=-460.0,2.2,2.0 look=-468.0,4.0,13.0 fov=65
2 foto:panden/visserstraat-3/ref/c28208590.jpg campos=-474.0,2.2,9.0 look=-478.0,4.0,19.0 fov=60
3 foto:panden/visserstraat-3/ref/m2512537415558229.jpg campos=-447.0,2.2,3.5 look=-448.0,5.0,-6.0 fov=85
```

## Rondes
Ronde 1 (standpunten 1 en 2 bekeken, 3 niet): massa en klokgevel van 50, trap van 54 kloppen; de klokgevel is iets smaller dan op de foto. Geen vormronde.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 50 (en 52): `?campos=-460.0,2.2,2.0&look=-468.0,4.0,13.0&fov=65`
- 52/54: `?campos=-474.0,2.2,9.0&look=-478.0,4.0,19.0&fov=60`
- 41 en 37: `?campos=-447.0,2.2,3.5&look=-448.0,5.0,-6.0&fov=85`

## Straatdek
Ongewijzigd.
