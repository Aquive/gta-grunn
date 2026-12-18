# Grote Markt 35 (Grand Theatre) en 34a (hoek)

Gebakken model volgens `docs/panden.md`; script `scripts/bake/gm-west.mjs` → `public/models/gm-west.glb`.
Let op: de brief noemt ze "west" van De Drie Gezusters, maar in de BAG liggen ze oost ervan (x 134–162): gezien vanaf
de markt staan ze links van het complex. Nabij de Oude Ebbingestraat.

| Knoop | BAG | Gevel |
|---|---|---|
| `gm35-voor` | 0014100010941759 | 18,58 m breed, 17,84 m hoog (BAG) |
| `gm34a-c/-b/-a` | 0014100010916217 | afgeronde hoek in drie facetten van 1,56 / 3,96 / 4,3 m, goot 13,86 m |

## Bronnen

Alleen vorm- en kleurreferentie; lokaal in `.cache/panden/gm-west/ref/`, niet in git of in het spel.

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 18568953](https://commons.wikimedia.org/?curid=18568953) (Grand Theatre Groningen.jpg), CC BY-SA 3.0 | 2012-03-03 | frontaal vanaf de markt | assen, maten, kleuren GM35 (standpunt 1) |
| [Commons 11780381](https://commons.wikimedia.org/?curid=11780381) (Groningen Grote Markt 35.JPG), CC BY-SA 3.0 nl | 2010 | schuin, vanuit het zuidwesten | balkon, luifel, brickkleur |
| [Commons 57605394](https://commons.wikimedia.org/?curid=57605394) (Grote Markt 34-34b.jpg), CC BY-SA 4.0 | 2017-03-22 | frontaal op de hoek | maten en kleuren 34a (standpunt 2) |
| Commons 204743581 (PD), 24032845 (RCE, CC BY-SA 4.0), 27795428, 56877568 | 1934 / 2002 / 2013 / 2014 | diverse | controle |
| Mapillary 314089176899531, 4734737566552605 (CC BY-SA 4.0) | 2018-09-04 | ZW langs de hoek | automaten, luifel |
| RCE 485626 | — | — | Amsterdamse School/Art Deco, 1929 |
| BAG / buildings.bin | — | — | footprint en hoogte |

## Gezien vs geschat
Gezien: indeling in assen en raamhoogtes (geschaald op totale hoogte 17,8 m / goot 13,9 m), kleuren, trappenhuisvenster,
balkon, neonletters, HOEK-borden. Geschat: dieptes (balkon 1,25 m, luifel 0,9 m, lijsten), glasroeden-patroon,
aantal ramen op de hoek (6, over de BAG-lengte van 9,9 m; de foto lijkt iets langer), schoorsteen/dakdetails (niet gemodelleerd), reclameborden (tijdelijk, weggelaten).

## Standpunten

```standpunten
1 foto:panden/gm-west/ref/commons-18568953-43.jpg campos=141.5,3,92 look=144.5,8.4,120.4 fov=44
2 foto:panden/gm-west/ref/commons-57605394-43.jpg campos=161,5,93 look=158.5,6.8,123.2 fov=32
```
(De foto's zijn vierkant; voor de vergelijking zijn ze met grijze zijbanden op 4:3 gebracht, `-43.jpg`.)

## Kosten en rondes
- 9,4k driehoeken, 724 kB GLB (baksteen 410, schrijnwerk 3444, glas 106, natuursteen 1374, ijzer 1200, neon 2827); dezelfde 3 materiaalgroepen, +0 draw calls.
- 4 rondes (`.cache/panden/gm-west/ronde1..4/`). Ronde 1–3 vooral camera-afstelling (fotoverhouding, verre smalle camera); ronde 4 plaatsing van ramen/deuren/letters op de foto.
- Open verschil: de foto's van 34a tonen een langere bocht (6 ramen op ~11 m) dan de BAG-footprint (9,9 m); rest zit buiten het pand (terras, vlag, bord).
