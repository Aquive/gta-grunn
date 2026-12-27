# Lutkenieuwstraat, plak 3: alleen Turftorenstraat 28

Script `scripts/bake/lutkenieuwstraat-3.mjs` → `public/models/lutkenieuwstraat-3.glb`: één gevelknoop (`tt28-voor`), ~0,9k driehoeken, 16 kB, geen extra draw calls.

## Per BAG-id (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`: geen van de zes eerder gebakken)
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010935126 | Turftorenstraat 28, 30a, 30b (gem. monument RCE 18712) | **gebakken**: de korte noordgevel (6,1 m) aan de Turftorenstraat, frontale Commons-foto |
| 0014100010956492 | Turftorenstraat 24, 26; Lutkenieuwstraat 33 | **niet gebakken**: de foto's (Commons 'Turftorenstraat 26 Lutkenieuwstraat 33', Mapillary 2018) tonen een wit hoekhuis met houten etalage, maar de projectie van de BAG-footprints op Mapillary 290187662573862 legt dat huis op BAG 0014100010907051 (oostelijk buurpand) en niet op dit pand; de noordgevel van 956492 is op de foto van nr. 28 alleen als rode baksteenstrook (2 m) te zien. Identiteit onzeker |
| 0014100010946365, 0014100010956484, 0014100022189670, 0014100010935120 | Lutkenieuwstraat 31, 44, 29a-e, 42 | **niet gebakken**: geen foto (Mapillary heeft geen opnamen in de Lutkenieuwstraat zelf: de tegels rond lat 53,2175 zijn leeg; Commons alleen 32-34 en 36-38) |

## Bron
Commons 'Groningen Turftorenstraat 28.JPG' (CWKramer, 2010-10-14 upload, CC BY-SA 3.0 nl; coördinaten 53,21801 / 6,56059 = deze gevel, gecontroleerd; 1920x2560). Alleen kijkmateriaal, lokaal in `.cache/panden/lutkenieuwstraat-3/ref/`. RCE-foto 20092377 (1965) alleen ter oriëntatie.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak>`; bewolkte foto = fotogemiddelde, dus **geschat**; geen wit anker, geen wb)
| Deel | Vak | hex |
|---|---|---|
| baksteen | 812,1610,64,500 | **#896155** |
| topgevel | 680,600,180,160 | #a18b88 (7 % overbelicht, voegen uitgebleekt: **niet gebruikt**, topgevel = #896155) |
| omlijsting (gelig crème) | 783,1580,16,300 | **#c9c199** |
| deur | 1320,1830,200,400 | **#313332** |
| kroonlijst | 640,820,240,34 | **#bab9b8** |
| plint | 820,2215,400,40 | **#847976** |
Geschat: zwarte roeden (#2a2b2c), sluitstenen (#d9d4c8), hardstenen dorpels (#5d6168).

## Gezien vs geschat
Gezien: assen, hoogtes (94 px/m), segmentbogen met sluitstenen, kroonlijst, topgevel met oculus, deur met bovenlicht. Geschat: dak achter de gevel (niet gemodelleerd; de BAG-schil), pinakels weggelaten, sluitsteenornament vereenvoudigd.

## Standpunten
```standpunten
1 foto:panden/lutkenieuwstraat-3/ref/c28-43.jpg campos=-396.6,5.3,142.2 look=-391.4,5.3,155.7 fov=48.5
```
Vergelijking: ronde 1, geen verbeterronde nodig voor de vorm; alleen de topgevelkleur is na de eerste meting aangepast (zie boven).
