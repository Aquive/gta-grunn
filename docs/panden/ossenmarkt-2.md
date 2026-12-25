# Ossenmarkt, plak 2: nr. 9, 10, 11, Spilsluizen 17 (oostwand) en 1, 3 (west-/noordwestwand)

Script `scripts/bake/ossenmarkt-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/ossenmarkt-2.glb`: zes gevelknopen
(`o9-voor`, `o10-voor`, `o11-voor`, `s17-voor`, `o3-voor`, `o1-voor`).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o9-voor` | 0014100010935167 (Ossenmarkt 9, 9a) | linkerhelft van het dubbele herenhuis 9-10 (donkere baksteen, witte speklagen) | 8,16 m | Commons-panorama 2011 |
| `o10-voor` | 0014100010956521 (Ossenmarkt 10) | rechterhelft, zelfde ontwerp | 7,72 m | idem |
| `o11-voor` | 0014100010930491 (Ossenmarkt 11) | oranjerode baksteen, topgevel links, dakkapel rechts | 9,43 m | idem |
| `s17-voor` | 0014100010937482 (Spilsluizen 17, 17a) | hoek: trapgevel links, hogere torenvleugel met erker rechts | 11,04 m | idem |
| `o3-voor` | 0014100010925164 (Ossenmarkt 3, rijksmonument 18609) | smal herenhuis, witte rococokroonlijst, grote winkelruit | 4,77 m | Commons 11591587 + panorama |
| `o1-voor` | 0014100010904063 (Ossenmarkt 1) | kantoor 1953, raster van crème banden | 13,57 m | panorama |

Alle zes BAG-id's waren nog niet gebakken. Het dubbele huis 9-10 is bij de BAG twee panden; één ontwerp, per helft één deur (9: rood, 10: bruin).
Op de foto's staat de oostwand van het plein; Ossenmarkt 3 en 1 liggen aan de westkant van de noordwand (naast Sichtermanhuis 4).

## Bronnen (alleen kijkmateriaal, niet in git)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons '20111120 Ossenmarkt Groningen NL.jpg' (Wutsje, panorama 7600 px) | CC BY-SA 3.0 | 2011-11-20 | 9, 10, 11, Spilsluizen 17, 1, 3: assen, lagen, kleur (zonfoto, lage zon) |
| Commons 'Ossenmarkt 3 - 18609.jpg' (ZanderZ) | CC BY-SA 3.0 | 2010-09-23 | 3: baksteen (bewolkt), rococo, pui |
| Commons RCE 20365387 (herenhuis met koetshuis, 1998) | CC BY-SA 4.0 | 1998 | 3 (vergelijking) |

## Gemeten kleuren (`node scripts/fotokleur.mjs`)
| Pand | Foto | Vak (px) | Modus | Gemeten foto | hex in script |
|---|---|---|---|---|---|
| 9 | panorama (crop pano-right) | 444,420,17,60 | `--zon` | #b69471 | #9c7d63 |
| 10 (en 9) | idem | 732,420,20,60 | `--zon` | #aa896d | #8c715f; 9 en 10 gebruiken het gemiddelde **#947761** |
| 11 | idem | 1128,430,12,70 | `--zon` | #c4632f | **#9a4c27** |
| Spilsluizen 17 | idem | 1330,470,40,40 | `--zon` | #c2642a | **#974d23** |
| 3 | Commons 11591587 | 130,440,120,300 | bewolkt | #57453c | **#57453c** |
| 1 | panorama (crop pano-left) | 49,350,6,120 (dun raster, donker) | `--zon` | #3e3428 | **#302c27** (veld); zijmuur #505255 niet gebruikt; crèmeraster #a89d82 en witte kozijnen geschat |

Witte speklagen/lijsten (#e6dfcf), zwart dak (#33383e), kozijnen (#e9e4d6) en de pui van 3 zijn **geschat** (niet gemeten).

## Gezien vs geschat
**Gezien:** 9-10 (assen: zes per laag, twee deuren, twee dakkapellen, speklagen, boogjes), 11 (topgevel links, dakkapel rechts, balkon), Spilsluizen 17 (trapgevel, toren), 3 (rococo, winkelruit), 1 (raster).
**Geschat:** hoogtes (afgelezen op het panorama bij 29 px/m op de breedte van 9+10), alle daken en schoorstenen, de diepte, trappen en hekwerk, de verdeling van de toren van Spilsluizen 17 en de ingangen aan niet-geziene zijden.

## Standpunten

```standpunten
1 foto:panden/ossenmarkt-2/ref/pano-right-43.jpg campos=-253.7,1.7,-253.3 look=-205.3,12.7,-288.8 fov=41
2 foto:panden/ossenmarkt-2/ref/pano-left-43.jpg campos=-253.7,1.7,-253.3 look=-283.8,9.1,-305.2 fov=34.8
```
(Camera = Commons-positie van het panorama, 1,7 m; kijkrichting uit BAG-hoeken gekalibreerd, ca. 27 px/° op 3840 px; foto's op 4:3 met grijze banden.)

## Rondes en kosten
Twee shots (r1) + één controleshot na een verbeterronde: in r1 waren daken, topgevels en toren van 9-10, 11 en Spilsluizen 17 ± 1,5 m te laag
ten opzichte van het panorama; verhoogd (9-10: kroonlijst 11,5 m, nok 15 m; 11: dakrand 10,3 m, top 12,9 m; Spilsluizen 17: 12,4 m, toren 14,9 m).
Rest: kleuren zijn de gemeten hexen (zonfoto, lage wintersterkte zon), de speklagen/lijsten zijn schematisch.
Kosten: ~5,9k driehoeken, 113 kB, +0 draw calls; glb-coplanar 3,6 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Oostwand 9, 10, 11, Spilsluizen 17: `?campos=-253.7,1.7,-253.3&look=-205.3,12.7,-288.8&fov=41`
- Ossenmarkt 1 en 3: `?campos=-253.7,1.7,-253.3&look=-283.8,9.1,-305.2&fov=34.8`

## Straatdek
Ongewijzigd (profiel Ossenmarkt uit plak 1).
