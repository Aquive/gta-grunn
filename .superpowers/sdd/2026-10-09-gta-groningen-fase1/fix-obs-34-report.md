# fix-obs-34: Oude Boteringestraat plak 3 en 4

Geen van de 12 BAG-id's was eerder gebakken (gecontroleerd in scripts/bake, placements.json, docs/panden).

| Plak | Knopen | Driehoeken | kB | glb-coplanar |
|---|---|---|---|---|
| 3 (27, 29, 30, 32, 34, 38) | 6 | 10603 | 158 | 4,6 m² |
| 4 (37, 39, 40, 41, 42, 43) | 6 | 7495 | 137 | 1,6 m² |

Nieuw hulpbestand: `scripts/bake/gevelFoto.mjs` (foto-px → meters, raamgaten, treden, hek, daken).
Docs: `docs/panden/oude-boteringestraat-3.md`, `-4.md`, `docs/straatref/oude-boteringestraat.md`.

Spawn-URL's (poort 5471 of hoofdserver): zie de standpunten in de pand-docs, bv.
- plak 3: `?campos=-149.2,6.3,-23.4&look=-156.15,6.3,-19.36&fov=78` (nr. 32), `?campos=-172.5,2.0,-62.0&look=-171,5,-45&fov=55` (nr. 38)
- plak 4: `?campos=-178.7,5.0,-66.5&look=-170.66,5.0,-70.55&fov=66` (nr. 41), `?campos=-174.1,4.1,-69.7&look=-182.19,4.1,-65.65&fov=83` (nr. 42)

## Zorgen / open
- HERO_PANDEN (`src/lib/facade3d.js`) niet bijgewerkt (src/ verboden i.v.m. refactor-render); `wants3d` pakt `b.pand3d`.
- 30, 34, 39, 40 grotendeels geschat; 38 plaats langs de gevel geschat; 38-kleur na foto-ronde iets donkerder gezet (niet opnieuw vergeleken).
- 41 'philip elchers': onbekend of de zaak er nog zit. 43: naam Hotel Halbert volgens OSM, bordstijl geschat. 39 wit (2017) tegenover baksteen (2013).
- Vergelijking: plak 3 standpunten 2 en 3 en plak 4 standpunt 2 niet individueel beoordeeld; plak 4 na één ronde niet bijgesteld.
