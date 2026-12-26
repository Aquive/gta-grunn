# Folkingestraat, plak 8: nr. 50, 52, 54, 56 (oostwand) en 53, 55, 57 (westwand)

Script `scripts/bake/folkingestraat-8.mjs` → `public/models/folkingestraat-8.glb`: zeven gevelknopen (`f50-voor` … `f57-voor`), ~8,2k driehoeken (letters ~4,7k), 162 kB. Geen van de zes BAG-id's (916237, 937343, 958784, 909233, 913498, 955953) stond al in `placements.json`/bakscripts.
Oostwand (even, gevels kijken naar het westen; links = noord): 50, 52, 54, 56. Westwand (oneven, gevels naar het oosten; links = zuid): 53, 55, 57. Alle foto's zijn Mapillary (grazend, dashcam/telefoon); Commons heeft niets bruikbaars. Mapillary-standpunten liggen ~5 m naast de foto (het spel toont het eerstvolgende pand), de volgorde klopt.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon [--wb <vak>]`; foto = `.cache/mapillary/img/<id>.jpg`, 2048×1536)
| Pand | Foto | Meetvak | Modus | wb-vak | hex |
|---|---|---|---|---|---|
| 50 baksteen | 479514253283568 (2018-09-04) | 1355,190,20,110 (2e: 1205,300,25,60) | `--zon --wb` | 1672,98,96,14 (witte vensterbank 52) | **#5d5451** |
| 52 witte muur | idem | 1625,80,70,140 | `--zon --wb` | idem | **#848686** (foto onderbelicht: wit rendert grijs) |
| 53 oker pleister | idem | 150,90,70,90 | `--zon --wb` | 232,70,12,100 (wit kozijn) | **#6a5947** (zonder wb #705848) |
| 54 baksteen | 376034093767090 | 1240,35,45,60 | `--zon` | geen | **#505252** (geschat: neutrale foto) |
| 55 muur | 223221602902051 | 1600,270,120,50 | `--zon` gaf #e0eaf6 (koude foto) | geen neutraal vak | **#dcdcd8 geschat**; kozijn salie vak 1605,600,14,300 → **#676d67** |
| 56 pleister | 487258492335572 | 650,520,50,60 | `--schaduw --wit` onbruikbaar (anker = blauwe ruit) | — | **#c9c4b8 geschat** |
| 57 baksteen | 177807400801583 | 1505,90,30,200 | `--zon --wb` | 1555,232,90,12 | **#6f645d** (zonder wb #686569) |
Geschat: pui-/kozijnkleuren (zwart, crème, geel #f2c21b), daken, ornamentfries onder de goot van 50, verdiepingshoogtes (uit BAG), nr. 55 hoogte (BAG 3,4 m klopt niet met de foto's: twee lagen gebakken).

## Gezien vs geschat
Gezien (schuin): assen, pui-indeling, zonneschermen en opschriften KLINKHAMER, Ariola, kapsoones 1, Beauties, De Boergondiër. Geschat: bovenverdiepingen 54/56, ramen-indeling, daken.

## Standpunten
```standpunten
1 mapillary:479514253283568
2 mapillary:223221602902051
3 mapillary:177807400801583
```
## Spawn (referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- `?campos=-94.722,2.152,467.905&look=-98.011,1.577,458.479&fov=84` (50, 52, 53 en 54)
- `?campos=-97.677,2.585,461.301&look=-95.408,3.071,471.028&fov=56` (53, 55, 57)
- `?campos=-96.299,2.611,464.51&look=-93.795,2.759,474.19&fov=56` (57, 56)
Straatdek ongewijzigd.
