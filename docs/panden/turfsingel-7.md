# Turfsingel, plak 7: nr. 51, 72, Kruitlaan 1, 90, 83 en 92 (Nieuwe Sint Jansstraat 2)

Script `scripts/bake/turfsingel-7.mjs` → `public/models/turfsingel-7.glb`: zes gevelknopen (`t51-voor`, `t72-voor`, `kl1-voor`, `t90-voor`, `t83-voor`, `t92-voor`).
Geen van de zes BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `t51-voor` | 0014100010946113 (Turfsingel 51; RCE 486448, ± 1880) | cream gestuct, pilasteromlijsting, deur rechts, balkon-erker met dakkapel | 8,3 m |
| `t72-voor` | 0014100010907258 (72, 72a, 72b; 1850/1937 Bouma-complex) | kopgevel met drie ramen, steenreliëf, trapgevel | 7,0 m |
| `kl1-voor` | 0014100010935345 (Kruitlaan 1; De Souffleur) | rode baksteen, balkon, rondboogramen, mansarde | 5,1 m |
| `t90-voor` | 0014100010907254 (Turfsingel 90) | laag huis, gele kozijnen | 4,9 m |
| `t83-voor` | 0014100010913472 (Turfsingel 83; kantoor 1962) | donkerrode baksteen, rolluiken, betonnen luifel, houten entree | 20,2 m |
| `t92-voor` | 0014100010909356 (Nieuwe Sint Jansstraat 2 / Turfsingel 92-94; FIER., 1927) | Amsterdamse School: donkerbruine baksteen met ronde pijlers | 24,4 m |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: *Groningen Turfsingel 51.JPG* (CWKramer, 2010, CC BY-SA 3.0 nl; Turfsingel Groningen, gecontroleerd), *20100904 Turfsingel 64-74b Groningen NL.jpg* (Wutsje, CC BY-SA 3.0). Mapillary (CC BY-SA 4.0): 461350111826383, 490539675702286 (Kruitlaan 1/90), 184361890221357 (83), 914379082675668 (92).
Straatref-cache (thumb 1024-1280 px; geen nieuwe Commons-downloads nodig).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | hex in script |
|---|---|---|---|---|---|
| 51 wand | Commons 51 (bewolkt) | 500,600,45,260 | bewolkt | geen (geen neutraal vak) | **#c4c0ba** (onderste vak 745,1000,45,340: #aaa49a, boomschaduw) |
| 51 deur / dak | idem | 1000,1100,60,250 / 780,260,60,100 | bewolkt | geen | #2d322f / #797c7e |
| 72 baksteen | Commons 64-74b (zon) | 695,362,80,40 | `--zon` | geen (wb-vak van 3 px op het witte kozijn gaf olijfgrijs: verworpen) | **#ab918a** |
| Kruitlaan 1 | Mapillary 461350111826383 | 1810,200,32,180 | `--zon --wb` | 1717,345,6,50 (wit kozijn in zon) | **#89685e** |
| 90 baksteen | idem | 1908,520,130,70 | `--zon --wb` | idem | **#7c6358** (gele kozijn #d9c27a geschat: meetvak in schaduw) |
| 83 baksteen | Mapillary 184361890221357 (bewolkt) | 1861,413,127,93 | bewolkt `--wb` | 1748,587,67,266 (betonpijler, zelfde bewolkte licht) | **#675858** (zonder wb #61595f); rolluik 1770,150,45,150 → #959596 |
| 92 baksteen | Mapillary 914379082675668 (zon, wand in schaduw) | 1635,538,88,88 | `--schaduw` | geen | **#958986** |
Geschat: kroonlijsten, daken van 72/90/83/92, luifel, kozijnen (behalve 51-deur), houten entree 83.

## Gezien vs geschat
**Gezien:** 51 frontaal (assen, hoogtes, deur, erker, kroonlijst); 72, Kruitlaan 1, 90, 83, 92 alleen schuin (Mapillary ±54° / Commons ver weg).
**Geschat:** alle asverdelingen van 72, Kruitlaan 1, 83, 92; de begane grond van Kruitlaan 1 en 92; daken; de ronde pijlers van 92 (aantal en plaats); opschriften niet nagebouwd (geen leesbare naam; FIER. staat niet op de foto).

## Standpunten

```standpunten
1 foto:panden/turfsingel-7/ref/c51-43.jpg campos=260.9,3.0,-202.3 look=249.2,5.0,-194.7 fov=40
2 foto:panden/turfsingel-7/ref/c72-43.jpg campos=294.8,1.7,-188.4 look=298,6,-216 fov=45
3 mapillary:461350111826383
4 mapillary:184361890221357
5 mapillary:914379082675668
```

## Rondes en kosten
Ronde 1: 5 standpunten (referentielicht 21-06 12:00, `verify-pand`), geen verbeterronde. Vorm klopt (51 indeling/erker, 72 trapgevel + drietal, Kruitlaan 1 balkon, 83 luifel); standpunt 5 (Mapillary 914379082675668) staat in een bushokje, onbruikbaar (niet herhaald); 83 kleurt in het spel donkerder/grijzer dan de foto (gemeten hex niet bijgesteld); 51 oogt witter dan de foto (cream gemeten bewolkt, zonder wb, geschat).
Kosten: 6.294 driehoeken, 112 kB, +0 draw calls.
Spawn: `?campos=260.9,3.0,-202.3&look=249.2,5.0,-194.7&fov=40` (51), `?campos=294.8,1.7,-188.4&look=298,6,-216&fov=45` (72), `?campos=357.657,1.957,-89.484&look=352.941,2.511,-98.285&fov=55` (Kruitlaan 1, 90), `?campos=321.576,2.019,-84.803&look=326.355,2.076,-76.019&fov=53` (83); alle plus `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
