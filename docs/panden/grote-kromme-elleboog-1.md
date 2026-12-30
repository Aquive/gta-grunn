# Grote Kromme Elleboog, plak 1: OKJ 2 (hoek), GKE 4 (hoekblok), 6, 1, 3a, 8-10

Script `scripts/bake/grote-kromme-elleboog-1.mjs` → `public/models/grote-kromme-elleboog-1.glb`: acht gevelknopen op zes BAG-panden, 9,6k driehoeken (letters ±3,7k), 175 kB. Geen van de zes BAG-id's stond al in `placements.json`/`scripts/bake`.
Noordwand (gevels kijken naar het zuiden, links = west): 3a, 1, OKJ 2. Zuidwand (kijken naar het noorden, links = oost): 4, 6, 8-10. Identificatie met OSM (Warhammer = GKE 1, Soestdijk = 6, Leuk & Lekker = 8-10) en Commons 'Groningen Grote Kromme Elleboog 6.JPG'.
Bronnen (alleen kijkmateriaal): Commons File:Groningen Grote Kromme Elleboog 6.JPG (2010-10-01, CC BY-SA 3.0 nl; categorie Groningen), Mapillary 3881701645283964, 475914453466594, 480336036730712, 271056844773876, 199332772029875 (2020-07-08, iPhone, bewolkt). Geen Street View (sleutel ontbreekt).

```standpunten
1 mapillary:3881701645283964
2 mapillary:199332772029875
3 foto:panden/grote-kromme-elleboog-1/ref/gke6-43.jpg campos=-251.0,1.7,146.5 look=-248.5,5.5,153.3 fov=55
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `okj2-zuid` / `okj2-oost` | 0014100010953832 (OKJ 2; 1915) | crème gestuct, vier lagen, ochre/groene pui, turkoois scherm | 10,83 / 6,22 m | Mapillary 475914453466594 | assen/hoogtes geschat |
| `gke4-voor` / `gke4-oost` | 0014100010944633 (4, 4a, 4b) | donkerbruine baksteen; noord: twee witte erkers; oost: Brandfield-pui met kolommen | 5,38 / 12,17 m | Mapillary 199332772029875 | geschat |
| `gke6-voor` | 0014100010907046 (6, Soestdijk) | gele baksteen, stenen omlijstingen, kajuit, groene pui | 6,02 m | Commons GKE 6 (frontaal, 122 px/m) | gezien: assen, hoogtes; geschat: kleuren, fries |
| `gke1-voor` | 0014100010932606 (1, Warhammer) | lichtgeel stuc, witte kozijnen/pui | 6,36 m | Mapillary 480336036730712 | geschat |
| `gke3a-voor` | 0014100010907048 (3a, The Proof) | donkergrijs stuc, zwart scherm | 4,21 m | Mapillary 271056844773876 | geschat |
| `gke8-voor` | 0014100010928121 (8-10; 2002) | grijze leisteenbekleding, bruine glaspuien, Leuk & Lekker | 10,53 m | Mapillary 271056844773876 | geschat |

Opschriften zoals op de foto's: DINERCAFE SOESTDIJK, WARHAMMER, THE PROOF, BRANDFIELD, Leuk & Lekker.

## Gemeten kleuren (`node scripts/fotokleur.mjs`, alle bewolkte foto's = **geschat**, geen wb-vak: er is geen wit kozijn in hetzelfde licht)
| Pand | Foto | Meetvak | Modus | **hex in script** |
|---|---|---|---|---|
| OKJ 2 | Mapillary 475914453466594 | 1655,95,60,60 | bewolkt | **#baa587** |
| GKE 1 | Mapillary 480336036730712 | 1672,112,45,224 | bewolkt | **#c7af7f** |
| GKE 3a | Mapillary 271056844773876 | 1984,137,46,228 | bewolkt | **#766f66** |
| GKE 4 | Mapillary 199332772029875 | 824,307,50,64 | bewolkt | **#725749** |
| GKE 8-10 leisteen | Mapillary 271056844773876 | 91,273,114,182 (900-weergave) | bewolkt | **#8e958c** |
| GKE 6 baksteen | Commons GKE 6 | 751,984,39,261 | bewolkt, 22 % overbelicht | #e0bf8f ondergrens → **#d2b27c** geschat |
