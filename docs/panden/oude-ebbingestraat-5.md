# Oude Ebbingestraat, plak 5: 61, 61-1, 54 (trapgevel), 59, 57, 48

Script `scripts/bake/oude-ebbingestraat-5.mjs` (hulpjes `huisKit.mjs`, `oe45Kit.mjs`, `merk.mjs`) → `public/models/oude-ebbingestraat-5.glb`.

```standpunten
1 foto:mapillary/img/815437865749449.jpg campos=-41.8,1.6,-175.1 look=-33,5,-150 fov=70
2 foto:panden/oude-ebbingestraat-45/ref/c284k.jpg campos=-25.6,1.6,-150.2 look=-17.5,6,-153.9 fov=70
3 foto:panden/oude-ebbingestraat-45/ref/c182k.jpg campos=-29,1.6,-157 look=-39.2,7,-164.3 fov=70
```

Zes gevelknopen (`oe61-voor`, `oe611-voor`, `oe54-voor`, `oe59-voor`, `oe57-voor`, `oe48-voor`), 8784 driehoeken, 159 kB. Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Oneven kant (oost, links = noord): 61 → 61-1 → 59 → 57. Even kant (west, links = zuid): 54 (trapgevel) en 48 (hoek Butjesstraat). Het erkerhuis ernaast (BAG 958707) staat in plak 4.

## BAG ↔ gevels
| Knoop | BAG | Breedte | Wat | Bron |
|---|---|---|---|---|
| `oe61-voor` | 0014100010946287 (61/Hofstraat 11-2; 1935) | 3,63 | Ebbinghuis-midden: donkerrode baksteen, zwart granieten pui, opschrift EBBINGEHUIS | Mapillary 815 (2012), 865 (2020) |
| `oe611-voor` | 0014100010946082 (61-1; 1935) | 11,10 | Ebbinghuis-zuidstuk: ramengroepen, granieten pui met etalages (2020 Subway), geveltje met boograam, dakkapellen | Mapillary 815 (schuin) |
| `oe54-voor` | 0014100010906493 (54, 54a; 1900, rijksmonument 18642/486093) | 5,59 | neorenaissance trapgevel, rood met crème speklagen, schelpen boven de ramen, nissen met beelden, pinakels; witte pui met Handyman | Commons LG-Groningen- 182/183 |
| `oe59-voor` | 0014100010948872 (59; 1850) | 5,78 | roze-rode baksteen, witte erker, boogdeur met balkonhekje, grijze kroonrand, witte pui | Mapillary 815 (uitsnede) |
| `oe57-voor` | 0014100010934607 (57; 1904) | 5,59 | gele baksteen, witte erker, drie lagen, glazen pui, ronde uithang Kattencafé | Mapillary 284478333130198 (2012, frontaal), 296 |
| `oe48-voor` | 0014100010906499 (48/Butjesstraat 2; 1546, monument) | 5,13 | bruine baksteen, drie assen op drie lagen, donkere pui (Seven Seas Candy Store, OSM 2022) | Mapillary 155034649923058 (2020, schuin); **geschat** |

## Gemeten kleuren
| Pand / onderdeel | Foto | Meetvak | Modus | wit/wb-vak | hex in script |
|---|---|---|---|---|---|
| 54 rode laag | Commons LG-Groningen- 182 (2013-09-08, schaduwgevel) | 925,1033,40,25 en 925,970,40,25 | `--schaduw --wit` | **1052,920,6,150** (wit kozijnstijl, #bbb5b1; L 0,78) | #a77d6a / #ad826e → **#ab806c** |
| 54 crème laag | idem | 925,1074,40,14 | idem | idem | **#c7ad8c** |
| 61, 61-1 baksteen | Mapillary 815437865749449 (2012-08-04, zon) | 20,390,50,45 en 250,310,25,60 | `--zon` | geen | **#6c5348** |
| Ebbinghuis graniet | idem | 20,470,170,20 | `--zon` | geen | **#67564f** |
| 59 baksteen | idem | 887,470,8,60 | `--zon` | geen | **#735a53** (smal vak; vak 945,400,7,50 gaf #ba8771 maar raakt een kozijn) |
| 57 baksteen | Mapillary 284478333130198 (2012-08-04, zon, frontaal) | 10,440,55,45 | `--zon` | geen | **#a88f76** |
| 48 baksteen | Mapillary 155034649923058 (2020-06-09, bewolkte dashcam) | 1292,100,18,150 | `--bewolkt --wb` | **300,850,300,100** (asfalt) | **#7b7271** (geschat) |
| leien | Commons LG-Groningen- 183 | 660,320,50,40 | `--schaduw --wit 566,628,28,14` | wit blok | **#696c75** |

Eerste meting 54 met een pleisterbalk als anker (900,1225,300,25, #8d8277, L 0,61) gaf #e6ad9b: te licht (de balk is geen wit); met het kozijn als anker #ab806c. De uitsnede van Commons 182 is schuin genomen, de speklagen (rood 0,3 m, crème 0,25 m) zijn geschat.

## Gezien / geschat
- **Gezien**: de trapgevel (Commons 182/183: drie ramen met schelpen, nissen, middenraam, Handyman-pui); 59 en 57 op Mapillary 815/284 (kleur, erker, boogdeur); Ebbinghuis (granieten pui, ramengroepen, dakkapellen, EBBINGEHUIS-opschrift).
- **Geschat**: gevelhoogtes (BAG 10,4/10,8/10,9/11,6 m tegen foto ≈ 12–13 m), traveeën van 61-1 en 57, de indeling van nr. 48, bordkleuren (BAERENDS & KOLKENA, SEVEN SEAS CANDY STORE), grijze kroonrand 59.
- OSM-namen (nieuwer): 59 Baerends & Kolkena (2024), 57 Kattencafé Op z'n kop (2023), 48 Seven Seas Candy Store (2022; kik op de foto 2020), 61 Telefoonstore (2016, vervangen door Subway op 2020-foto).
- Handyman: 2012 en Commons 2017; een tweede HANDYMAN-bord naast het eigen bord komt uit het bestaande reclamesysteem (OSM-poi), niet uit dit script.

## Controle
Beoordeeld in het referentielicht. `node scripts/glb-coplanar.mjs`: 2,5 m² in beide plakken (< 5 m²).
Spawn-URL's: `?x=-29&z=-157&h=-2.0&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (54), `?x=-25&z=-163&h=1.14&…` (Ebbinghuis/59), `?x=-22&z=-150&h=1.15&…` (57), `?x=-22&z=-146&h=-1.9&…` (48).
