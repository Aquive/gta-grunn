# fix-akerkhof-12: Akerkhof plak 1 en 2

Geen van de 12 BAG-id's was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs` incl. akerkhof-3, aakerk, brugstraat-*, hoge-der-a-*, en `docs/panden/*.md`). Alleen `docs/panden/akerkhof-1.md` noemde 5 en 9, met het oude besluit "niet bakken (geen frontale foto's)". Dat besluit is vervangen: er bleken frontale Commons-foto's van CWKramer (2010) te bestaan van Akerkhof 11, 13, 15, 17, 33 (de geosearch van straatref had ze gemist; gevonden via `allpages`-prefix "Groningen Akerkhof"). Branch `wt/akerkhof-12`, niet gemerged/gepusht.

| Plak | Knopen | Driehoeken | kB | glb-coplanar |
|---|---|---|---|---|
| 1 (5, 9, 11, 13, 15, 17) | 6 | 10,5k (letters/neon ~4k) | 180 | 0,36 m² |
| 2 (19, 21, 23, 25, 35, 37) | 6 | 8,8k (letters/neon ~5,4k) | 159 | 0,26 m² |

+0 draw calls. Docs: `docs/panden/akerkhof-1.md`, `-2.md`, `docs/straatref/akerkhof.md` (nieuw), regels in `docs/panden.md`. Gedeelde hulpjes `scripts/bake/akerkhofKit.mjs`.

## Spawn-URL's (poort 5471 of hoofdserver)
Plak 1: 11 `?campos=-212.4,1.7,270.9&look=-215.9,5.0,260.4&fov=60`; 13 `?campos=-219.3,1.7,273.2&look=-222.9,5.0,262.9&fov=60`; 15 `?campos=-226.0,1.7,275.4&look=-229.1,5.0,264.9&fov=60`; 17 `?campos=-231.4,1.7,277.1&look=-234.8,6.0,266.6&fov=60`; 9 `?campos=-206.1,1.7,267.5&look=-209.8,5.5,258.2&fov=60`; 5 `?campos=-194.1,1.7,262.7&look=-197.6,5.5,253.3&fov=60`.
Plak 2: 35 `?campos=-287.3,1.7,293.5&look=-289.9,6.0,283.9&fov=60`; 37 `?campos=-292.9,1.7,296.2&look=-296.1,6.5,285.6&fov=60`; 21 `?campos=-244.5,1.7,281.5&look=-247.8,5.0,271.0&fov=60`; 23 `?campos=-251.4,1.7,283.7&look=-254.6,5.5,273.1&fov=60`; 19 `?campos=-237.1,1.7,279.1&look=-240.8,5.5,268.7&fov=60`; 25 `?campos=-257.4,1.7,284.4&look=-260.1,4.5,274.8&fov=60`.

## Overlap (glb-coplanar) en opmerkingen per pand
- 11, 15, 17 frontaal gezien (11 en 17 vergeleken: assen/pui kloppen); 13 schuin; 9 en 5 volledig/deels geschat. 15: pijlers zijn effen blokken i.p.v. rolsteen.
- 35 (Bakker de Rappe) frontaal-schuin gezien en vergeleken; 21 en 23 alleen uit grazende Mapillary 2024 (opschriften summum en STATE OF ART, OSM noemt nog Purdey Mode/Tommy Hilfiger); 19, 25, 37 geschat.
- Grootste overlap: akerkhof-1 ak17 natuursteen 0,10 m²; akerkhof-2 ak35 natuursteen 0,10 m² (trapgevelbanden).

## Zorgen / open
- BAG-hoogtes van 23 (7,0 m) en 37 (5,1 m) kloppen niet met de foto's (modellen ± 12 en 14 m); controleer dat `fitShells` geen rare schil laat zien.
- "Akerkhof 35" in de opdracht = BAG 939445 = het smalle pand met zwarte tegelpui (Bakker de Rappe, adres 33 op de foto).
- 5, 19, 25, 37 en de bovenverdiepingen van 9 grotendeels gokwerk; 25 heeft geen enkele foto.
- Maximaal 3 shots per plak: plak 1 (11, 15, 17) + 1 controleronde (11, 17); plak 2: 35 (Commons) en twee verre Mapillary-poses (± 8 m SfM-drift, alleen structureel beoordeeld). 13, 19, 21, 23, 25, 37 niet individueel naast een foto beoordeeld.
- Bakstenen kwamen eerst te fel oranje uit de shader t.o.v. de foto's; alle bakstenen zijn naar de foto donkerder gekozen (geen compensatie), maar controleer nog één keer in zonlicht.
- Niet nagebouwd: logo's (Sissy-Boy zon, Bakker-figuurtje, Hugo Boss), Van Vuure-bord (nr. 9).
- Vervolg: Akerkhof plak 4 en 5 (zuidkant 6-30) en 27/29/31 (Mercado, Riverwoods, tabak A-Kerk; frontale Commons-foto's 11736340 en 11614221 bestaan).
- Volledige vitest: 360 bestanden, 4006 tests groen.
