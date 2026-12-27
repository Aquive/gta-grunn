# fix-akst12: Akerkstraat plak 1 en 2

Twee plakken gebakken (`wt/akst12`): `akerkstraat-1` (Akerkhof 31, 29, Akerkstraat 1, 2, 3, 6; 8 knopen, 9261 driehoeken, 167 kB) en `akerkstraat-2` (Akerkstraat 5, 7, 8, 10, 12, 14; 7 knopen, 7228 driehoeken, 139 kB). Geen van de 12 BAG-id's was al gebakken. glb-coplanar: 0,2 m² en 0,001 m². Vitest volledig (na `git merge fase1`): 364 bestanden / 4042 tests groen. Docs: `docs/panden/akerkstraat-1.md`, `-2.md` (BAG↔gevel, gezien/geschat, hex per foto/vak/wb-vak, standpunten).

## Spawn-URL's (poort 5173, + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
### akerkstraat-1
- ak31-oost (8.1 m): `?campos=-276.4,1.7,275.3&look=-279.6,4.0,276.3&fov=70`
- ak31-zuid (4.3 m): `?campos=-279.5,1.7,284.2&look=-280.5,4.0,281.0&fov=70`
- ak29-zuid (4.5 m): `?campos=-270.0,1.7,281.4&look=-271.0,4.0,278.2&fov=70`
- ak29-west (15.3 m): `?campos=-278.9,1.7,272.5&look=-275.7,4.0,271.4&fov=70`
- as2-oost (13.9 m): `?campos=-279.9,1.7,264.8&look=-283.1,4.0,265.9&fov=70`
- as6-oost (6.6 m): `?campos=-283.0,1.7,255.1&look=-286.3,4.0,256.1&fov=70`
- as1-west (10.2 m): `?campos=-282.8,1.7,260.4&look=-279.6,4.0,259.3&fov=70`
- as3-west (5.7 m): `?campos=-285.2,1.7,252.5&look=-281.9,4.0,251.7&fov=70`
### akerkstraat-2
- as8-oost (7.7 m): `?campos=-285.2,1.7,248.3&look=-288.4,4.0,249.3&fov=70`
- as10-oost (5.0 m): `?campos=-287.1,1.7,242.3&look=-290.3,4.0,243.3&fov=70`
- as12-oost (7.6 m): `?campos=-288.5,1.7,236.5&look=-291.8,4.0,237.1&fov=70`
- as14-oost (6.4 m): `?campos=-287.5,1.7,229.1&look=-290.7,4.0,228.1&fov=70`
- as5-west (8.1 m): `?campos=-287.2,1.7,244.3&look=-283.9,4.0,243.5&fov=70`
- as7-west (4.9 m): `?campos=-288.8,1.7,236.7&look=-285.5,4.0,236.0&fov=70`
- as7-noord (9.2 m): `?campos=-282.1,1.7,228.8&look=-281.3,4.0,232.1&fov=70`

## Gemeten kleuren (alle foto's bewolkt → "geschat")
Plak 1: baksteen oostwand #9a8375 (telefoon 603773204348766, vak 40,20,110,120, geen wb), crème #d2c0b1, plint #8e959b, Mercado-baksteen #927c75 (Commons, wb 850,1330,10,250; licht belicht → pastel), Akerhof 29 west #5f4e40 (dashcam, wb 10,150,50,300).
Plak 2: nr. 12 baksteen #80534e, tegelplint #6d6562; nr. 10 plint #5e5c5b; nr. 8/10 #6c5444; nr. 5/7 #907d73; nr. 14 #60514c, plint #7e7f75. Wit/zwart/marine/dak: geschat. Vakken en wb-vakken staan per hex in de docs.

## Open punten
- Mapillary-poses in de smalle steeg liggen 1–8 m naast het wegdek: dx/dz-correcties in de standpunten-blokken (`foto:`/dx).
- Plak 1: Mercado-baksteen oogt in het spel pastelliger dan de foto (Commons licht belicht, niet bijgesteld); Mercado mogelijk verouderd; luifelkasten/erker op 31 niet gebouwd; torenpiramide na ronde 2 alleen omgedraaid (winding), niet opnieuw bekeken.
- Plak 2: Akerkstraat 14 noordgevel en nr. 12 noordzijde niet gebakken (geen foto); nr. 7 (HEYKENS, identificatie) en nr. 14 (alleen schuin) geschat; erker boven pui nr. 12 ontbreekt; baksteen 8/10 oogt olijfbruin tegenover de rodere foto; dashcam (koel) en telefoon (warm) wijken 0,1–0,15 L af; plint 14 olijfachtig (mos/stoep).
- Spawnlinks-verificatie vond 0 speelbare URL's voor filter `akerkstraat` (de nieuwe docs staan pas na landing in de standaardlijst); de URL's zijn alleen visueel gecontroleerd in de vergelijkshots.
- Café-spelling "UIT DE KAST" volgens bord; `public/changelog.json` niet gecommit.
