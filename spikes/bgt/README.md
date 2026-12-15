# BGT-spike

## Vraag

Kan BGT de zichtbare grond precies genoeg vullen voor wegen, stoepen, pleinen, groen, water, kades en kunstwerken?

## Uitvoering

```bash
npm run spike:bgt
```

De spike neemt standaard maximaal vier gecachete pagina's per BGT-collectie, gebruikt exact dezelfde `classifyBgt`-mapping als de gamebuild en schrijft `.cache/spikes/bgt.json`. Gebruik `node spikes/bgt/spike.mjs --max-pages 20` voor een grotere steekproef. Ontbreekt de cache, draai dan eerst `npm run fetch:bgt`.

## Uitkomst op de huidige steekproef

- 36 pagina's en 4.625 objecten uit negen vlakcollecties;
- 100% polygonale geometrie en actuele objecten;
- 99,5% ligt op maaiveld en wordt naar een spelklasse vertaald;
- sterk vertegenwoordigd: erven, halfverharding, trottoirs, klinkerrijbanen, groen en parkeren;
- ook kades, water, oevers, fietspaden en kunstwerken zijn aanwezig.

## Advies: gebruiken voor zichtbare grond

Gebruik BGT voor de fysieke oppervlakken en grenzen, maar niet als navigatiegraaf. OSM blijft de bron voor routeconnectiviteit, verkeersregels en toegangslogica. BGT en OSM moeten dus naast elkaar bestaan, niet elkaar vervangen. De bestaande `fetch:bgt`- en `build:ground`-pipeline is de productie-route.

Bron: [PDOK BGT OGC API](https://api.pdok.nl/lv/bgt/ogc/v1) · productlicentie in het project: CC0.
