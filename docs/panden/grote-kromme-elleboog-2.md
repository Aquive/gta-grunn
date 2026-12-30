# Grote Kromme Elleboog, plak 2: GKE 12, 3/5 (voor- en zuidwestgevel), 7, 9, 18 (Dille & Kamille)

Script `scripts/bake/grote-kromme-elleboog-2.mjs` → `public/models/grote-kromme-elleboog-2.glb`: zes gevelknopen op vijf BAG-panden, 4,5k driehoeken (letters ±1,2k), 98 kB. Geen van de vijf BAG-id's stond al in `placements.json`/`scripts/bake`.
Bronnen (alleen kijkmateriaal): Commons File:Groningen, monumentaal pand aan de Grote Kromme Elleboog 7 GM0014102134 (2015-03-22, CC BY-SA 3.0 nl; categorie Groningen; frontaal, zon), Mapillary 271056844773876, 520217915641360, 1199009543857743 (2020-07-08, bewolkt). Geen Street View (sleutel ontbreekt).

```standpunten
1 mapillary:271056844773876
2 mapillary:520217915641360
3 foto:panden/grote-kromme-elleboog-2/ref/gke7-43.jpg campos=-270.5,1.7,155.0 look=-275.6,4.5,144.3 fov=50
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `gke12-voor` | 0014100010928119 (12; 1915) | donkerbruine baksteen, houten erker met gele lijsten, BONBONS, gele kantelen | 4,21 m | Mapillary 271056844773876 | geschat |
| `gke35-voor` / `gke35-zw` | 0014100010921033 (3, 5, 5a; 1904) | rode baksteen met ochre banden, boogramen, ochre houten pui | 5,83 / 4,41 m | Commons GKE 7 (rechterbuur, zon), Mapillary 520217915641360 | kleur gemeten (zon); indeling geschat |
| `gke7-voor` | 0014100010921035 (7; monument, 1650) | crèmegrijs stuc, groene deuren, 3 traveeën, pannendak met dakkapel | 5,03 m | Commons GKE 7 (frontaal; horizontaal 86 px/m, verticaal geschaald op eave/nok) | gezien |
| `gke9-voor` | 0014100010928124 (9; 1880) | lage rode baksteen, pannendak met dakkapel | 4,47 m | Commons GKE 7 (linkerbuur, rand) | geschat |
| `gke18-voor` | 0014100010913995 (18, 18a; Dille & Kamille) | rode baksteen, boogramen, mansarde, twee gestreepte schermen | 12,71 m | Mapillary 520217915641360 | geschat |

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | **hex in script** |
|---|---|---|---|---|
| GKE 7 pleister | Commons GKE 7 (zon) | 303,430,20,150 (900-weergave) | `--zon`, geen wb | **#c2c1b6** |
| GKE 3/5 baksteen | idem (rechterbuur) | 628,200,40,200 | `--zon` | **#6e514a** |
| GKE 9 baksteen | idem (linkerbuur) | 5,560,25,150 | `--zon` | **#64534c** |
| GKE 18 baksteen | Mapillary 520217915641360 (bewolkt) | 497,214,14,56 | bewolkt | **#9a6956** (geschat) |
| GKE 12 baksteen | Mapillary 271056844773876 (bewolkt) | 528,387,41,114 | bewolkt | **#7f6d5b** (geschat) |
Opschriften: BONBONS (foto 2020; OSM 2025 noemt Bonbonatelier Luca), DILLE & KAMILLE. Ochre/groen/dak: geschat.
