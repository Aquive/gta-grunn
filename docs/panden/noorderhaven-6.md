# Noorderhaven, plak 6: nr. 40, 42, 44, 46 (zuidwand) en 37, 39 (noordwand)

Script `scripts/bake/noorderhaven-6.mjs` (hulpjes `scripts/bake/huisKit.mjs`, `merk.mjs`) → `public/models/noorderhaven-6.glb`: zes gevelknopen
(`nh40-voor`, `nh42-voor`, `nh44-voor`, `nh46-voor`, `nh37-voor`, `nh39-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Zuidwand (even, gevels kijken naar het noorden/water; links = oost, naar rechts westwaarts): 40 → 42 → 44 → 46. Noordwand (oneven, gevels kijken naar het zuiden; links = west): 39 → 37 (37 ligt oostelijker).
Grachtpanden: de camera staat bij de beoordeling op de overkant.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh40-voor` | 0014100010907024 (40; RCE 18596; 1850) | rode baksteen puntgevel, drie lagen, twee erkers, rode luiken, crème omlijste ingang rechts, bord ANTIQUITEITEN | 5,71 m | Commons 'Groningen Noorderhaven 40.JPG' (frontaal-schuin) |
| `nh42-voor` | 0014100010930445 (42, 42a; 1915) | witte begane grond, rode baksteen met witte banden erboven, vijf assen | 10,93 m | alleen de linkerrand op de foto van 40; rest **geschat** |
| `nh44-voor` | 0014100010958864 (44; gem. monument, 1650) | trapgevel in baksteen, drie lagen | 7,91 m | **geen foto: geheel geschat** (alleen BAG-breedte en hoogte) |
| `nh46-voor` | 0014100010956473 (46; 1913; OSM Qonvoy) | hoog rood baksteenpand, grote donkere ramen, houten kroonlijst op klossen | 5,71 m | Commons '20130501 Noorderhaven 48' (alleen de rechterrand), rest geschat |
| `nh37-voor` | 0014100010916578 (37, 37a) | wit gepleisterd, twee lagen, blauwe kozijnen en deuren, blauwgrijze kroonlijst, vier assen | 8,05 m | Commons '20100904 Noorderhaven 37' (frontaal) |
| `nh39-voor` | 0014100010944885 (39, 39a/b, Zoutstraat 5c) | rode baksteen, boogramen op de begane grond, grote witte ramen erboven, groene deur | 7,07 m | Mapillary 531700337820252 (2020-06-08, grazend) |

Opschriften: **ANTIQUITEITEN** (nr. 40, foto ±2010: huidige zaak onbekend) en **CANNABIS LIGHT SHOP** (nr. 39, Mapillary 2020-06; OSM noemt 'Seeds Shop': OSM heeft geen datum, de foto geldt) met `merkBord`.
BAG-hoogte van 39 (3,5 m) klopt niet met de foto's (twee lagen, hier 7 m): de BAG-schil zakt onder het model.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600; straatref-bestanden 1280 px): File:Groningen Noorderhaven 40.JPG (categorie Noorderhaven 40 (Groningen)), File:20100904 Noorderhaven 37 Groningen NL.jpg (CC BY-SA), File:20130501 Noorderhaven 48 Groningen NL.jpg (alleen de linkerbuur 46), File:Noorderhaven41.jpg en File:20100904 Havenstraat 3 Groningen NL.jpg (bekeken, niet nodig: 41 en Havenstraat 3 zijn al gebakken). Alle bestanden zijn Groningen (coördinaten en categorie gecontroleerd, geen Harlingen).
Mapillary: 531700337820252, 473831960510013 (2020-03/06, grazend). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 40 baksteen | Commons 40 (1280×1707) | 520,1200,100,330 | `--schaduw` (zonnige foto, zuidwand in de schaduw: wit vak L 0,78) | geen (met wb op het witte vak van 42: #bca9a7, tint roze) | **#c7a89b** (eerst `--zon` #605758: te donker in de schaduw) |
| 42 wit begane grond | idem | 1060,1100,110,190 | `--schaduw` | — | **#f2f2f2** (geklipt #ffffff) |
| 42 baksteen | idem | 1157,690,22,120 gaf #958283 (te smal, witte rand: te licht) | — | — | **#c7a89b** (= 40, **geschat**) |
| 44 | geen foto | — | — | — | **#c7a89b** (= 40, **geschat**) |
| 46 baksteen | Commons 48 (1280×2560) | 138,1130,30,120 | `--schaduw` | geen | **#a97d61** (smal vak: geschat) |
| 37 wand / deur / kroonlijst | Commons 37 (1280×1280) | 320,480,80,200 / 180,925,90,200 / 300,215,700,55 | `--zon` | — (wand neutraal, C 0,002) | **#dbe7fb** / **#273e56** / **#222f3a** |
| 39 baksteen | Mapillary 531700337820252 | 1850,280,100,90 | bewolkt | **1750,50,10,150** (wit kozijn; factoren 1,195/0,968/0,864, het rood blijft rood) | **#ab857d** (zonder wb #9e8786) |
Geschat: kozijnen, luiken (#a8453f), daken, bandjes, de crème omlijsting van 40 (#d9d2b4), bord- en deurkleuren.

## Gezien vs geschat
**Gezien:** 40 (assen, gevelvorm, erkers, luiken, omlijsting), 37 (assen, kozijnen, kroonlijst), 39 (arcaden, ramen, deur, bord).
**Geschat:** 42 (alles behalve de eerste 1,5 m), 44 (alles), 46 (alles behalve een randstrook), alle daken, hoogtes van 39.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-6/ref/c11821348.jpg campos=-518.0,5.3,-72.0 look=-504.0,6.5,-49.0 fov=60
2 foto:panden/noorderhaven-6/ref/c12442712.jpg campos=-530.3,5.3,-76.7 look=-545.0,6.5,-98.0 fov=50
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 40, 42, 44, 46 vanaf het noorden (overkant): `?campos=-518.0,5.3,-72.0&look=-504.0,6.5,-49.0&fov=60`
- 37 en 39 vanaf het zuiden: `?campos=-530.3,5.3,-76.7&look=-545.0,6.5,-98.0&fov=50`

## Straatdek
Ongewijzigd.

## Herijking schaduwmuren (2026-12-26, fix-herijk)
40 (#c7a89b), 42 (#f2f2f2) en 46 (#a97d61) blijven staan, **geschat (oude schaduwregel)**: de Commons-foto (1280×1707) staat niet in `.cache` (b40.jpg is 750×1000), dus niet opnieuw te meten.
