# Rapport stat23 (stationsstraat-2 + stationsstraat-3)

Branch `wt/stat23`. Geen van de 10 BAG-id's was eerder gebakken (gecontroleerd). Docs: `docs/panden/stationsstraat-2.md`, `-3.md` (BAG↔gevel, hexen met foto/vak/modus, standpunten, spawn).

## stationsstraat-2 (10, 8, 7, 6, 5)
5 knopen, 7,3k driehoeken, 120 kB, +0 draw calls, glb-coplanar 2,1 m². 3 shots + 1 controleshot. Gemeten (`--zon`): 6 baksteen #3b3431 (Commons frontaal), speklaag #978a7f, 10 #3a3433, 5 #9e9185, 7 geel #fae89e. Geschat: 8 wit stuc (schaduw zonder wit anker), 7 baksteen, kozijnen.
Spawn: `?campos=-257.481,1.745,582.962&look=-255.555,1.695,573.15&fov=82`, `?campos=-261.6,7.8,569.2&look=-248.35,7.8,572.2&fov=60` (6 frontaal).

## stationsstraat-3 (GZ 138 voor+zij, 2, 4, 1, GZ 140)
6 knopen, 6,1k driehoeken, 120 kB, glb-coplanar 4,2 m². Gemeten: Star/2 baksteen #988276 (`--schaduw --wit` op witte band), 4 baksteen #776664, 1 #a0977e, 140 #a99781; 4 geel overbelicht → geschat #c7a063.
Spawn: `?campos=-260.2,5.4,560.4&look=-247,5.4,562.8&fov=55` (4 frontaal), `?campos=-253.3,1.7,558.2&look=-250,1.7,548&fov=82` (Star-hoek), plus `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## Open punten
- Mansardedak van nr. 6 (en 7): de BAG-schil wordt op de hoogste profielpunt gedrukt en steekt als bruin baksteenblok boven de kroonlijst uit (zichtbaar van boven/dichtbij). Niet opgelost (src/ niet aangeraakt); mogelijk generiek voor alle roofBack-mansardes.
- Star/2-baksteen oogt in het spel lichter/mauve en met zwakker wit dan de foto (schaduwmeting met anker, niet bijgesteld). Nr. 4 geel geschat.
- Mapillary-poses wijken meters af; frontale standpunten met eigen campos. Nr. 8, 5, 1, 140, 2, 138: assen/ramen deels geschat (schuin gezien). Nr. 3 (tussen 1 en 5) en GZ 140 Zuiderdiepgevel niet gebakken. Winkelnaam op 140 (De Witte Wolf, OSM) niet op foto gezien.
- Mapillary 2025-beelden (8 stuks) gedownload naar `.cache` (gitignored).
