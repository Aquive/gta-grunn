# OpenOV / OVapi-spike

**Vraag:** is Nederlandse OV-data bereikbaar en bruikbaar voor Groningse haltes en lijnen?  
**Run:** `npm run spike:openov`.

De landelijke GTFS-feed reageerde met HTTP 200 en is circa 259 MB. De bron is dus bruikbaar, maar moet offline worden gedownload en vóór opname op Groningen worden gefilterd.

**Besluit: gebruiken voor haltes, lijnen en dienstregeling; OSM als lichte fallback.** Realtime voertuigposities zijn een aparte, complexere stap. Bron: [openOV](https://openov.nl/) / OVapi, beschikbare feed volgens de bron onder CC0.
