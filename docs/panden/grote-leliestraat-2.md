# Grote Leliestraat, plak 2: nr. 8, 10 (even kant) en 9 (oneven kant)

Script `scripts/bake/grote-leliestraat-2.mjs` (agent glel12, hulpjes `huisKit.mjs`) → `public/models/grote-leliestraat-2.glb`: drie gevelknopen (`gl2-8-voor`, `gl2-10-voor`, `gl2-9-voor`), ~1,6k driehoeken, 41 kB, +0 draw calls.
Geen van de zes BAG-id's stond eerder in `placements.json` of een bakscript (gecontroleerd). Grote Leliestraat 7/8 uit plak 7 (`grote-leliestraat-7.mjs`; daar is "plak 2" een ander begrip) is niet geraakt.
Bronnen, oriëntatie en pose: zie `docs/panden/grote-leliestraat-1.md` (zelfde straat, zelfde rit Mapillary 2018-09-04; camera naar het ZW, ≈ 1,1 m hoog, SfM-poses 5–9 m bijgesteld met een overlay). Street View-sleutel ontbreekt (exit 2).
De Commons-treffers in `plakken.json` voor deze straat zijn vals-positief of niet bruikbaar, op één na: Commons 61516425 (Hardscarf, 2017-06-04, CC BY-SA 4.0, 53,221556 N / 6,559201 O, binnen 15 m van nr. 12) toont de **hofzijde** van nr. 12 (het Middengasthuis, plaatje "12-1" op de deur); die zijde ligt niet aan de straat (de straatzijde is een poort van 5,2 m), dus niet gebakken.

