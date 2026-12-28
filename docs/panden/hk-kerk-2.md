# Hoogkerk, Kerkstraat (plak 2): Hervormde kerk, café De Brug, drie huizen van 1915 en Hoendiep 206

Script `scripts/bake/hk-kerk-2.mjs` (hulpjes `scripts/bake/hkKit.mjs`: `boogRaam`, `gat`, `schilddak`) → `public/models/hk-kerk-2.glb`: negen gevelknopen op zes BAG-panden, ~4,1k driehoeken, 108 kB. Geen van de panden was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`). BAG-id's: kerk `0014100010911095`, De Brug `…915864`, huizen `…922885`, `…929238`, `…936951`, rode huis `…938232`. Plak 1: `docs/panden/hk-kerk-1.md`.
Ligging: de Kerkstraat loopt noord–zuid naar de Hoendiep; de kerk staat 30 m ten oosten ervan achter het gemeentehuis; De Brug en de drie huizen staan aan de westkant van de Kerkstraat (hun oostgevel = straatgevel), Hoendiep 206 naast het Jugendstil-aanbouwtje van het gemeentehuis.

## Knopen
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `kk-west` | …911095 | westgevel: bakstenen onderbouw met drie hoge ramen boven drie lage, donkere velden ertussen, getrapte rollaag, bakstenen rand om een gepleisterde topgevel met galmgat; **dakruiter** (achthoek: lei-voet, witte lijst, groene kast met galmgaten, loden kap, ui, spits, vaan) op de nok, bovenkant ~21 m | 11,11 m | Commons `20130801 Hervormde kerk Hoogkerk` (kerk-west, 2013, avondzon) |
| `kk-zuid` | …911095 | zuidgevel van het oostdeel: twee boogramen, boogdeur met witte omlijsting, natuurstenen plaat erboven | 9,50 m | Commons 'Hoogkerk - kerk - zuidzijde' (2014, bewolkt) |
| `kk-noord1`, `kk-noord2` | …911095 | noordgevels van schip en oostdeel: rondboogramen in witte nis, fries van blinde boogjes | 9,30 / 9,50 m | Commons 'Hoogkerk - kerk - noordoosten' (bewolkt, schuin) |
| `db-oost` | …915864 | Café De Brug, oostgevel: olijfgele stuc, donkere plint, vier openingen (smalle deur, raam, dubbele deur, raam) met rode boogornamenten, crème dakrand, donker schilddak over de hele footprint | 7,80 m | Mapillary 360430985602367 (2019-08-15, dashcam, grazend) |
| `h1915-a`, `-b`, `-c` | …922885, …929238, …936951 | oostgevels: grijs gelakt delenwerk boven, donkere pui met winkelruit beneden, plat dak | 3,31 / 5,91 / 5,81 m | Mapillary 1403632493330742 (2019-08-15, grazend), 1294078397655549 (2020-09-22) |
| `rh-zuid` | …938232 | Hoendiep 206 ('Koets'), zuidgevel: rode baksteen, witte kozijnen met granieten lateien, donkere plint, deur met bovenlicht in de hoekpartij, dakkapel-topgevel | 15,14 m | Commons 'Hoogkerk - postkantoor' (bewolkt, ±35° schuin) |

Werking met de BAG-schil: `kk-west` heeft `schil: {hoogte 13.7, helling 0}` zodat de BAG-dakruiter (een 4 × 5 m brede schacht tot 17,9 m) wordt platgedrukt op nokhoogte en de eigen dakruiter erboven staat; de andere kerkknopen hebben `schil: false` (het schip- en oostdak van de BAG blijft zoals het is; `dakKleur` #7a6a61 voor alle schilddaken van dit pand). De zuidgevel `kk-zuid` staat door de uitspringende schipmuur 1 m (gecapte uitsteek) voor de muur van het oostdeel.

## Gemeten vs geschat (`node scripts/fotokleur.mjs <foto> <vak> --zon`)
| Onderdeel | Foto | Vak | Modus | hex in script |
|---|---|---|---|---|
| Kerk west, baksteen | kerk-west | 690,740,30,150 | `--zon` (avondzon, warm: hex mogelijk te oranje) | **#875736** (gemeten) |
| Dakruiter groen | kerk-west | 760,380,28,60 | `--zon` | **#212a27** (gemeten) |
| Topgevel stucco | kerk-west | 720,560,200,120 | overbelicht (88 %, klemt) | #d9cfa6 (**geschat**) |
| Kerk zuid, baksteen | kerk-zuid | 620,640,60,100 | bewolkt | #8d705f (geschat) |
| Kerk noord, baksteen | kerk-no | 480,760,150,120 | bewolkt | #80756f (geschat) |
| Kerkdak | kerk-zuid | 700,430,300,80 | bewolkt | #7a6a61 (geschat; kerk-no mosgroen #6d705c) |
| Hoendiep 206 baksteen | postkantoor | 850,420,70,150 | bewolkt | #ab6d59 (geschat; steen alleen #9e5d49: in het spel oogt het gemiddelde roziger) |
| De Brug stuc, daken, plint | Mapillary dashcam | (onderbelicht: vakken gaven #303534, #373e36) | n.v.t. | #8c7b52, #3a3d42, #2e3236 (**geschat op het oog**, bewust niet de gemeten ondergrens) |
| Grijs delenwerk huizen | Mapillary dashcam | (#48595f, blauwzwart door de voorruit) | n.v.t. | #8d9195 (**geschat**) |
Geen witbalansvak (geen wit kozijn in dezelfde zon op de foto's). Alle andere kleuren (kozijnen, lijsten, glas, lei van de dakruiter) geschat.

## Gezien vs geschat
**Gezien:** kerk-westgevel (assen, hoogtes via de schaal 39 px/m en de BAG-nok 13,7 m; dakruiter vorm en hoogte), zuidgevel oostdeel (twee ramen, deur, plaat; 87 px/m), De Brug (indeling openingen, kleur-indruk), kleurindeling huizen en Hoendiep 206.
**Geschat:** dakruiter-positie (gelijkgesteld aan de BAG-schacht: 2,8 m achter de westgevel, z 331,4), noordgevels (ramen op de assen van twee schuine foto's; frontaal niet gezien), alles rechts van 7 m op de zuidgevel, de drie huizen (alleen grazend: aantal ramen per huis, hoogtes), De Brug (openingen ±0,5 m), Hoendiep 206 (raamassen uit een schuine foto, ±0,5 m), alle daken (De Brug en de huizen hebben geen hoogtemeting buiten de BAG).
Niet gebakken: oostgevel van de kerk, noordgevel van het schip links van x −4363,8 (geen foto).

## Standpunten
```standpunten
1 foto:hk/ref/kerk-west.jpg campos=-4391,1.7,331 look=-4372,7,331 fov=77
2 foto:hk/ref/kerk-zuid.jpg campos=-4349,1.6,343 look=-4349,5,336 fov=90
3 foto:hk/ref/kerk-no.jpg campos=-4336,1.6,317 look=-4352,5,326 fov=50
4 foto:hk/mly/360430985602367.jpg campos=-4395,1.4,330 look=-4398.5,1.4,349.7 fov=58
5 foto:hk/ref/postkantoor.jpg campos=-4345,1.6,366 look=-4331,4.5,352 fov=50
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Spawn: `?campos=-4391,2.5,331&look=-4372,6,331&fov=50`
- Kerk (westgevel + dakruiter) vanaf de Kerkstraat: `?campos=-4391,2.5,331&look=-4372,6,331&fov=50`
- Kerk van schuin boven (noordzijde, dak en dakruiter): `?campos=-4385,12,305&look=-4362,8,331&fov=55`
- Zuidgevel oostdeel vanuit het steegje achter het gemeentehuis: `?campos=-4349,1.7,342&look=-4349,5,330&fov=60`
- Huizen van 1915 en De Brug vanaf de Kerkstraat: `?campos=-4388,2.2,335&look=-4400,4,322&fov=65` en `?campos=-4393,2,350&look=-4398,3.5,357&fov=60`
- Hoendiep 206 vanaf de overkant: `?campos=-4335,2,372&look=-4335,5,352&fov=60`

## Straatdek
Ongewijzigd.
