# OpenStreetMap Overpass-spike

**Vraag:** kan Overpass gericht spelobjecten selecteren zonder een volledige OSM-import opnieuw te verwerken?  
**Run:** `npm run spike:overpass`.

De begrensde query bereikte de ingestelde limiet van 600 objecten; 582 waren benoemd. De resultaten bevatten onder meer 111 restaurants, 40 cafés, 27 bars en veel winkelcategorieën. Een eerdere bredere query gaf 504, dus kleine categoriequeries en caching zijn verplicht.

**Besluit: gebruiken voor gerichte, offline objectimports.** Nooit tijdens gameplay opvragen. Bron: [Overpass API](https://dev.overpass-api.de/overpass-doc/en/), OSM-data onder ODbL.
