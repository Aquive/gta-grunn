# OpenStreetMap 3D-spike

**Vraag:** zijn OSM-hoogte-, materiaal- en daktags volledig genoeg als gebouwbron?  
**Run:** `npm run spike:osm-3d`.

Van 20.471 gebouw-ways heeft slechts 5,4% minstens één 3D-tag. `building:levels` komt 1.068 keer voor, maar expliciete hoogte slechts 57 keer en dakmateriaal helemaal niet.

**Besluit: alleen als verrijking/fallback gebruiken.** 3DBAG blijft de primaire gebouwgeometrie; OSM-kleuren en materialen mogen winnen wanneer ze aanwezig zijn. Bron: [Simple 3D Buildings](https://wiki.openstreetmap.org/wiki/Simple_3D_Buildings), ODbL.
