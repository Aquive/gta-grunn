# fix-folk23: Folkingestraat plak 2 en 3 (13 BAG-panden)

Branch `wt/folk23`, vite-poort 5478 (gestopt). Scripts `scripts/bake/folkingestraat-2.mjs` en `-3.mjs`, docs `docs/panden/folkingestraat-2.md` en `-3.md` (bronnen, hexen met foto/vak/wit-vak, gezien vs geschat).
Alle 13 BAG-id's waren nog niet gebakken. Plak 2: 11, 13, 15a, 15, 12b, 14 (~7,3k driehoeken, 139 kB, glb-coplanar 1,4 m²). Plak 3: 17, 19, 21, 23, 16, 18, 20 (~7,2k driehoeken, 144 kB, coplanar 1,6 m²).

Spawn-URL's (referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`):
- 15/15a: `?campos=-133.5,2.8,364.0&look=-141,4.8,367.8&fov=58`
- 11/13 en west-wand vanaf het noorden: `?campos=-142.308,2.01,353.633&look=-138.392,2.122,362.834&fov=55`
- 12b en wand: `?campos=-147.445,1.849,342.807&look=-143.593,2.691,351.997&fov=52`
- 19: `?campos=-131.8,3.0,377.0&look=-136.3,5.5,378.8&fov=58`
- 17 en west-wand: `?campos=-140.012,1.991,358.368&look=-136.539,3.1,367.68&fov=53`
- oostwand 16/18/20 en Le Souk: `?campos=-129.527,1.929,386.536&look=-132.556,0.093,377.185&fov=84` / `?campos=-127.362,1.975,391.141&look=-131.879,0.858,382.289&fov=84`

Gemeten hexen: 15/15a baksteen #69534d (2018, `--schaduw --wit 208,10,22,170`), 11 fries #8e8391 (`--zon`), 12b baksteen #5a5052 (`--zon`), 19 wand #bfc0bf / pui #0e0e12 (bewolkt, wb op wit kozijn), 23 wand #d7d7d7 (bewolkt), 21 #646460 (`--zon`), 18 crème #656365 (`--zon`). Geschat: baksteen 13/17/20 (#69534d), gele steen 16, bruine banden, daken, kozijnen.

Open punten / zorgen:
- Mapillary-meetvakken raakten vaak ruiten of schaduw (grijsblauwe uitkomst, hue 250-280): 17, 20, 16 daarom geschat. Een wit-vak in schaduw bleek soms niet echt wit (20): `--schaduw --wit` gaf dan een onbetrouwbaar grauw resultaat.
- Mapillary-poses wijken 5-9 m af (de standpunten 2-4 liggen een flink eind naast de foto; vergelijkingen alleen indicatief). 12b leest in het spel erg donker (#5a5052 --zon).
- 19: halsgevel te breed/blokkerig (alleen vierkant raam, geen schuine zijden naar de foto); 15 winkeldeur toont een schuine artefact in de glas-/panelen (niet onderzocht). Geen verbeterronde gedaan op vorm.
- 15 en 15a: BAG-grens valt in de winkeldeur (deur verdeeld over twee knopen).
- Commons-pageids 118131842/849/856 (Folkingestraat Groningen, flickr) bleken niet bruikbaar (mannequins/plaquette).
- Backlog (docs/backlog.md) niet aangepast.
