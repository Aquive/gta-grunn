# Databron-spikes

In deze map onderzoeken we per bron welke gegevens concreet bruikbaar zijn voor GTA Grunn. Elke bron krijgt een eigen map met minimaal:

- `README.md`: onderzoeksvraag, licentie, bevindingen, risico's en advies;
- `spike.mjs`: een klein reproduceerbaar experiment dat echte brondata ophaalt en meet.

Gegenereerde data, tokens en grote downloads gaan niet in Git. Een spike is pas afgerond als de uitkomst tot een expliciet **gebruiken**, **alleen als referentie gebruiken** of **niet gebruiken** leidt.

## Volgorde op herkenbaarheidswaarde

De volgorde is bewust niet gelijk aan het aantal sterren uit de inventaris. Voor herkenbaarheid tellen eerst straatniveau en unieke Groningse kenmerken; daarna geometrische juistheid en algemene wereldvulling.

| Prioriteit | Bron | Herkenbaarheidsbijdrage | Status |
|---:|---|---|---|
| 1 | Mapillary | actuele gevels, puien, kleuren en straatobjecten | **spike gereed** |
| 2 | Wikimedia Commons | herkenbare landmarks en historische details | **spike gereed** |
| 3 | 3DBAG | gebouwmassa, hoogte en dakvorm | **spike gereed** |
| 4 | Rijksmonumentenregister | namen, bouwstijl en monumentdetails | **spike gereed** |
| 5 | PDOK Luchtfoto | dak-, straat- en terreinkleuren | **spike gereed** |
| 6 | BGT | stoepen, pleinen, water en terreingrenzen | **spike gereed** |
| 7 | OpenStreetMap | winkels, horeca, straatnamen en verkeersregels | **spike gereed** |
| 8 | Gemeente Groningen Open Data | lokale objecten en beleidsdata | **spike gereed** |
| 9 | AHN | reliëf, brugaanlopen en kades | **spike gereed** |
| 10 | PDOK 3D Basisvoorziening | samenhangend 3D-terrein | **spike gereed** |
| 11 | BAG | functie, adres en bouwjaar | **spike gereed** |
| 12 | Wikidata | namen en relaties van bijzondere plekken | **spike gereed** |
| 13 | BGT IMGeo | aanvullende fysieke objecttypen | **spike gereed** |
| 14 | OpenStreetMap Overpass | gerichte selectie uit OSM | **spike gereed** |
| 15 | OpenStreetMap 3D | aanvullende gevel- en daktags | **spike gereed** |
| 16 | NDW Open Data | verkeersintensiteit en dynamiek | **spike gereed** |
| 17 | OpenOV / OV-data | herkenbare lijnen, haltes en beweging | **spike gereed** |
| 18 | OpenAerialMap | aanvullende luchtbeelden waar PDOK tekortschiet | **spike gereed** |
| 19 | OpenStreetMap historische data | veranderingen door de tijd | **spike gereed** |
| 20 | OpenChargeMap | laadpalen als klein straatdetail | **spike gereed** |

Deze rangschikking is een werkhypothese. Na elke spike kan de volgorde veranderen op basis van dekking, actualiteit, licentie en technische kosten.

## Besluit na de spikes

- **Direct gebruiken:** 3DBAG, BGT, OpenStreetMap, Gemeente Groningen-bomen, AHN, BAG, Rijksmonumentenregister, PDOK Luchtfoto, Overpass en OpenOV.
- **Als verrijking of referentie:** Mapillary, Wikimedia Commons, Wikidata, BGT IMGeo en NDW.
- **Alleen als fallback of voor speciale scenario's:** PDOK 3D Basisvoorziening, OpenStreetMap 3D, OpenAerialMap en historische OSM-data.
- **Voorlopig niet inplannen:** OpenChargeMap; de kleine zichtbare meerwaarde weegt niet op tegen een aparte API-key en bronintegratie.

Voer alle experimenten uit met `npm run spikes:all`. De machineleesbare resultaten komen in `.cache/spikes/`; tijdelijke netwerkstoringen bij één bron verhinderen niet dat de overige spikes draaien.
