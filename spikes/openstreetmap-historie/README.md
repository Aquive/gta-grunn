# OpenStreetMap historische-data-spike

**Vraag:** is de wijzigingshistorie praktisch beschikbaar voor historische scenario's?  
**Run:** `npm run spike:osm-historie`.

Een echt gebouw uit de projectcache (`way/47470376`) heeft negen versies van acht bijdragers, van 2010 tot 2026. Zware Overpass-atticqueries gaven herhaaldelijk 500/504; de officiële objecthistorie werkt wel betrouwbaar voor gerichte controles.

**Besluit: alleen gebruiken voor gerichte diffs en historische scenario's.** Niet geschikt als standaard wereldbron en wijzigingen in OSM zijn niet automatisch veranderingen in de echte stad. Bron: [OpenStreetMap API](https://wiki.openstreetmap.org/wiki/API_v0.6), ODbL.
