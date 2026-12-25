# fix-obs-57: Oude Boteringestraat plak 5 en 7

Geen van de 12 BAG-id's was eerder gebakken (gecontroleerd in scripts/bake, placements.json, docs/panden). Branch `wt/obs-57`, niet gemerged/gepusht. Volledige vitest: 357 bestanden, 3991 tests groen.

| Plak | Knopen | Driehoeken | kB | glb-coplanar |
|---|---|---|---|---|
| 5 (44, 46, 48, 50, 45, 51) | 6 | 9115 | 149 | 0,5 m² |
| 7 (65, 67, 69, 62, 64, 68) | 6 | 4100 | 95 | 0,0 m² |

Docs: `docs/panden/oude-boteringestraat-5.md`, `-7.md`, `docs/straatref/oude-boteringestraat.md`, regels in `docs/panden.md`. Geen nieuwe draw calls.

## Spawn-URL's (poort 5471 of hoofdserver)
- 50: `?campos=-189.0,3.0,-103.1&look=-197.44,4.5,-98.76&fov=52`
- 44: `?campos=-175.7,1.7,-82.7&look=-187.59,6.0,-77.45&fov=62`
- 51: `?campos=-193.7,2.5,-96.3&look=-184.61,4.5,-100.4&fov=52`
- plak 7 (Mapillary-poses, ± 8 m SfM-drift): `?campos=-217.406,1.775,-150.448&look=-213.387,2.181,-141.3&up=0.078,0.994,-0.078&fov=52.68`

## Zorgen / open
- Plak 7: alles grazend gezien (geen Commons-foto's), traveeën/kleuren geschat; plak 7 niet naast foto's beoordeeld (SfM-pose ± 8 m ernaast), alleen structureel nagekeken.
- 46, 48 (alleen randen), 45 (rand Mapillary), 67, 69, 68 geschat.
- Nummering 46/48/50 voor 22188729/40038461/40038460 is afgeleid uit de volgorde; 40038460 stond als 'bij 52' (foto 'nr. 50' past op de breedte).
- Commons 28216062/63 ('52 - 1/2', zes traveeën, trap, gele omlijsting) horen bij BAG 0014100010916147 (52 / Havenstraat 1-2): nog niet gebakken, wél frontale foto's beschikbaar (nieuw punt).
- De SPAAK-koffiezaak (wit pand met grote glaspui) staat op een BAG-gat/pand tussen 64 en 68 dat niet in de plak zit; alleen de vlag is op 64 gebouwd.
- Commons 105601558/64/69/48 (2015-serie, o.a. OB 59, trapgevel) konden niet gedownload worden (rate-limit); 44 en 51 kloppen zonder.
- 51: De Witte Wolf (2017) — onbekend of de zaak er nog zit; wolf-logo niet nagebouwd.
- HERO_PANDEN niet aangeraakt (src/ verboden; pand3d volstaat).
