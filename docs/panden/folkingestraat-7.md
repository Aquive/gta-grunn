# Folkingestraat, plak 7: nr. 44, 46, 48 (oostwand) en 45, 47, 49, 51 (westwand)

Script `scripts/bake/folkingestraat-7.mjs` → `public/models/folkingestraat-7.glb`: zeven gevelknopen (`f44-voor` … `f51-voor`). Geen van de BAG-id's was eerder gebakken. Even = oostwand (gevel kijkt west, links = noord), oneven = westwand (kijkt oost, links = zuid). Panden herkend aan nummerplaatjes (45, 49) en winkels, niet aan de Mapillary-pose.

| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f45-voor` | 0014100010934655 (45; 1550) | crème onderlaag met zwarte stalen pui (regenboog), donkere baksteen erboven | 5,48 m | Mapillary 224297452406472 |
| `f44-voor` | 0014100010944524 (44; 1915) | okergele onderlaag, lichtblauwgrijs gepleisterd erboven | 6,65 m | Mapillary 224297452406472, 305312807758318 |
| `f47-voor` | 0014100010917775 (47; 1980) | woonblok: donkere baksteen, groene kozijnen, gele balkons, spiegelglas, Toscana | 6,33 m | Mapillary 1029746624500000 |
| `f46-voor` | 0014100010913499 (46; 1932) | rode baksteen, twee erkers boven elkaar, Stella Artois-bord | 4,88 m | Mapillary 224297452406472 |
| `f49-voor` | 0014100010906554 (49; 1924) | rode baksteen, okergele kozijnen, zalmroze dubbele deur, Dubbeltje J | 5,44 m | Mapillary 1029746624500000, 324464032634196 |
| `f48-voor` | 0014100010923291 (48; 1893) | laag pand (3,7 m): **geheel geschat** (front nergens zichtbaar) | 4,53 m | geen |
| `f51-voor` | 0014100010951638 (51; 1915) | donkere baksteen, witte kozijnen, zwarte etalage, Tafelgoud | 3,96 m | Mapillary 324464032634196 |

## Gemeten kleuren
| Pand | Foto | Vak | Modus | wb | hex |
|---|---|---|---|---|---|
| 45 baksteen | 224297452406472 (zon) | 1600,40,45,140 | `--zon` | geen | **#554b49** |
| 45 crème | idem | 1955,150,40,250 | `--zon` | geen | **#d2ced4** (render #cdc6c0) |
| 44 blauwgrijs | idem | 60,150,100,100 | `--zon` | geen | **#7c9ab8** |
| 44 oker | idem | 170,330,40,80 | `--zon` | geen | **#785e43** |
| 46 baksteen | 305312807758318 (bewolkt) | 788,380,30,50 | bewolkt | geen | **#644848** (geschat) |
| 49 baksteen | 324464032634196 (zon) | 1955,90,85,150 | `--zon` | wb 1645,100,10,200 (wit kozijn Tafelgoud, zelfde zon; zonder wb #604542) | **#5c473f** |
| 47 baksteen | 224297452406472 | 1345,230,20,100 | bewolkt | geen | **#5e5357** (geschat: schaduw) |
| 51 baksteen | — | geen schoon vak | — | — | **#4f3a36 geschat** |
| 48 | — | — | — | — | **#d6d0c2 geschat** |
Geschat: kozijnen, daken, balkonhekken, glaswand van 47, uithangborden.

## Standpunten
```standpunten
1 mapillary:224297452406472
2 mapillary:1029746624500000
3 mapillary:324464032634196
```
Ronde 1, 3 shots: vorm/volgorde in orde (47 spiegelglas en 49 gele kozijnen herkenbaar); geen verbeterronde. ~9,6k driehoeken (letters 5,4k), 174 kB.

## Spawn (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 45, 44, 46: `?campos=-108.377,2.516,434.683&look=-105.013,2.591,444.1&fov=52.5`
- 47, 49, 51: `?campos=-103.736,2.589,445.027&look=-101.024,3.553,454.603&fov=53`
- 49/51: `?campos=-102.008,2.574,450.274&look=-98.292,2.687,459.557&fov=52.5`
