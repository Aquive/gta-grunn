# Wikidata-spike

**Vraag:** levert Wikidata bruikbare metadata voor bijzondere locaties?  
**Run:** `npm run spike:wikidata`.

De begrensde live query vond 100 items binnen één kilometer van het centrum; 99% had een Nederlands label en 84% een afbeelding. De query is bewust klein omdat de publieke SPARQL-dienst zware geografische queries soms met HTTP 502 weigert.

**Besluit: gebruiken voor landmarknamen, relaties en externe referenties.** Niet gebruiken als primaire geometrie- of actualiteitsbron. Bron: [Wikidata Query Service](https://query.wikidata.org/), CC0.
