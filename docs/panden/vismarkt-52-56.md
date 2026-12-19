# Vismarkt 52–56 en De Beurs (Akerkhof 4)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-52-56.mjs` → `public/models/vismarkt-52-56.glb`
(werknaam van de agent: `vm-54-56`). Alleen gevels (BAG-schil blijft erachter, `fitShells`), plus eigen daken voor de bank.

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `vm52-voor` | 0014100010930356 | Vismarkt 52 (MAAS/Jantje's): 4-assige voorbouw (7,1 m) en driezijdig paviljoen (6,9 m, 1,3 m vooruit) | BAG-footprint, Commons 11812339 (paviljoen), Mapillary 1155154991628335 |
| `vm54-voor` | 0014100010958786 | Vismarkt 54, bank 1923-24 (Egyptisch-Assyrisch), 14,3 m, kroonlijst 11,8 m, schilddak tot 14,7 m | Commons 11812339 (frontaal, 53,6 px/m), RCE 486673 |
| `vm56-voor` / `vm56-zij` | 0014100010955971 | Vismarkt 56 (Pronk), 9,2 m, 4 assen; Folkingestraat-zijde 18 m | Mapillary 1187443601728193, 473975390550956, 508165313564954, RCE 18726 |
| `vmbeurs-noord` / `vmbeurs-oost` | 0014100010930357 | De Beurs (Akerkhof 4), noordgevel en Folkingestraat-gevel | Mapillary 928730537860586, 508165313564954, 495211351919538 |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/vismarkt-52-56/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons "Groningen Vismarkt 54-54a.JPG" (pageid 11812339, CWKramer) | CC BY-SA 3.0 nl | 18 oktober (jaar niet vastgelegd) | frontaal, vanaf het plein | maten bank (standpunt 2), paviljoen 52, 56-hoek |
| Mapillary 1187443601728193 | CC BY-SA 4.0 | 2020-04-25 | NO langs bank en 56 | standpunt 1 |
| Mapillary 928730537860586 | CC BY-SA 4.0 | 2020-05-09 | ZO, 56 en De Beurs | standpunt 3 |
| Mapillary 1155154991628335 | CC BY-SA 4.0 | 2020-06-22 | ZW langs 50/52/54 | standpunt 4 (52) |
| Mapillary 508165313564954, 495211351919538 | CC BY-SA 4.0 | 2020-06-27 / 2020-06-21 | Z, Folkingestraat | standpunt 5 (zijgevel 56, De Beurs oost) |
| Mapillary 473975390550956, 313430190303058, 136410185144319 | CC BY-SA 4.0 | 2020 | diverse | kleuren, zijgevel 56, 50-pui |
| RCE 486673 (bank), 18725 (52), 18726 (56) | — | — | — | bouwjaar, stijl, traveeën |

## Standpunten

```standpunten
1 mapillary:1187443601728193 dx=4 dz=6
2 foto:panden/vismarkt-52-56/ref/commons-11812339.jpg campos=-160.9,7.5,264.9 look=-148,6.2,291.9 fov=36 up=0,1,0
3 mapillary:928730537860586 dx=3 dz=6
4 mapillary:1155154991628335
5 mapillary:508165313564954
```

**Gezien:** bank frontaal (assen, pilasters, raamhoogtes, kroonlijst, attiek, schilddak, letters), Pronk (4 assen, schelpvullingen, speklagen, stoep met hek), 52-paviljoen (Commons, vorm), kleuren van De Beurs (geel pleister, crème lijsten, oranje-crème zonneschermen, rood gordijn).
**Geschat:** diepte en hoogte van het bankdak (schilddak 12 m breed, 4,2 m diep; rest platte BAG-schil), verdiepingshoogtes 52 en De Beurs, raamverdeling van de voorbouw van 52 (4 assen, ingang links), raamritme van De Beurs (noord 2,45 m, oost 2,4 m; foto's zijn schuin), zijgevel Pronk (7 assen), de nis in de noordgevel van De Beurs (genegeerd), hekwerk en pui-details.
**Niet gedaan:** letters op de fries van Pronk zijn klein geschat; westdeel van de noordgevel van De Beurs en het ruitwerk van de 52-voorbouw zijn alleen als vlak met ritme gebouwd; pui van De Beurs-oost (donkere baksteen in de foto) is gelijk aan de rest.
**Kosten:** 30,4k driehoeken, 2,1 MB, 6 knopen (~5k per gevel), +0 draw calls (zelfde 3 materiaalgroepen).
**Rondes:** 3 (ronde1/ronde2 in `.cache/panden/vismarkt-52-56/`). Ronde 1: dak stond voor de gevel (z-teken), standpunten verschoven; ronde 2: pilasters met groeven, bredere ramen De Beurs, Pronk-ramen en fries; rest van het verschil: marktkramen, bomen, parasols.
Spawn: `?x=-148&z=275&h=2.7` (voor de bank) en `?x=-160&z=288&h=2.7` (Pronk).

**Materiaal:** de gele pleistermuur en sokkel van De Beurs zijn `pleister`, de oranje-crème zonneschermen `schrijnwerk` (doek, geen steenlagen); de crème lijsten en omlijstingen blijven `natuursteen` (override in `placements.json` op `vmbeurs-noord`/`vmbeurs-oost`, in het script `mat('pleister')`/`mat('schrijnwerk')`).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): wagamama → NOEDELS (rode ster-blokje weg); StudentenWerk → BUREAU; PRONK STADS- & TERRASCAFE → STADS- & TERRASCAFÉ; MAAS → WINKEL. Blijft: DE BEURS, RESTAURANT (naam van het gebouw).
