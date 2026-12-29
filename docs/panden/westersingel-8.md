# Westersingel, plak 8 (nr. 38 en 40)

Script `scripts/bake/westersingel-8.mjs` → `public/models/westersingel-8.glb`: twee gevelknopen `ws38-voor` (BAG 0014100010920997, 8,1 m, 1894) en `ws40-voor` (BAG 0014100010920996, 8,0 m, 1895). Geen nieuwe materialen (+0 draw calls). 1476 driehoeken, 33 kB.
Geen van beide BAG-id's was eerder gebakken (gecontroleerd in placements.json en scripts/bake).

```standpunten
1 mapillary:2126679440807733
2 mapillary:304797904476497
```
(Mapillary-poses zitten ~5 m / ~15° naast: in verify-pand valt de camera naast het hoekpand; de OpenSfM-pose is hier niet betrouwbaar. Controle daarom met een eigen standpunt, zie Spawn.)

## Niet gebakken
| Pand | BAG | Reden |
|---|---|---|
| Westersingel 36 / Verlengde Visserstraat 15 (hoek) | 0014100010942169 | Verlengde Visserstraat-gevel wel te zien op Mapillary 304797904476497 (frontaal), maar valt buiten de opdracht van deze plak; kandidaat voor later |
| 42, 42a; 44, 44a; Dr. C. Hofstede de Grootkade 1a | 0014100010946131, 0014100010938891, 0014100010953166 | alleen grazend (≥ 65°) of alleen Commons ver weg |

## Bronnen (alleen kijkmateriaal, lokaal)
| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| Mapillary 2126679440807733 (4032×3024, Display P3) | 2020-05-29 | N langs de straat, gevels onder ~65° | indeling, hoogtes, kleuren 38 en 40 |
| Mapillary 304797904476497, 373167744086283 | 2020-05-29 | idem | controle |
| Mapillary 663142358009924, 332009801747965 (dashcam 2021-12-08) | 2021-12 | idem | onscherp, alleen oriëntatie |
Commons: geen treffer voor Westersingel 38/40 binnen 150 m (filter op coördinaten).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit 705,1248,40,14`)
Gevels in de schaduw op een zonnige foto; wit anker = wit lateivlak van nr. 40 in dezelfde schaduw (#989aa2 in de foto).
| Onderdeel | Foto | Meetvak | wit-vak | hex in script |
|---|---|---|---|---|
| baksteen | 2126679440807733 | 340,1320,55,160 | 705,1248,40,14 | **#4d423d** |
| crème band/kroonlijst | idem | 200,1082,60,22 | idem | **#b69e85** |
Wit (kozijnen, lateien) = het anker zelf (#efece4). Geschat: leidak #36383e, pannen #5a3a32, deuren #2b302c, plint #6b625a, glas.

## Gezien vs geschat
**Gezien:** drie assen per pand, rondboogramen en rondboogdeur op nr. 38, crème waterlijst en consoles, mansarde met dakkapel (38); witte lateien, vierkante ramen, erkerraam en vierkante dakkapel (40).
**Geschat:** exacte raamhoogtes en -breedtes (schuin gezien, assen met 1/6–1/2–5/6 verdeeld), roeden, diepte en vorm van de daken, deurkleur, ruimte erachter.

## Spawn
`?campos=-682,1.7,88&look=-700,5,86&fov=60&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` of lopend `?x=-684&z=88&h=1.7`.
