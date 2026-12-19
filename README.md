# GTA Grunn

Browser-GTA in Groningen (three.js): rijd, loop en stap in auto's in de binnenstad.
Straten, panden en monumenten komen uit open data.

> **Proof of concept.** Dit project is een experiment: hoe ver kom je met alleen open data (OpenStreetMap,
> 3D BAG, PDOK, gemeente Groningen, Wikidata en meer) bij het nabouwen van een herkenbare stad in de browser?
> Het is geen af spel; verwacht ruwe randen, ontbrekende delen en veranderingen.

## Draaien

    npm install
    npm run dev          # http://localhost:5173

De gebakken kaart (`public/city*.json`, `public/buildings.bin`) staat in git. Opnieuw bakken: zie de `fetch:*`-scripts
in `package.json` en daarna `npm run build:city`.

Besturing: WASD/pijltjes, Shift rennen, E in-/uitstappen (ook andere auto's), K grote kaart, R respawn,
` of F3 fps-teller, muis slepen = camera.

Handige URL-parameters: `?x=&z=&h=` startpositie (m t.o.v. Grote Markt; station: `?x=-196.5&z=870&h=3.14`),
`?time=night`, `?weather=rain`, `?horse=1`, `?photos=1`, `?stats=1`.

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
| BAG via [PDOK](https://www.pdok.nl/) (Kadaster) | gebruiksdoel per pand (wonen/winkel/kantoor) | CC0 |
| [AHN4](https://www.ahn.nl/) via PDOK (WCS dtm_05m/dsm_05m) | kadehoogte boven het water, talud of kademuur, brugdekhoogtes (`npm run fetch:ahn`, cache in `.cache/ahn/`); glooiend maaiveld Noorderplantsoen (`public/plantsoen-terrain.bin`, DTM) | CC0 |
| [Bomen gemeente Groningen](https://data.overheid.nl/dataset/2aa46314-58cd-432f-844f-891bd9d38bb2) (WFS maps.groningen.nl) | boompositie, soort, hoogteklasse en monumentale status (`npm run fetch:bomen`, cache in `.cache/bomen/`) | CC BY 4.0 |
| [Openbare verlichting en parkeervakken](https://data.overheid.nl/dataset/groningen-openbare-verlichting-gemeente-groningen), containers, fonteinen, laadpalen, parkeerautomaten, bruggen en parkeervakken gemeente Groningen (WFS maps.groningen.nl) | lantaarnpalen (alleen soort Lichtmast), ondergrondse afvalcontainers, fonteinen, laadpalen en parkeerautomaten op hun echte plek; bruggen: naam, soort (bascule/draai/ophaal/klap) en doorvaarthoogte voor het infokaartje en het brugmodel (`npm run fetch:gemeente-objecten`, cache in `.cache/gemeente-objecten/`); ook de parkeervakken: type (betaald, vergunning, gehandicapten, elektrisch, laden/lossen, taxi) en soort (langs, haaks, visgraat) voor vakmarkering en auto's in de vakken (`npm run fetch:parkeervakken` → `public/parkeervakken.json`, cache in `.cache/parkeervakken/`) | CC BY 4.0 |
| [Wikidata](https://www.wikidata.org/) (SPARQL query.wikidata.org) | herkenbare namen, omschrijving, bouwjaar, architect, Commons-bestandsnaam en Wikipedia-titel van bezienswaardigheden; kaartlabels en infokaartjes (`npm run fetch:wikidata` → `public/wikidata.json`, cache in `.cache/wikidata/`) | CC0 |
| BGT via PDOK (Kadaster) | grondvlakken: verharding, groen, water (in ontwikkeling) | CC0 |
| PDOK Luchtfoto RGB ([Beeldmateriaal Nederland](https://www.beeldmateriaal.nl/)) | gevel- en dakkleuren | CC BY 4.0 |
| [Gemeente Groningen, gemeentelijke monumenten](https://data.overheid.nl/organisatie/data-groningen-nl) (WFS maps.groningen.nl, laag `Monumenten_gemeente_Groningen`) | gemeentelijke monumenten (codes G en GL): adres/naam en bouwstijl, gekoppeld aan BAG-panden (`spikes/gemeentelijke-monumenten`) | CC BY 4.0 |
| [Rijksdienst voor het Cultureel Erfgoed](https://monumentenregister.cultureelerfgoed.nl/) | rijksmonumenten en hun omschrijving | open data (CC0) |
| [Wikimedia Commons](https://commons.wikimedia.org/) | referentiefoto's van landmarks (o.a. Paviljoen en Muziekkoepel Noorderplantsoen, Hardscarf, CC BY-SA 4.0, alleen vorm/kleur); straatreferentie: gevelfeiten per pand afgeleid uit foto's (bronnen per foto in `docs/straatref/<straat>.md`, geen beeld in het spel) | per foto (CC BY / BY-SA) |
| [Mapillary](https://www.mapillary.com/) | straatbeelden: gevelkleur/-materiaal; straatreferentie-specs (`public/straatref/`, alleen afgeleide feiten); optionele fotogevels (lokaal, niet in git) | CC BY-SA 4.0 |
| [leuven.site](https://github.com/bart6114/leuven.site) | tegels laden in een worker: stadsdata (city.json + tegels, buildings.bin) ophalen en decoderen buiten de hoofdthread (`src/tileWorker.js`, `src/tileLoader.js`, `src/lib/tileCodec.js`, naar `tile.worker.ts`, `codec.ts`, `tiles.ts`); alleen code | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | UI-stijl en Verkennen-paneel: kleuren, letters, glaspanelen, pilknoppen, kopjes, minimap en kaartkleuren (`src/ui/theme.css`, `src/hud.js`, `src/bigmap.js`, naar `web/src/style.css`, `web/src/game/street.css`, `minimap.ts`); Verkennen met een foto per plek (`src/verken.js`, `src/lib/verkenFoto.js`, naar `guide.ts`); de foto's zijn eigen spelshots, gemaakt zoals `cities/leuven/bake/explore.mjs` en `verify-explore.mjs` (`scripts/verken-fotos.mjs` → `public/verken/fotos.webp`); geen beelden, fonts of logo's van leuven.site overgenomen | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | daken & metselwerk: dakreliëf-normalen (`src/lib/roofNormals.js`, `src/lib/roofRelief.js`), metselwerkkorrel en natuursteenverwering (`src/masonry.js`, `src/limestone.js`, `src/lib/metselwerk.js`), `src/lib/drapeOverlay.js`; alleen code, geen texturen/modellen | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | navigatie en delen: routezoeker te voet (`src/lib/walkingRoute.js`, `walkGrid.js`), wandelroutes (`src/lib/routes.js`, `wandelroutes.js`), deel-link (`src/lib/locationLink.js`), terugkeerpunt, kijkinstellingen, galleryCamera, looptips, bewaarde voortgang (`src/navigatie.js`, `src/bewaren.js`); alleen code (MIT), geen modellen, geluiden of teksten overgenomen | MIT, © 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | bus als passagier en perronreizigers: halteomroep, DRIS-balk, uitstapkeuze, reizigers bij de trein (`src/ov.js`, `src/lib/ovRide.js`, `src/lib/railPassengers.js`); geen modellen/geluiden, alles uit code (gong naar busChime in leuven.site audio.ts (WebAudio-code), stem = spraaksynthese van de browser) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | wind en avondlicht: stadswind met wapperende luifels, vlaggetjes, parasols en spandoeken (`src/wind.js`, `src/lib/wind.js`), avondlicht (`src/lib/avondlicht.js`), roeken (`src/roeken.js`, `src/lib/roeken.js`); geen modellen/geluiden, alles uit code | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | opzet 3D-gevelkit (`src/lib/facade3dKit.js`: pane/box/rod/lijsten); spiegelreflectie + lichtstrepen in het water (`src/waterReflection.js`, `src/waterMaterial.js`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | geparkeerde fiets geport uit `cities/leuven/bake/display_bicycle.py` (`src/lib/bikeModels.js`); stadsbus alleen als inspiratie (`src/bus-mesh.js`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | bezorgers: bezorgronde (`src/lib/deliveries.js`, naar `deliveries.ts`), bezorgbusjes en fietskoeriers die bij winkels stoppen (`src/lib/bezorgers.js`); geen modellen of geluiden overgenomen (`van.ts`, `vanPose.ts`, `koerier.ts` en het Blender-bestand niet gebruikt, `friesDelivery.ts` is Leuven-specifiek) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | levende stad: voetgangers die bellen/praten en terugzwaaien, drukte per tijdstip (`src/levend.js`, `src/lib/levend.js`, naar `livingTime.ts`, `waveBack.ts`, `livingActivity.ts`); geen modellen of geluiden overgenomen | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | minigames: friet/snack inpakken en koffie zetten (`src/minigames.js`, `src/lib/minigames.js`, naar `chipOrders.ts` en `espresso.ts`); geen modellen of geluiden overgenomen, alles uit code; plekken uit OSM-horeca (ODbL) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | zelf fietsen: fietsbesturing, af-/opstappen, val, bel en uitwijken (`src/rideBike.js`, `src/lib/{cycling,riderFall,bikeBell,rideMotion,bikeTake}.js`, wiel/frame in `src/lib/bikeModels.js`); geen modellen of geluiden overgenomen (bel = eigen synthese) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | opzet 3D-gevelkit (`src/lib/facade3dKit.js`: pane/box/rod/lijsten); proces gebakken panden (`scripts/bake/`, `public/models/`, `docs/panden.md`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | bewegen en besturing: springen (`src/lib/jump.js`), tokkelbaan (`src/lib/zipMotion.js`, `src/zipline.js`), gamepad-randen (`src/lib/gamepadEdges.js`), bewegingsstick voor touch (`src/lib/moveStick.js`), AZERTY-opschriften (`src/lib/keyboardLayout.js`); geen modellen/geluiden, alles uit code. Plek tokkelbaan: speeltuin Noorderplantsoen (OSM way 175199433, ODbL), de baan zelf is een passende toevoeging, geen bestaand object | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | dieren en carillon: duiven, eendengezinnen, vlinders, carillonfrase, pijporgel (`src/dieren.js`, `src/lib/{pigeons,mallards,butterflyMotion,carillon,organ,organSound}.js`); geen modellen/geluiden, alles uit code | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | opzet 3D-gevelkit (`src/lib/facade3dKit.js`: pane/box/rod/lijsten) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | werkwijze bestrating met reliëf (`src/groundPaving.js`, `src/lib/pavingRelief.js`: hoogte → normaal, holte, glans, parallax; nat; uitdoven op afstand) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | opzet 3D-gevelkit (`src/lib/facade3dKit.js`: pane/box/rod/lijsten); maanefemeride, bewolking, wolkendek en stadslicht van de lucht (`src/lib/lucht.js`, `src/skyLucht.js`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes | CC0 |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes; normal maps baksteen en pleister (`public/textures/*_nor_gl.jpg`) | CC0 |
| [leuven.site](https://github.com/bart6114/leuven.site) (bart6114) | ideeën en shadercode voor de gevelramen (`src/lib/facadeShader.js`: kamer achter het glas, negge/dorpel/latei, verre ramen als glasbanden) | MIT |
| [leuven.site](https://github.com/bart6114/leuven.site) | opzet 3D-gevelkit (`src/lib/facade3dKit.js`: pane/box/rod/lijsten; terrasopzet en luifel met vakwerk: `src/terraceFurniture.js`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [OpenOV / OVapi](https://openov.nl/) GTFS | lijnnummer + bestemming op de bussen en haltenamen op de abri's (`npm run fetch:gtfs`, cache in `.cache/gtfs/`, resultaat `public/gtfs.json`) | CC0 |
| [Waterschap Noorderzijlvest](https://www.noorderzijlvest.nl/) en [Hunze en Aa's](https://www.hunzeenaas.nl/) | boezem- en streefpeilen (Eemsboezem NAP +0,55 m, Electraboezem −0,93 m) uit de peilbesluiten, voor het waterpeil langs de kades (`src/lib/ahn.js`, `waterLevel.js`) | open publicaties van de waterschappen; gebruik met bronvermelding |
| [RDW Open Data](https://opendata.rdw.nl/) Gekentekende voertuigen | landelijke verdeling van `eerste_kleur` voor personenauto's, als kans voor de lakkleur van rijdende en geparkeerde auto's (`npm run fetch:rdw-kleuren`, aggregatie-query, cache `.cache/rdw/`, resultaat `src/lib/rdwKleurData.js`); geen individuele voertuigen | CC0 |
| [NDW verkeersbordendatabase](https://opendata.ndw.nu/) | plaats, soort (RVV-code), kijkrichting en onderborden van verkeersborden (`npm run fetch:verkeersborden`, cache in `.cache/verkeersborden/`); de bordafbeeldingen zijn zelf getekend, de foto's uit de bron worden niet gebruikt | geen expliciete licentie; gebruik met bronvermelding (NDW) akkoord |
| [NDW verkeersintensiteit](https://opendata.ndw.nu/) | intensiteit (voertuigen/uur) en snelheid per meetlus (`measurement.xml.gz` + `trafficspeed.xml.gz`), alleen om de autodrukte per hoofdweg te ijken (`npm run fetch:ndw-intensiteit`, cache `.cache/ndw-intensiteit/`, afgeleid bestand `public/ndw-intensiteit.json`); geen individuele auto's | geen expliciete licentie; gebruik met bronvermelding (NDW) |
| [leuven.site](https://github.com/bart6114/leuven.site) | terrasgeroezemoes (`src/terraceSound.js`, `src/lib/terraceMix.js`) en terraslantaarns (`src/terraceLanterns.js`, `src/lib/terraceLanterns.js`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [freesound.org](https://freesound.org/people/xkeril/sounds/741283/) (xkeril) | `public/audio/Terras.mp3`: terrasstemmen (Crowd walla EXT, bewerkt door leuven.site) | CC0 |
| [leuven.site](https://github.com/bart6114/leuven.site) (`src/client/post.ts`) | opzet en shadercode van de post-processing in `src/post.js`: AO met diepte-bewuste blur, bloom-verkleining, AgX-curve, CAS-verscherping + opschalen (aangepast; licentietekst bovenin `src/post.js`) | MIT (Copyright (c) 2026 Living Boston contributors) |
| [leuven.site](https://github.com/bart6114/leuven.site) | boten: varen, stampen/rollen en kielzog, aanleggen, roeien (`src/lib/boating.js`, `boatMotion.js`, `mooring.js`, `rowing.js`, `src/boten.js`; eigen modellen, rondvaartroute en vloot; Haven.glb en de lesboot/jachthaven niet overgenomen) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) (`web/src/game/paraglider.ts`, `gliderLift.ts`, `gliderLanding.ts`, `gliderCourse.ts`, `wingMotion.ts`, `longboard.ts`, `boardStance.ts`, `excursions.ts`, `thermalCue.ts`) | paragliden en longboard: `src/glijden.js`, `src/paraglider.js`, `src/longboard.js`, `src/gliderCourse.js`, `src/glideVisuals.js`, `src/lib/glideFlight.js`, `gliderLift.js`, `gliderLanding.js`, `wingMotion.js`, `boardStance.js`, `boardRide.js`; modellen `public/models/leuven/Parapente.glb`, `Longboard.glb` (licentie in `public/models/leuven/LICENSE.txt`) | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) (`web/src/game/kerstmarkt.ts`, `shared/kerstmarkt.ts`, `shared/kerstmarkt.json`) | Winterstad/kerstmarkt op de Grote Markt: `src/kerstmarkt.js`, `src/lib/kerstmarkt.js`; model `public/models/leuven/Kerstmarkt.glb` (eigen Blender-modellen van leuven.site, MIT; licentie in `public/models/leuven/LICENSE.txt`). Feiten over periode en plek (27 nov t/m 3 jan, Grote Markt; WinterWelVaart 11-13 dec op de A-kade) uit openbare evenementenpagina's, alleen data | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | Geluid (`web/src/game/footsteps.ts`, `roadSound.ts`, `dijleSound.ts`) → `src/geluid.js`, `src/lib/footsteps.js`, `src/lib/roadSound.js`, `src/lib/waterSound.js`: voetstappen per BGT-ondergrond, verkeersruis, water, regen; procedureel gesynthetiseerd, geen opnamen of modellen overgenomen | MIT |
| [leuven.site](https://github.com/bart6114/leuven.site) | idee Verken-menu: verzamelbare plekken + zoeken (`g-discover.ts`) en ansichtkaart (`g-postcard.ts`) → `src/verken.js`, `src/lib/verken.js` | MIT, Copyright (c) 2026 Living Boston contributors |
| [leuven.site](https://github.com/bart6114/leuven.site) | Regen & natte stad (`web/src/game/streetRain.ts`, `tyreSpray.ts`, `wetHeadlights.ts`, `windowRain.ts`, `awningRain.ts`, `canvasRunoff.ts`, `rainwear.ts`, `web/src/engine/wetPaving.ts`, `rainCover.ts`, `weather.ts`) → `src/streetRain.js`, `src/tyreSpray.js`, `src/awningRain.js`, `src/windowRain.js`, `src/rainwear.js`, `src/rainExtras.js`, `src/lib/rain.js`, `src/lib/rainCover.js`, `src/lib/wetPaving.js`; geen modellen, texturen of geluiden overgenomen | MIT, Copyright (c) 2026 Living Boston contributors |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | speler, voetgangers, fietsers en animaties | CC0 |
| [leuven.site](https://github.com/bart6114/leuven.site) | voetgangers, fietsers en speler: `Survivor.glb`, `Cyclists.glb`, stadsfiets (`livingCycles.ts` → `scripts/lib/leuven/bicycle.mjs`), loop-/renpas (`survivorRun.ts` → `src/lib/leuven/survivorGait.js`), zithouding (`cyclist.ts`), jasverf (`runnerWear.ts`); gebakken door `scripts/bake-leuven-people.mjs` | MIT, Copyright (c) 2026 Living Boston contributors |
| [MakeHuman](https://github.com/makehumancommunity/makehuman) + [NPC male Steve](https://opengameart.org/content/npc-male-steve) | bronnen van `Survivor.glb` (basismesh, huid/ogen/haar; rig en kleding) | CC0 |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | oude speler, voetgangers en fietsers (`?mensen=0`) | CC0 |
| [Google Fonts](https://github.com/google/fonts) (GitHub `google/fonts`, map `ofl/`): Anton (Vernon Adams), Archivo (Omnibus-Type), Playfair Display (Claus Eggers Sørensen), Space Grotesk (Florian Karsten), Public Sans (USWDS), Caveat Brush (Impallari Type), Courier Prime (Alan Dague-Greene), Lobster (Impallari Type) | typografie van de fictieve reclameposters en 3D-gevelletters van gebakken panden (`scripts/bake/ttf.mjs`); alleen als bitmap in `public/ads/*.webp` (`npm run build:ads` downloadt ze naar `.cache/fonts/`, niet in git) | SIL OFL 1.1 |
| Eigen ontwerp (`scripts/build-ads.mjs`, `scripts/ads/`) | alle reclameposters, merken en partijen (fictief) in `public/ads/` en `public/campaigns.json` | CC0 |

De bronnenlijst staat ook in het spel (Esc-menu).

## Licentie

© 2026 Akif Gumussu. GTA Grunn valt onder de [GNU Affero General Public License v3.0](https://www.gnu.org/licenses/agpl-3.0.html)
(AGPL-3.0): je mag het gebruiken, aanpassen en delen, ook commercieel, mits je de copyrightvermelding
behoudt en je aangepaste versie onder dezelfde licentie met broncode beschikbaar stelt. Dat geldt ook als je
het alleen online laat draaien. Data en assets van derden houden hun eigen licentie (zie *Bronnen* hierboven).

**Afgeleide data (CC BY-SA 4.0).** Wat uit straatbeelden en foto's is afgeleid, valt onder
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Dat zijn de gevelfeiten in `public/straatref/` en
`public/facade-styles.json`, de nagebouwde panden in `public/models/` (`*.glb`, `placements.json`) en de
bronnenindexen in `docs/straatref/` en `docs/panden/`.

De naamsvermelding hoort bij de bijdragers van Mapillary en de makers van de Wikimedia Commons-foto's; per pand staat
dat in `docs/panden/<pand>.md` en per straat in `docs/straatref/<straat>.md`. Wie deze data hergebruikt, deelt het
resultaat onder dezelfde licentie. De beelden zelf zitten niet in deze repository.
Volledige tekst: [LICENSE](LICENSE).
