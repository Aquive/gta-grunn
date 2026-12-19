// Bronnenlijst voor het Esc-menu. Commons-foto's worden alleen getoond als ze in het spel
// gebruikt worden (usedKeys); in deze versie is dat nog leeg.
import { formatCreditLine } from './lib/credits.js';

const STATIC_CREDITS = [
  { name: 'OpenStreetMap', text: 'Kaartdata © OpenStreetMap-bijdragers, ODbL', url: 'https://www.openstreetmap.org/copyright' },
  { name: '3D BAG', text: 'Gebouwgegevens: 3D BAG / BAG, TU Delft en Kadaster, CC BY 4.0', url: 'https://3dbag.nl/' },
  { name: 'PDOK Luchtfoto', text: 'Luchtfoto’s (gevel- en dakkleuren): Beeldmateriaal Nederland via PDOK, CC BY 4.0', url: 'https://www.beeldmateriaal.nl/' },
  { name: 'BAG (PDOK)', text: 'Gebruiksdoel van panden: Basisregistratie Adressen en Gebouwen, Kadaster via PDOK, CC0', url: 'https://www.pdok.nl/' },
  { name: 'BGT', text: 'BGT: Basisregistratie Grootschalige Topografie, Kadaster/PDOK, CC0 (grondlaag: wegen, stoepen, groen, kades)', url: 'https://www.pdok.nl/introductie/-/article/basisregistratie-grootschalige-topografie-bgt-' },
  { name: 'AHN', text: 'Hoogtes van kades, oevers en brugdekken en het glooiende maaiveld van het Noorderplantsoen: Actueel Hoogtebestand Nederland (AHN4) via PDOK, CC0', url: 'https://www.ahn.nl/' },
  { name: 'Noorderplantsoen', text: 'Paviljoen en Muziekkoepel nagebouwd met Wikimedia Commons-foto’s als vorm- en kleurreferentie (Hardscarf, CC BY-SA 4.0; geen beeld in het spel); beplanting uit de BGT, parkgrens uit OSM (docs/panden/noorderplantsoen.md)', url: 'https://commons.wikimedia.org/wiki/Category:Noorderplantsoen' },
  { name: 'Waterschappen', text: 'Boezem- en streefpeilen (Eemsboezem NAP +0,55 m, Electraboezem −0,93 m) voor het waterpeil langs de kades: peilbesluiten van waterschap Noorderzijlvest en waterschap Hunze en Aa’s, open publicaties', url: 'https://www.noorderzijlvest.nl/' },
  { name: 'NDW verkeersborden', text: 'Plaats, soort (RVV-code) en kijkrichting van verkeersborden: verkeersbordendatabase van NDW (Nationale Databank Wegverkeersgegevens), geen expliciete licentie, gebruikt met bronvermelding; de bordafbeeldingen zijn zelf getekend', url: 'https://opendata.ndw.nu/' },
  { name: 'NDW verkeersintensiteit', text: 'Gemeten intensiteit (voertuigen/uur) en snelheid van de meetlussen in Groningen, alleen om de autodrukte per hoofdweg te ijken (Hoendiep, Diepenring, Emmasingel); bron: NDW Open Data (Nationale Databank Wegverkeersgegevens), gebruikt met bronvermelding', url: 'https://opendata.ndw.nu/' },
  { name: 'Gemeente Groningen', text: 'Bomen (positie, soort, hoogteklasse, monumentaal), lichtmasten, ondergrondse containers, fonteinen, laadpalen, parkeerautomaten, bruggen (naam, soort, doorvaarthoogte) en parkeervakken (positie, type, soort): open data gemeente Groningen, CC BY 4.0', url: 'https://data.overheid.nl/dataset/2aa46314-58cd-432f-844f-891bd9d38bb2' },
  { name: 'Wikidata', text: 'Namen, omschrijvingen, bouwjaar en architect van bezienswaardigheden: Wikidata, CC0 (afbeeldingen blijven per foto op Wikimedia Commons)', url: 'https://www.wikidata.org/' },
  { name: 'Gemeente Groningen (monumenten)', text: 'Gemeentelijke monumenten (beschermingscode G en GL): monumentenlaag gemeente Groningen, CC BY 4.0, vermelding Gemeente Groningen', url: 'https://data.overheid.nl/organisatie/data-groningen-nl' },
  { name: 'RCE', text: 'Rijksmonumenten: Rijksdienst voor het Cultureel Erfgoed (monumentenregister), open data', url: 'https://monumentenregister.cultureelerfgoed.nl/' },
  { name: 'Mapillary', text: 'Gevelstijlen (kleur, materiaal, ramen; public/facade-styles.json) afgeleid uit straatbeelden van Mapillary-bijdragers, CC BY-SA 4.0; bewerkt', url: 'https://www.mapillary.com/' },
  { name: 'Straatreferentie', text: 'Gevelfeiten per pand op de Grote Markt en de Herestraat (public/straatref/: kleur, materiaal, raamassen, pui, geveltop, luifel, gevelreclame) afgeleid uit Mapillary-straatbeelden (CC BY-SA 4.0), Wikimedia Commons-foto’s (CC BY/BY-SA, per foto vermeld in docs/straatref/), RCE-monumentomschrijvingen en OSM; geen beeldmateriaal in het spel', url: 'https://commons.wikimedia.org/' },
  { name: 'leuven.site (bewegen)', text: 'springen (src/lib/jump.js), tokkelbaan (src/lib/zipMotion.js, src/zipline.js), gamepad-randen (src/lib/gamepadEdges.js), bewegingsstick voor touch (src/lib/moveStick.js) en AZERTY-opschriften (src/lib/keyboardLayout.js) naar web/src/game/{jump,zipMotion,zipline,gamepad,moveStick,keyboardLayout}.ts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors; geen modellen of geluiden overgenomen, alles uit code. De plek van de tokkelbaan: speeltuin Noorderplantsoen (OpenStreetMap, ODbL)', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (navigatie)', text: 'navigatie en delen: routezoeker te voet, wandelroutes, deel-link, terugkeerpunt, kijkinstellingen, looptips en bewaarde voortgang (src/navigatie.js, src/bewaren.js, src/lib/walkingRoute.js e.a.) naar de bestanden van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors; alleen code, geen modellen of geluiden', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: 'bus als passagier en perronreizigers: halteomroep (callText/stopRows) en uitstapkeuze naar busAnnouncement.ts en busTrip.ts, reizigers bij de trein naar railPassengers.ts en stationPassengers.ts (src/ov.js, src/lib/ovRide.js, src/lib/railPassengers.js); geen modellen of geluiden, gong naar busChime in audio.ts (WebAudio, 698,46 en 932,33 Hz), stem = spraaksynthese van de browser; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (bezorgers)', text: 'bezorgronde (src/lib/deliveries.js) naar deliveries.ts: stops, omweg-punten en assist-sturing; bezorgbusjes en fietskoeriers in het verkeer (src/lib/bezorgers.js) volgen het idee van de koerier- en bestelbus-code; geen modellen, geluiden of Blender-bestanden overgenomen (busje = eigen carrosserie, geen merknamen); MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (tegels laden)', text: 'stadsdata ophalen en decoderen in een workerpool (src/tileWorker.js, src/tileLoader.js, src/lib/tileCodec.js) naar web/src/engine/tile.worker.ts, codec.ts en de decode-pool in tiles.ts; alleen code, geen modellen, geluiden of bakscripts; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (levende stad)', text: 'levende stad: voetgangers die bellen of praten en terugzwaaien (src/levend.js, src/lib/levend.js, naar livingTime.ts, waveBack.ts en livingActivity.ts); drukte per tijdstip. Geen modellen of geluiden overgenomen; clips komen uit de bestaande figuren', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (minigames)', text: 'minigames in zaken: friet/snack inpakken (src/lib/minigames.js, naar chipOrders.ts) en koffie zetten (naar espresso.ts), UI in src/minigames.js; geen modellen of geluiden overgenomen, alles uit code (pizza, lunch, raampuzzel en tafelkaarten niet gebruikt). Plekken: OSM-horeca (amenity=fast_food en cafe, ODbL)', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (geluid)', text: 'stadsgeluid: voetstappen per ondergrond (src/lib/footsteps.js), verkeersruis van auto\'s, bussen en fietsen (src/lib/roadSound.js) en water (src/lib/waterSound.js) naar de procedurele geluidscode van leuven.site (MIT, Copyright (c) 2026 Living Boston contributors); alle geluiden worden in de browser gesynthetiseerd, er zijn geen opnamen overgenomen', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: '3D-gevelkit (kozijnen met roedes, lijsten, topgevels; src/lib/facade3dKit.js) naar de bake-scripts van leuven.site; spiegelreflectie en lichtstrepen in het grachtwater (src/waterReflection.js, src/waterMaterial.js) naar hun water.ts; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: '3D-gevelkit (kozijnen met roedes, lijsten, topgevels; src/lib/facade3dKit.js) en het proces voor gebakken panden (één script per pand → GLB, plaatsing, fotovergelijking; De Drie Gezusters) naar de bake-scripts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: '3D-gevelkit (kozijnen met roedes, lijsten, topgevels; src/lib/facade3dKit.js) naar de bake-scripts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (grond)', text: 'werkwijze bestrating met reliëf (één grondshader, reliëf → normaal/holte/glans, dichtbij sterk en in de verte weggefilterd, nat = water in de voegen; src/groundPaving.js, src/lib/pavingRelief.js) naar src/ground.ts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: '3D-gevelkit (kozijnen met roedes, lijsten, topgevels; src/lib/facade3dKit.js) naar de bake-scripts van leuven.site; zon-/maanefemeride, bewolkingsbuiging, wolkendek en stadslicht van de lucht (src/lib/lucht.js, src/skyLucht.js) naar leuven.site/web/src/engine/sky.ts, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (terrassen)', text: 'Terrasgeroezemoes (src/terraceSound.js, src/lib/terraceMix.js: dichtheid, dempen achter gebouwen, dagverloop, synthetisch glas- en bestekgeklink) en gekleurde terraslantaarns (src/terraceLanterns.js, src/lib/terraceLanterns.js) overgenomen uit leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'freesound (xkeril)', text: 'Achtergrondstemmen op terrassen (public/audio/Terras.mp3, twee fragmenten van Crowd walla (french english) EXT door xkeril, bewerkt in leuven.site): freesound.org, CC0', url: 'https://freesound.org/people/xkeril/sounds/741283/' },
  { name: 'leuven.site (UI)', text: 'UI-stijl en Verkennen-paneel: kleuren, letters, glaspanelen, pilknoppen, kopjes, minimap- en kaartkleuren (src/ui/theme.css, src/hud.js, src/bigmap.js) naar web/src/style.css, web/src/game/street.css en minimap.ts; Verkennen met fotokaarten (src/verken.js, src/lib/verkenFoto.js) naar guide.ts; de foto\'s zijn eigen spelshots, gemaakt zoals cities/leuven/bake/explore.mjs en verify-explore.mjs (scripts/verken-fotos.mjs); geen beelden, fonts of logo\'s overgenomen; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: 'Verken-menu: idee en opzet van verzamelbare plekken met zoeken op losse woorden (g-discover.ts) en de ansichtkaart-fotomodus (g-postcard.ts), opnieuw geschreven in src/verken.js en src/lib/verken.js; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (daken & metselwerk)', text: 'Dakreliëf-normalen (src/lib/roofNormals.js, src/lib/roofRelief.js), metselwerk- en natuursteendetail (src/masonry.js, src/limestone.js, src/lib/metselwerk.js) en het draperen van markering op terrein (src/lib/drapeOverlay.js) overgenomen en aangepast uit leuven.site (roofNormals.ts, masonry.ts, limestone.ts, drapeOverlay.ts); alleen code, geen texturen of modellen; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (boten)', text: 'Boten: varen, stampen/rollen/kielzog, aanleggen en roeien (src/lib/boating.js, boatMotion.js, mooring.js, rowing.js, boten.js) overgenomen en aangepast uit leuven.site (boating.ts, boatMotion.ts, mooring.ts, rowing.ts, scull.ts); eigen modellen, rondvaartroute en vloot; MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'Poly Haven', text: 'Texturen en HDRI’s: Poly Haven, CC0', url: 'https://polyhaven.com/' },
  { name: 'Poly Haven', text: 'Texturen, normal maps (baksteen, pleister) en HDRI’s: Poly Haven, CC0', url: 'https://polyhaven.com/' },
  { name: 'leuven.site', text: 'Ideeën en shadercode voor gevelramen (kamer achter het glas, negge, dorpel, verre ramen als glasbanden): leuven.site (github.com/bart6114), MIT-licentie', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: '3D-gevelkit (kozijnen met roedes, lijsten, topgevels; src/lib/facade3dKit.js; terrasmeubilair en smeedijzeren luifel met vakwerk: src/terraceFurniture.js, awningQuads) naar de bake-scripts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'OpenOV / OVapi', text: 'Buslijnen, bestemmingen en haltenamen: GTFS-dienstregeling van OpenOV/OVapi, CC0', url: 'https://openov.nl/' },
  { name: 'RDW Open Data', text: 'Kleurverdeling van het Nederlandse personenautopark (lakkleuren van rijdende en geparkeerde auto’s): RDW Open Data, Gekentekende voertuigen, CC0', url: 'https://opendata.rdw.nl/' },
  { name: 'leuven.site', text: 'Dieren en carillon: duiven die opvliegen (src/lib/pigeons.js), eendengezinnen met kielzog (src/lib/mallards.js), vlinders met vijf soorten vleugeltekening (src/lib/butterflyMotion.js, src/dieren.js), carillonfrase (src/lib/carillon.js) en pijporgel (src/lib/organ.js, src/lib/organSound.js) naar pigeons.ts, mallards.ts, butterflies.ts, butterflyMotion.ts, carillon.ts, organ.ts en organSound.ts; geen modellen of geluidsbestanden overgenomen (alles wordt in code getekend/gesynthetiseerd), MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (fietsen)', text: 'Geparkeerde fiets (wielen met spaken, frame, zadel, stuur, drager; src/lib/bikeModels.js) geport uit cities/leuven/bake/display_bicycle.py van leuven.site; de stadsbus (src/bus-mesh.js) alleen als inspiratie voor het detailniveau naar hun stadsbus.py, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (zelf fietsen)', text: 'Zelf fietsen: fietsbesturing, afstappen/opstappen, valpad en valtijden, bel en uitwijken, bovenlijfbeweging (src/lib/cycling.js, riderFall.js, bikeBell.js, rideMotion.js, bikeTake.js) en de fiets als frame + draaiend wiel (src/lib/bikeModels.js) geport uit web/src/game/{cycling,riderFall,bikeBell,rideMotion,playerBike,takeBike}.ts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors; het belgeluid is eigen synthese (src/audio.js)', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site', text: 'Post-processing (AO, bloom, AgX-tonemapping, CAS-verscherping): opzet en shadercode overgenomen en aangepast uit leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (kerstmarkt)', text: 'Kerstmarkt: reuzenrad met slingerende gondels, lichttunnel, kersttoren, kramen en feesttenten, lichtjes en opschriften (src/kerstmarkt.js, src/lib/kerstmarkt.js, model Kerstmarkt.glb, eigen Blender-modellen onder MIT), overgenomen en aangepast uit leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors. Winterstad op de Grote Markt: 27 november t/m 3 januari (winterstad groningen / Wintergoud, openbare evenementeninformatie, alleen data)', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (paragliden, longboard)', text: 'Paraglider en elektrisch longboard: vliegfysica, thermiek, landing, ringenparcours, board-standen en de modellen Parapente.glb en Longboard.glb (src/glijden.js, src/lib/glideFlight.js e.a.), overgenomen en aangepast uit leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (wind en avondlicht)', text: 'Stadswind en wapperende luifels, vlaggetjes, parasols en spandoeken (src/wind.js, src/lib/wind.js), avondlicht (src/lib/avondlicht.js) en roeken boven de Martinitoren (src/roeken.js, src/lib/roeken.js) overgenomen en aangepast uit streetWind.ts, canvasWind.ts, streetSky.ts en skyline.ts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors; geen modellen of geluiden, alles uit code', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'leuven.site (regen)', text: 'Regen & natte stad: regenstrepen rond de camera, buien, koplampen op nat wegdek, plasrimpels en voetstappen, druppelsporen op ruiten, opspattend water achter de banden, druppels van luifelranden met spatringen, overdekte plekken en regenkleding (src/streetRain.js, src/tyreSpray.js, src/awningRain.js, src/windowRain.js, src/rainwear.js, src/rainUniforms.js, src/lib/rain.js, src/lib/rainCover.js, src/lib/wetPaving.js) overgenomen en aangepast uit weather.ts, streetRain.ts, wetPaving.ts, windowRain.ts, wetHeadlights.ts, tyreSpray.ts, awningRain.ts, canvasRunoff.ts, rainwear.ts en rainCover.ts van leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'Kenney', text: 'Spelerpersonage, voetgangers en animaties: Kenney Animated Characters, CC0', url: 'https://kenney.nl/assets/animated-characters-protagonists' },
  { name: 'leuven.site (mensen)', text: 'Voetgangers, fietsers en spelerpersonage: Survivor.glb (rig, kleding, vier portretten, idle) en Cyclists.glb (vier forenzen), de stadsfiets (livingCycles.ts), de loop-/renpas (survivorGait), de zithouding op de fiets (cyclist.ts) en de jasverf (runnerWear.ts) uit leuven.site, MIT-licentie, Copyright (c) 2026 Living Boston contributors; gebakken naar ons instancing-formaat (scripts/bake-leuven-people.mjs)', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'MakeHuman + NPC male Steve', text: 'Bronnen van Survivor.glb: MakeHuman-basismesh, huid-, oog- en haarassets (Data Collection AB, Joel Palmius, Jonas Hauquier) en supersteve\'s NPC male Steve (opengameart.org), CC0', url: 'https://opengameart.org/content/npc-male-steve' },
  { name: 'Kenney', text: 'Oude spelerpersonage, voetgangers en animaties (?mensen=0): Kenney Animated Characters, CC0', url: 'https://kenney.nl/assets/animated-characters-protagonists' },
  { name: 'Google Fonts', text: 'Lettertypen op de (fictieve) reclameposters, alleen als beeld, en als 3D-letters op gebakken panden (Lobster van Impallari Type, Archivo, Playfair Display): Anton (Vernon Adams), Archivo (Omnibus-Type), Playfair Display (Claus Eggers Sørensen), Space Grotesk (Florian Karsten), Public Sans (USWDS), Caveat Brush (Impallari Type) en Courier Prime (Alan Dague-Greene), SIL Open Font License 1.1. De posters zelf (fictieve merken en partijen) zijn eigen ontwerp, CC0', url: 'https://github.com/google/fonts' },
];

/** usedPhotos: array van commons.json-records die in het spel gebruikt worden. */
export function createCredits({ usedPhotos = [] } = {}) {
  const el = document.createElement('div');
  el.className = 'credits';
  el.hidden = true;
  const style = document.createElement('style');
  style.textContent = '#menu .credits { margin-top: 14px; font-size: 13px; max-height: 40vh; overflow-y: auto; } #menu .credits ul { margin: 0; padding-left: 18px; } #menu .credits li { margin: 4px 0; } #menu .credits a { color: #f5c400; } #menu .credits h3 { margin: 10px 0 4px; font-size: 14px; } #menu .credits[hidden] { display: none; }';
  el.append(style);
  const ul = document.createElement('ul');
  for (const c of STATIC_CREDITS) {
    const li = document.createElement('li');
    const a = document.createElement('a'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = c.name;
    li.append(a, ' — ' + c.text);
    ul.append(li);
  }
  el.append(ul);
  if (usedPhotos.length) {
    const h = document.createElement('h3'); h.textContent = 'Foto’s (Wikimedia Commons)';
    const pl = document.createElement('ul');
    for (const p of usedPhotos) {
      const li = document.createElement('li');
      const a = document.createElement('a'); if (/^https:/.test(p.pageUrl)) a.href = p.pageUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = p.title;
      li.append(a, ' — ' + formatCreditLine(p));
      pl.append(li);
    }
    el.append(h, pl);
  }
  return { el, toggle() { el.hidden = !el.hidden; } };
}

/**
 * Naamsvermelding voor de fotogevels (taak 47): Mapillary-logo/link, licentie en de makers van de gebruikte beelden.
 * `el` = het bronnen-paneel (#menu .credits); doet niets zonder paneel.
 */
export function appendMapillaryCredits(el, { creators = [], facades = 0, images = 0, logo = null } = {}) {
  if (!el) return;
  const h = document.createElement('h3');
  const a = document.createElement('a'); a.href = 'https://www.mapillary.com/'; a.target = '_blank'; a.rel = 'noopener';
  if (logo) {
    const img = document.createElement('img'); img.src = logo; img.alt = 'Mapillary'; img.height = 16; img.style.verticalAlign = 'middle';
    img.onerror = () => { img.replaceWith('Mapillary'); };
    a.append(img);
  } else a.textContent = 'Mapillary';
  h.append('Gevelfoto’s: ', a);
  const p = document.createElement('p');
  p.textContent = `${facades} gevels uit ${images} straatbeelden van Mapillary-bijdragers, CC BY-SA 4.0; bewerkt (geprojecteerd, gerectificeerd, gefuseerd, kleurgecorrigeerd). Makers: ${creators.join(', ') || 'onbekend'}.`;
  const lic = document.createElement('a'); lic.href = 'https://creativecommons.org/licenses/by-sa/4.0/deed.nl'; lic.target = '_blank'; lic.rel = 'noopener'; lic.textContent = 'Licentie';
  p.append(' ', lic);
  el.append(h, p);
}
