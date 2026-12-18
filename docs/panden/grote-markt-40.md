# Grote Markt 40 (hoek Gelkingestraat)

Gebakken model volgens `docs/panden.md`; script `scripts/bake/gm-oost1.mjs` → `public/models/gm-oost1.glb` (samen met GM45 en GM46a, zie `grote-markt-oost1.md`). BAG 0014100010920588, rijksmonument 18473 (bouwjaar 1550 in BAG).

| Knoop | Gevel | Bron maten |
|---|---|---|
| `gm40-voor` | markt, 7,45 m, goot 12,9 m | Commons 11624482 en 11612921 (2010): 74 px/m horizontaal, goot = BAG-hoogte; vensterassen gemeten uit de foto, pui in 4 vakken (pilastermiddens 0 / 1,21 / 3,43 / 5,93 / 7,4 m) |
| `gm40-zij` | Gelkingestraat, 18,25 m (hele BAG-zijde) | Commons 11612837, Mapillary 473849880366247 en 474753903632509 |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/grote-markt-40/ref/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 11624482](https://commons.wikimedia.org/?curid=11624482) | CC BY-SA 3.0 nl | 2010-09-24 | schuin vanaf de markt (N), links | voorgevel: assen, hoogtes, kleuren, pui, stoep en trap |
| [Commons 11612921](https://commons.wikimedia.org/?curid=11612921) | CC BY-SA 3.0 nl | 2010-09 | hoek, vanaf NW | pui met rondbogen, hek, vlaggen |
| [Commons 11612837](https://commons.wikimedia.org/?curid=11612837) | CC BY-SA 3.0 nl | 2010-09 | hoek, zijgevel | crème zijgevel, plint, gootlijst |
| Mapillary 4218113631574101, 473849880366247, 474753903632509 | CC BY-SA 4.0 | 2020-06/07 | zuid (de Gelkingestraat in, de markt op) | zijgevel, casinovlaggen, poses voor standpunt 1–2 |
| RCE 18473 | — | — | — | rondboogpui 19e eeuw, kroonlijsten |

## Gezien en geschat

**Gezien:** de drie assen en hun maten; bruinrode baksteen met crème omlijsting; donkerrode houten pui met vier vakken (1-2-2-1 rondboogvensters), gesneden pilasters met hoofden aan de uiteinden; stoep met ijzeren hek en trap rechts; casinoaffiches in de ramen van de eerste verdieping; crème gepleisterde zijgevel met zwarte plint, hoge ramen en tandlijst; casinovlaggen aan de zijgevel.

**Geschat:** dieptes van lijsten en dorpels; de roedeverdeling van de ramen; de vensterindeling en -hoogtes van de zijgevel (6 vakken à ~3 m, drie lagen); de hoogte van de zijgevel (zelfde kroonlijsthoogte als de voorgevel); stoephoogte 1,4 m; de affiches zijn vereenvoudigd (rood/goud, één roulettewiel).

**Verschil dat blijft:** het dak van de BAG-schil (oranje pannen) steekt boven de kroonlijst uit; de kleine rijkdom van de gesneden pilasters; mensen, fietsen en het casino-bord aan de balustrade.

## Standpunten

Zie `grote-markt-oost1.md` (standpunt 1, 2 en 4). Spawn: `http://localhost:5173/?x=102&z=135&h=-1.89`.

**Materiaal:** de crème gepleisterde zijgevel (`gm40-zij`: muur, omlijstingen, waterlijst, tandlijst, gootlijst) is `pleister`; plint en plintlijst blijven `natuursteen` (override in `placements.json`, in `gm-oost1.mjs` `mat('pleister')`). De omlijstingen van de voorgevel blijven `natuursteen` (niet zeker of het stuc is).
