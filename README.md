# GTA Grunn

Rijd met een auto door de Groningse binnenstad: straten uit OpenStreetMap, gebouwen uit 3D BAG
(lidar-hoogtes, echte dakvormen, kleur per bouwjaar).

## Draaien

    npm install
    npm run fetch:bag    # haalt 3D BAG-panden op naar .cache/bag/ (eenmalig, ~36 MB)
    npm run fetch:aerial # haalt PDOK-luchtfoto-tegels naar .cache/aerial/ (JPEG, voor dakkleuren; build:city faalt zonder tegels, of gebruik --no-aerial)
    npm run fetch:gebruiksdoel  # BAG-verblijfsobjecten (gebruiksdoel) via PDOK naar .cache/bag-vbo/ (optioneel)
    npm run fetch:textures      # CC0-materialen van Poly Haven naar public/textures/ (al gecommit)
    npm run build:city   # haalt OSM-data op en bakt public/city.json + public/buildings.bin
    npm run dev          # open de getoonde URL

Besturing: WASD of pijltjes, spatie handrem, R respawn.

## Ontwikkelen

    npm test             # Vitest: projectie, RD, 3D BAG-parser, classificatie, polygonen, auto, botsing
    npm run screenshots  # Playwright-screenshots in docs/screenshots/
    npm run build        # statische build in dist/ (GitHub Pages-klaar, base './')

`?x=&z=&h=` plaatst de auto (meters t.o.v. Grote Markt, h in radialen). `?weather=rain` (of toets J) zet regen aan; `?lang=gn` of het pauzemenu schakelt naar Gronings.

Spec en plan: `docs/superpowers/`.

## Kaartdata

- Straten, water, groen, landmarks: © OpenStreetMap-bijdragers, ODbL.
- Gebouwen: 3D BAG v2023.10.08 (3dbag.nl), CC BY 4.0, door de 3D geoinformation-groep van TU Delft.
- Dakkleuren: PDOK Luchtfoto RGB (Actueel_ortho25, service.pdok.nl/hwh/luchtfotorgb), CC BY 4.0, © Beeldmateriaal Nederland.
- Rijksmonumenten: Rijksdienst voor het Cultureel Erfgoed, Monumentenregister (https://monumentenregister.cultureelerfgoed.nl), open data (CC0); punten via PDOK (api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie).
- Gebouwregistratie: BAG (Basisregistratie Adressen en Gebouwen), © Kadaster.
- Gebruiksdoel per pand (wonen/winkel/kantoor; horeca uit OSM-poi's): BAG-verblijfsobjecten via de PDOK BAG WFS
  (service.pdok.nl/lv/bag/wfs/v2_0), © Kadaster, CC0.
- Gevel- en dakkleur/-materiaal: OSM-tags `building:colour`, `building:material`, `roof:colour`, `roof:material`
  (ODbL), gekoppeld aan het BAG-pand onder het OSM-zwaartepunt.
- Materiaalfoto's in `public/textures/`: [Poly Haven](https://polyhaven.com), CC0 (geen naamsvermelding vereist;
  we doen het toch). Assets: `brick_wall_02` (rode baksteen), `brick_4` (bruine baksteen), `cobblestone_floor_08`
  (kinderkopjes), `roof_tiles_14` (dakpannen), `plastered_wall_04` (pleister); 1k diffuse, verkleind naar 512².
- Rigged spelerpersonage en animaties: [Kenney Animated Characters Protagonists](https://kenney.nl/assets/animated-characters-protagonists), CC0.
- Voetgangers en fietsers: hetzelfde Kenney-pakket (CC0); naast `criminalMaleA` ook de skins `skaterMaleA` en
  `skaterFemaleA` uit de pakket-zip (https://kenney.nl/assets/animated-characters-protagonists, zonder account te
  downloaden) in `public/models/people/` (met `License.txt`). `npm run bake:people` bakt het model naar
  `people.bin`/`people.json` (vertex-animatietextuur: loop-, idle- en trapcyclus); de kleurvarianten worden in de
  browser uit deze skins afgeleid.
