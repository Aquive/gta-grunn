# Hardewikerstraat, plak 1

Script `scripts/bake/hardewikerstraat-1.mjs` → `public/models/hardewikerstraat-1.glb`.

```standpunten
1 foto:panden/hardewikerstraat-1/ref/m-347858863436849.jpg campos=-52.4,1.9,-227.0 look=-72.2,2.0,-223.9 fov=83
2 foto:panden/hardewikerstraat-1/ref/m-240224777858974.jpg campos=-88.5,1.9,-219.2 look=-92,1.9,-226 fov=83
3 foto:panden/hardewikerstraat-1/ref/m-2833824550202431.jpg campos=-92.7,1.9,-220.1 look=-112,2.0,-215.8 fov=83
```

Standpunten zijn handmatig (`foto:`): de Mapillary-posities liggen 1–3 m naast de BAG-straatprofielen (camera viel in de bebouwing van de zuidwand), dus campos is naar het straatmidden geschoven en `look` langs de straatas gelegd.

## BAG ↔ gevel (gecontroleerd met de foto's en de BAG-hoeken)

De opdracht noemt Hardewikerstraat 2/2a-2d bij 0014100010934589; in de BAG is dat pand **Oude Ebbingestraat 72**, en Hardewikerstraat 2-2d is 0014100010953322 (monument, geen foto, niet gebakken).

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `hw1w-voor` | 0014100010955891 (Hardewikerstraat 1, west) | rode baksteen, twee affiches Riets lingerie in de pui, witte lijst, hoge ramen met stuc-omlijsting | gezien (Mapillary 938339143666608, 347858863436849, 2018); hoogtes en tweede verdieping geschat |
| `hw1o-voor` | 0014100010920478 (Oude Ebbingestraat 76-78, oost) | zelfde gevel: groene deur nr 1 met stoep, ramen erboven | de deur staat op dit BAG-pand (BAG-indeling wijkt af van het huisnummer); gezien |
| `hw3-voor` | 0014100010913434 (nr. 3) | wit gepleisterd, winkelpui links, twee hoge ramen rechts, dakterras | gezien (250907926719516, 347858863436849); indeling geschat |
| `hw9-voor` | 0014100010923187 west (nr. 9, 4,5 m) | baksteen, venster met strek, deur met bovenlicht, trapgevel | gezien (240224777858974, close-up) |
| `hw7-voor` | 0014100010923187 oost (nr. 7, 10,9 m) | pakhuisgevel, drie hoge vensters, boogvensters met luiken, trapgevel (RCE 18486) | onderkant gezien (304864911103937); bovenkant geschat |
| `hw11-voor` | 0014100010906487 (nr. 11) | wit gebandeerd stucwerk, zwarte plint en deur | gezien (240224777858974, 306215394362280, 2833824550202431) |
| `hw72-voor` | 0014100010934589 (Oude Ebbingestraat 72, zuidwand) | blauwe etalagepui met witte lisenen, donkere bovenbouw met vijf ramen, bakstenen hoekpijler | vorm gezien (2018: Halfords); opschrift CHOCOLATE COMPANY volgens OSM (2024-11): geschat |

Niet gebakken: Hardewikerstraat 5 (monument 18485, geen foto-dekking in de index), 2-2d (0014100010953322, geen bruikbare foto), 4.

## Bronnen

Referenties lokaal in `.cache/panden/hardewikerstraat-1/ref/` (niet in git, niet in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Mapillary 938339143666608, 347858863436849, 250907926719516 (2018-09-04) | 1, 3, 72, straatdek | CC BY-SA 4.0 |
| Mapillary 240224777858974, 304864911103937, 306215394362280, 2833824550202431 (2018-09-04) | 7, 9, 11, straatdek | CC BY-SA 4.0 |

## Straatdek (docs/straatdek.md)

`Hardewikerstraat: { rijbaan: 'keienBruin', stoep: 'tegel' }` (`src/lib/streetProfiles.js`): warm roodbruine kinderkopjes, donkergrijze tegelstoep met band. Het oostelijke stuk (klinker gevel tot gevel bij de hoek) is niet apart gemodelleerd.

## Rondes

Kosten: 7942 driehoeken (schrijnwerk 4968, neon 964), 141 kB, geen extra draw calls.
- **Ronde 1** (`ronde1/`): eerste versie, ligging en volumes goed; baksteen te oranje.
- **Ronde 2** (`ronde2/`): baksteen donkerder, standpunt 2 frontaal op 7/9.
- **Ronde 3** (`ronde3/`): 9 groter (venster, deur), omlijsting 7, straatdek keien/tegel. Open: bovenverdiepingen van 7/9, nr 5, Halfords-bovenbouw (kleur), daklijnen.
