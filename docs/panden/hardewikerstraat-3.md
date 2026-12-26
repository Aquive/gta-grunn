# Hardewikerstraat, plak 3: nr. 25, 25a, 27, 33 (noordwand) en 10-40 (zuidwand)

Script `scripts/bake/hardewikerstraat-3.mjs` → `public/models/hardewikerstraat-3.glb`: zes gevelknopen (`hw25a-voor`, `hw25-voor`, `hw27-voor`, `hw33-voor`, `hw10-voor`, `hw10-oost`). Geen van de vijf BAG-id's was eerder gebakken (gecontroleerd). Geen opschriften zichtbaar.
Foto's: Mapillary 2018-09-04 (CC BY-SA 4.0, zon, dashcam). Geen Commons-foto gevonden. Geen Street View.

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `hw25a-voor` | 0014100010913431 (25a) | crème stuc, erkerraam, zwarte deur, één raam boven | 3,31 m | gezien (172891104738317, 196732472287072); verdeling geschat |
| `hw25-voor` | 0014100010955889 (25) | crème stuc, zwarte deur, 2 ramen + 2 boven | 4,29 m | idem |
| `hw27-voor` | 0014100010920477 (27; monument 1650) | witte begane grond, baksteen met 2 lagen ramen | 4,16 m | gezien grazend (172891104738317); deels geschat |
| `hw33-voor` | 0014100010920476 (33; monument 1650) | geel geschilderd, okerkozijnen, grijsgroene plint met etalage, dakkapel | 4,52 m | gezien (299128738429680, 2955256818041954); verdeling geschat |
| `hw10-voor` | 0014100010923188 (10-40; 1980) | donkere baksteen, witte kozijnen in regelmatig raster, rolluik | 32,59 m | gezien grazend; raster en rolluikpositie geschat |
| `hw10-oost` | idem | oostgevel met witte ramen | 14,33 m | gezien (2833824550202431); geschat |

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wb-vak | **hex** |
|---|---|---|---|---|---|
| 27 baksteen | 172891104738317 | 1292,500,10,70 (smal) | `--zon` | 1865,345,55,10 (witte vensterbank nr. 23) | **#cdb59f** |
| 33 geel | 299128738429680 | 1330,450,30,60 (tweede foto 2955256818041954 vak 1160,500,40,60: #bfc59e) | `--zon`, **zonder wb** (wit kozijn 1397,620,6,130 gaf R×1,2 en lag in de schaduw; goot gaf B×1,4: beide verworpen) | – | **#bdbfa1** |
| 10-40 voorgevel | 1436834543329951 | 385,230,115,330 | `--schaduw` | 680,410,10,230 (wit kozijn in schaduw) | **#746461** |
| 10-40 oostgevel | 2833824550202431 | 88,483,190,205 | `--schaduw` | 293,175,8,500 | **#625d5f** |
**Geschat:** 25/25a crème #f4f0de (alle zonvakken overbelicht, #ffffff = ondergrens), 27 witte begane grond #f2eee2, kozijnen, plinten, daken, 33 plint/kozijnen.

## Standpunten
```standpunten
1 mapillary:172891104738317
2 mapillary:299128738429680
3 mapillary:1436834543329951
```

## Rondes en kosten
Eén vergelijking (3 shots): vorm en volgorde kloppen; geen verbeterronde. ~6,7k driehoeken, 118 kB, +0 draw calls; glb-coplanar 0,4 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 25-33 + 10-40 (kijkt west): `?campos=-128,2.4,-207.5&look=-165,3.5,-195&fov=55`
- terug naar het oosten: `?campos=-160,2.4,-196&look=-125,4,-212&fov=60`

## Straatdek
Ongewijzigd.

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| gevel | oud | nieuw | meting |
|---|---|---|---|
| 10-40 voorgevel | #746461 | **#856e67** | Mapillary 1436834543329951, vak 385,230,115,330 `--schaduw --wit 680,410,10,230` |
| 10-40 oostgevel | #625d5f (violet, h 351°) | **#8d8381** | Mapillary 2833824550202431, vak 88,483,190,205 `--schaduw --wit 293,175,8,500` |

GLB opnieuw gebakken.
