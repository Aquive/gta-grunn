# Hoogstraatje, plak 1 (alleen Gelkingestraat 21 en Gelkingestraat 15-17)

Script `scripts/bake/hoogstraatje-1.mjs` → `public/models/hoogstraatje-1.glb`: knopen `gk21-noord`, `gk21-oost`, `gk15-oost`;
8433 driehoeken, 122 kB, zelfde drie materiaalgroepen (geen extra draw calls; neon 4171 door de letters).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010937328 | Gelkingestraat 21, 21a (De Betere Tijden, rijksmonument 18457) | **gebakken**: noordgevel (10 m, aan het Hoogstraatje) en oostgevel (7,9 m, drie traveeën) |
| 0014100010955995 | Hoogstraatje 12-14, Gelkingestraat 15-17 (1974) | **gebakken**: oostwand 37 m aan de Gelkingestraat; zuidgevel aan het Hoogstraatje niet (geen foto) |
| 0014100010934653 | Herestraat 38, Hoogstraat 2 (Jamin) | niet gebakken: geen bruikbare foto (Mapillary-zichtlijnen allemaal geblokkeerd, Commons niets) |
| 0014100010947930 | Hoogstraatje 3, 5-aa, Herestraat 40 | niet gebakken: idem |

De BAG-indeling: de oostwand van 955995 is één stapsgewijze BAG-lijn (stukjes van cm's) voor meerdere gevels; hier als één lijn (`gevel()`).

## Opschriften

- **Café Sisling** (OSM Gelkingestraat 17, 2022): op de foto (Mapillary 610769390318431, 2020-06) stond hier nog **New Orleans Jazz Café** (donker bordeaux fries, gouden schreefletters). OSM is nieuwer: Sisling, bordvorm van de foto, letter geschat.
- **De Betere Tijden** (OSM 2023): gouden letters op het fries, **geschat** (foto 2020 toont geen bord). **Brand**-bierschild (groen) zoals op de foto.

## Gezien vs geschat

Gezien: kleuren (donkere baksteen, wit stuc, crème balkons, blauwe kozijnen), pilasters met ornament, drie traveeën, kroonlijst, glazen plint. Geschat: alle maten (± 0,3 m, schuine foto's), dakvorm, kozijnverdeling, indeling van de erkers/balkons per vak van 4,6 m (patroon naar de foto's, niet per vak gemeten).

## Straatdek

Geen foto van het Hoogstraatje zelf (geen Mapillary binnen 14 m van de steeg), dus geen eigen profiel; de Gelkingestraat heeft al `klinkerOker` (docs/straatdek.md).

## Bronnen

Mapillary (CC BY-SA 4.0, 2020): 2903905329824956, 809108179732780, 300326308228134, 1679474159107733, 610769390318431, 478187310158238. Alleen in `.cache`.

## Rondes

Drie vergelijkingsrondes (`.cache/panden/hoogstraatje-1/ronde1…3`): r1 eerste bak (baksteen te paars, winkelruiten verborgen achter de baksteenplaat, café te lang en dichtgeplakt); r2 bakstenen roder, ruiten vrijgemaakt, café 8,5 m; r3 glaskleur lichter. Resterend verschil: vensterverdeling en ornament vereenvoudigd, erkerpatroon geschat, terras/parasols en fietsen ontbreken.

```standpunten
1 mapillary:2903905329824956
2 mapillary:1679474159107733
3 mapillary:610769390318431
```
