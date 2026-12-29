# fix-glel12: Grote Leliestraat plak 1 en 2 (p-grote-leliestraat-1, p-grote-leliestraat-2)

Branch `wt/glel12`, 2 commits (plak 1, plak 2), niet gemerged/gepusht. Docs: `docs/panden/grote-leliestraat-1.md`, `-2.md`; scripts `scripts/bake/grote-leliestraat-1.mjs`, `-2.mjs`.

## Gebakken (8 van 12 BAG-id's)
- Plak 1 (5 knopen, ~2,8k driehoeken, 69 kB): Nieuwe Kijk in 't Jatstraat 32 (geel stuc + witte geribbelde zijmuur; hoekpand, gevel = 9,6 m-zijde langs de GL), GL 4 (donkere baksteen, houten deuren), GL 6 (crème, zwarte deuren/raam), GL 3 en 1-1 (baksteen met witte ramen, mansarde).
- Plak 2 (3 knopen, ~1,6k driehoeken, 41 kB): GL 8 (rode baksteen, marsrode kozijnen), GL 10 (donkerrood, segmentbogen, plint), GL 9 (gele baksteen, winkelraam).
- Samen ~4,4k driehoeken, +0 draw calls, glb-coplanar totaal 1,1 m² (< 5 m²), volledige suite 4226 tests groen (381 bestanden).
## Niet gebakken
GL 5 (0917548), GL 7 (0924982), GL 11 (0942251), GL 12 (0921080, hofje): achter struiken/auto's, grazend gezien of alleen hofzijde (Commons 61516425 = hofzijde van nr. 12, 2017-06-04 Hardscarf CC BY-SA 4.0; niet aan de straat).

## Aandachtspunten / open
- Alle gevels zijn schuin gezien (60–80°, smalle straat, Mapillary-rit vooruitkijkend op ≈ 1,1 m): indeling uit asverhoudingen, ± 0,3 m; daken en deuren geschat. De SfM-poses liggen 5–9 m ernaast; standpunten met bijgestelde poses staan in de docs.
- Kleuren: NK 32 (#c3a97d) en GL 4 (#686059), 6 (#d2cec6), 3/1-1 (#846a5d, zon, wb) zijn gemeten; ankers voor NK 32/4 zijn kleine witte vlakken (spreiding NK 32 ± 15 %). GL 8 (#675047) en GL 10 (#826e69) zijn **geschat** (midden tussen boven- en ondergrens: `--schaduw --wit`-anker was grijze steen). GL 9 (#d8c37c) **geschat** (overbelicht). Herrekenen kan zodra een echt wit vlak in dezelfde schaduw bekend is.
- De generator-buurman 14039 (grijze glazuurbaksteen op de foto, rood-oranje in het spel) valt buiten deze plakken.
- Backlog-zorgen: (1) GL 5/7/11/12 bakken zodra er een foto vanaf de overkant (ZO-kant, kijkrichting NW) is; Street View-sleutel ontbreekt. (2) Nr. 12 hof-gevel als apart item (Commons 61516425) als de hof speelbaar is. (3) Dakkapellen van 3/1-1 en 4/6 ontbreken.
## Spawn-URL's (poort 5173; achter `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- `?campos=-452.5,1.1,-281.4&look=-462.0,1.1,-278.3&fov=82.4` (4 donker, 6 crème, 3/1-1 rechts)
- `?campos=-446.0,1.1,-286.0&look=-453.7,1.1,-279.6&fov=82.4` (NK 32)
- `?campos=-468.0,1.1,-270.5&look=-476.7,1.1,-265.5&fov=82.4` (GL 8)
- `?campos=-470.2,1.1,-273.2&look=-479.6,1.1,-269.9&fov=82.4` (GL 10 links, 9 geel rechts)
