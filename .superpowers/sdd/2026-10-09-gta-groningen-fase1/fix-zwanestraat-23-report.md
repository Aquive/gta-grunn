# fix-zwanestraat-23: Zwanestraat plak 2 en 3

Geen van de 13 BAG-id's was eerder gebakken (gecontroleerd in placements.json, scripts/bake, docs/panden). Branch `wt/zwanestraat-23`, niet gemerged/gepusht. Volledige vitest: 359 bestanden, 4002 tests groen.

| Plak | Knopen | Driehoeken | kB | glb-coplanar |
|---|---|---|---|---|
| 2 (29, 25, 9, 28, 26, 2-4) | 6 | 13,1k | 196 | 1,8 m² |
| 3 (1-1 voor+oost, 1, 3, 5, 7, 2-2, 2-3) | 8 | 11,2k | 192 | 2,3 m² |

Docs: `docs/panden/zwanestraat-2.md`, `-3.md`, `docs/straatref/zwanestraat.md`, regels in `docs/panden.md`. +0 draw calls.
Gedeelde hulpjes: `scripts/bake/zwanestraatKit.mjs`.

## Spawn-URL's (poort 5471 of hoofdserver)
Plak 2: 25 `?campos=-163.14,3.0,126.54&look=-164.38,5.0,120.67&fov=78`; 9 `?campos=-120.76,3.0,108.62&look=-123.25,5.0,103.16&fov=78`; 28/26 `?campos=-190.9,1.7,128.7&look=-193.0,5.0,137.0&fov=66`.
Plak 3: hoek 1-1 `?campos=-80.0,1.8,85.5&look=-91.0,5.0,84.0&fov=62`. Overige: `?x=&z=&h=1.7` uit de pand-docs.

## Zorgen / open
- Alleen Commons-foto's: 25 (frontaal), 9, 28, 26 (2010) en 1-1/1 (2017). Geen Mapillary in de straat zelf. 29 (één groothoek 2012), 3, 5, 7, 2-2, 2-3, 2-4 geschat.
- 3 en 2-2/2-3/2-4 en 5/7: kleuren en indeling zijn een gok (1940-blokken, naar 1977-straatbeelden).
- Plak 2: 9 boogvensters te hoog; 29 en 2-4 niet naast een foto beoordeeld (max. 3 shots).
- Straatref-spec klopte niet: 26 heeft 3 assen, 1-1 is het zandkleurige neo-renaissance hoekpand (niet Douglas).
- Camera's in de straat moeten dichtbij (straat ~8 m): verre standpunten liggen in het overbuurpand.
- Huisstijl van Cledingraad, de Prins, One More Chapter, Kosa Dome, Cooking Life, Cosmé, Salsa Shop, Bakkerscafé geschat.
- Vervolg: Zwanestraat 30 (plak 1) staat rechts van 28; 27, 31, 2-1, 2-1b, 4, 6… nog niet gebakken.
