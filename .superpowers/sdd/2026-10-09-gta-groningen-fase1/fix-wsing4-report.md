# fix-wsing4: Westersingel plak 4

**Gebakken:** Westersingel 19/19a (BAG 0014100010913934) → `public/models/westersingel-4.glb` (1966 driehoeken, 31 kB, +0 draw calls). Script `scripts/bake/westersingel-4.mjs`, doc `docs/panden/westersingel-4.md`, straatref `docs/straatref/westersingel.md`.

**Niet gebakken (geen bruikbare foto):** 18 (935015), 20 (922717), 21 (949226), 23 (929762), 25 (915678): alleen Mapillary onder 52–86° (grazend), poses meters naast; Commons heeft voor deze nummers alleen 19 (frontaal) en portretfoto's bij 20. Geen BAG-id stond al in placements of een bakscript.

**Spawn-URL:** http://localhost:5472/?campos=-635.6,5,266&look=-620.15,8.3,258.75&fov=64&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog (lopend: `?x=-632&z=262&h=1.7`).

**Kleuren (fotokleur --zon, zonnige Commons-foto 2011, geen wb want wit overbelicht):** baksteen #7f6d6d (gemiddelde van vakken 1246,1380,110,110 #7f6c6e / 1240,2665,120,80 #87726e / 1625,1195,75,100 #74696c; vak 1240,2410,125,85 afgevallen, 7 % overbelicht); deur #282d30; plint #637089; boogveld #97664e, wit #e9e6dc, kozijnen #3d4a44, dak #3a3d46 = geschat.

**Vergelijking (1 ronde):** vorm, assen, bandlagen, kroonlijst en dakkapel vallen in de overlay op de foto. De muur oogt in het spel grijzer/paarser dan de foto (de meting geeft steen #896b66 maar gemiddeld #7f6d6d; zie open punten). Hoekpand-check: gekozen footprintzijde (−622,254,2)→(−618,3,263,3) is de westgevel, niet de gedeelde muur met 21.

**Open punten:** (1) baksteen-hex komt paarsgrijs over; herijking `--zon` (agent schaduwijk) kan dit bijstellen; (2) voluten en dakkapel vereenvoudigd, ruitverdeling geschat; (3) Mapillary-poses bij Westersingel liggen meters naast: kalibreren op BAG-hoeken is nodig voor 21/23/25 (zie wk1-aanpak) en dan nog grazend; betere foto (frontaal vanaf de overkant) ontbreekt; (4) BAG-hoogte 11,26 m is lager dan de kroonlijst op de foto (12,5 m): model volgt de foto.