## Gebakken (BAG ↔ gevel)
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gl2-8-voor` | 0014100010921079 (GL 8; 1870; 8,5 m) | rode baksteen, marsrode kozijnen met lichte natuursteen omlijsting en grijze dorpels, zwarte plint; hoge ramen (3 ruiten hoog), deur geschat | 6,02 m | Mapillary 1162037504210213 (de camera staat vlak langs de gevel: ±80°, alleen het zuidwestelijke deel gezien) |
| `gl2-10-voor` | 0014100010930501 (GL 10; 1870; 10,3 m) | donkerrode baksteen met segmentbogen, zwarte kozijnen, plint van natuursteenblokken, huisnummer 10; deur geschat | 5,44 m | Mapillary 213809843615224 (±70°, dichtbij) |
| `gl2-9-voor` | 0014100010935162 (GL 9; 1915; 7,1 m) | gele baksteen, groot winkelraam (bruine ruiten) op de begane grond, witte kozijnen boven, witte kroonlijst, plat dak; deur geschat (aan de overkant, zon) | 4,63 m | Mapillary 213809843615224 en 1162037504210213 (±70°) |

Hoekpand-controle: geen van deze panden is een hoekpand; `gevel()` pakt telkens de korte straatzijde (parallel aan de straat-as, tegenover de overkant), niet de gedeelde muur met een buur (controle: lengte 4,6–6,0 m, buren in `placements.json` ontbreken in deze rij).

## Niet gebakken
- **0014100010924982 (GL 7, 1875, 4 lagen)**: donkerrode baksteen met zwarte deur, op alle foto's grotendeels achter struiken, een nutskast en auto's; alleen een hoek rechts van nr. 9 zichtbaar. Niet af te lezen.
- **0014100010942251 (GL 11, 1989)**: beige moderne baksteen (twee blokken tegen elkaar, ook de buurpanden 13/15), alleen onder ± 70° achter een auto gezien; de grens tussen de blokken is niet te bepalen, dus de assen ook niet.
- **0014100010921080 (GL 12, hofje "Middengasthuis")**: straatzijde = poort (5,2 m, zwart hek, huisnummer 12); de enige frontale foto (Commons 61516425) toont de hofzijde langs de 13,1 m-zijde van het pand en komt ook niet overeen met de BAG-footprint (de foto toont een rij van ± 20 m met twee dakvormen). Niet gebakken; wel een kandidaat voor later als de hof meespeelt (gevel `[-476.8,-244.3] → [-483.8,-255.4]`).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Onderdeel | Foto | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 8 baksteen (schaduw) | Mapillary 1162037504210213 | 200,380,150,250 | `--schaduw --wit` | 650,100,18,400 (lichte dagkant, raw #7d7b7d: geen puur wit) | **#816458 = bovengrens**; fotogemiddelde #513c35 = ondergrens; gebruikt **#675047** (geometrisch midden, **GESCHAT**) |
| 10 baksteen (schaduw) | Mapillary 213809843615224 | 40,250,100,300 | `--schaduw --wit` | 360,150,16,400 (dagkant, raw #6d6d71: geen puur wit) | **#a0867f = bovengrens**; fotogemiddelde #655654 = ondergrens; gebruikt **#826e69** (**GESCHAT**) |
| 9 gele baksteen (zon) | Mapillary 213809843615224 | 1600,330,120,70 | `--zon --wb 1468,455,8,100` | idem | **meting onbruikbaar** (9 % overbelicht, hex klemt aan 255, tint 92°): gebruikt **#d8c37c** (**GESCHAT**) |
Geschat: marsrode kozijnen (#6e2a33), natuursteen omlijsting 8 (#a9a5a0), zwarte plint (#23262a), plint 10 (#7f8184), alle deuren, kozijnzwart (#1f2326), daken, winkelraam 9.
Reden voor het 'midden': de ankervakken (dagkanten in de schaduw) zijn grijs, niet wit: `--wit` maakt ze wit en geeft dan een te lichte baksteen (de 10 kwam roze-grijs uit de meting terwijl de foto donkerrood toont). Herrekenen kan zodra een echt wit vlak in dezelfde schaduw bekend is.

## Gezien vs geschat
**Gezien:** 8: hoge ramen met marsrode kozijnen in drie rijen ruiten, lichte lateien/dagkanten, grijze dorpels, zwarte plint; 10: huisnummer 10, plint van natuursteenblokken, segmentbogen van donkerdere baksteen, zwarte kozijnen, hoge ramen; 9: gele baksteen met winkelraam, witte kozijnen boven, witte kroonlijst.
**Geschat:** alle hoogtes, het aantal en de plaats van de assen (alleen één kant van 8 en 10 is gezien; verdelingen volgen de 6 m/5,4 m breedte), de deuren van 8/10/9, de dakvormen en -kleuren, het plat dak van 9, kleuren zoals hierboven.

## Standpunten

```standpunten
1 foto:mapillary/img/1162037504210213.jpg campos=-468.0,1.1,-270.5 look=-476.7,1.1,-265.5 fov=82.4
2 foto:mapillary/img/213809843615224.jpg campos=-470.2,1.1,-273.2 look=-479.6,1.1,-269.9 fov=82.4
```

Bron per beeld (Mapillary, CC BY-SA 4.0, opname 2018-09-04, kijkrichting ZW; origineel niet in de repo): 1162037504210213 (SfM −470,9/−274,6 → bijgesteld −468,0/−270,5, yaw 150°), 213809843615224 (SfM −475,2/−272,2 → −470,2/−273,2, yaw 160,7°).

## Rondes
Ronde 1 (2 standpunten): 8 (marsrode kozijnen, lichte lateien) en 10 (zwarte kozijnen, plint, segmentbogen) klopten in vorm met de foto; de baksteenkleuren van 8 en 10 waren in het spel merkbaar roziger/lichter dan de foto (anker niet wit) → de keuze 'midden tussen boven- en ondergrens' hierboven (geen oogcorrectie: beide grenzen komen uit metingen). 9 (geel, wit raam, kroonlijst) oogt zoals op de foto. Het blokje wit/zwart 'spelobject' (afzetting) in het eerste standpunt is straatmeubilair, geen artefact van het model.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Nr. 8 (marsrode kozijnen) vanaf de even stoep: `?campos=-468.0,1.1,-270.5&look=-476.7,1.1,-265.5&fov=82.4`
- Nr. 10 (donkerrood) links, 9 (geel) rechts: `?campos=-470.2,1.1,-273.2&look=-479.6,1.1,-269.9&fov=82.4`
