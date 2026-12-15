# OpenStreetMap-spike

**Vraag:** bevat de projectcache genoeg netwerk- en objectdata voor gameplay?  
**Run:** `npm run spike:osm`.

Twintig tegels leveren 200.665 nodes, 28.479 ways, 658 relaties, 4.382 wegen en 3.094 POI's. Slechts 9,2% van alle ways heeft een naam, maar dat is geen probleem voor routelogica.

**Besluit: gebruiken voor routeconnectiviteit, verkeersregels, straatnamen en POI's.** BGT blijft verantwoordelijk voor de zichtbare grondvlakken. Bron: [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL.
