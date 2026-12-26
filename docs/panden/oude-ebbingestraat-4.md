# Oude Ebbingestraat, plak 4: 62, 60, 58a-c, erkerhuis (54), 65, 63, 61-3

Script `scripts/bake/oude-ebbingestraat-4.mjs` (hulpjes `huisKit.mjs`, `oe45Kit.mjs`, `merk.mjs`) → `public/models/oude-ebbingestraat-4.glb`.

```standpunten
1 mapillary:865106964041484
2 foto:panden/oude-ebbingestraat-45/ref/c183k.jpg campos=-32.5,1.6,-173.6 look=-41.6,7,-169.5 fov=80
3 mapillary:815437865749449
```

Zeven gevelknopen (`oe62-voor`, `oe60-voor`, `oe58-voor`, `oe54e-voor`, `oe65-voor`, `oe63-voor`, `oe613-voor`), 7987 driehoeken, 160 kB. Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Even kant (west, gevels kijken naar het oosten; links = zuid): erkerhuis → 58a-c → 60 → 62. Oneven kant (oost, gevels kijken naar het westen; links = noord): 65 → 63 → 61-3.

**Adres-/BAG-kanttekening.** BAG 0014100010958707 heeft geen adres; het is het huis met de houten erker tussen de trapgevel (54, BAG 906493) en het lage baksteenpand 58a-c. Op het deurbordje (Commons Coop 2019) staat 54; ook de OSM-poi TrainMore hoort bij nr. 54. Knoopnaam daarom `oe54e` (e = erker). Het BAG-pand 906493 is de trapgevel (monument 18642).

