# Westersingel 36 / Verlengde Visserstraat (hoekpand)

Script `scripts/bake/westersingel-36.mjs` → `westersingel-36.glb`, knoop `ws36-voor` (BAG 0014100010942169, 1900-er hoekpand, BAG-hoogte 12,57 m; niet eerder gebakken: gecontroleerd in placements.json en scripts/bake). Alleen de **zuidgevel aan de Verlengde Visserstraat** (15,6 m, links = west). 966 driehoeken, 19 kB, +0 draw calls.

## Let op: de aanname uit de opdracht klopte niet
Mapillary 304797904476497 (2020-05-29) is **niet** frontaal op nr. 36: het pand met de straatnaamplaat 'VERLENGDE VISSCHERSTRAAT' en de blauwe markiezen is hetzelfde hoekpand, maar de camerapose van die opname wijkt sterk af en de opname geeft vooral de hoek (witte hoekbanden, bak/steenband, de oostkant) en één raamas. Bruikbaarste beeld voor de zuidgevel: dashcam Mapillary 727629976180029 (2024-02-06, bewolkt, schuin vanuit het zuidoosten: drie assen, erker, leien mansardekap met dakkapel). De Westersingel-gevel (oost, 8,2 m) is niet gebakken.

## Gezien vs geschat
**Gezien:** donkerbruine baksteen, witte hoekbanden (om en om breed/smal), brede witte waterlijst boven de begane grond, rondboogramen met blauwe markiezen, hoge ramen op de verdieping met witte omlijsting, zwarte erker in de middenas, kroonlijst met consoles, donkere leien kap met dakkapel, blauwgrijze plint.
**Geschat:** asafstanden (3 assen op 2,0 / 7,0 / 12,8 m, ±0,7 m: de gevel is schuin gezien), raamhoogtes, kapvorm en -hoogte (mansarde als bij Westersingel 38), hoogte van de erker, de Westersingel-gevel.

## Gemeten kleuren
| Onderdeel | Foto / vak | Modus | hex |
|---|---|---|---|
| baksteen (gebruikt) | dashcam 727629976180029, vak 1100,760,200,60 | bewolkt (fotogemiddelde) | **#5c4640 (geschat)** |
| baksteen (verworpen) | 304797904476497, vakken 1590,500,180,60 en 1620,60,150,120 | `--schaduw --wit 1495,150,60,300` (witte hoekband, anker L 0,73) | #ac7d69 / #ac7c69: geeft een veel lichter/roze beeld dan de dashcam; verworpen |
| plint | 304797904476497, 1560,780,260,60 | idem | #b0b2b9 |
Wit (hoekbanden, omlijsting, kozijnen) = #efece4; leien #2c2f36 en markiezen #1f4a97 geschat.

## Spawn
`?campos=-686,1.5,127.5&look=-704,5,100&fov=50&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`

```standpunten
1 foto:panden/westersingel-36/ref/m727629976180029.jpg campos=-686.0,1.5,127.5 look=-704.0,5.0,100.0 fov=50
```
(Camerapositie geschat uit de Mapillary-coördinaten; overlay klopt in verhouding en plaats.)

## Ronde
Eén ronde + één correctie na vergelijking (3 assen i.p.v. 4, erker en dakkapel toegevoegd, baksteen naar bewolkte meting).
