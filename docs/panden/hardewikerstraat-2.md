# Hardewikerstraat, plak 2: nr. 13, 15, 17, 19, 21a, 23 (noordwand)

Script `scripts/bake/hardewikerstraat-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/hardewikerstraat-2.glb`: zes gevelknopen (`hw13-voor` … `hw23-voor`). Geen van de BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`). Gevels kijken naar het zuiden/zuidoosten (links = west).
Geen opschriften op de gevels (geen winkelnamen zichtbaar). Alle foto's: Mapillary 2018-09-04 (CC BY-SA 4.0, zon, dashcam); Commons 'Hardewikerstraat 17.jpg' (2010, CC BY-SA 3.0) alleen als vormreferentie van 17. Geen Street View.

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `hw13-voor` | 0014100010930269 (13, 13a-c; 1915) | donkere baksteen, zijdeur, dubbele garagedeur, groene rondboogdeur, 2 rondboogramen + groot raam | 6,58 m | gezien (898161267428758, 2833824550202431), hoogte en assen geschat |
| `hw15-voor` | 0014100010948852 (15, 15a; 1915) | crème stuc, dubbele garagedeur, deur 15, rondboograam, blind boogveld, dakkapel | 8,44 m | gezien (898161267428758); verdeling geschat |
| `hw17-voor` | 0014100010909161 (17, 17a; monument 1450) | geel geschilderd, 4 assen, boogramen, zwarte plint, kroonlijst, dakkapel | 7,59 m | gezien (783696245875086, Commons 2010 frontaal); zijgevel niet gebakken |
| `hw19-voor` | 0014100010916158 (19; monument 1700) | beige baksteen boven olijf-beige begane grond, voordeur links | 7,61 m | gezien (690488138365593, 1436834543329951); assen/verdiepingen geschat |
| `hw21a-voor` | 0014100010930268 (21a) | witte begane grond met roze dubbele deur, baksteen met 3 hoge ramen | 4,88 m | gezien (690488138365593) |
| `hw23-voor` | 0014100010960281 (23; 1915) | baksteen, 4 rondboogramen, etalage en groene deur, gemetselde dakkapel | 7,92 m | gezien schuin; verdeling geschat |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] --wb <vak>`; foto's in `.cache/mapillary/img/`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex** |
|---|---|---|---|---|---|
| 13 baksteen | 898161267428758 | 1956,380,45,200 (tweede 1838,260,40,120: #635a53) | `--schaduw` (noordgevel in schaduw) | 1720,520,8,260 (wit kozijn in schaduw) | **#564e49** |
| 15 crème | 898161267428758 | 1578,270,50,100 (schaduwdeel) | `--schaduw` | idem | **#ffffff** (ondergrens; zonvak ook overbelicht #f9f7dd) |
| 17 geel | 783696245875086 | 1898,120,100,220 (tweede 1878,560,150,200: #998c72) | `--zon` | 1841,420,10,300 (wit kozijn; vensterbank 1748,277,80,8 geeft #a79d83) | **#a79c8a** |
| 19 baksteen boven | 690488138365593 | 1920,160,60,90 | `--zon` | 1420,440,70,15 (witte vensterbank 21a; 2e wb 1530,385,80,20: #cbb59e) | **#a29489** |
| 19 beganegrond | idem | 1920,480,60,170 | `--zon` | idem | **#a8977e** |
| 21a baksteen | idem | 1498,200,15,180 (eerste vak 1390,260,22,140: #e1a697) | `--zon` | idem | **#cd9b8e** |
| 23 baksteen | idem | 1362,250,18,180 | `--zon` | idem | **#b79a90** |
Alle wb-vakken zijn witte kozijnen/vensterbanken in hetzelfde licht als de muur. Schaduwmuren: eerst met het fotogemiddelde gemeten, daarna opnieuw met `--schaduw` (coördinator-regel).
Geschat (niet gemeten): witte begane grond 21a (#f2eee2; foto overbelicht, zonvak #ffffff = ondergrens), kozijnen, deuren (roze 21a, groen 23, zwart), daken, plinten, dakkapellen. Smalle vakken (19, 21a, 23: 15-18 px breed) zijn onzeker; 21a/23 zijn opvallend licht/roze omdat de zonfoto fel is.

## Standpunten
```standpunten
1 mapillary:898161267428758
2 mapillary:783696245875086
3 mapillary:690488138365593
```

## Rondes en kosten
Eén vergelijking (3 shots in het referentielicht, spel-only): volgorde en breedtes kloppen; geen verbeterronde nodig. ~5,2k driehoeken, 103 kB, +0 draw calls (geen nieuw materiaal); glb-coplanar 1,7 m² (< 5).

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 13/15/17 vanaf het oosten: `?campos=-95.8,2.4,-221.0&look=-118,3.5,-213.5&fov=62`
- 17-23 vanaf het oosten: `?campos=-112,2.4,-213.5&look=-132,3.8,-207&fov=60`
- 19-23 + zuidwand: `?campos=-128,2.4,-207.5&look=-165,3.5,-195&fov=55`
- terugkijken vanuit het westen: `?campos=-160,2.4,-196&look=-125,4,-212&fov=60`

## Straatdek
Ongewijzigd.

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| pand | oud | nieuw | meting |
|---|---|---|---|
| 13 baksteen | #564e49 | **#89776d** | Mapillary 898161267428758, vak 1956,380,45,200 `--schaduw --wit 1711,560,9,300` (kozijnstijl van 17; het oude vak 1720,… raakte de rand) |

GLB opnieuw gebakken. 15 (crème, #ffffff geklipt) blijft **geschat (oude schaduwregel)**.
