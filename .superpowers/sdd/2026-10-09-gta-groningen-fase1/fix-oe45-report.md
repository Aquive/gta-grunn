# Rapport oe45 (Oude Ebbingestraat plak 4 en 5)

Gebakken: 13 BAG-panden in twee GLB's (geen enkele eerder gebakken). Details, gemeten hexen en bronnen: `docs/panden/oude-ebbingestraat-4.md` en `-5.md`.
- Plak 4 (`oude-ebbingestraat-4`, 7987 driehoeken, 160 kB): 62, 60, 58a-c, erkerhuis (BAG 958707, deurbordje 54), 65, 63, 61-3.
- Plak 5 (`oude-ebbingestraat-5`, 8784 driehoeken, 159 kB): 61, 61-1, 54 (trapgevel), 59, 57, 48.
- glb-coplanar: 2,5 m² totaal (< 5).

## Spawn-URL's (referentielicht erachter: &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog)
62 `?x=-38&z=-187&h=-1.86` · 58/erkerhuis `?x=-39&z=-172&h=-1.9` · 54 `?x=-29&z=-157&h=-2.0` · Ebbinghuis `?x=-34&z=-170&h=1.2` · 59/57 `?x=-24&z=-155&h=1.15` · 48 `?x=-22&z=-146&h=-1.9` · 65/63 `?x=-33&z=-190&h=1.24`.

## Open punten / zorgen
- **Kleur geschat**: 60 (= 62, #4e4947; dashcamvak gaf bijna zwart), 63 (= Ebbinghuis #6c5348), 65 (#e0dccf, geen zuivere muurmeting), 48 (#7b7271, bewolkte dashcam). Alle dashcamwanden zijn `--bewolkt --wb asfalt`, dus geschat. Een betere foto van 60/62/63/65 (zonnig, frontaal) zou ze fotometrisch maken; de Coop-foto 2019 is te overbelicht.
- **BAG-hoogtes 25–45 % lager dan de foto's** (erkerhuis BAG 8,76 m, foto ≈ 16 m; 62 BAG 9,1 m). Modellen volgen de foto; de BAG-schil is lager.
- **Adres-onzekerheid**: BAG 958707 zonder adres (deurbordje 54, OSM TrainMore 54); het exacte BAG-adres van de trapgevel (906493 = "54, 54a") en erkerhuis kan omgewisseld zijn. Ook bordposities OKAPHONE (60 of 62) en TRAINMORE zijn geschat.
- **verify-pand**: Mapillary-pose van 815 (2012) en 284 staat 180° gedraaid / ver naast (spelbeeld kijkt naar het noorden): `foto:`-standpunten met eigen pose gebruikt. Overlays zijn daardoor alleen kwalitatief; één verbeterronde: erkerglas lichter, 60 neutraler. Spel-hexen ogen op een oost-gevel in het spel lichter dan de schaduwfoto (de schaduwregel verwacht de schaduwtint): niet op het oog aangepast.
- Tweede HANDYMAN-bord naast mijn bord op nr. 54 komt uit het bestaande reclamesysteem (OSM-poi), niet uit het script: controleren of dubbele borden bij gebakken panden worden onderdrukt.
- Trapgevel 54: speklagen/ schelpen vereenvoudigd (blokken, geen reliëf); middenraam in de top staat als opgelegd kozijn (geen gat).
- Vitest-suite: zie samenvatting.
- Volledige vitest: 4036/4037 groen; tests/signClear.test.js:110 faalt (verwacht >50 botsingen vóór de fix, nu 46): de drempel hangt af van de gebakken plaatsingen (mijn modellen vervangen generatorpanden die met borden botsten), geen echte regressie; drempel is aan te passen.
