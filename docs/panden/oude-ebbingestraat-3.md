# Oude Ebbingestraat, plak 3 (68, 66a, 64, 73, 71, 69a gebakken)

Script `scripts/bake/oude-ebbingestraat-3.mjs` → `public/models/oude-ebbingestraat-3.glb`. Zes knopen, 5100 driehoeken, 102 kB
(gecomprimeerd), geen extra draw calls. Werkwijze: `docs/panden.md`. glb-coplanar: 0,4 m² (< 5 m²).

## Gevel ↔ BAG

| Pand | BAG | Gevel (links → rechts) | Beeld | Besluit |
|---|---|---|---|---|
| 68 (Nedgame) | 0014100010941643 | (-53,1, -204,6) → (-54, -208,5) | Mapillary 318736276312645 (2020-06-09, bewolkt) | gebakken, `oe68-voor` |
| 66a (Olaf Jansen, OSM 66) | 0014100010927594 | (-51,3, -198,6) → (-53,1, -204,6) | idem | gebakken, `oe66a-voor` |
| 64 | 0014100010911457 | (-49,8, -192,9) → (-51,3, -198,2) | idem | gebakken, `oe64-voor` |
| 73 | 0014100010941670 | (-42,8, -217,8) → (-41,1, -212,6) | Mapillary 166561858804819 | gebakken, `oe73-voor` |
| 71 (LUI) | 0014100010913460 | → (-39, -207,1) | Mapillary 318736276312645 | gebakken, `oe71-voor` |
| 69a | 0014100010920497 | → (-37, -201,1) | idem | gebakken, `oe69a-voor` |

Westwand (even) kijkt naar het oosten (links = zuid), oostwand (oneven) naar het westen (links = noord). Aan de westwand kan de toewijzing van
foto-gevel aan BAG-pand **±1 pand** afwijken (poses driften 5–10 m).

## Gemeten kleuren

`scripts/fotokleur.mjs`, bewolkte foto's → hex = fotogemiddelde (**geschat**).

| Pand | Foto | Vak (x,y,b,h) | Modus | wb-vak | Hex | Opmerking |
|---|---|---|---|---|---|---|
| 68 pleister | 318736276312645 | 1520,355,90,25 | bewolkt | 550,850,400,80 (asfalt) | `8a8b85` | |
| 66a pleister | 318736276312645 | 1371,411,100,25 | bewolkt | idem | `abaca7` | |
| 64 baksteen | 318736276312645 | 1268,360,10,55 | bewolkt | idem | `524945` | smal vak |
| 73 pleister | 166561858804819 | 165,280,70,20 | bewolkt | 420,770,400,80 | (`6e7580` verworpen: glas in het vak) | gebruikt `858785` van 69a: geschat |
| 71 baksteen | 318736276312645 | 30,230,30,60 | bewolkt | 550,850,400,80 | `45332f` | |
| 69a pleister | 318736276312645 | 322,400,90,22 | bewolkt | idem | `858785` | |

## Gezien en geschat

- **68**: *gezien*: crème gepleisterd, twee hoge ramen per laag, bordeauxrode fascia, rode deur, grote etalage met TE HUUR (2020). *Geschat*: maten.
- **66a**: *gezien*: wit, drie boogramen per laag, donkere pui met zonnescherm. *Geschat*: maten, aantal ramen per laag (grazend).
- **64**: *gezien*: donkerbruine baksteen met crème kozijnen, drie lagen. *Geschat*: kozijnverdeling, pui.
- **73**: *gezien*: naoorlogs wit blok met glazen balkons, plat dak (BAG zegt 1915: de foto wint). *Geschat*: maten, pui.
- **71**: *gezien*: rood-bruine baksteen, witte ramen, dakopbouw, donkere pui met groene letters (LUI, OSM). *Geschat*: aantal lagen (4) en maten.
- **69a**: *gezien*: wit gepleisterd, witte lijsten, grijze pui. *Geschat*: maten.

## Standpunten

```standpunten
1 mapillary:318736276312645
2 mapillary:166561858804819
```

## Rondes (`.cache/panden/oude-ebbingestraat-3/`, gitignored)

1. Eerste bak, twee vergelijkingsshots (318, 166): rij, hoogtes, rode fascia van 68 en balkons van 73 kloppen globaal. Witte gevels renderen grijzer dan de foto (bewolkt fotogemiddelde, geschat); niet bijgesteld op het oog.

## Bronnen en licenties

- Mapillary (CC BY-SA 4.0): 318736276312645, 166561858804819 (2020-06-09). Alleen referentie, niet in de repo.
- OpenStreetMap (ODbL): namen. BAG: footprints en bouwjaar.

## Spawn-URL's

- westwand 68/66a/64 vanaf het oosten: http://localhost:5173/?campos=-40,1.7,-201&look=-52,6,-201&fov=55&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog
- oostwand 73/71/69a vanaf het westen: http://localhost:5173/?campos=-56,1.7,-208&look=-40,7,-208&fov=55&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog

Straatdek ongewijzigd.
