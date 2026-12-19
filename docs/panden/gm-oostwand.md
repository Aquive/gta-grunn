# Oostwand Grote Markt: Mutua Fides, blok 2020 en Merckt

Gebakken model volgens `docs/panden.md`; script `scripts/bake/gm-oostwand.mjs` → `public/models/gm-oostwand.glb`. Knopen: `mutua-west`, `blok-west1`, `blok-west2`, `merckt-west1`, `merckt-west2`.

BAG: Mutua Fides / Hooghoudt `0014100022188032` (2014, 23 m), blok `0014100022192356` (2020, 24,4 m), Merckt `0014100022191743` (2021, 25,3 m).

```standpunten
1 mapillary:167440175304580 h=1.6
2 mapillary:315263453454192 h=1.6
3 mapillary:861239108071313 h=1.6
```

## Bronnen (lokaal in `.cache/panden/gm-oostwand/ref/`, niet in git)

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 167440175304580 | CC BY-SA 4.0 | 2018-09-04 | oost, vanaf (95, 51) | Mutua Fides: verdiepingen, loggia's, balkon, sokkel, Hooghoudt-letters |
| Mapillary 315263453454192 | CC BY-SA 4.0 | 2020-07-19 | noord, vanaf (121, 67) | kleur en pijlerritme, zwart balkon, witte plint |
| Mapillary 861239108071313 | CC BY-SA 4.0 | 2020-07-19 | noord, vanaf (128, 85) | blok 2020 (bouwhek, deels gezien) |
| Mapillary 303154837942282, 131964862298350 | CC BY-SA 4.0 | 2020-05 / 2018-09 | noordkant | witte plint met ornament, zwart afdak |

## Gezien vs geschat

**Gezien (Mutua Fides):** bakstenen gevel in grijsbruin met donkere pijlers, zwart balkon met leuning over de breedte, diepe loggia's links op verdieping 2–3, hoge ramen en rechts witomlijste ramen, witte band onder de terugliggende bovenlaag met glazen balustrade, witte plint met "MVTVA FIDES"-wand rechts, groene dakletters HOOGHOUDT met kroon/schild.

**Geschat:** aantal vakken en hun breedte (foto's zijn schuin), alle hoogtes per laag (BAG 23 m; verdiepingen 3,5–4,2 m), loggia-diepte, het logo, kleuren onder bewolking/zon. **Blok 2020:** alleen bouwhek-foto's; de gevel is een zusterontwerp van Mutua (pijlers, lichte dorpels, één balkon). **Merckt:** geen foto's van de marktgevel; warm bruine baksteen met lichte dakrand is een schatting (gebaseerd op het spelbeeld/BAG-hoogte).

## Kosten

24,5k driehoeken in totaal voor vijf gevels (≈ 4,9k per gevel), 1,7 MB GLB; geen extra draw calls (dezelfde 3 materiaalgroepen). Rondes: `.cache/panden/gm-oostwand/ronde1|2|3/`.

**Verschil dat blijft:** zijkanten (noord/zuid) van de blokken zijn nog generieke BAG-schil; achtergrond (ABN AMRO, bouwhekken, fietsers); parasols en terrassen; flag/bord in het spel.

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): HOOGHOUDT → DISTILLEERDERIJ; FAMILIE-DISTILLEERDERIJ SINDS 1888 → JENEVER · LIKEUR. Blijft: MVTVA FIDES (naam van het gebouw).
