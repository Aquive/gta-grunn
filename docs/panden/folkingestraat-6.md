# Folkingestraat, plak 6: nr. 38, 40, 42 (oostwand) en 39, 41, 43 (westwand)

Script `scripts/bake/folkingestraat-6.mjs` (hulpjes `huisKit.mjs`, `oe45Kit.mjs`, `merk.mjs`) → `public/models/folkingestraat-6.glb`: zes gevelknopen (`f38-voor` … `f43-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Even = oostwand, gevel kijkt naar het westen (links = noord); oneven = westwand, gevel kijkt naar het oosten (links = zuid). Smalle voetgangersstraat (~7 m): alle foto's zijn schuin, vaak grazend.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `f38-voor` | 0014100010927695 (38; 1927) | donkerbruine baksteen, erker 1e laag, pui met wit lijstwerk en bewerkt fries, Mechoui (ronde uithang) | 6,91 m | Mapillary 240740387821741, 1929050373914343 |
| `f39-voor` | 0014100010941737 (39; 1996) | moderne donkerrode baksteen, vier lagen witte ramen, donkere pui | 4,65 m | Mapillary 1346721605786540, 311258034001692 (schuin; assen geschat) |
| `f40-voor` | 0014100010930349 (40; 1927) | wit geschilderd, witte pilasters, open etalage, baksteen boven de lijst | 5,03 m | Mapillary 1346721605786540 |
| `f41-voor` | 0014100010920536 (41; 1910) | rode baksteen, twee ramen, donkergrijze pui, bord goodz for fashion | 4,53 m | Mapillary 311258034001692 |
| `f42-voor` | 0014100010937342 (42; 1932) | baksteen, erker, brede donkere pui met zwart zonnescherm, uithang MIDI | 5,33 m | Mapillary 305312807758318 |
| `f43-voor` | 0014100010934646 (43; 1957) | smalle crème gevel, grote raampartij, Lash & Brow Bar (ronde uithang) | 3,73 m | Mapillary 311258034001692 |

Identificatie van de panden in de foto's: op de nummerplaatjes (38, 40, 41, 43, 45, 49), niet op de Mapillary-pose (die ligt 1–3 m naast).
Opschriften: Mechoui, goodz for fashion, MIDI, LASH & BROW (echte namen, huisstijl uit de foto).

## Gemeten kleuren (`node scripts/fotokleur.mjs`, Mapillary `.cache/mapillary/img/<id>.jpg`)
| Pand | Foto | Meetvak | Modus | wb/wit-vak | hex in script |
|---|---|---|---|---|---|
| 38 baksteen | 240740387821741 (2018-09-04, zon; 38 in schaduw) | 1640,40,100,130 | `--schaduw --wit` | wit 1338,195,9,120 (wit kozijn 38, dezelfde schaduw; anker #7f8688) | **#604f48** (bewolkt-gemiddelde #2f2625 verworpen) |
| 39 baksteen | 311258034001692 (2020-06-27, zon) | 1950,700,80,200 | `--zon` | geen (wb op kozijn/deur gaf tintwissel; wb 1650,740,60,10 ≈ gelijk) | **#62514d** |
| 41 baksteen | idem | 1562,100,30,200 | `--zon` | geen | **#84767c** (smal vak, deels beugelschaduw: grauw) |
| 42 baksteen | 305312807758318 (2020-07-19, bewolkt) | 100,60,130,170 | bewolkt | geen | **#765c54** (geschat) |
| 40 pleister | 1346721605786540 | 1960,60,70,150 | `--zon` gaf #686e7f (blauwgrijs, schaduw) | geen wit in dezelfde schaduw | **#e6e2d6 geschat** |
| 43 tegels | 311258034001692 | 1490,200,45,110 | `--zon` | — | **#e8e6e0 geschat** (meting klemt aan #ffffff: overbelicht) |
Geschat (niet gemeten): kozijnen (wit #e8e4da), donkere puien (#2a2d30, #3a3b3e), daken, bewerkte fries 38, glas, uithangborden.

## Gezien vs geschat
**Gezien:** volgorde en breedtes, pui-opzet en erkers van 38/42, ramen van 41, nummers, opschriften.
**Geschat:** alle derde lagen en daken (BAG-hoogte), assen van 39 en 40, de 'stuc/tegel'-uitvoering van 43, binnenkant van de etalages.

## Standpunten
```standpunten
1 mapillary:311258034001692
2 mapillary:305312807758318
3 mapillary:240740387821741
```

## Rondes en kosten
Ronde 1 (3 shots, referentielicht): vorm, volgorde en kleuren in de orde; geen verbeterronde. De GRUNNFIT-spandoek in het spel (generator) hangt over de straat. ~9,4k driehoeken (letters 5,6k: scriptfont Pacifico), 170 kB, +0 draw calls.

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 39/41/43 (westwand) en zuidwaarts kijkend: `?campos=-111.663,2.521,426.003&look=-107.951,3.23,435.261&up=0.068,0.992,-0.103&fov=51.48`
- 40/42 (oostwand): `?campos=-108.631,2.494,429.907&look=-104.503,2.886,439.006&fov=52`
- 38: `?campos=-107.858,2.085,436.878&look=-111.296,1.204,427.529&fov=84`
