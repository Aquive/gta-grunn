# fix-car34: Carolieweg plak 3 en 4

Branch `wt/car34`. Vite-poort 5472 (gestopt aan het eind).

## Gebakken (2 BAG-panden, 3 gevelknopen)
- `carolieweg-3` (1,3k driehoeken, 27 kB): Carolieweg 18 (…934689, Westpoint Outdoor), één knoop. glb-coplanar 1,2 m².
- `carolieweg-4` (2,8k driehoeken, 45 kB): hoekpand Herestraat 68 / Carolieweg 1a-1b (…903927), twee knopen (west = Herestraat, noord = Carolieweg; zuid en oost zijn gedeelde muren en niet gebouwd). glb-coplanar 3,1 m². +0 draw calls.

## Niet gebakken (geen bruikbare foto)
Plak 3: 22 (…934720), 21 (…909227), 19 (…934691), 20 (…930334), 17 (…934702). Plak 4: 15 (…913556), 14/Hema (…930338), 3 (…909225), …925005. Geen van de 11 BAG-id's stond al gebakken (placements, bakscripts, branch wt/car12 gecontroleerd). Carolieweg is autovrij: Mapillary heeft alleen Gelkingestraat/Herestraat-opnamen (geen beeld van de straat zelf), Commons heeft voor plak 3 alleen nr. 18 en voor plak 4 niets; de RCE-overzichten uit 1980 zijn zwart-wit en grazend.

## Gemeten hexen (alles `--zon`, geen wb-anker bruikbaar)
- 18 baksteen **#7c6762** (Commons 'Carolieweg 18.jpg', vak 785,1050,80,400; wb-vak op de witte omlijsting 14 % overbelicht, wb-effect verwaarloosbaar); witte pui **#a39e99** (225,2000,90,700); groene deur **#191e1d** (1420,2650,80,400). Omlijsting/fries #e4e0d8 geschat.
- Herestraat 68 crème stuc: gemiddelde #dbdac9, hex klemt (#f8ffed) → **#efeee0 geschat** (westgevel in de zon, noordgevel zelfde verf); dak #bf8d7d (10 % overbelicht, geschat); groen/kozijnen/fascia geschat. Mapillary 130815232423617, vakken in de doc.

## Spawn-URL's (voeg toe `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 18: `?campos=192.0,1.6,350.3&look=196.0,5.5,342.0&fov=72`
- Herestraat 68 westgevel: `?campos=96.5,2.0,394.0&look=131.0,2.0,394.4&fov=60`
- Herestraat 68 noordgevel: `?campos=100.0,1.9,394.0&look=127.0,2.5,381.4&fov=60`

## Open punten
- Mapillary-SfM-pose (`mapillary:<id>`) is voor de 2018-telefoonbeelden onbruikbaar (camera ~15° gerold): standpunten zijn met `foto:` en handmatige camera gezet.
- 18: verdiepingshoogtes geschat (foto schuin van links en onderaf); baksteen oogt in het spel roze-bruin (gemiddelde incl. lichte voeg; niet bijgesteld).
- Herestraat 68: stuc klemt (geschat), noordgevel-assen en pui uit RCE 1980 afgeleid; dak als één achtervlak.
- Hema (Carolieweg 14, 50 m, 1970), Carolieweg 15, 3 en …925005 blijven generator: een foto langs de straat (of van binnenuit het Gelkingestraat-kruispunt) ontbreekt.
- Hoekpandcontrole (aanvulling 27-12): bij 903927 de footprintzijden gecontroleerd (west = Herestraat, noord = Carolieweg; zuid = gedeelde muur met 906610 niet gekozen).
