# Rijksmonumentenregister-spike

## Vraag

Leveren de RCE-omschrijvingen automatisch bruikbare namen, geveltypen en materiaalhints voor herkenbare historische panden?

## Uitvoering

```bash
npm run spike:rijksmonumenten
```

De spike analyseert `.cache/rce/monumenten.json` met dezelfde conservatieve tekstextractie als de game en schrijft `.cache/spikes/rijksmonumentenregister.json`. Ontbreekt de cache, draai dan eerst `npm run fetch:monumenten`.

## Uitkomst op de huidige cache

- 510 monumenten, allemaal met positie en omschrijving;
- 78,8% heeft een bruikbare naam;
- 29,6% noemt een betrouwbaar herkenbaar geveltype;
- 48,2% levert een materiaalhint;
- meest gevonden: 82 lijstgevels, 30 puntgevels, 13 halsgevels en 12 trapgevels;
- geen beschrijvingen voldeden aan de strikte jaartalanker-regel.

## Advies: gebruiken voor verrijking

Gebruik het register om monumenten te markeren, infobordjes te vullen en procedurele gevelvorm/materialen te sturen. Gebruik ontbrekende geveltypen niet als negatief bewijs: bij ruim 70% moet de gewone bouwjaarheuristiek blijven gelden. De data is niet bedoeld als gebouwgeometrie.

Bron: [Rijksmonumentenregister](https://monumentenregister.cultureelerfgoed.nl/) en [RCE/PDOK cultuurhistorie](https://api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie/ogc/v1) · projectclassificatie: CC0.
