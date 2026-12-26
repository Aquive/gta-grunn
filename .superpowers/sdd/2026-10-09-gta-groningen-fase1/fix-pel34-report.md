# Rapport pel34 (pelsterstraat-3 + pelsterstraat-4)

Branch `wt/pel34`: commits plak 3, plak 4, merge fase1 (schoon, placements zonder conflict), rapport. Niet gemerged naar fase1, niet gepusht. Geen van de 11 BAG-id's was eerder gebakken.

## pelsterstraat-3 (docs/panden/pelsterstraat-3.md)
6 knopen: ps23, ps25 (café 'Cafe de Walrus'), ps27 (Antiquariaat Berger & De Vries), ps29a, ps20 (Swing Master), ps-laag (BAG 953356, geen adres, 5,4 m laag bijgebouw). 7,4k driehoeken (neon 4,4k door de drie lange bordnamen), 141 kB, glb-coplanar 1,8 m².
**Geen enkele bruikbare foto**: Mapillary 0, de 9 Commons-treffers zijn andere panden (Vismarkt 46 = voorgevel aan de Vismarkt, De Slegte-achterkant, losse winkelfoto's met middelpunt als positie, RCE zwart-wit 1969/80 van het zuiden). Dus alles geschat uit BAG (breedte, hoogte, bouwjaar, dakkleur) + OSM (namen). Kleuren niet gemeten (geschat); borden = OSM-naam in geschatte huisstijl.
Spawn: `?campos=14.8,2.6,344&look=0,6,324&fov=62` (westwand 29a/27/25/23), `?campos=-2,2.6,308&look=8,5,332&fov=55`, + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## pelsterstraat-4 (docs/panden/pelsterstraat-4.md)
5 knopen: ps37 (Rijks-HBS, 13 traveeën, 48,5 m, rijksmonument 18652), ps31 (nieuwbouw 2023, 25,2 m), ps26, ps28, ps30 (28–32 gem. monument, functionalisme). 7,1k driehoeken, 108 kB, glb-coplanar 0,17 m². 3 shots in 1 ronde, geen verbeterronde.
Bruikbaar waren 2 foto's: Commons 'Pelsterstraat 37' (schuin, regen) en 'Pelsterstraat 28-30b' (frontaal, 2017-03-11 15:49).
Gemeten hex:
- 28/30 baksteen **#9f644d** (`--schaduw --wit 285,1125,17,310`, wit kozijn #e1e2e4 niet overbelicht; meetvak 350,1550,550,55; bewolkt-gemiddelde zou #aa6147 zijn). Op de foto zijn geen harde schaduwen, maar de gevel (west-zuidwest) zou om 15:49 in maart zon kunnen hebben: foto/vak/wit-vak staan in de doc voor herrekenen.
- 26 stuc **#d6bd95** (zelfde foto, vak 100,1450,55,200, slechts een strookje) en deur **#1f273c** (0,1700,60,350).
- 37 baksteen **#685248** (`--bewolkt`, vak 585,660,70,340, natte steen = geschat), omlijsting #828176, plint #494b4d.
- 31 #8b7e72 en alle plak-3-kleuren: geschat.
Spawn: `?campos=15,2.2,349&look=27,5.5,359&fov=58` (26/28/30), `?campos=31,2.4,378&look=22,6,360&fov=58` (HBS + 31 rechts), `?campos=8,2.4,327&look=9,7,348&fov=58` (31 en de westwand), + referentielicht-parameters.

## Open punten / zorgen
- Plak 3 is volledig geschat (zes panden zonder foto); overweeg later Mapillary/andere beelden of een veldfoto; borden zijn OSM-namen in geschatte stijl.
- Nr 31 (2023-nieuwbouw, 25 m) is een neutraal raster: echte gevel onbekend.
- 28/30: breedte van 30 en de bovenste laag/terras geschat (alleen de linker ±2 m op de foto). 26: alleen de rechterrand gezien.
- HBS (37): dertien gelijke traveeën, ingang en risaliet geschat/volgens RCE; de baksteenhex is een bewolkt-gemiddelde van natte steen (waarschijnlijk iets te donker); herrekenen als er een zonfoto komt.
- BAG 0014100010953356: geen adres, laag bijgebouw naast nr 20; evt. weghalen als de gebruiker het te gokkerig vindt.
- Hoogte-aanname: BAG-hoogte = nok; eave = nok − ~2,4 m (niet gemeten) bij de geschatte panden.
- `docs/straatref/pelsterstraat.md` bestond niet in mijn tree (mh2-pel2 maakt hem): bewust niet aangemaakt om een add/add-conflict te voorkomen; de straatref-gegevens van beide plakken staan in docs/panden/pelsterstraat-3.md en -4.md.
- Vite 5472 gestopt aan het eind; `public/changelog.json` niet gecommit.
- Volledige vitest (na merge fase1, via browserlock): 364 bestanden / 4037 tests groen.
