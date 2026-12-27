# Hofstraat, plak 4 (even zijde 20, 22, 24)

Script `scripts/bake/hofstraat-4.mjs` → `public/models/hofstraat-4.glb` (knopen `hf20-voor`, `hf22-voor`, `hf24-voor`).

Spawn: `?x=36&z=-217&h=0` (midden in de straat, kijkt naar de even zijde)

```standpunten
1 foto:straatref/commons/27416828.jpg campos=33.0,1.5,-211.0 look=33.0,5.0,-222.0 fov=60
2 mapillary:1056637971529532 h=2.3
3 mapillary:301085604954642 h=2.3
```

## BAG ↔ gevel
| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `hf20-voor` | 0014100010906490 (Hofstraat 20) | donkere baksteen, 3+3 traveeën, crème band- en kroonlijst, dakkapel | **gezien (frontaal)** Commons 27416828 |
| `hf22-voor` | 0014100010910745 (Hofstraat 22) | oranjerode baksteen met crème speklagen, drie traveeën | **deels geschat**: schuin gezien (~40°) op Mapillary 1056637971529532 / 301085604954642; aantal traveeën, onderpui geschat |
| `hf24-voor` | 0014100010955895 (Hofstraat 24 / W.A. Scholtenstraat 22d) | wit gepleisterd, twee blauwe deuren, vier traveeën, zolderverdieping | **deels geschat**: schuin gezien (~25°) op Mapillary 301085604954642; hoekzijde oost niet gebakken |

**Niet gebakken (geen echte gevelfoto, alleen grazend op Mapillary):** oneven zijde Hofstraat 15 (0014100010906519), 17 (0014100010906518), 19 (0014100010920502). In de Mapillary-beelden zijn ze alleen als zijwand van de straat te zien.
Geen enkel van de zes BAG-id's stond al in `placements.json` of een bakscript.

## Kleuren (gemeten met `scripts/fotokleur.mjs`, `--zon`)
| Wat | Hex | Foto en vak (x,y,w,h) | wb | Toelichting |
|---|---|---|---|---|
| 20 baksteen | `413c3a` | Commons 27416828: 195,1230,90,400 · 520,1400,70,250 · 530,820,95,300 (gemiddelde van `3d3a37`/`403b38`/`484241`) | geen | zonfoto, geen overbelichting |
| 20 crème lijsten | `d8d2bf` | band/fries gaf `5e5c53`/`545045` (in de schaduw van de overstek), dakkapel overbelicht (klemt) | – | **geschat** |
| 22 baksteen | `a8523c` | Mapillary 1056637971529532 (vak 1678,250,40,170: 39 % overbelicht, klemt) | – | **geschat** (speklagen overbelicht) |
| 24 wit | `e6e2d8` | Mapillary 301085604954642 (vak 1623,300,45,140: 94 % overbelicht) | – | **geschat** (zelfde wit als Oude Ebbingestraat 77) |
| 24 deuren blauw | `384457` | Mapillary 301085604954642 vak 1658,640,70,90 | geen | gemeten |
| kozijnen 20/22 | `1d2422` / `33403a` | – | – | geschat (donkergroen/zwart) |

## Bronnen
| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Commons 27416828 (Hofstraat 20, frontaal; coördinaten ≤ 10 m van het pand) | 20 | zie Commons |
| Mapillary 1056637971529532, 301085604954642 (2018-09-04) | 22, 24 | CC BY-SA 4.0 |
Beelden alleen in `.cache` (gitignored).
