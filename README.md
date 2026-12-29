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
Gebouwranden staan standaard uit. Met `?edges=1` zie je ze op kwaliteit Hoog en Standaard.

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
| [Google Street View](https://www.google.com/streetview/) | referentie bij het nabouwen van gebakken panden (Street View Static API, `npm run streetview`); beelden alleen lokaal in `.cache/streetview/`, niet in het spel of git; per pand panorama-id, datum en link in `docs/panden/` | © Google; [Maps-voorwaarden](https://cloud.google.com/maps-platform/terms) |
| [Grunn op scheuvels](https://github.com/Luuk-Ros/grunn-op-scheuvels) | idee en shaderopzet van de stadslichtkaart (`src/lib/cityLight.js`, `src/cityLight.js`): lantaarns en etalages verlichten 's avonds straat en gevels zonder puntlampen; geen modellen of ontwerpen | MIT, Copyright (c) 2026 Luuk-Ros and contributors |
| [Volta](https://github.com/jcllobet/volta) (jcllobet) | lichtopzet (`?licht=2`, `src/lib/townLight.js`: hemelafscherming, teruggekaatst licht, luchtperspectief) en materiaalslijtage (`?slijt=1`, `src/lib/slijt.js`); inspiratie PBR-grond (`?grond=2`); spiegeling water/lak (`?spiegel=2`, `src/lib/spiegel.js`, `src/carProbe.js`); schaduwopzet (`?schaduw=2`, `src/lib/shadowLevels.js`); gevelstijlen per bouwjaar (`?stijl=1`, `src/lib/gevelStijl.js`); bewegingsonscherpte (`?blur=1`) en vollere bomen (`?bomen=2`); camera-curve, HDR-lucht (`?beeld=2`, `src/lib/beeld.js`, `src/skyFoto.js`); TAA (`?aa=taa`: subpixel-jitter, geschiedenis met herprojectie en YCoCg-klem, `src/lib/taa.js`, `src/post.js`); alleen code/werkwijze, geen texturen, modellen of beeld | MIT, Copyright (c) 2026 jcllobet |
| [leuven.site](https://github.com/bart6114/leuven.site) | gebakken panden en 3D-gevelkit (script → GLB → fotovergelijking), gevelramen, daken en metselwerk; bestrating met reliëf; water en reflecties; lucht, avondlicht, wind en regen (natte stad); post-processing (AO, bloom, AgX, CAS); mensen, fietsers en de speler (Survivor.glb, Cyclists.glb), zelf fietsen, fietsmodel; springen, tokkelbaan, gamepad en touch; boten; paragliden en longboard; kerstmarkt (Kerstmarkt.glb); terrassen, terrasgeluid en -lantaarns; stadsgeluid (voetstappen, verkeer, water); dieren en carillon; levende stad, bezorgers, bus als passagier; minigames; navigatie, wandelroutes en delen; tegels laden in een worker; UI-stijl en Verkennen met fotokaarten en ansichtkaart. Modellen alleen waar genoemd; geen opnamen, texturen, fonts of logo's. Details per onderdeel in de bestandskoppen. | MIT, Copyright (c) 2026 Living Boston contributors |
| [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) (Vanilagy) | video-opname als gewone mp4 (H.264/AAC, `src/videoRec.js`) | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) (Arseny Kapoulkine) | compressie van de gebakken panden (`scripts/bake/pandData.mjs`, `scripts/panden-compress.mjs`; decoder via three/addons) | MIT |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes | CC0 |
| [Poly Haven](https://polyhaven.com/) | texturen baksteen, pleister, dakpannen, kinderkopjes; normal maps baksteen en pleister (`public/textures/*_nor_gl.jpg`) | CC0 |
| [Poly Haven](https://polyhaven.com/textures) (grondscans) | PBR-grond achter `?grond=2` (`scripts/fetch-ground-pbr.mjs` → `public/textures/grond/<naam>/{colour,normal,orm}.webp`): [Herringbone Brick 03](https://polyhaven.com/a/herringbone_brick_03) (Charlotte Baglioni, keper), [Pavement 06](https://polyhaven.com/a/pavement_06) (Jan Martens, baksteen), [Concrete Tiles](https://polyhaven.com/a/concrete_tiles) (Dimitrios Savva, tegels 30 × 30), [Clean Asphalt](https://polyhaven.com/a/clean_asphalt) (Dimitrios Savva, asfalt), [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) (Rob Tuytel, kinderkopjes) | CC0 |
| [Poly Haven](https://polyhaven.com/hdris) HDRI [Kloofendal 43d Clear (Pure Sky)](https://polyhaven.com/a/kloofendal_43d_clear_puresky) (Greg Zaal) | luchtfoto helder achter `?beeld=2` (`scripts/fetch-hdri.mjs` → `public/sky/sky-helder.webp` + `-hdr.webp`): koepel, omgevingslicht, spiegelingen | CC0 |
| [Poly Haven](https://polyhaven.com/hdris) HDRI [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) (Greg Zaal en Jarod Guest) | luchtfoto half bewolkt achter `?beeld=2` (`scripts/fetch-hdri.mjs` → `public/sky/sky-half.webp` + `-hdr.webp`): koepel, omgevingslicht, spiegelingen | CC0 |
| [Poly Haven](https://polyhaven.com/hdris) HDRI [Kloofendal Overcast (Pure Sky)](https://polyhaven.com/a/kloofendal_overcast_puresky) (Greg Zaal) | luchtfoto grijs Hollands achter `?beeld=2` (`scripts/fetch-hdri.mjs` → `public/sky/sky-grijs.webp` + `-hdr.webp`): koepel, omgevingslicht, spiegelingen | CC0 |
| [Poly Haven](https://polyhaven.com/hdris) HDRI [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) (Greg Zaal en Jarod Guest) | luchtfoto avondrood achter `?beeld=2` (`scripts/fetch-hdri.mjs` → `public/sky/sky-avond.webp` + `-hdr.webp`): koepel, omgevingslicht, spiegelingen | CC0 |
| [Poly Haven](https://polyhaven.com/hdris) HDRI [Kloppenheim 07 (Pure Sky)](https://polyhaven.com/a/kloppenheim_07_puresky) (Greg Zaal en Jarod Guest) | luchtfoto nacht achter `?beeld=2` (`scripts/fetch-hdri.mjs` → `public/sky/sky-nacht.webp` + `-hdr.webp`): koepel, omgevingslicht, spiegelingen | CC0 |
| [OpenOV / OVapi](https://openov.nl/) GTFS | lijnnummer + bestemming op de bussen en haltenamen op de abri's (`npm run fetch:gtfs`, cache in `.cache/gtfs/`, resultaat `public/gtfs.json`) | CC0 |
| [Waterschap Noorderzijlvest](https://www.noorderzijlvest.nl/) en [Hunze en Aa's](https://www.hunzeenaas.nl/) | boezem- en streefpeilen (Eemsboezem NAP +0,55 m, Electraboezem −0,93 m) uit de peilbesluiten, voor het waterpeil langs de kades (`src/lib/ahn.js`, `waterLevel.js`) | open publicaties van de waterschappen; gebruik met bronvermelding |
| [RDW Open Data](https://opendata.rdw.nl/) Gekentekende voertuigen | landelijke verdeling van `eerste_kleur` voor personenauto's, als kans voor de lakkleur van rijdende en geparkeerde auto's (`npm run fetch:rdw-kleuren`, aggregatie-query, cache `.cache/rdw/`, resultaat `src/lib/rdwKleurData.js`); geen individuele voertuigen | CC0 |
| [NDW verkeersbordendatabase](https://opendata.ndw.nu/) | plaats, soort (RVV-code), kijkrichting en onderborden van verkeersborden (`npm run fetch:verkeersborden`, cache in `.cache/verkeersborden/`); de bordafbeeldingen zijn zelf getekend, de foto's uit de bron worden niet gebruikt | geen expliciete licentie; gebruik met bronvermelding (NDW) akkoord |
| [NDW verkeersintensiteit](https://opendata.ndw.nu/) | intensiteit (voertuigen/uur) en snelheid per meetlus (`measurement.xml.gz` + `trafficspeed.xml.gz`), alleen om de autodrukte per hoofdweg te ijken (`npm run fetch:ndw-intensiteit`, cache `.cache/ndw-intensiteit/`, afgeleid bestand `public/ndw-intensiteit.json`); geen individuele auto's | geen expliciete licentie; gebruik met bronvermelding (NDW) |
| [freesound.org](https://freesound.org/people/xkeril/sounds/741283/) (xkeril) | `public/audio/Terras.mp3`: terrasstemmen en geroezemoes op de warenmarkt (Crowd walla EXT, bewerkt door leuven.site) | CC0 |
| [Kenney](https://kenney.nl/assets/impact-sounds) | voetstappen (beton, gras, sneeuw, hout) | CC0 |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | speler, voetgangers, fietsers en animaties | CC0 |
| [MakeHuman](https://github.com/makehumancommunity/makehuman) + [NPC male Steve](https://opengameart.org/content/npc-male-steve) | bronnen van `Survivor.glb` (basismesh, huid/ogen/haar; rig en kleding) | CC0 |
| [Kenney](https://kenney.nl/assets/animated-characters-protagonists) | oude speler, voetgangers en fietsers (`?mensen=0`) | CC0 |
| [Google Fonts](https://github.com/google/fonts) (GitHub `google/fonts`, map `ofl/`): Anton (Vernon Adams), Archivo (Omnibus-Type), Playfair Display (Claus Eggers Sørensen), Space Grotesk (Florian Karsten), Public Sans (USWDS), Caveat Brush (Impallari Type), Courier Prime (Alan Dague-Greene), Lobster (Impallari Type), Archivo Black (Omnibus-Type), Bebas Neue (Dharma Type), Varela Round (Joe Prince), Abril Fatface (TypeTogether), Alfa Slab One (JM Solé), Pacifico (Vernon Adams) | typografie van de fictieve reclameposters en 3D-gevelletters van gebakken panden in de huisstijl van echte winkels (`scripts/bake/ttf.mjs`, `scripts/bake/merk.mjs`); alleen als bitmap in `public/ads/*.webp` (`npm run build:ads` downloadt ze naar `.cache/fonts/`, niet in git) | SIL OFL 1.1 |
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
