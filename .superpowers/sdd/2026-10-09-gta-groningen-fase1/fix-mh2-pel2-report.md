# Rapport mh2-pel2 (munnekeholm-2 + pelsterstraat-2)

Branch `wt/mh2-pel2`, vite-poort 5475. Geen van de 11 BAG-id's was eerder gebakken.

## munnekeholm-2 (docs/panden/munnekeholm-2.md)
6 knopen: mh10, mh8, mh6, mh4, mh2 (oostwand) + mh1-oost (hoofdpostkantoor, 52,6 m oostgevel). ~9,2k driehoeken, 137 kB, glb-coplanar 4,4 m². 2 verificatierondes (ronde 1 had standpuntfouten van mij, geen vormfout).
Hexen: 10 #827875 (`--zon`), 8 #685e5d (`--zon`), kroonlijst 8 #c1c5c3, 6 #7f8489 (`--zon`, gemiddelde twee vakken), 4/2 taupe #726860 + baksteen #7a6b63 (bewolkt, geschat), 1 baksteen #7f746f (GESCHAT: `--schaduw --wit` gaf dit, maar het 'witte' kozijn is crème natuursteen, geen wit; renders te licht/grijs t.o.v. de donkerrode foto).
Spawn: `?campos=-309,1.7,437&look=-296,5.5,439&fov=55` (10, 8), `?campos=-312,1.7,431&look=-298,3.5,431&fov=40` (8), `?campos=-313.5,1.7,420&look=-328,6,400&fov=60` (1 oostgevel) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## pelsterstraat-2 (docs/panden/pelsterstraat-2.md)
Alleen 19 en 17 gebakken (ps19-voor, ps17-voor), ~1,5k driehoeken, 33 kB, coplanar 1,1 m². 21, 14, 16 niet gebakken: geen foto (Mapillary 0 beelden, Commons toont ze niet).
Hexen (allemaal bewolkt, geschat): 19 pleister #878682, crème #b5b3ab, plint #4b4d4e; 17 baksteen #82756a, tegel #c5c5c9.
Spawn: `?campos=-2.5,1.7,307&look=-9.5,5.2,306.3&fov=50`.

## Open punten
- Baksteen hoofdpostkantoor (#7f746f) herrekenen met een zonbeschenen foto van de oostmuur; het model heeft 10 vaste traveeën (5,26 m), twee getrapte topgevels, geen bakstenen noordaanbouw.
- Munnekeholm 2 (hoekblok 8,4 m + vleugel) en 4 (7 assen van 2,9 m) zijn schuin gezien en grotendeels geschat; mural op 4 niet nagebouwd.
- 17 Pelsterstraat: indeling en pui geschat (alleen als buurfragment gezien); opschrift 'House of …' niet gebouwd.
- Commons-foto's (tall 3:4) worden door verify-pand naar 4:3 gerekt: eerst `-43.jpg` met grijze banden maken.
