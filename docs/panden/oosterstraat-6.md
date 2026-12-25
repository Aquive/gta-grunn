# Oosterstraat, plak 6: nr. 17, 13/15 (westwand) en 18, 16, 14, 12 (oostwand)

Script `scripts/bake/oosterstraat-6.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/oosterstraat-6.glb`: zes gevelknopen
(`o18-voor`, `o17-voor`, `o16-voor`, `o14-voor`, `o12-voor`, `o13-15-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; alleen `docs/straatref/oosterstraat.md` noemt ze).
Oostwand (kijkt naar het westen, links = noord): 12 → 14 → 16 → 18 (18 zuidelijkst, grenst aan 20 uit plak 5). Westwand (links = zuid): 17 → 13/15 (17 grenst aan 19 uit plak 5).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o18-voor` | 0014100010906602 (18, 18a; gem. monument 1915) | bruingele baksteen met witte stuclijsten, drie rondbogen boven drie rechte ramen, balustrade, witte kroonlijst; pui crème-geel (2020; 2017 paars); Kinki | 5,19 m | Commons 'Oosterstraat 18-18a.jpg' (frontaal), Mapillary 568098894158455, 1214303989016602 |
| `o17-voor` | 0014100010913537 (17) | grijsgeschilderde baksteen, zwarte kozijnen, drie lagen, zwarte glaspui, bord Maximilian | 5,90 m | Commons 'Oosterstraat 19.JPG' (rechterbuur), Mapillary 205212721265993 |
| `o16-voor` | 0014100010920593 (16, 16a; gem. monument) | bruinoranje baksteen, 3 assen in twee lagen, witte kroonlijst, zwarte pui met luifel en rolluik; Oddity | 5,23 m | Commons 'Groningen - Oosterstraat 16.jpg' (frontaal) |
| `o14-voor` | 0014100010951590 (14, 14a) | baksteen met hoog raam (glas-in-lood), witte kroonlijst, crème pui met deur; The Smooth Brothers | 4,79 m | Commons (rechterstrook van 14 links op de foto van 16) |
| `o12-voor` | 0014100010958771 (12, 12-1, 12a, 12b) | donkere baksteen, drie assen, witte kozijnen, grijs gepleisterde pui; Vintage Island | 6,98 m | Mapillary 235756398352907 (schuin) |
| `o13-15-voor` | 0014100010958770 (13, 13a, 15; 1913) | lange donkerbruine baksteen gevel, vijf hoge groene kozijnen per laag, stenen kroonlijst, rondboogportaal, pui Big Bazar + pipoos | 16,46 m | Mapillary 205212721265993, 1076028296258207, 568098894158455 (schuin) |

### Namen
OSM (laatste bewerking) wint van de 2020-foto's: 12 Vintage Island (2021), 14 The Smooth Brothers (2021), 16 Oddity (2023), 18 Kinki (2025). Op de Mapillary-foto's van 2020 hangt het bord *Vintage Island* aan de zwarte pui van nr. 16 (de verhuizing is dus na 2020);
Oddity zat in 2020 op nr. 20 (zie plak 5). Het bord van 16 gebruikt daarom het Oddity-bord van nr. 20 (saliegroen, geschat voor dit pand); The Smooth Brothers (donkerblauw) en Vintage Island (zwart) zijn **geschat** (geen foto van de zaak). Kinki: oranje neonschrift uit de 2017-foto. Maximilian en pipoos/Big Bazar staan op foto's (2010 resp. 2020).
Straatref meldt Oddity bij 16 en een rode pipoos-vlag; pipoos staat in `brandStyles` als roze, op de foto is het bord rood: foto gevolgd.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth, 6 s pauze, thumbs 1920): File:Groningen - Oosterstraat 16.jpg (2017-06-04, CC BY-SA 4.0), File:Oosterstraat 18-18a.jpg (2017-02-12, CC BY-SA 4.0), File:Oosterstraat 19.JPG (2010, CC BY-SA 3.0).
Mapillary (CC BY-SA 4.0): 568098894158455 (2020-06-20), 1214303989016602 (2020-07-01), 205212721265993 (2020-07-05), 1076028296258207 (2020-06-12), 235756398352907 (2020-07-05), 3830599667038637, 788363645384717.
Geen Street View. BAG voor breedtes en footprint, OSM voor namen.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] --wb <neutraal vak>`)
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 18 baksteen | Commons 18-18a (1920×3413) | 1210,960,50,200 (pijler tussen de bovenramen) | `--zon` | 1060,1480,35,50 (wit stucblok) | **#ab8350** (tweede pijler 890,960,50,200: #b88a55; wb 950,2140,250,20: #b0824e) |
| 16 baksteen | Commons Oosterstraat 16 (1920×2880) | 770,1000,50,500 | bewolkt (schaduw) | 452,1010,16,500 (wit kozijn) | **#9a8169** (wb 1100,1010,16,500: #9c8067) |
| 14 baksteen | idem (linkerbuur) | 255,900,55,600 | bewolkt | 452,1010,16,500 | **#957c61** (wb 1100,…: #987c60) |
| 14 crème pui | idem | 90,2150,40,500 | bewolkt | idem | **#b5ae88** |
| 12 baksteen | 235756398352907 | 1598,200,22,220 | bewolkt | 1540,265,10,250 (wit kozijn) | **#6e5f5b** (wb 1480,350,8,150: #6e5f5b) |
| 17 grijze baksteen | Commons 19 (rechterbuur) | 1645,720,40,380 | bewolkt | 40,1200,12,330 (wit kozijn buurpand) | **#575b64** (tweede vak 1650,1000,40,180: #545961) |
| 13/15 baksteen | 205212721265993 | 650,500,25,200 | bewolkt | 1858,280,7,200 (wit kozijn Oddity-pand) | **#574c4e** (wb 1950,230,10,300: #564c4f; ander vak 585,200,15,240 lag in de schaduw: #433f45, verworpen) |
Alle wb-vakken zijn witte kozijnen in dezelfde foto en hetzelfde licht (geen wegmarkering/asfalt). 18: de zonfoto geeft een gele, lichte baksteen (L 0,71); hij is in de zomerzon fors geel-oranje.
Geschat (niet gemeten): pui-kleuren (18 crème-geel #e6d9a8 uit straatref, 16 zwart, 12 grijs #8e8f8c), kozijnen, daken, bordkleuren (Smooth Brothers, Vintage Island, Big Bazar, pipoos).

## Gezien vs geschat
**Gezien:** 18 en 16 frontaal (assen, raamhoogtes, lijsten, kroonlijst, pui), 14 alleen de rechterstrook (raam, kroonlijst, pui, deur), 17 en 13/15 en 12 schuin (kleur, assen, pui, portaal, borden).
**Geschat:** hoogtes (13/15 BAG; 18 en 16 uit de foto geschaald: ±14 m en ±9 m, BAG-mediaan is 8,5 en 6,3 m), 14 (linker raam, deurpositie), assen en hoogte van 12 en 17, positie van het portaal van 13/15 (±6-8 m vanaf de zuidhoek, via camera-projectie van Mapillary-poses), daken, achterkanten.

## Standpunten

```standpunten
1 mapillary:1214303989016602
2 mapillary:205212721265993
3 mapillary:235756398352907
```

## Rondes en kosten
Eerste vergelijking (3 shots in het referentielicht): volgorde, breedtes en kleuren klopten, maar alle puien waren massieve vlakken (panes lagen achter het pui-blok). Eén verbeterronde: ruiten voor de puien (2 extra shots). Geen verdere afwijkingen in vorm.
Kosten: ~10,6k driehoeken (neon/letters ±5,9k), 185 kB, +0 draw calls (geen nieuw materiaal; zelfde batches); glb-coplanar 1,1 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- oostwand 14 en 16, 12 en 18: `?campos=189.6,2.4,174.0&look=197.0,3.5,173.0&fov=62`
- oostwand vanaf het zuiden (18, 16, 14, 12) en westwand (17, 13/15): `?campos=194.5,2.4,189.0&look=192.0,4.0,170.0&fov=52`
- westwand 17 en 13/15: `?campos=191.5,2.4,170.0&look=182.0,4.5,175.0&fov=62`

## Straatdek
Ongewijzigd.
