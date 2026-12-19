# Guldenstraat, plak 1

Gebakken volgens `docs/panden.md`: `scripts/bake/guldenstraat-1.mjs` → `public/models/guldenstraat-1.glb` (acht knopen op zeven BAG-panden).

## BAG ↔ gevels (met een overlay van de BAG-footprints op de Mapillary-foto's gecontroleerd)

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `g9-voor` | 0014100010941664 (Guldenstraat 9) | boogpui met Weekday-neon, 1996 | 5,86 m |
| `g7-voor` | 0014100010913452 (zonder huisnummer in BAG; Guldenstraat 7) | boogpui, naam niet bekend | 5,72 m |
| `g5-voor` | 0014100010955911 (Guldenstraat 5) | boogpui, Specsavers (OSM) | 5,86 m |
| `g3-voor` | 0014100010934601 (Guldenstraat 3) | boogpui met Ecco | 5,78 m |
| `g1-voor` | 0014100010906511 (Guldenstraat 1) | hoekeenheid westgevel, Lovisa (OSM; foto 2020: SIX) | 5,86 m |
| `g2-zuidoost` | 0014100010941686 (Guldenstraat 2) | glasgevel op bruine baksteenplint aan het Vismarktplein, Cappuvino | 17,51 m |
| `g2-oost` | idem | kopgevel aan de Guldenstraat | 7,65 m |
| `g8-voor` | 0014100010934629 (Guldenstraat 8, ICI PARIS XL, monument 1450) | zwarte pui, grijze verdiepingen met raamstroken | 10,11 m |

De BAG-zuidzijde van Guldenstraat 1 is een scheidingsmuur met het buurpand 0014100010906510 (daar zitten de boogpuien met SIX op de foto's); die gevel is hier niet gebakken.

De straatref-spec noemde Guldenstraat 2 een beige pleistergevel met segmentbogen: dat is een buurpand. Op de foto's staat op
Guldenstraat 2 de glasgevel van Cappuvino.

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/mapillary/img/` (gitignored), niet in git of in het spel.

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| Mapillary 303357791413249, 4425167770849870, 1618611625001522, 563960004594504 (CC BY-SA 4.0) | 2020 | noord langs de oostwand, hoek Tussen beide Markten | assen, boogpuien, consoles, trapgevels, kleuren, Ecco/SIX |
| Mapillary 2841945659404197, 330272588521053, 168917568389464, 866422450576094 (CC BY-SA 4.0) | 2020 | zuid/noord | Weekday, penanten, straatdek (stoep, goot) |
| Mapillary 1151788351951463, 1142137069541128, 1409684926074363 (CC BY-SA 4.0) | 2020 | noordwest over het Vismarktplein | Guldenstraat 2: glasgevel, Cappuvino |
| Commons 63308329 (CC BY-SA 4.0, 2017-10-10) | 2017 | frontaal | Guldenstraat 8: pui, ICI PARIS XL, raamstrook |
| BAG/3D BAG, OSM (Specsavers, Lovisa, Ecco, Sissy-Boy, ICI PARIS XL) | okt. 2026 | — | breedtes, hoogtes, namen |

**Gezien:** boogpui met brede penanten, stenen console boven de penant, drie vensterrijen, trapgevel per eenheid (oostwand);
glasgevel en bruine plint van Cappuvino; zwarte pui en grijze raamstroken van ICI PARIS XL; Weekday-neon, Ecco-bord.
**Geschat:** vensterhoogtes per verdieping (hoogtes uit de foto's geschaald op de BAG-breedte), welke eenheden een loggia
hebben, de roeden in de boog, dakdiepte, de naam van Guldenstraat 7, Specsavers-huisstijl (OSM 2026, geen foto),
Lovisa-bord (OSM 2026; foto 2020 toont SIX), alle raamindeling op de verdiepingen van ICI PARIS XL.

## Standpunten

```standpunten
1 mapillary:303357791413249 dz=-6
2 mapillary:4425167770849870 dx=-2 dz=-4
3 mapillary:1151788351951463 dx=-7 dz=-7
4 foto:straatref/commons/63308329.jpg campos=-35,1.7,137.7 look=-46.5,6,143.7 fov=50
5 mapillary:1618611625001522 dz=-6
```
