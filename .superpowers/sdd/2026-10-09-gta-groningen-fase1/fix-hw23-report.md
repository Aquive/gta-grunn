# fix-hw23: Hardewikerstraat plak 2 en 3

Branch wt/hw23 (fase1 gemerged vanwege de `--schaduw`-regel). Niet gemerged naar fase1/gepusht. Vite 5472 gestopt.

## Resultaat
- Plak 2 (`hardewikerstraat-2`): 13, 15, 17, 19, 21a, 23: 5,2k driehoeken, 103 kB, +0 draw calls, glb-coplanar 1,7 m².
- Plak 3 (`hardewikerstraat-3`): 25a, 25, 27, 33, 10-40 (voor + oost): 6,7k driehoeken, 118 kB, +0 draw calls, coplanar 0,4 m².
- Geen van de 11 BAG-id's was al gebakken (gecontroleerd). Geen overlap met plak 1 (hw1-11) of tweede-drift-spilsluizen-1 (29/31, grenst aan 33).
- Shots: één spel-only controle per plak (3 shots), geen verbeterronde nodig. Docs: `docs/panden/hardewikerstraat-2.md`, `-3.md` (hex, foto, meetvak, wb-vak).

## Gemeten hexen
13 #564e49 (--schaduw), 15 #ffffff (ondergrens, --schaduw), 17 #a79c8a, 19 #a29489 boven / #a8977e beneden, 21a #cd9b8e, 23 #b79a90, 27 #cdb59f, 33 #bdbfa1 (zonder wb), 10-40 voor #746461 / oost #625d5f (--schaduw). Geschat: crème 25/25a (#f4f0de, alle zonvakken overbelicht), witte begane grond 21a/27, kozijnen/deuren/daken.

## Open punten
- Zonvakken van de crème/witte gevels (15, 25, 25a, 21a-beganegrond, 27-beganegrond) zijn overbelicht: nieuwe foto nodig (bewolkt of schaduw) voor echte metingen.
- Smalle meetvakken (19, 21a, 23, 27: 10-18 px breed) zijn onzeker; 21a/23 meten licht/zalmroze.
- 33: geen geldig wit vlak voor wb in dezelfde zon → zonder wb gemeten.
- Verdeling van ramen/deuren grotendeels geschat (alle foto's schuin); 10-40 raster en rolluikpositie geschat (rolluik oogt als donkere plaat); zijgevels 17 niet gebakken.
- Geen winkelnamen/opschriften op de foto's gevonden. Commons rate-limit: alleen 'Hardewikerstraat 17.jpg' gehaald.
- Niet gebakken: Hardewikerstraat 21 (geen apart BAG-id in de lijst), 10-40 westgevel/zijgevels.

## Spawn-URL's (poort 5173 + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- `?campos=-95.8,2.4,-221.0&look=-118,3.5,-213.5&fov=62` (13/15/17)
- `?campos=-112,2.4,-213.5&look=-132,3.8,-207&fov=60` (17-23)
- `?campos=-128,2.4,-207.5&look=-165,3.5,-195&fov=55` (19-33 + 10-40)
- `?campos=-160,2.4,-196&look=-125,4,-212&fov=60` (terugkijken)
