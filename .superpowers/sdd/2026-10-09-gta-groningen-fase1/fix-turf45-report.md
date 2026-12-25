# Rapport turf45 (turfsingel-4 + turfsingel-5)

Branch `wt/turf45`, twee commits (plak 4, plak 5; niet gemerged/gepusht). Geen van de 12 BAG-id's was eerder gebakken. `fase1` is in de branch gemerged (nieuwe `--schaduw`-regel).

## turfsingel-4 (docs/panden/turfsingel-4.md): 24, 28, 25, 36, 27, 29
6 knopen, 7.036 driehoeken, 120 kB, glb-coplanar 4,1 m². 3 shots + 1 extra controleshot na een VORM-fix (klokgevel 24, nok).
Hexen: 24 #73524b (--zon, Commons), 25/27 #8b7772 (--schaduw --wb wit pand 29), 29 #b7b4ad (bewolkt), 36 #826c61 (bewolkt), 28 #665558 (geschat), 24-plint #7d8389 (bewolkt, geschat).
Spawn: `?campos=32.45,2.2,-333.7&look=39.05,4.4,-349.3&fov=36` (24), `?campos=40.0,1.75,-305.0&look=49.6,2.4,-302.3&fov=53` (25, 27, 29), `?campos=52.4,1.9,-341.0&look=43.2,1.8,-344.8&fov=53` (24, 28) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## turfsingel-5 (docs/panden/turfsingel-5.md): 31, 33, 33-1, 35, 38/40 (2 gevelstukken), 37
7 knopen, 7.054 driehoeken, 135 kB, glb-coplanar 1,9 m². 3 shots, geen verbeterronde (35 niet apart vergeleken).
Hexen: 37 #e9b69c (--schaduw), 33 #75645e (--schaduw --wb wit kozijn), 33-1 #cc7d6f (--schaduw --wb), 38/40 #d99f83 (--zon), 31 #655755 (bewolkt), 35 stuc #dad9d3 en 37 oker/wit geschat (meting clipt).
Spawn: `?campos=94.5,2.0,-300.0&look=89.3,4.8,-283.3&fov=36` (37, 35), `?campos=66.4,2.0,-296.2&look=75.9,2.6,-293.2&fov=53` (33, 33-1), `?campos=119.4,2.0,-313.7&look=110.2,2.5,-317.5&fov=54` (38/40), zelfde referentielicht-parameters.

## Open punten / zorgen
- **`--schaduw`-hexen ogen in de zomerzon licht/roze** (37 zalmroze, 33-1 pinkachtig oranje) t.o.v. de foto; gemeten volgens de regel en niet bijgesteld. Als de gebruiker dit te licht vindt: de schaduwrendering of de regel nakijken, niet de hexen.
- 25/27: foto oogt roder dan de meting (#8b7772, mauve in het spel).
- Verworpen metingen: 36 zon #6d594f was de oostbuur van 38/40 (niet 36); 28 #868485 raakte raam/lucht.
- Geschat: 28 en 25 geheel; 31, 33 (deur/verdiepingen), 36 en 38/40 vensterindeling; 29 assen (schuine foto); BAG-hoogte 29 (4,07 m) klopt niet, eave 7,4 m gekozen.
- Niet gemodelleerd: oostkant 36 (11,7 m) en 38/40 (15,1 m + gebogen hoek; BAG-schil zichtbaar), oostzijde 28 (Bloemstraat), zijgevels.
- 24: dakkapel nog iets smaller dan de foto; plint 2010 lichtblauw, 2020 grijs (2020 gebruikt).
- Naambord 'Da Vinci' (33-1) komt uit een foto van 2017 en staat niet in OSM: mogelijk verouderd.
- 37: de eerste BAG-edge is 5,2 m, de echte gevel 7,43 m (gestapelde rand): `gevel()` met hoeken (85,7;-284,3)→(92,8;-282,1).
- Mapillary dekt de singelpanden alleen schuin of van 45+ m; Commons gaf frontale foto's voor 24, 35, 37, 29.
