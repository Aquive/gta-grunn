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

## Abri-posters

De reclamevitrines in de bushokjes tonen posters uit `public/abri/`.

1. Zet de posters in `public/abri/` als `.webp`, `.jpg` of `.png`, staand in Abri-formaat 118,5 × 175 cm.
   Aanbevolen resolutie: 1024×1512 (of 512×756), het liefst webp of jpg van maximaal ~300 KB, bijvoorbeeld
   `cwebp -q 88 -resize 1024 1512 origineel.png -o naam.webp`. Een afwijkende verhouding wordt gecentreerd bijgesneden.
2. Werk het manifest bij met `npm run abri:index`. Dat schrijft `public/abri/index.json` (`{"posters": [...]}`).
   Staat dezelfde naam er in meerdere formaten, dan kiest het script webp, dan jpg, dan png. Je kunt `index.json` ook
   met de hand aanpassen.

Elk bushokje kiest vast (op naam en positie van de halte) een poster voor de voor- en de achterkant. Zijn er twee of
meer posters, dan verschillen die twee kanten. Alle posters komen samen in één textuuratlas, dus één draw call.
Is de map leeg, dan tonen de vitrines procedurele placeholder-reclames. Laat grote originelen niet in git staan:
zet ze in `.gitignore`.

## Bronnen

