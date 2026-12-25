# Rapport gz89 (gedempte-zuiderdiep-8 + gedempte-zuiderdiep-9)

Branch `wt/gz89` (niet gemerged/gepusht). Geen van de 12 BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd; herestraat-3/4 raken ze niet).

## gedempte-zuiderdiep-8 (docs/panden/gedempte-zuiderdiep-8.md)
Knopen gz11, gz13, gz17 (+ zijgevel Burchtstraat), gz19, gz21, gz23. 5,2k driehoeken, 110 kB, +0 draw calls, glb-coplanar 0,05 m². 3 shots, 1 ronde (alleen coplanar-fix in de topgevel van 23).
Hexen: 13 #741f27 (Commons ProPhoto→sRGB, --zon; zonder omzetting was het grijs #4d2d27), 17 #654637 (geschat, bewolkt + wb op wit beton; zonzijde overbelicht), 19 #c9b598 (bewolkt + wb), 21 #87584f (--zon), 23 #dfa067 (--zon), 11 wit #f0efec (geschat: meting klemt op wit).
Spawn: `?campos=264.544,1.2,400.666&look=256.23,1.569,406.211&fov=54.78` (11, 13, 17), `?campos=216.845,1.2,430.909&look=207.974,1.797,435.486&fov=54.62` (21, 23), `?campos=207.259,3.429,403.349&look=212.452,3.715,411.89&fov=52.5` (17 zij, 19) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## gedempte-zuiderdiep-9 (docs/panden/gedempte-zuiderdiep-9.md)
Knopen gz25a, gz74 (3 gevels), gz31 (2 gevels), gz37, gz39, gz45. 5,7k driehoeken, 122 kB, +0 draw calls, glb-coplanar 1,3 m². 3 shots, 1 ronde.
Hexen: 25a #645f63 (--zon), 74 #9c9ba7 (--zon), 31 #66504c (--schaduw), 37 #7e6a62 (--schaduw), 45 #877570 (bewolkt, geschat) + bandwit #dedad4, 39/41 = 45 (geschat).
Spawn: `?campos=116.582,1.969,480.199&look=106.818,2.06,482.36&fov=53.17` (37, 39/41, 31), `?campos=154.826,2.283,463.832&look=146.035,2.727,468.579&fov=53.17` (31 hoek, 74), `?campos=85.395,1.896,494.916&look=75.694,2.707,497.205&fov=51.99` (39/41, 45) + referentielicht.
Overlap met bestaande bakken: geen. Straatref: sectie in docs/straatref/gedempte-zuiderdiep.md (nieuw bestand: bij merge met andere agents een add/add-conflict, beide secties houden).

## Open punten / zorgen
- Identificatie nr. 11 / 13: de Commons-foto 'Gedempte Zuiderdiep 13' (rode baksteen, 2017) en de Mapillary-beelden 2020 (witte gevel met La Martina-glasopschrift + rood-paarse gevel met gele pui) laten zich niet eenduidig aan BAG 11/13 koppelen; gekozen: 11 = wit, 13 = rode baksteen (Commons). Controleer in het spel op de spawn-URL.
- 45 (en 39/41): hex is het gemiddelde van een baksteenvak inclusief witte voegen van een scherpe foto (#877570); in het spel oogt de gestreepte gevel daardoor lichter/roziger dan de foto's (donkerbruin/wit). Niet op het oog bijgesteld; wil de gebruiker donkerder: steen #5f4943 gemeten (zelfde vak). 39/41 is volledig geschat naar nr. 45 (geen eigen frontale foto).
- 74 (1972-warenhuis): alleen de zuidwestzijde schuin gezien; GZ-voorgevel en Herestraatzijde zijn geëxtrapoleerd (eenvoudige doos met glas, overstek, roosters); de andere gevels (Herestraat 9,9 m deel) niet gebakken.
- 19: Burchtstraat-zijde niet gebakken (BAG-schil blijft staan). 13: Burchtstraat 7a-zijde (donkerblauw, Commons) niet gebakken.
- Zichtbare winkelnamen niet allemaal geplaatst: alleen LEKKEL LEKKEL WOK (23) en H&M HOME (37); H&M-logo (31), Hertog Jan (25a) en MF horeca (17, 2010, verouderd) niet.
- Mapillary-pose van 465524821176965 ligt enkele meters naast de werkelijke positie (overlay verschoven); de standpunten zijn vooral voor volgorde/vorm bruikbaar.
- Hulpscripts (overlay BAG op Mapillary: ov.mjs, zoek.mjs, edges.mjs) staan in /private/tmp/claude-501/s/219603948244/scratchpad/gz89/ (niet in de repo).
- `--schaduw` gebruikt voor 31 (#66504c) en 37 (#7e6a62): foto/vak/wb-vak staan in docs/panden/gedempte-zuiderdiep-9.md voor herrekenen; mogelijk te licht.
- Vitest volledig (--maxWorkers=2): 4033 tests groen.
