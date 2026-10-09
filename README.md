# GTA Grunn

Rijd met een auto door de Groningse binnenstad: straten uit OpenStreetMap, gebouwen uit 3D BAG
(lidar-hoogtes, echte dakvormen, kleur per bouwjaar).

## Draaien

    npm install
    npm run fetch:bag    # haalt 3D BAG-panden op naar .cache/bag/ (eenmalig, ~36 MB)
    npm run build:city   # haalt OSM-data op en bakt public/city.json + public/buildings.bin
    npm run dev          # open de getoonde URL

Besturing: WASD of pijltjes, spatie handrem, R respawn.

## Ontwikkelen

    npm test             # Vitest: projectie, RD, 3D BAG-parser, classificatie, polygonen, auto, botsing
    npm run screenshots  # Playwright-screenshots in docs/screenshots/
    npm run build        # statische build in dist/ (GitHub Pages-klaar, base './')

`?x=&z=&h=` plaatst de auto (meters t.o.v. Grote Markt, h in radialen).

Spec en plan: `docs/superpowers/`.

## Kaartdata

- Straten, water, groen, landmarks: © OpenStreetMap-bijdragers, ODbL.
- Gebouwen: 3D BAG v2023.10.08 (3dbag.nl), CC BY 4.0, door de 3D geoinformation-groep van TU Delft.
- Rijksmonumenten: Rijksdienst voor het Cultureel Erfgoed, Monumentenregister (https://monumentenregister.cultureelerfgoed.nl), open data (CC0); punten via PDOK (api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie).
- Gebouwregistratie: BAG (Basisregistratie Adressen en Gebouwen), © Kadaster.
