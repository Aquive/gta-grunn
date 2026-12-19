# Martinikerkhof, plak 1 (oostwand: nr. 21, 19, 18, 17, 15)

Gebakken volgens `docs/panden.md`: `scripts/bake/martinikerkhof-1.mjs` → `public/models/martinikerkhof-1.glb` (vijf knopen).

```standpunten
1 mapillary:277689334056829
4 mapillary:295251525656712
2 mapillary:816952622556347
3 mapillary:4069542809832098
```

| Knoop | BAG | Gevel |
|---|---|---|
| `mk21-voor` | 0014100010923208 | wit gepleisterd, 2 assen, dakkapel, regenpijp (5,16 m) |
| `mk19-voor` | 0014100010941676 | wit, 3 assen, cartouches boven de ramen, grijze deur (6,02 m) |
| `mk18-voor` | 0014100010913469 | witte begane grond met twee zwarte deuren, baksteen, groene zonneschermen, glazen zolder (5,44 m) |
| `mk17-voor` | 0014100010955922 | bruine baksteen, crème houtwerk, groene zonneschermen, dakkapel (5,63 m) |
| `mk15-voor` | 0014100010920508 | A (5,7 m) rode baksteen met 2 witte dakkapellen; B (8,77 m) hoger met natuurstenen omlijstingen (14,47 m) |

BAG ↔ gevel gecontroleerd met de straatref-contactbladen (labels per beeld). De BAG-indeling klopt; 15/15a/15b = twee gevelstukken A en B.
**Niet gebakken:** Martinikerkhof 10 ('t Feithhuis, 28 m) en Sint Jansstraat 1: Mapillary toont alleen schuine hoeken (1001587523712499, 850064972252524), Sint Jansstraat 1 heeft geen beeld.

## Bronnen
Mapillary 3566959400072825, 277689334056829, 295251525656712, 816952622556347, 472812357136967, 270460654820988, 224210419066248, 312326966938159, 4069542809832098, 503498317445369 (CC BY-SA 4.0, 2018-09-04); alleen lokaal in `.cache`, niet in git. Geen opschriften (woonhuizen).
**Gezien:** kleuren, assen, indeling, kroonlijsten, dakkapellen, zonneschermen. **Geschat:** alle hoogtes (± 0,3 m), diepten, dakvorm/nok, deel B bovenin, aantal assen van B, zolderopbouw 18.

## Rondes
Één vergelijkingsronde (standpunten 1–3, `.cache/panden/martinikerkhof-1/vergelijk-1..3.png`), daarna bakstenen donkerder. Beperking: de SfM-pose valt in het spel in een boom/lantaarn; standpunt 1 (21) toont het pand nauwelijks.
Kosten: 7,0k driehoeken, 116 kB, +0 draw calls. Straatdek: zie `docs/straatdek.md`.
