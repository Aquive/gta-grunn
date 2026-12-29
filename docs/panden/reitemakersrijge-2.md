# Reitemakersrijge, plak 2: de vijf oostelijke rijhuizen van nr. 6 (BAG 0014100022190025-29, 2016)

Script `scripts/bake/reitemakersrijge-2.mjs` (bouwsteen `reitemakersrijgeKit.mjs`) → `public/models/reitemakersrijge-2.glb`; knopen `rr25-voor` … `rr29-voor`.
Geen van de BAG-id's was eerder gebakken (gecontroleerd in placements.json en scripts/bake). Moderne nieuwbouw: strak, geen historische details. Gevels kijken naar het zuid-zuidwesten (plein), links = west.
Het rijtje bestaat uit 7 huizen van ±5,3 m: 30 en 24 (plak 1), dan 25-29 (hier).

## Bronnen (alleen kijkmateriaal, niet in git)
- Mapillary 3650203551757650 (2021-04-20, kijkt NO, schuin ±18°): alle vijf gezien (29 maar half).
- Mapillary 872495043651336 (2021-04-20, kijkt NO) en 536051180891110 (2021-04-20, kijkt ONO): controle.
- Gezien: indeling per huis (witte kozijnen, donkere open loggia's, deurnis met crème stijl, raam met bruin kozijn), rode voeglijn en regenpijp op de huisgrens. Geschat: hoogtes (±80 px/m, dakrand 11,1 m), rechterhelft van 29, glas/vitrage, kozijnkleuren.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon --wb 636,420,12,200`; wb-vak = grijze lantaarnpaal in dezelfde zon)
| Onderdeel | Foto | Meetvak | hex |
|---|---|---|---|
| baksteen (25, tussen de ramen) | m3650203551757650 (1920×1080) | 1130,265,70,110 | **#876d54** (zonder wb #896e4e; m872 geeft lichter #c79d6d, m536 donkerder #655541: belichting van de dashcam spreidt, gekozen: de middelste foto; **geschat-ondergrens**) |
| crème deurstijl | idem | 858,565,12,110 | overbelicht → **geschat #e2dcc8** |
| wit kozijn | idem | — | overbelicht → **geschat #ece8de** |

```standpunten
1 foto:panden/reitemakersrijge-12/ref/m3650203551757650.jpg campos=-355.2,1.7,475.3 look=-341.1,4.5,461.1 fov=62
2 foto:panden/reitemakersrijge-12/ref/m872495043651336.jpg campos=-362.2,1.7,481.8 look=-347.5,4.5,467.1 fov=62
```
Kosten: 2022 driehoeken, 72 kB, glb-coplanar niet gemeten (geen overlappende vlakken bedoeld).
Spawn: `?campos=-355.2,1.7,475.3&look=-341.1,4.5,461.1&fov=62&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
Afwijking: de Mapillary-pose klopt niet exact (spelbeeld iets te groot); de vorm (volgorde, openingen) klopt.
