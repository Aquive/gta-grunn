# Noorderhaven, plak 8: nr. 56 (hoek 5e Drift), 58 (zuidwand) en 47, 49, 51, 61 (noordwand)

Script `scripts/bake/noorderhaven-8.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/noorderhaven-8.glb`: zeven gevelknopen (`nh56-voor`, `nh56-zij`, `nh58-voor`, `nh47-voor`, `nh49-voor`, `nh51-voor`, `nh61-voor`).
Alle zes BAG-id's waren nog niet gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Plakken-lijst (BAG): 0014100010916337 (56), 0014100010935161 (47, 47a), 0014100010953307 (49), 0014100010960296 (51, 51a), 0014100010947905 (58), 0014100010944886 (61, 61a, 61b).
Zuidwand (even, gevels kijken naar het noordwesten, het water; links = noordoost): 58 → 56 (56 grenst aan 54 uit plak 7, met de 5e Drift ertussen). Noordwand (oneven, gevels kijken naar het zuidoosten; links = zuidwest): 47 → 49 → 51 (naast elkaar langs de straat, 45 uit plak 7 ligt oostelijker) en 61 (westeinde, hoek).
Grachtpanden aan het water: de camera staat bij de beoordeling op de overkant.

**Volgorde 45 / 47 / 49 / 51 is uit de volgorde en breedte van de BAG-footprints afgeleid** (45 = Roel & Jasper-pand met erker, daarna de autostalling, het hoge donkerbruine pand met gele erkers, het donkerrode pand met witte vensters). Bij twijfel naar de verify-beelden kijken.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh56-voor` | 0014100010916337 (56; gem. monument, 1650) | oranjerode geverfde baksteen, witte omlijstingen met consoles, kroonlijst, twee dakkapellen, leien dak | 7,29 m | Commons 'Groningen - Noorderhaven 56.jpg' (2017, hoek) |
| `nh56-zij` | idem | crème pleister, steile topgevel met schoorsteen (5e Drift) | 6,66 m | idem |
| `nh58-voor` | 0014100010947905 (58; 1905) | **geschat**: breed baksteenhoekpand, drie lagen, zes assen | 13,35 m | geen foto |
| `nh47-voor` | 0014100010935161 (47; 1915) | lage autostalling met zwarte poort | 5,86 m | Mapillary 179678837371159 |
| `nh49-voor` | 0014100010953307 (49; 1904) | hoog, donkerbruine baksteen, gele erkers | 5,68 m | Mapillary 1580136602178879 (grazend) |
| `nh51-voor` | 0014100010960296 (51; 1904) | donkerrode baksteen, witte gepaarde vensters | 6,08 m | Mapillary 1580136602178879 (zeer grazend) |
| `nh61-voor` | 0014100010944886 (61; 1927) | crème baksteen, roodbruine kozijnen, okerbruine banden, oranje plint | 10,00 m | Mapillary 470321417364943 (schuin) |

Opschrift: geen (op nr. 47 staat AUTOSTALLING op een klein bord, niet gebakken).
**Geen foto gevonden voor 58** (Commons-treffers op 'Noorderhaven 58/61' zijn Harlingen): geheel geschat.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:Groningen - Noorderhaven 56.jpg (2017-03-11, CC BY-SA 4.0, coördinaten 53.2195 N 6.5583 E: Groningen). Het bestand heeft een ProPhoto-profiel; vóór het meten naar sRGB omgezet (`magick … -profile sRGB`), anders meet je grijs.
Mapillary: 179678837371159, 1580136602178879 (2020-06-08), 470321417364943 (2020-03-20); geen Street View.

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wb-vak (neutraal) | **hex in script** |
|---|---|---|---|---|---|
| 56 rood | Commons 56 (sRGB-kopie 1920×2484, bewolkt) | 770,1100,60,420 / 490,1520,60,70 | bewolkt `--wb` | **563,1050,14,380** (wit vensterkozijn, zelfde licht; factoren 1,02/1,00/0,93; rood blijft rood: tint 30° ongewijzigd) | **#b25041** (zonder wb #b05043; tweede vak #ac4e3e) |
| 56 crème zijgevel | idem | 1120,1500,120,240 | bewolkt `--wb` | idem | **#dbccb5** |
| 47 poort / omlijsting | Mapillary 179678837371159 (bewolkt) | 1335,800,80,90 / 1313,760,14,150 | bewolkt | geen | **#12202d** / **#7e7d6c** |
| 49 baksteen | Mapillary 1580136602178879 | 1420,260,200,380 (zijmuur) | bewolkt | geen (geen wit kozijn in beeld) | **#787074** |
| 49 gele erkerkozijnen | idem | 1318,335,8,85 (dun) | bewolkt | geen | **#bead8d** |
| 51 baksteen | idem | 1236,560,14,80 (smal vak, grazend) | bewolkt | geen | **#918589** (onzeker: klein vak) |
| 61 crème baksteen | Mapillary 470321417364943 | 1823,550,120,80 | bewolkt | geen | **#c7c0b0** |
| 61 kozijn / plint | idem | 1706,500,8,200 / 1485,820,60,45 | bewolkt | geen | **#786259** / **#987b60** |
| 58 baksteen | — | geen foto | — | — | **#756767** (= nr. 45, **geschat**) |
Geschat: witte kozijnen/omlijstingen (#e8e6dd), de okerbruine bandlagen van 61 (= plintkleur), daken (lei #2f3236), kroonlijsten, deuren, ijzerwerk.

## Gezien vs geschat
**Gezien:** 56 voorgevel en zijgevel (hoek, assen en kleur), 47 (poort), 49 en 51 grazend (kleur, aantal lagen, erkers), 61 schuin (kleur, kozijnen, banden).
**Geschat:** 58 volledig; alle daken en dakkapellen; 49/51 assen en hoogtes; 61 aantal assen (vier, uit de zijaanzichten); 47 de hoogte boven de poort; hoogtes van 56 (hoekfoto ±50°).

## Standpunten

```standpunten
1 foto:panden/noorderhaven-7/ref/c56s-43.jpg campos=-571.5,2.5,-26.0 look=-548.0,6.0,-20.0 fov=55
2 foto:mapillary/img/1580136602178879.jpg campos=-576.5,2.0,-63.8 look=-584.0,5.0,-78.0 fov=60
3 foto:mapillary/img/470321417364943.jpg campos=-603.0,2.0,-44.5 look=-618.2,5.5,-57.5 fov=55
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 56 (hoek 5e Drift): `?campos=-571.5,2.5,-26.0&look=-548.0,6.0,-20.0&fov=55`
- 58 vanaf de overkant: `?campos=-585.0,3.0,-30.0&look=-566.0,6.0,-11.0&fov=55`
- 45, 47, 49, 51 vanaf de straat (haakser dan de foto; de Mapillary-pose valt in het spel enkele meters/graden ernaast): `?campos=-576.5,2.0,-63.8&look=-584.0,5.0,-78.0&fov=60`
- 61: `?campos=-603.0,2.0,-44.5&look=-618.2,5.5,-57.5&fov=55`

## Straatdek
Ongewijzigd.
