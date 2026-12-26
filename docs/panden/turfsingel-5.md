# Turfsingel, plak 5

Script `scripts/bake/turfsingel-5.mjs` → `public/models/turfsingel-5.glb`: 31, 33, 33-1, 35, 38/40 (twee gevelstukken) en 37, met `huisKit.mjs`.

Zeven gevelknopen (7.054 driehoeken, 135 kB, glb-coplanar 1,9 m², neon 884 driehoeken voor het uithangbord). Geen van de BAG-id's was eerder gebakken.

## BAG ↔ gevels
| Knoop | BAG | Pand | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `t31-voor` | 0014100010930266 | Turfsingel 31 (1910) | 7,2 m | alleen fragment gezien (Commons 29, linkerbuur; Mapillary): zwarte begane grond met twee deuren geschat |
| `t33-voor` | 0014100010948853 | Turfsingel 33 (1929) | 5,3 m | gezien (Mapillary): donkere baksteen, breed wit raam. Deur en verdiepingen geschat |
| `t331-voor` | 0014100010934584 | Turfsingel 33-1 (horeca, 1934) | 5,8 m | gezien (Mapillary, Commons 35): rode baksteen, glazen pui, blauw zonnescherm; uithangbord Da Vinci (2017, niet in OSM: mogelijk verouderd) |
| `t35-voor` | 0014100010927592 | Turfsingel 35 (1880, gem. monument) | 5,4 m | gezien frontaal (Commons): grijs stuc, twee ramen, deur, kroonlijst met consoles, dakkapel |
| `t38a-voor`, `t38b-voor` | 0014100010925426 | Turfsingel 38/40 (1995) | 13,0 + 12,0 m | gezien (Mapillary): oranje woonblok met balkons en kolommen; vensterindeling geschat. Oostkant en gebogen hoek niet gemodelleerd (BAG-schil zichtbaar) |
| `t37-voor` | 0014100010941638 | Turfsingel 37 (1625, gem. monument) | 7,43 m | gezien frontaal (Commons). `gevel()` met de hoeken (85,7;-284,3)→(92,8;-282,1): de gestapelde BAG-rand is 7,43 m, niet de 5,2 m van de eerste edge |

## Gemeten kleuren (hex · foto · vak · wb)
| Pand | Hex | Foto | Vak (px) | Methode |
|---|---|---|---|---|
| 37 baksteen | #e9b69c | Commons 57210315 (2017-03, noordgevel in schaduw, zonnige hemel) | 991,948,110,268 | `--schaduw`, geen wb. Rendert in het spel (zomerzon) licht zalmroze; gemeten volgens de regel, niet bijgesteld |
| 37 oker | #f0e6a8 | idem | 1512,792,180,408 | meting #ffffb7 clipt → geschat |
| 37 wit | #e6e2d4 | idem | 672,492,1008,96 | clipt → geschat |
| 35 stuc | #dad9d3 | Commons 57210385 | 206,823,206,549 | `--schaduw` clipt (#ffffff) → geschat; kroonlijst #e8e4cf geschat |
| 33 baksteen | #75645e | Mapillary 317412066410589 (2020-06, schaduw) | 1910,1053,110,123 | `--schaduw --wb 1628,690,12,230` (wit kozijn) |
| 33-1 baksteen | #cc7d6f | idem | 1555,700,18,300 | `--schaduw --wb` (idem); smal vak |
| 31 baksteen | #655755 | Commons 11701135 (bewolkt) | 461,115,105,576 | `--bewolkt`, geschat |
| 38/40 oranje stuc | #d99f83 | Mapillary 395422374838799 (2020-06, zon) | 1463,556,146,88 | `--zon`, geen wb |
| 38/40 achterwand | #826c61 | = 36 (geschat) | – | geschat |

## Bronnen (alleen vorm/kleur; `.cache`, niet in git)
Wikimedia Commons: *Turfsingel 35.jpg*, *Turfsingel 37.jpg* (CC BY-SA 4.0, 2017-03-11, coördinaten Groningen gecontroleerd), *Groningen Turfsingel 29.JPG* (CC BY-SA 3.0 nl).
Mapillary (CC BY-SA 4.0, 2020): 317412066410589, 395422374838799, 2881472875503191, 4139767009379432, 955406311957561.

## Rondes
Ronde 1: drie shots (37 frontaal; 33/33-1 schuin; 38/40 schuin). Geen verbeterronde: de vorm klopt in grote lijnen. 35 is niet apart vergeleken (limiet 3 shots).
Open: 37 en 33-1 zijn lichter/roziger dan de foto doordat de schaduwmeting in de zomerzon wordt gerenderd; 38/40 mist de oostkant; ramen 31 en 38/40 geschat.

Spawn (met `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=94.5,2.0,-300.0&look=89.3,4.8,-283.3&fov=36` (37, 35 rechts), `?campos=66.4,2.0,-296.2&look=75.9,2.6,-293.2&fov=53` (33, 33-1, 35), `?campos=119.4,2.0,-313.7&look=110.2,2.5,-317.5&fov=54` (38/40).

## Standpunten

```standpunten
1 foto:panden/turfsingel-5/ref/c37-43.jpg campos=94.5,2.0,-300.0 look=89.3,4.8,-283.3 fov=36
2 mapillary:317412066410589
3 mapillary:395422374838799
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| pand | oud | nieuw | meting |
|---|---|---|---|
| 33 baksteen | #75645e | **#615048** | Mapillary 317412066410589, vak 1910,1053,110,123 `--schaduw --wit 1628,690,12,230` |
| 33-1 baksteen | #cc7d6f | **#a16354** | idem, vak 1555,700,18,300 (smal vak) |
| 37 baksteen | #e9b69c | **#b68573 (geschat)** | Commons 57210315: het doc-vak 991,948,110,268 meet nu #fff0f1 (geen baksteen?). Gemeten op de penant 1230,580,70,300 met kozijnstijl 1019,600,4,250 `--schaduw --wit` (7 % geklipt, dus eerder iets donkerder). Andere stijlen: #c48d78 / #cb937d |
| 35 stuc | #dad9d3 | ongewijzigd | geschat (geklipt) |

GLB opnieuw gebakken.
