# fix-pp4-brug2: Peperstraat plak 4 en Brugstraat plak 2
Branch `wt/pp4-brug2` (2 commits), niet gemerged of gepusht. Geen van de 12 BAG-id's was eerder gebakken. Volledige vitest-suite: 364 bestanden / 4030 tests groen.

| Plak | Script → GLB | Knopen | Driehoeken | kB | glb-coplanar | Draw calls |
|---|---|---|---|---|---|---|
| peperstraat-4 (27, 29, 31, 33/35, 37/39, 22) | `scripts/bake/peperstraat-4.mjs` → `peperstraat-4.glb` | 7 (22 = poortje + lange wand) | 7,2k | 136 | 0,9 m² (deuren poortje) | +0 |
| brugstraat-2 (12, 16, 14, 10, 11, 13) | `scripts/bake/brugstraat-2.mjs` → `brugstraat-2.glb` | 6 | 8,8k | 149 | 0,48 m² | +0 |

Details (gezien vs geschat, bronnen, spawn): `docs/panden/peperstraat-4.md`, `docs/panden/brugstraat-2.md`; `docs/straatref/*.md` en `docs/panden.md` bijgewerkt.

## Belangrijkste bevindingen
- **Brugstraat: BAG-mapping in `straatref` klopte niet.** Albert Heijn zit in BAG 0014100010934713 (Brugstraat 12 / Westerhaven 62a), niet in 14; 14 is het rode pand met roze pui. De BAG-`height` van 10/12 (4,4/4,6 m) is de goot van het achterdeel; de gevels zijn 9–12 m. Vastgesteld met Commons-titels/geotags, buren (SUBWAY-pand) en projectie van Mapillary 5598617540179249.
- 12 (AH) en 16 frontaal gezien uit Commons 2017 (maten, kleur gemeten, bewolkt = geschat). 10, 11, 13, 14 schuin/deels geschat.
- **Pepergasthuis:** poortje van 1640 (bekroning 1743) frontaal uit Commons 1787445 (PD), staat op BAG 951589 (Peperstraat 22), niet op 956007. Plek langs de gevel ± 2 m geschat (volgorde poortje → raamwand klopt met Mapillary 928079971259203).

## Spawn-URL's (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Poortje `?campos=307.35,3.2,227.15&look=312.55,3.2,225.35&fov=63`; 22 lange wand `?campos=310.0,1.7,239.5&look=316.7,2.5,237.2&fov=60`; 29 `?campos=310.8,1.7,227.6&look=305.1,7,229.6&fov=60`; 31 `?campos=313.5,1.7,235.8&look=307.9,5,237.8&fov=60`; 33 `?campos=317.9,1.7,246.7&look=311.1,5,248.5&fov=60`; 37 `?campos=319.8,1.7,257.6&look=314.0,4,259.2&fov=60`; 27 `?campos=305.8,1.7,216.1&look=301.0,4.5,217.7&fov=60`
- Brugstraat 12 `?campos=-382.4,1.7,314.5&look=-382.4,6,322.5&fov=60`; 16 `?campos=-395.2,1.7,314.5&look=-395.2,6,321.5&fov=60`; 14 `?campos=-388.2,1.7,314.5&look=-388.2,6,322.2&fov=60`; 10 `?campos=-377.3,1.7,314.5&look=-377.3,5,322.7&fov=60`; 11 `?campos=-382.0,1.7,315.0&look=-382.0,6,307.4&fov=60`; 13 `?campos=-390.0,1.7,315.0&look=-390.0,6,308.2&fov=60`

## Zorgen / open punten
- Geen overlay-lijn-op-lijn bij Peperstraat: Mapillary-poses liggen 6–9 m naast (zoals in plak 2/3); beoordeeld op het oog met 3+2 shots (plak 4) en 3 shots (brug 2, waarvan 2 frontaal op Commons: indeling/hoogtes lopen goed).
- Geheel geschat: Peperstraat 27, 37/39; grotendeels: 31/33 (bovenlagen), 22B raamverdeling; Brugstraat 10, 11, 13, 14 (lagen/assen). Poortje: beeldhouwwerk vereenvoudigd (geen maskers/tekst), pediment als vlak silhouet.
- Sunny Beach (Peperstraat 31) is volgens OSM 2026-08 gesloten: geen naambord; affiche niet nagebouwd. Namen 10/14/16 (Brugstraat) onbekend → geen opschrift.
- Kleuren: bewolkte foto's = geschat; schaduwmetingen teruggerekend; wit in schaduw clipt (`#e8e6df` geschat). Pink pui van Brugstraat 14 (`#c4a39b`) geschat.
- Niet gebakken: Kleine Peperstraat 12-aa/14, achterzijden en binnenplaats Pepergasthuis; Brugstraat 11/13 zijn zonder bruikbaar frontaal beeld.
- Hulpscripts: `/private/tmp/claude-501/s/219603948244/scratchpad/pp4-brug2/`; referenties `.cache/panden/pp4-brug2/ref/` (gitignored). `public/changelog.json` niet gecommit. Vite 5471 gestopt.
