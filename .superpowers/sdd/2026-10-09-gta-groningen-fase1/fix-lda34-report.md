# Rapport lda34 (lage-der-a-3 + lage-der-a-4)

Branch `wt/lda34` (fase1 erin gemerged; niet gepusht). Geen van de 13 BAG-id's was eerder gebakken. Geen Mapillary; Commons (Rijksmonumenten-reeks 2010-09-26, Groningen gecontroleerd via categorie 'Lage der A n (Groningen)' en RCE-bestanden).
Hulpmodule `scripts/bake/ldaKit.mjs` (huis2 met vrije omtrek/puntgevel, puntDak, omlijst); huisKit niet aangeraakt. `docs/straatref/lage-der-a.md`: eigen sectie toegevoegd (conflict met gz15-lda2 opgelost: beide behouden).

## lage-der-a-3 (docs/panden/lage-der-a-3.md): 24, 23, 22, 19/20, 18, 17, 16
4.766 driehoeken, 111 kB, glb-coplanar 2,5 m². 3 shots, geen verbeterronde nodig (ligging/hoogtes kloppen).
Hex (alle foto's bewolkt → fotogemiddelde = geschat, geen wit anker, `--schaduw` niet gebruikt): 24 wit #c6c1ac, dak #543b29; 23 #673922; 22 = 23 (geschat); 19/20 #5c3525 + grijs #5c6464; 18 #b0b2ad; 17 #6b4837 (kroonlijst #979588, kozijn #080e2c, dak #818589); 16 #643227 + grijs #747672.
Spawn (+ `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=-545.0,5.5,120.0&look=-554.2,6.0,130.4&fov=50` (24/23), `?campos=-515.1,5.5,150.8&look=-525.1,6.0,159.0&fov=50` (17, 16, 18), `?campos=-518.5,5.5,146.6&look=-528.4,6.0,155.0&fov=50` (18, 19/20).

## lage-der-a-4 (docs/panden/lage-der-a-4.md): 15, 14, 11, 10, 9, 8
4.606 driehoeken, 95 kB, glb-coplanar 1,1 m². 3 shots, geen verbeterronde.
Hex (bewolkt, geschat): 14 crème #98947a, 15 #938c72, omlijsting #77735f; 11 #8d6348; 9/10 #80513a (kozijn #e2d2a8, geschat want overbelicht); 8 #774f35 (kozijn #a69f8c).
Spawn: `?campos=-503.0,5.5,160.0&look=-515.5,6.0,171.5&fov=50` (14/15), `?campos=-476.0,5.5,225.0&look=-493.5,6.0,222.0&fov=50` (9/10/11), `?campos=-476.0,5.5,238.0&look=-491.8,6.0,235.0&fov=50` (8).

## Open punten / zorgen
- Kleuren allemaal bewolkt-gemiddelde (geschat); in het spel oogt de crème gevel van 14/15 iets olijfgroener dan de foto (niet bijgesteld). Zonfoto 2018 van nr. 21 gaf voor 22 #70615a (graniet/boom in het vak): niet gebruikt, 22 = kleur van 23.
- Geschat: 22, 23, 16 (alleen strook gezien), 19/20 (raster; BAG zegt 1800 maar het is een naoorlogs pand), rechterdeel van 11, alle daken (14/15 zijn leunvlakken zonder zijvlakken, geen echt schilddak), plint/trappetje van 9/10.
- Nummering 14/15: BAG koppelt de rechter (noordelijke, 7,03 m) helft van het crème dubbelpand aan nr. 15 en de linker (6,04 m) aan 14; op de foto lijkt bij de deur '14' te staan. Maten kloppen alleen met de BAG-koppeling.
- 12/13 (pakhuis, 8995-pand = nr. 21 en pakhuis 12-13) zitten niet in deze plakken (nr. 21 en 12/13 nog niet gebakken, voor een volgende plak).
- 8: aanbouwtje (trafohuisje) links buiten de BAG-gevel niet gebakken; BAG-hoogtes zijn mediane dakhoogtes (puntgevels staan hoger).
- Commons-rate-limit (429 / 'search too busy') door veel parallelle agents: retry's werkten; list-API via allpages/categorymembers i.p.v. search.
- Volledige vitest (maxWorkers=2): 364 bestanden / 4037 tests groen. Vite 5474 gestopt. `public/changelog.json` niet gecommit.
