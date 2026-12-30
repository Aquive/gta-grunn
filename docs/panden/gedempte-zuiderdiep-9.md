# Gedempte Zuiderdiep, plak 9: nr. 25a, Herestraat 74 (hoek), 31 (hoek Herestraat), 37, 39/41 en 45

Script `scripts/bake/gedempte-zuiderdiep-9.mjs` → `public/models/gedempte-zuiderdiep-9.glb`: knopen `gz25a-voor`, `gz74-voor`, `gz74-hoek`, `gz74-herestraat`, `gz31-voor`, `gz31-herestraat`, `gz37-voor`, `gz39-voor`, `gz45-voor`.

```standpunten
1 mapillary:322503092605804
2 mapillary:1707017019482263
3 mapillary:149534140413583
```

Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; ook Herestraat-plakken 3 en 4 raken deze panden niet: ze gaan tot Herestraat 70/72/77 en 82–93). Oneven zijde van de Gedempte Zuiderdiep, gevels kijken naar het zuidoosten; links = zuidwest. Volgorde van noordoost naar zuidwest: 25a → 74 (grote doos, ook gevels aan de Herestraat) → 31 (hoek Herestraat/Bruine Ruiterstraat) → 37 → 39/41 → 45.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gz25a-voor` | 0014100010944513 (25a; 1915; h 9,6) | grijsroze baksteen, crème kozijnen, erker + balkonhek, restaurant beneden | 6,28 m | Mapillary 2880739705472905 (schuin, zon) |
| `gz74-voor`, `gz74-hoek`, `gz74-herestraat` | 0014100010910757 (Herestraat 74-78; 1972; h 18,53) | warenhuisdoos: lichtgrijze steen, beneden donker glas + overstek, luchtroosters, raamstrook | 27,68 / 11,78 / 27,43 m | Mapillary 2880739705472905 (alleen zuidwestzijde schuin) |
| `gz31-voor`, `gz31-herestraat` | 0014100010938881 (GZ 31 / Herestraat 83; 1850; h 14,27; gem. monument) | donkere baksteen, zandsteenbanden, hoge witte ramen, beneden winkelruiten (H&M), leisteen kap | 12,11 / 8,45 m | Mapillary 1707017019482263 en 322503092605804 (schuin) |
| `gz37-voor` | 0014100010923302 (37; 1890; h 11,75) | donkere baksteen met witte steenbanden, witte kozijnen, beneden witte panelen met bord H&M HOME (meanderbanden: buurpand 953158, plak 16) | 6,59 m | Mapillary 322503092605804 (schuin) |
| `gz39-voor` | 0014100010958790 (39/39a/41; 1915; h 12,26) | gestreepte (baksteen/witte banden) neorenaissancegevel, boogramen, bordes | 5,92 m | **geschat naar nr. 45**; oblique Mapillary 149534140413583 |
| `gz45-voor` | 0014100010927664 (45; 1885; rijksmonument; h 13,23) | gestreept herenhuis op bordes, boogramen, boogdeur met rond bovenlicht, witte kroonlijst, topgevel met oculus | 5,74 m | Commons 'Groningen Gedempte Zuiderdiep 45.JPG' (frontaal) |

Opschriften: **H&M HOME** (zwart bord, wit) op 37 zoals op de foto's 2020-05-05; het H&M-logo op nr. 31 is niet geplaatst. Hertog Jan-bord op 25a niet geplaatst (te klein/onleesbaar).

## Bronnen (alleen kijkmateriaal, niet in git)
- Mapillary (CC BY-SA 4.0): 322503092605804, 1707017019482263 (2020-05-05), 2880739705472905, 149534140413583 (2020-06-26). Geen Street View.
- Wikimedia Commons (iiurlwidth=1600, 6 s pauze; coördinaten en categorie gecontroleerd, in Groningen): 'Groningen Gedempte Zuiderdiep 45.JPG' (2010-10-07, CC BY-SA 3.0 nl), 'Groningen - Gedempte Zuiderdiep 43.jpg' (2015-02-14, CC BY-SA 4.0) en 'Groningen Bruine Ruiterstraat 10 Gedempte Zuiderdiep 39.JPG' (2010-10-09, CC BY-SA 3.0 nl): alleen bekeken, niet gebruikt voor maat of kleur.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw|--bewolkt] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 25a baksteen | Mapillary 2880739705472905 (2048×1536) | 1322,320,30,50 | `--zon` | geen | **#645f63** |
| 74 grijze steen | idem | 1340,170,100,70 | `--zon` | geen | **#9c9ba7** (gevel van ver; photo-gemiddelde #b0aaaa) |
| 31 baksteen | Mapillary 1707017019482263 (avondschaduw) | 1745,240,25,230 | `--schaduw` | geen (geen wit vlak in dezelfde schaduw) | **#66504c** |
| 37 baksteen | Mapillary 322503092605804 (avondschaduw) | 1655,230,55,200 | `--schaduw` | 1722,260,10,150 (wit kozijn, zelfde schaduw): #7e6b67, gelijk | **#7e6a62** |
| 45 baksteen | Commons 45 (1920×2560, diffuus) | 915,1180,105,42 (alleen baksteenvak, voegen mee) | `--bewolkt` | geen (banden crème) | **#877570** — geschat (bewolkt; steen #5f4943, voeg #eee0d9) |
| 45 witte banden | idem | 915,1232,105,16 | `--bewolkt` | — | **#dedad4** |
| 39/41 | geen eigen meting | — | — | — | = nr. 45 (**geschat**) |
Geschat (niet gemeten): zandsteenbanden van 31 (#b9a98c), steenbanden van 37 (#e9e6dc), kozijnen (wit/crème), daken (leisteen #4c4f55), luifels, glas en kolommen van nr. 74 (alleen de zuidwestzijde is gezien).
Opmerking nr. 45: de Commons-baksteen is een gemiddelde inclusief de witte voegen op een scherpe foto; in het spel oogt de gestreepte gevel daardoor lichter/roziger dan de donkerbruine/witte foto's. Niet op het oog bijgesteld; zie rapport.

## Gezien vs geschat
**Gezien:** 45 frontaal (assen, boogvensters, deur, topgevel, hoogtes uit de foto); 74 en 25a schuin vanaf de zuidwestzijde; 31 en 37 schuin (verdiepingen, ramen); 25a erker en balkon.
**Geschat:** de Herestraat-zijde en de GZ-voorgevel van nr. 74 (alleen de hoek gezien), 39/41 (geheel, naar nr. 45), 37 (vensterassen, hoogtes), 31 (assen, arcade), alle kleuren van banden, daken en kozijnen hierboven.

## Rondes en kosten
3 standpunten (referentielicht), 1 ronde; geen verbeterronde nodig voor de vorm. Kosten: 5,7k driehoeken (letters ~0,5k), 122 kB, +0 draw calls; glb-coplanar 1,3 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 37, 39/41 en 31 vanaf het zuidwesten (kijkend naar het noordoosten): `?campos=116.582,1.969,480.199&look=106.818,2.06,482.36&fov=53.17`
- 31 (hoek) en 74 vanaf het noordoosten: `?campos=154.826,2.283,463.832&look=146.035,2.727,468.579&fov=53.17`
- 39/41 en 45 vanaf het noordoosten: `?campos=85.395,1.896,494.916&look=75.694,2.707,497.205&fov=51.99`

## Straatdek
Ongewijzigd.

**Herrekenen na de `--schaduw`-herijking (25-12):** nr. 31 → foto Mapillary 1707017019482263 (2048×1536, geen ICC), vak 1745,240,25,230, `--schaduw`, geen wb-vak (hex #66504c); nr. 37 → foto Mapillary 322503092605804, vak 1655,230,55,200, `--schaduw`, wb-vak 1722,260,10,150 (wit kozijn, zelfde schaduw; zonder wb #7e6a62, met wb #7e6b67; hex #7e6a62). Beide dus mogelijk te licht en **geschat** tot de herijking. De Commons-foto 45 en 17 hebben ICC 'c2' (≈ sRGB; omzetting gaf dezelfde waarde).

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| pand | oud | nieuw | meting |
|---|---|---|---|
| 37 baksteen | #7e6a62 | **#8e726a** | Mapillary 322503092605804, vak 1655,230,55,200 `--schaduw --wit 1722,260,10,150` (wit kozijn, zelfde schaduw; anker L 0,62) |
| 31 baksteen | #66504c | ongewijzigd, **geschat (oude schaduwregel)** | geen wit kozijn in dezelfde schaduw te vinden op Mapillary 1707017019482263 |

GLB opnieuw gebakken.