## BAG ↔ gevels
| Knoop | BAG | Breedte | Wat | Bron |
|---|---|---|---|---|
| `oe62-voor` | 0014100010932605 (62; 1920) | 5,63 | bruine baksteen, twee lagen, donkere glazen pui, bord THE TEE COMPANY (OSM 2025, stijl geschat) | Mapillary 865106964041484 (2020, schuin), Commons Coop 2019 |
| `oe60-voor` | 0014100010906492 (60; 1650 monument) | 5,66 | donkere baksteen, 3 assen, olijfdonkere pui, OKAPHONE | idem (positie van het bord geschat) |
| `oe58-voor` | 0014100010923211 (58a-c; 1500) | 4,83 | oranjerode baksteen, 3 hoge + 3 lage boogramen, crème kroonlijst, zwartglazen pui TRAINMORE | Commons LG-Groningen- 183 (frontaal) |
| `oe54e-voor` | 0014100010958707 (zonder adres; 1875) | 5,77 | erkerhuis: donkerrode baksteen, houten erker, balkonrailing, mansardedak met dakkapel, donkerbruine pui met boogetalage | Commons LG-Groningen- 183 (frontaal), Coop 2019, Mapillary 865 |
| `oe65-voor` | 0014100010909159 (65; 1915) | 6,45 | crème pleister, erker, 2 lagen, donkere pui GAME MANIA (OSM 2024) | Mapillary 306694254416422/815 (schuin); **geschat** |
| `oe63-voor` | 0014100010923210 (63/Hofstraat 3-4; 1915) | 5,22 | donkere baksteen, witte ramen, zwarte pui FOTO ARGENTA (OSM 2024) | Mapillary 306 (schuin); **geschat** |
| `oe613-voor` | 0014100010938849 (61-3; 1935) | 8,55 | Ebbinghuis-noordstuk: donkerrode baksteen, ramengroepen, graniet pui | Mapillary 815437865749449 (2012, zon) |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> <modus>`)
Foto's: `.cache/panden/oude-ebbingestraat-45/ref/` (Commons, 1600 px) en `.cache/mapillary/img/` (alleen kijkmateriaal, niet in git). Schaduwwanden: `--schaduw --wit` met een wit blok in dezelfde schaduw (nieuwe regel van 26-12).
| Pand / onderdeel | Foto | Meetvak | Modus | wit/wb-vak | hex in script |
|---|---|---|---|---|---|
| 54-erker baksteen | Commons LG-Groningen- 183 (2013-09-08, CC BY-SA 3.0 nl) | 552,700,35,110 en 765,720,20,100 | `--schaduw --wit` | **566,628,28,14** (wit blok, #d8d9dd) | #9b857d / #a18d84 → **#9e8980** |
| 58a-c baksteen | idem | 1398,1180,25,150 en 1558,1190,22,120 | idem | idem | #937362 / #997967 → **#967565** |
| 58a-c kroonlijst/kozijn | idem | 1220,990,300,20 | idem | idem | **#d0c5ad** |
| leien (erkerhuis, dakkapel, overal DAK) | idem | 660,320,50,40 | idem | idem | **#696c75** |
| pui/houtwerk erkerhuis | Commons Former Coop supermarket (2019, bewolkt, deels overbelicht) | 100,400,150,40 | `--bewolkt` | geen | **#3f3942** (geschat) |
| 62 baksteen | Mapillary 865106964041484 (2020-06-09, bewolkte dashcam) | 1625,60,18,100 | `--bewolkt --wb` | **500,880,300,80** (asfalt) | **#4e4947** (geschat; zonder wb #4c494c) |
| 60 baksteen | idem | 1315,100,25,80 | idem | idem | vak gaf #2e2a2d (diepe erkerschaduw, bijna zwart); **gebruikt #4e4947 = nr. 62, geschat**. Coop-2019 vakken 1328,250,18,120 (#c0b3ba) en 1623,260,12,80 (#cbcbd0) zijn te veel overbelicht (9 %/6 % geklipt) |
| 65 pleister | Mapillary 306694254416422 | 112,60,30,70 | `--bewolkt --wb 450,850,300,100` | asfalt | #6a6c73 (lucht in het vak): **gebruikt #e0dccf, geschat** |
| 63 baksteen | idem | 105,170,45,130 | idem | idem | #1c1d1e (onderbelicht): **gebruikt #6c5348 = Ebbinghuis, geschat** |
| 61-3 baksteen (Ebbinghuis) | Mapillary 815437865749449 (2012-08-04, zonnig) | 20,390,50,45 en 250,310,25,60 | `--zon` | geen (wit overbelicht in de zon) | #695045 / #72564c → **#6c5348** |
| Ebbinghuis graniet | idem | 20,470,170,20 | `--zon` | geen | **#67564f** |

Niet geklemd/overbelicht behalve waar vermeld. De Commons-foto's hebben sRGB; geen ICC-omzetting nodig.

## Gezien / geschat
- **Gezien**: 58a-c en het erkerhuis frontaal (Commons 183): assen, lagen, ramen, erker, lijsten; de pui van het erkerhuis uit Coop 2019/Mapillary 2020 (donker houtsnijwerk, boogetalage).
- **Geschat**: alle hoogtes boven de pui (≈ 1 % nauwkeurig uit 100 px/m, maar de BAG-hoogtes zijn 25-45 % lager dan de foto's: BAG 8,76 m voor het erkerhuis, foto ≈ 16 m); bordkleuren/lettertypes van THE TEE COMPANY, OKAPHONE, GAME MANIA, FOTO ARGENTA; 60/63/65 kleuren en indeling; 61-3 asverdeling.
- OSM-namen (nieuwer dan de foto's wint): 62 The Tee Company (2025), 60 Okaphone (2025), 54 TrainMore (2023), 63 Foto Argenta (2024), 65 Game Mania (2024).

## Bronnen (alleen kijkmateriaal, niet in git)
Commons (iiurlwidth=1600, 6 s pauze): File:LG-Groningen- 183.JPG en 182.JPG (2013-09-08, Effeietsanders, CC BY-SA 3.0 nl), File:Former Coop supermarket, Groningen (2019).jpg, File:Cat café in Groningen, Groningen.jpg (alleen 57), File:Handyman Oude Ebbingestraat, Groningen (2017).jpg, File:Yantra Oude Ebbingestraat, Groningen (2017).jpg (plak 5). Mapillary 865106964041484, 306694254416422 (2020-06-09), 815437865749449 (2012-08-04). Geen Street View. Mapillary-pose van 815 (2012) staat 180° gedraaid in `verify-pand` (het spelbeeld kijkt naar het noorden, de foto naar het zuiden): voor 815 `foto:`-standpunten gebruikt.

## Controle
`node scripts/glb-coplanar.mjs`: 2,5 m² over beide plakken (< 5 m²). Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
Spawn-URL's (referentielicht): `?x=-42&z=-175&h=-1.9&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (even kant, 58/erkerhuis), `?x=-38&z=-187&h=-1.86&…` (62), `?x=-33&z=-190&h=1.24&…` (65/63).
