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

## Pui Big Snack Hoek (2026-12-19, snackcorner)

Snackbar **Big Snack Hoek** (OSM `amenity=fast_food`, name "Hoek", Grote Markt 34; BAG 0014100010916217), hoek Grote
Markt/Oosterstraat. De pui van de drie facetten is opnieuw gebakken; de bovenbouw is ongewijzigd.

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 57605394](https://commons.wikimedia.org/?curid=57605394) (Grote Markt 34-34b.jpg), CC BY-SA 4.0 | 2017-03-22 | frontaal vanaf de markt (noord) | indeling, maten (~216 px/m op 3023 px), opschriften van de vakjes, Big Snack-bord, Kwekkeboom-ovalen |
| [Mapillary 314089176899531](https://www.mapillary.com/app/?pKey=314089176899531&focus=photo), CC BY-SA 4.0 | 2018-09-04 | ZW, langs de gevel vanaf de Poelestraat | "BIG SNACK HOEK" in roomwitte blokletters op een donkere band boven de grote automatiek (stand 2018) |

**Gezien:** van oost naar west een zwarte deur (facet c), de grote automatiek van 3,0 m met 9 RVS-kolommen × 8 vakjes
(KIPBURGER ×2, BROODJE KROKET ×2, JOPPIE BURGER ×2, GRILLBURGER ×2, EIERBAL), bruin onderpaneel tot 0,8 m (facet b);
de kleine automatiek van 0,97 m (KWEKKEBOOM KROKET, KALFSKROKET, FRIKANDEL) op een granieten voet met het gele
Big Snack-bord (rode ruit), dan de glazen ingang met de toonbank (facet a); zwarte pijlers tot 4,1 m, witte panelen
2,5–3,5 m, glazen luifel op ~2,95 m; ovale Kwekkeboom-borden (marine, witte rand, gele ster) onder de HOEK-borden.
**Geschat:** diepte van de kasten, vorm en kleur van de snacks in de vakjes (verlicht = `neon`), de snackfoto rechts op de
band (2018: slechts deels zichtbaar), de deur in facet c, letterhoogtes van de vakopschriften.

Spawn: http://localhost:5173/?x=161&z=116&h=-2.8&snackcorner=1 · camera: `?campos=164,1.7,113.5&look=155.5,1.1,122.5&fov=55`

Kosten na de pui: ~27,0k driehoeken, 2,4 MB GLB (schrijnwerk 12,9k: vooral de 12 vakopschriften en letters; neon 8,8k);
nog steeds dezelfde 3 materiaalgroepen, +0 draw calls.
