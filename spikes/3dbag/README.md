# 3DBAG-spike

## Vraag

Is de 3DBAG-cache compleet en stabiel genoeg om de gebouwmassa, hoogte, dakvorm en bouwjaar van GTA Grunn te bepalen?

## Uitvoering

```bash
npm run spike:3dbag
```

De spike leest de echte CityJSONFeature-pagina's uit `.cache/bag/`, controleert LoD 2.2 en meet de vulling van de voor het spel relevante attributen. Ontbreekt de cache, draai dan eerst `npm run fetch:bag`. De machineleesbare uitkomst komt in `.cache/spikes/3dbag.json`.

## Uitkomst op de huidige cache

- 137 pagina's en 6.760 gebouwen onderzocht;
- 100% heeft LoD 2.2-geometrie en een bouwjaar;
- 99,9% heeft een bruikbare hoogte;
- 90,2% heeft een positieve kwaliteitsindicator;
- 74,0% heeft een expliciet aantal bouwlagen;
- meest voorkomende daktype: `slanted` (5.740 gebouwen); mediane hoogte 9,0 meter.

## Advies: gebruiken

Gebruik 3DBAG als primaire bron voor gebouwvolumes, daken, hoogtes en BAG-pand-ID's. Gebruik `b3_bouwlagen` alleen als verrijking, omdat dit veld bij ongeveer een kwart ontbreekt. Fotogevels en gebouwfunctie moeten uit andere bronnen komen. De bestaande `fetch:bag`- en `build:city`-pipeline is hiervoor al de productie-route.

Bron: [3DBAG API](https://api.3dbag.nl/) · licentie volgens het projectregister: CC BY 4.0; controleer versie en attributie bij distributie.
