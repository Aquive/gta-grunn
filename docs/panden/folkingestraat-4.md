# Folkingestraat, plak 4: nr. 22, 24, 26 (oostwand) en 25, 27, 29 (westwand)

Script `scripts/bake/folkingestraat-4.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/folkingestraat-4.glb`: zes gevelknopen (`f22-voor`, `f24-voor`, `f26-voor`, `f25-voor`, `f27-voor`, `f29-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Oostwand: gevels kijken naar het westen (links = noord): 22 → 24 → 26. Westwand: kijken naar het oosten (links = zuid): 29 → 27 → 25 (25 het noordelijkst).

**Volgorde/identificatie (belangrijk):** de straatref-tabel verwisselt een paar nummers. Aan de hand van OSM-adressen (lat/lon van de deurknopen) en foto's: 25 = De Zwarte Raaf (zwarte bovengevel, kappaal), 27 = Elan (wit, grote etalage), 29 = Nust (donkere baksteen met witte vlag), 31 = Smart Point (arcade met erkers); oostwand 22 = Het KadoCafé, 24 = The Clown (foto 2018) / 't Voor Thee (OSM mei 2026 → OSM wint), 26 = Zumo (OSM 2023; foto 2018 toont een winkel met witte etalage).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f22-voor` | 0014100010944523 (22, 22a; 1920) | witte baksteen boven open pui met navy fascia HET KADOCAFÉ | 5,78 m | Mapillary 3628637653908776, 525034858513074 (2018-09-04) |
| `f24-voor` | 0014100010927701 (24, 24a; 1600) | wit, crème omlijsting en kroonlijst, zwarte pui | 5,14 m | Mapillary 309247337434406, 956694985147028 |
| `f26-voor` | 0014100010930346 (26, 26a; 1915) | grijswit, zwarte pui met etalage, witte kroonlijst; BAG h 3,76 m maar de foto toont twee lagen (gebakken 6,6 m, **geschat**) | 4,25 m | Mapillary 309247337434406 |
| `f25-voor` | 0014100010955981 (25, Folkingedwarsstraat 13; 1560) | donkere leisteen-grijze bovengevel, zwarte pui, kappaal | 4,43 m | Mapillary 525034858513074, 494942874958451 |
| `f27-voor` | 0014100010948949 (27; 1915; gem. monument) | wit, witte etalage + deur met rond ruitje, kroonlijst, vlag ELAN | 4,12 m | Mapillary 169128791791734, 179206117439870 |
| `f29-voor` | 0014100010948950 (29; 1885; gem. monument) | donkerbruine baksteen, witte omlijsting, boogvenster + twee deuren, vlag Nust | 5,10 m | Mapillary 169128791791734 |

Opschriften: HET KADOCAFÉ (foto 2018 + OSM 2024: gezien), 'T VOOR THEE (OSM 2026: naam gezien in OSM, huisstijl geschat), ZUMO (OSM 2023, geschat), ELAN en Nust (vlaggen gezien op de foto's). De glyph É ontbreekt in het lettertype (letters vallen weg; zie open punten).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0, `.cache/mapillary/img`): 169128791791734 (2020-07-19), 525034858513074, 3628637653908776, 309247337434406 (2018-09-04), 956694985147028 (2020-05-03), 494942874958451 (2020-06-27). OSM (`.cache/osm`, nodes met adres/naam/timestamp). Geen Street View. Mapillary-standpunten liggen hier meters naast de foto (zie vergelijkbeelden): de vormcontrole is daardoor globaal.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> …`)
| Pand | Foto | Meetvak | Modus | wit anker | **hex in script** |
|---|---|---|---|---|---|
| 29 baksteen | Mapillary 169128791791734 | 1620,320,110,60 | `--schaduw --wit` | 1588,60,14,200 (wit kozijn, #b5c1c5 = schaduw, 14 px) | **#635650** (zon-modus gaf #423b3a: anker was blauw dus schaduw) |
| 25 bovengevel | Mapillary 525034858513074 | 230,40,30,150 (controle 330,255,40,40: #565257) | `--schaduw --wit` | 60,200,40,250 (witte pilaster nr. 27, #95979b) | **#5f5d64** |
| 25 pui | idem | 330,390,170,40 | `--zon` | — | **#222426** |
| 22/24/27 wit | — | — | — | wit = het anker zelf (`WIT` #e4e1d9) | **geschat** (geen schaduw-wit te meten naast een wit vlak) |
| 26 wand | Mapillary 309247337434406 | — | — | — | **#c9c8c5 geschat** |
| 22 fascia (navy) | Mapillary 3628637653908776 | — | — | — | **#1b2233 geschat** |
Overig (kozijnen, daken, glas) geschat.

## Gezien vs geschat
**Gezien:** gevelvolgorde en indeling van 29, 27, 25 (schuin), 24 en 26 (schuin), 22 (pui). **Geschat:** alle raamverdelingen en -hoogtes, hoogte van 26, daken, kozijnkleuren, witte wanden.

## Standpunten

```standpunten
1 mapillary:169128791791734
2 mapillary:525034858513074
3 mapillary:309247337434406
```

## Rondes en kosten
Ronde 1: 3 standpunten (referentielicht 21-06 12:00), geen verbeterronde: volgorde en breedtes kloppen, vormverschillen zitten in de geschatte raamverdeling. Kosten: 6,3k driehoeken (letters 3k), 129 kB, +0 draw calls.

## Spawn (poort 5173; referentielicht: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 27/29/25 vanaf het zuiden (standpunt 1): `?campos=-126.253,2.22,388.074&look=-123.992,2.72,397.802&fov=52`
- westwand vanaf het noorden en oostwand 22/24: `?campos=-122.515,2.008,403.298&look=-125.881,0.594,393.988&fov=84`
- 24/26 vanaf het noorden (standpunt 3): `?campos=-120.34,2.013,410.314&look=-123.592,0.678,400.952&fov=84`
