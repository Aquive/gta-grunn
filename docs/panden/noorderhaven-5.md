# Noorderhaven, plak 5: nr. 31, 29, 25 (noordwand) en 34, 36, 38 (zuidwand)

Script `scripts/bake/noorderhaven-5.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/noorderhaven-5.glb`: zes gevelknopen
(`nh31-voor`, `nh29-voor`, `nh25-voor`, `nh34-voor`, `nh36-voor`, `nh38-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Noordwand (oneven, gevels kijken naar het zuiden/water; links = west): 31 → 29 → 25 (25 ligt het oostelijkst, grenst aan 23 uit plak 4). Zuidwand (even, gevels kijken naar het noorden; links = oost): 34 → 36 → 38 (westwaarts).
Grachtpanden: de camera staat bij de beoordeling op de overkant.

**BAG 0014100010935165** = Noorderhaven 25 én 27-1…27-25: één groot pand (h 21,84 m, achterbouw). Alleen de voorgevel van nr. 25 (6,8 m, edge 16) is gebakken; de uitbouwen (2,8 m en 1,8 m, 8 m dieper) en de achterbouw niet. Voorbouw op 13,8 m geschat.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh31-voor` | 0014100010907092 (31, 31a; 1938) | rode baksteen, vier lagen, witte erker, luifel boven de pui | 7,20 m | Mapillary 167646775364308 (grazend; alleen deels) |
| `nh29-voor` | 0014100010909382 (29, 29a; 1935) | zwarte tegelplint, rode baksteen erboven, witte kozijnen | 5,68 m | idem (grazend) |
| `nh25-voor` | 0014100010935165 (25, 27-x; 1890) | grijze pleister met boogramen op de begane grond, donkere baksteen erboven | 6,75 m | Mapillary 153171180110787 (grazend) |
| `nh34-voor` | 0014100010942191 (34; rijksmonument 18594, 1643) | vijf traveeën pilastergevel, geblokte kroonlijst, tympaan, bordes met hek boven de deur | 12,76 m | Commons 'Groningen Noorderhaven 34.jpg' (schuin, volledig) |
| `nh36-voor` | 0014100010907034 (36; 18595) | rode baksteen puntgevel, twee lagen, deur rechts | 5,44 m | Commons 'Groningen Noorderhaven 36.jpg' |
| `nh38-voor` | 0014100040038459 (38) | oranjebruine baksteen met witte banden, platte kroonlijst, pyramidedak, deur links | 6,24 m | Commons 'Groningen - Noorderhaven 38.jpg' (frontaal) |

Opschriften: geen (31, 29, 25, 34, 36, 38 hebben op de foto's geen bord; Baas Van Haar (OSM, nr. 25) niet gezien).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600): File:Groningen Noorderhaven 34.jpg (2010-09-30, CC BY-SA 3.0 nl), File:Groningen Noorderhaven 36.jpg (idem), File:Groningen - Noorderhaven 38.jpg (2017, CC BY-SA 4.0). Controle: titels en categorie 'Noorderhaven 34/36 (Groningen)'; Noorderhaven-bestanden met Harlingen-categorie niet gebruikt. RCE 1980-foto's (zwart-wit) alleen voor orientatie.
Mapillary (CC BY-SA 4.0): 167646775364308 (2020-03-20), 153171180110787 (2020-03-20), 485966232652884 en 784904878856500 (grazend bekeken); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 34 baksteen | Commons 34 (1920×1440) | 905,930,100,250 | bewolkt, geen wb (met wb op de crème sokkel wordt de tint roze: h 34→23) | geen | **#6d5b56** (geschat: bewolkt) |
| 34 crème pilaster/sokkel | idem | 640,1210,120,100 | bewolkt | — | **#d0d0c9** |
| 36 baksteen | Commons 36 (1920×2560, zon met lensflare) | 516,1700,110,180 | `--zon` | **160,2030,200,120** (witte sokkel van nr. 34 in dezelfde zon, neutraal #cecfca) | **#6d5559** (zonder wb #6a555c) |
| 38 baksteen | Commons 38 (1920×2880, frontaal) | 1480,2070,85,220 | bewolkt | **1480,1835,85,30** (witte band, #c7c1b9) | **#8c6038** (zonder wb #906035); witte band **#c7c1b9** |
| 31 baksteen | Mapillary 167646775364308 | 1710,270,130,140 | bewolkt | **1573,120,14,160** (wit kozijn, #a7b0b3, neutraal; het rood blijft rood) | **#61433d** |
| 29 baksteen / tegelplint | idem | 1930,40,90,160 / 1915,330,80,300 | bewolkt | idem | **#6d544c** / **#4d4f51** |
| 25 baksteen / pleister | Mapillary 153171180110787 | 1580,130,110,130 / 1925,620,70,190 | bewolkt | geen (geen neutraal vak) | **#4c3f3a** (schaduw; script #5a4a43 geschat) / #b7c3c8 (blauwig; geschat #c9c9c4) |
Geschat (niet gemeten): kozijnkleuren, daken, ijzerwerk, deuren (zwart), bandjes en lijsten van 31/29/25.

## Gezien vs geschat
**Gezien:** 34 (assen, deur, bordes, pilasters, tympaan), 36 (assen, puntgevel, deur), 38 (assen, ramen, banden, kroonlijst).
**Geschat:** 31, 29, 25 (alleen grazend gezien: assen, hoogtes, erker, pui), alle daken, de breedte van het tympaan, de hoogte van de voorbouw van 25.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-5/ref/c11640693.jpg campos=-497.0,5.3,-86.0 look=-484.0,6.5,-62.0 fov=55
2 foto:panden/noorderhaven-5/ref/m29a.jpg campos=-500.8,5.3,-92.5 look=-510.0,6.5,-116.0 fov=50
3 foto:panden/noorderhaven-5/ref/m25a.jpg campos=-485.6,5.3,-100.1 look=-497.0,6.5,-123.0 fov=50
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 34, 36, 38 vanaf het noorden (overkant): `?campos=-497.0,5.3,-86.0&look=-484.0,6.5,-62.0&fov=55`
- 31 en 29 vanaf het zuiden: `?campos=-500.8,5.3,-92.5&look=-510.0,6.5,-116.0&fov=50`
- 25: `?campos=-485.6,5.3,-100.1&look=-497.0,6.5,-123.0&fov=50`

## Straatdek
Ongewijzigd.
