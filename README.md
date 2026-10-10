# GTA Grunn

Browser-GTA in Groningen (three.js): rijd, loop en stap in auto's in de binnenstad, met een corridor via het
Hoendiep naar Hoogkerk. Straten, panden en monumenten komen uit open data.

## Draaien

    npm install
    npm run dev          # http://localhost:5173

De gebakken kaart (`public/city*.json`, `public/buildings.bin`) staat in git. Opnieuw bakken: zie de `fetch:*`-scripts
in `package.json` en daarna `npm run build:city`.

Besturing: WASD/pijltjes, Shift rennen, E in-/uitstappen (ook andere auto's), K grote kaart, R respawn,
` of F3 fps-teller, muis slepen = camera.

Handige URL-parameters: `?x=&z=&h=` startpositie (m t.o.v. Grote Markt; station: `?x=-196.5&z=870&h=3.14`,
Hoogkerk: `?x=-4386.5&z=112.4`), `?time=night`, `?weather=rain`, `?horse=1`, `?photos=1`, `?stats=1`.

## Ontwikkelen

    npm test             # Vitest
    npm run screenshots  # Playwright, naar docs/screenshots/
    npm run build        # statische build in dist/

Spec, plan en voortgang: `docs/superpowers/`.

## Bronnen

| Bron | Gebruikt voor | Licentie |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | wegen, straatnamen, water, groen, pleinen, bomen, winkels/horeca, gevel- en daktags | ODbL |
| [3D BAG](https://3dbag.nl/) (TU Delft) | pandvormen, hoogtes en dakvormen | CC BY 4.0 |
| BAG via [PDOK](https://www.pdok.nl/) (Kadaster) | gebruiksdoel per pand (wonen/winkel/kantoor); BAG-panden Hoogkerk | CC0 |
| [AHN4](https://www.ahn.nl/) via PDOK (WCS dtm_05m/dsm_05m) | kadehoogte boven het water, talud of kademuur, brugdekhoogtes (`npm run fetch:ahn`, cache in `.cache/ahn/`) | CC0 |
| BGT via PDOK (Kadaster) | grondvlakken: verharding, groen, water (in ontwikkeling) | CC0 |
| PDOK Luchtfoto RGB ([Beeldmateriaal Nederland](https://www.beeldmateriaal.nl/)) | gevel- en dakkleuren | CC BY 4.0 |
| [Rijksdienst voor het Cultureel Erfgoed](https://monumentenregister.cultureelerfgoed.nl/) | rijksmonumenten en hun omschrijving | open data (CC0) |
| [Wikimedia Commons](https://commons.wikimedia.org/) | referentiefoto's van landmarks | per foto (CC BY / BY-SA) |
| [Mapillary](https://www.mapillary.com/) | straatbeelden: gevelkleur/-materiaal; optionele fotogevels (lokaal, niet in git) | CC BY-SA 4.0 |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes | CC0 |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | speler, voetgangers, fietsers en animaties | CC0 |

De bronnenlijst staat ook in het spel (Esc-menu).
