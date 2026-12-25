# Rapport nh34 (noorderhaven-3 + noorderhaven-4)

Branch `wt/nh34`, commits: plak 3, plak 4, docs/rapport (niet gemerged/gepusht). Geen van de 12 BAG-id's was eerder gebakken (gecontroleerd in placements.json, scripts/bake, docs/panden).

## noorderhaven-3 (docs/panden/noorderhaven-3.md)
6 knopen (nh14, nh16a, nh16, nh20, nh13, nh15), 4.046 driehoeken, 94 kB, glb-coplanar 1,0 m². 3 shots (2 + 1 verbeterronde: dak van 15 liep als streep over de gevel → twee dakvlakken per zone).
Gemeten hex: 14 baksteen #867865 (bewolkt, geen wb: kroonlijst crème), 20 pleister #e5e8ec (geschat, bijna overbelicht; omlijsting #d2ceb1), 13 baksteen #685955 (--zon, geen wb), 15 #9c877d, 16a #7b746a, 16/18 #8a8681 (alleen buurfragmenten).
Spawn: `?campos=-428.0,5.3,-108.0&look=-415.0,6.5,-90.0&fov=55` (14, 16a, 16/18, 20), `?campos=-440.0,5.3,-134.0&look=-452.0,5.5,-152.0&fov=50` (15, 13) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## noorderhaven-4 (docs/panden/noorderhaven-4.md)
6 knopen (nh17, nh22a, nh19 Engeland, nh23, nh30, nh32), 6.391 driehoeken (letters ENGELAND ~0,4k), 118 kB, glb-coplanar 0,06 m². 4 standpunten in 1 ronde, geen verbeterronde.
Gemeten hex: 19 baksteen #915f5c (--zon --wb op wit bord, zonder wb #925f53), 23 #77584c (wb op wit kozijn, neutraal), 17 #8a7168 (geschat), 22a #56493a (geschat), 32 #826d6a, 30 = 32 (geschat).
Spawn: `?campos=-455.0,5.3,-116.0&look=-468.0,7.0,-140.0&fov=55` (19/21 + 17), `?campos=-478.0,5.3,-110.0&look=-488.0,6.5,-130.0&fov=50` (23), `?campos=-440.4,5.3,-102.8&look=-429.0,6.5,-84.0&fov=50` (22a), `?campos=-482.7,5.3,-92.4&look=-467.0,6.5,-74.0&fov=52` (30, 32).

## Open punten / zorgen
- **BAG 0014100010944628**: adres onbekend (geen verblijfsobject, geen OSM-adres; ligt naast 32, waarschijnlijk 28/30). Er is geen foto: de gevel is volledig geschat als zusterpand van 32 (`nh30-voor`). Overweeg weghalen als de gebruiker dit te gokkerig vindt.
- **Harlingen-valkuil**: Commons 'Noorderhaven 13/16/32.JPG' (Golsteijn 2013) zijn Harlingen en zijn niet gebruikt (bij het fetchen eerst gedownload, daarna verwijderd).
- **Engeland-kleur**: met wb (wit bord in lage avondzon) wordt het rood paarsroze (#915f5c, in het spel salmon); zonder wb #925f53 (oranjer). Gekozen volgens de regel (wit vlak, zelfde zon); als de gebruiker het te roze vindt: enkel `BR19` in `noorderhaven-4.mjs` omzetten naar #925f53 en opnieuw bakken. Mapillary-bewolkt-meting van een rode wand bij Engeland gaf #70453a, maar het is niet zeker dat die wand Engeland is.
- Geen neutraal wb-vak in de Commons-foto's van 14, 20, 13, 15, 17, 22a, 32 → hexen bewolkt/zon zonder wb en als geschat gemarkeerd. Foto's tonen baksteen oranjer dan de hexen (voegen/HDR); niet bijgesteld. 14 en 20: wb-vakken (crème kroonlijst, lantaarnpaal die de lucht spiegelt) bewust verworpen.
- Nr. 23: de BAG 0014100010942282 is maar de westelijke 9,6 m van het 20 m brede rijksmonument; de deur en oostelijke helft zitten op BAG 0014100010904037 (niet gebakken, niet in de plakken-lijst; ± 5 m breed). Aantal assen binnen de 9,6 m geschat.
- 16a/16/18 slechts als buurfragment gezien (±1,5 m): rest geschat. 22a en 32: assen/ramen deels geschat. Verhoogd middenstuk van 15 staat in werkelijkheid op de grens met 17 (geschat links op 15 gezet).
- Opbouw van Engeland (grijs gegolfd, 19,8 m) en toren (17,4 m) steken boven BAG-hoogte (14,44 m) uit; opbouw heeft alleen een gevelpunt en geen dakhelling (geen schuine vlakken).
- Winkelnaam in nr. 13 ('Frits Kuiper', foto 2010) niet geplaatst: huidige zaak onbekend. Engeland-bord = echte naam, wit/zwart, zoals foto 2011.
- Mapillary dekt alleen de noordwand (oneven) vanaf de straat; de zuidwand alleen Commons.
- Volledige vitest: 364 bestanden / 4033 tests groen. Vite 5471 gestopt. `public/changelog.json` niet gecommit.