| Bron | Gebruikt voor | Licentie |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | wegen, straatnamen, water, groen, pleinen, bomen, winkels/horeca, gevel- en daktags, bewegwijzering (`destination`, `rcn_ref`, `guidepost`) | ODbL |
| [3D BAG](https://3dbag.nl/) (TU Delft) | pandvormen, hoogtes en dakvormen | CC BY 4.0 |
| BAG via [PDOK](https://www.pdok.nl/) (Kadaster) | gebruiksdoel per pand (wonen/winkel/kantoor); BAG-panden Hoogkerk | CC0 |
| [AHN4](https://www.ahn.nl/) via PDOK (WCS dtm_05m/dsm_05m) | kadehoogte boven het water, talud of kademuur, brugdekhoogtes (`npm run fetch:ahn`, cache in `.cache/ahn/`) | CC0 |
| [Bomen gemeente Groningen](https://data.overheid.nl/dataset/2aa46314-58cd-432f-844f-891bd9d38bb2) (WFS maps.groningen.nl) | boompositie, soort, hoogteklasse en monumentale status (`npm run fetch:bomen`, cache in `.cache/bomen/`) | CC BY 4.0 |
| [Openbare verlichting en parkeervakken](https://data.overheid.nl/dataset/groningen-openbare-verlichting-gemeente-groningen), containers, fonteinen, laadpalen, parkeerautomaten, bruggen en parkeervakken gemeente Groningen (WFS maps.groningen.nl) | lantaarnpalen (alleen soort Lichtmast), ondergrondse afvalcontainers, fonteinen, laadpalen en parkeerautomaten op hun echte plek; bruggen: naam, soort (bascule/draai/ophaal/klap) en doorvaarthoogte voor het infokaartje en het brugmodel (`npm run fetch:gemeente-objecten`, cache in `.cache/gemeente-objecten/`); ook de parkeervakken: type (betaald, vergunning, gehandicapten, elektrisch, laden/lossen, taxi) en soort (langs, haaks, visgraat) voor vakmarkering en auto's in de vakken (`npm run fetch:parkeervakken` → `public/parkeervakken.json`, cache in `.cache/parkeervakken/`) | CC BY 4.0 |
| [Wikidata](https://www.wikidata.org/) (SPARQL query.wikidata.org) | herkenbare namen, omschrijving, bouwjaar, architect, Commons-bestandsnaam en Wikipedia-titel van bezienswaardigheden; kaartlabels en infokaartjes (`npm run fetch:wikidata` → `public/wikidata.json`, cache in `.cache/wikidata/`) | CC0 |
| BGT via PDOK (Kadaster) | grondvlakken: verharding, groen, water (in ontwikkeling) | CC0 |
| PDOK Luchtfoto RGB ([Beeldmateriaal Nederland](https://www.beeldmateriaal.nl/)) | gevel- en dakkleuren | CC BY 4.0 |
| [Rijksdienst voor het Cultureel Erfgoed](https://monumentenregister.cultureelerfgoed.nl/) | rijksmonumenten en hun omschrijving | open data (CC0) |
| [Wikimedia Commons](https://commons.wikimedia.org/) | referentiefoto's van landmarks | per foto (CC BY / BY-SA) |
| [Mapillary](https://www.mapillary.com/) | straatbeelden: gevelkleur/-materiaal; optionele fotogevels (lokaal, niet in git) | CC BY-SA 4.0 |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes | CC0 |
| [OpenOV / OVapi](https://openov.nl/) GTFS | lijnnummer + bestemming op de bussen en haltenamen op de abri's (`npm run fetch:gtfs`, cache in `.cache/gtfs/`, resultaat `public/gtfs.json`) | CC0 |
| [Waterschap Noorderzijlvest](https://www.noorderzijlvest.nl/) en [Hunze en Aa's](https://www.hunzeenaas.nl/) | boezem- en streefpeilen (Eemsboezem NAP +0,55 m, Electraboezem −0,93 m) uit de peilbesluiten, voor het waterpeil langs de kades (`src/lib/ahn.js`, `waterLevel.js`) | open publicaties van de waterschappen; gebruik met bronvermelding |
| [RDW Open Data](https://opendata.rdw.nl/) Gekentekende voertuigen | landelijke verdeling van `eerste_kleur` voor personenauto's, als kans voor de lakkleur van rijdende en geparkeerde auto's (`npm run fetch:rdw-kleuren`, aggregatie-query, cache `.cache/rdw/`, resultaat `src/lib/rdwKleurData.js`); geen individuele voertuigen | CC0 |
| [NDW verkeersbordendatabase](https://opendata.ndw.nu/) | plaats, soort (RVV-code), kijkrichting en onderborden van verkeersborden (`npm run fetch:verkeersborden`, cache in `.cache/verkeersborden/`); de bordafbeeldingen zijn zelf getekend, de foto's uit de bron worden niet gebruikt | geen expliciete licentie; gebruik met bronvermelding (NDW) akkoord |
| [NDW verkeersintensiteit](https://opendata.ndw.nu/) | intensiteit (voertuigen/uur) en snelheid per meetlus (`measurement.xml.gz` + `trafficspeed.xml.gz`), alleen om de autodrukte per hoofdweg te ijken (`npm run fetch:ndw-intensiteit`, cache `.cache/ndw-intensiteit/`, afgeleid bestand `public/ndw-intensiteit.json`); geen individuele auto's | geen expliciete licentie; gebruik met bronvermelding (NDW) |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | speler, voetgangers, fietsers en animaties | CC0 |
| [Google Fonts](https://github.com/google/fonts) (GitHub `google/fonts`, map `ofl/`): Anton (Vernon Adams), Archivo (Omnibus-Type), Playfair Display (Claus Eggers Sørensen), Space Grotesk (Florian Karsten), Public Sans (USWDS), Caveat Brush (Impallari Type), Courier Prime (Alan Dague-Greene) | typografie van de fictieve reclameposters; alleen als bitmap in `public/ads/*.webp` (`npm run build:ads` downloadt ze naar `.cache/fonts/`, niet in git) | SIL OFL 1.1 |
| Eigen ontwerp (`scripts/build-ads.mjs`, `scripts/ads/`) | alle reclameposters, merken en partijen (fictief) in `public/ads/` en `public/campaigns.json` | CC0 |

De bronnenlijst staat ook in het spel (Esc-menu).

## Licentie

© 2026 Akif Gumussu. De code en eigen assets van GTA Grunn vallen onder
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.nl): je mag het
delen en aanpassen, mits je de oorspronkelijke maker vermeldt (Akif Gumussu, "GTA Grunn",
met een link naar deze repo) en het niet commercieel gebruikt. Data en assets van derden
houden hun eigen licentie (zie *Bronnen* hierboven). Volledige tekst: [LICENSE](LICENSE).
