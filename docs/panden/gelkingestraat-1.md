# Gelkingestraat, plak 1 (Grote Markt 39 zijgevel, Gelkingestraat 1, 10 en de oostwand ertussen)

Script `scripts/bake/gelkingestraat-1.mjs` → `public/models/gelkingestraat-1.glb`: zeven gevelknopen (`gk39-voor`,
`gk933-voor`, `gk751-voor`, `gk750-voor`, `gk10-voor`, `gkA-voor`, `gkB-voor`), ~8 500 driehoeken, ~160 kB, dezelfde drie
materiaalgroepen als de pilot (geen extra draw calls). Straatdek: zie onderaan en `docs/straatdek.md`.

## BAG ↔ gevel (gecontroleerd met de Mapillary-poses)

De BAG-footprints zijn op de foto's geprojecteerd (`cameraFor` + `projectToPixel`). De indeling van de BAG wijkt hier af
van wat je ziet: **één gepilasterde gevel loopt over twee BAG-panden** (933649 en de eerste 6,5 m van 941751).

| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `gk39-voor` | 0014100010955989 | Grote Markt 39 (zijgevel, rijksmonument 18472) | 6,7 m, lichtgrijs pleister, 3 assen hoge schuifvensters, zwarte fries, twee puien met witte kozijnen en rode penanten | **gezien** (Mapillary 490975978857682, 371671917614019); maten geschat |
| `gk933-voor` | 0014100010933649 | zonder adres | 12,6 m, begane grond met crème pilasters en witgeschilderde beplating (affiches), erboven twee verdiepingen donkere penanten met hoge witte panelen | gezien (244445970730153, 324125339221500); maten geschat |
| `gk751-voor` | 0014100010941751 | zonder adres | 9,5 m: eerste 6,5 m dezelfde pilastergevel (met witte dubbele deur), laatste 3 m een zwart stalen frame met roestbruine deur | gezien (324125339221500, 244445970730153); geschat |
| `gk750-voor` | 0014100010941750 | zonder adres | 3,6 m crème gevel, roestbruin rolluik, twee verdiepingen witte schuiframen | gezien (324125339221500, 758536221480013), geschat |
| `gk10-voor` | 0014100010916220 | Gelkingestraat 10 (gemeentelijk monument; OSM: The End Karaoke) | 5 m: lichte bovengevel, blauwgrijze fries, donkere pui met rood verlicht raam, grijs betegelde pijler | gezien (198129012134914, 1472308903107615); geschat |
| `gkA-voor` | 0014100010916219 | Gelkingestraat 1 (Kokomo; OSM: Palace) | 22,9 m: granieten penanten met groentint glas, zwarte luifel (1,7 m) met stalen balustrade, donkere wand | **gezien** (490975978857682, 758536221480013, 244445970730153); maten geschat |
| `gkB-voor` | 0014100010916219 | idem, noordelijk deel | 5 m, 1,3 m voor de rest: ingang met trap onder een leistenen volume met groot KOKOMO-neon | gezien (490975978857682) |

Niet gemodelleerd: de achterbouw, het deel van Gelkingestraat 1 achter de luifel (binnenkant) en Grote Markt 39 aan de
Grote Markt (apart pand). Alle zes BAG-panden uit de plak hadden bruikbare foto's (alleen schuin en tegen het licht:
bussen en fietsers in beeld).

## Opschriften (echte namen, besluit 2026-12-19)

- **KOKOMO** (lila neon, ronde letters: groot op het leistenen volume en kleiner op de hoofdwand). Foto's 2020-06; OSM
  noemt nog *Palace* (BAG-bron 2014), dat is ouder dan de foto's: de foto wint. Letter geschat (`varela`).
- **OCC items** (grijs-witte letters op het donkere deurpaneel, 2020-06-08, Mapillary 758536221480013).
- **The End Karaoke** (OSM 2021, foto 2020: rood verlicht raam met rond badge, wit/geel): vorm geschat, geen logo.
- Grote Markt 39 en de pilastergevel: leegstaand met affiches; geen naam te lezen, dus geen opschrift.

## Bronnen

Beelden alleen in `.cache` (gitignored), nooit in het spel. Mapillary (CC BY-SA 4.0), alle 2020-06 (+ één 2020-07):
490975978857682, 371671917614019, 244445970730153, 324125339221500, 758536221480013, 942187569963526,
1472308903107615, 198129012134914, 287170499783033. Geen Street View, geen Commons-foto's in de cache.

## Standpunten en rondes

Vijf vergelijkingsrondes (zie het rapport voor wat er per ronde veranderde); pose-correctie waar de Mapillary-pose
meters afwijkt (standpunt 5: `dz=6`). Eerste vergelijking: `.cache/panden/gelkingestraat-1/ronde1/vergelijk-1.png`.

```standpunten
1 mapillary:244445970730153
2 mapillary:324125339221500
3 mapillary:490975978857682
4 mapillary:758536221480013
5 mapillary:1472308903107615 dz=6
6 mapillary:198129012134914
```
