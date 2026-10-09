# GTA Groningen

Rijd met een auto door de Groningse binnenstad, opgebouwd uit OpenStreetMap-data.

## Draaien

    npm install
    npm run build:city   # haalt OSM-data op en bakt public/city.json (eenmalig)
    npm run dev          # open de getoonde URL

Besturing: WASD of pijltjes, spatie handrem, R respawn.

## Ontwikkelen

    npm test             # Vitest: projectie, classificatie, polygonen, auto, botsing
    npm run screenshots  # Playwright-screenshots in docs/screenshots/
    npm run build        # statische build in dist/ (GitHub Pages-klaar, base './')

`?x=&z=&h=` plaatst de auto (meters t.o.v. Grote Markt, h in radialen).

Spec en plan: `docs/superpowers/`. Kaartdata © OpenStreetMap-bijdragers, ODbL.
