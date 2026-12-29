// Bronnenlijst voor het Esc-menu. Commons-foto's worden alleen getoond als ze in het spel
// gebruikt worden (usedKeys); in deze versie is dat nog leeg.
import { formatCreditLine } from './lib/credits.js';
import { t } from './strings.js';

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
  { name: 'Google Street View', text: 'Referentie bij het nabouwen van enkele gebakken panden (vorm, maten, kleur; per pand vermeld in docs/panden/): beelden via de Street View Static API, alleen lokaal bekeken, niet in het spel', url: 'https://www.google.com/streetview/' },
  { name: 'mp4-muxer', text: 'Video-opname als gewone mp4 (H.264/AAC, te delen in WhatsApp), Vanilagy, MIT-licentie', url: 'https://github.com/Vanilagy/mp4-muxer' },
  { name: 'meshoptimizer', text: 'Compressie van de gebakken panden (EXT_meshopt_compression), Arseny Kapoulkine, MIT-licentie', url: 'https://github.com/zeux/meshoptimizer' },
  { name: 'Grunn op scheuvels', text: 'Idee en shaderopzet van de stadslichtkaart (src/lib/cityLight.js, src/cityLight.js: lantaarns en etalages verlichten de straat zonder puntlampen), naar look/src/city-light.ts; MIT-licentie, Copyright (c) 2026 Luuk-Ros and contributors', url: 'https://github.com/Luuk-Ros/grunn-op-scheuvels' },
  { name: 'Volta (jcllobet/volta)', text: 'Lichtopzet (?licht=2: hemelafscherming, teruggekaatst licht, luchtperspectief; src/lib/townLight.js, src/townLight.js) en materiaalslijtage (?slijt=1: tint per steen, versleten voegen, regen- en vuilstrepen, roet onder lijsten, opspatvuil, mos op daken; src/lib/slijt.js); aangepast en vereenvoudigd. Inspiratie voor de PBR-grond (?grond=2: CC0-scans als colour/normal/orm). Spiegeling water/lak (?spiegel=2: water om het andere frame, alleen grootste vlak, occlusion query, rimpel naar afstand; cubemap voor autolak; src/lib/spiegel.js, src/carProbe.js). Schaduwopzet (?schaduw=2: gecachete schaduwlagen dichtbij/midden op vast texelrooster, contact-hardening; src/lib/shadowLevels.js, src/shadowLevels.js). Gevelstijlen per bouwjaar (?stijl=1: layout ver weg + lijsten/dorpels dichtbij; src/lib/gevelStijl.js, src/stijlDress.js). Bewegingsonscherpte (?blur=1) en vollere boomkronen (?bomen=2; src/lib/treeGen.js). Camera-curve, HDR-lucht (?beeld=2: AgX-kleuren met S-curve, lucht inhouden/schaduw openen, traag oog, knoppen per uur; luchtfoto’s als koepel en omgevingslicht; src/lib/beeld.js, src/post.js, src/skyFoto.js, scripts/fetch-hdri.mjs). TAA (?aa=taa: subpixel-jitter, geschiedenis met herprojectie en YCoCg-buurtklem; src/lib/taa.js, src/post.js). Alleen code/werkwijze, geen texturen of modellen. MIT-licentie, Copyright (c) 2026 jcllobet', url: 'https://github.com/jcllobet/volta' },
  { name: 'leuven.site', text: 'Bron van veel overgenomen en aangepaste code en werkwijzen (MIT-licentie, Copyright (c) 2026 Living Boston contributors). Globaal: gebakken panden en 3D-gevelkit (script → GLB → fotovergelijking), gevelramen, daken en metselwerk; bestrating met reliëf; water en reflecties; lucht, avondlicht, wind en regen (natte stad); post-processing (AO, bloom, AgX, CAS); mensen, fietsers en de speler (Survivor.glb, Cyclists.glb), zelf fietsen, fietsmodel; springen, tokkelbaan, gamepad en touch; boten; paragliden en longboard; kerstmarkt (Kerstmarkt.glb); terrassen, terrasgeluid en -lantaarns; stadsgeluid (voetstappen, verkeer, water); dieren en carillon; levende stad, bezorgers, bus als passagier; minigames; navigatie, wandelroutes en delen; tegels laden in een worker; UI-stijl en Verkennen met fotokaarten en ansichtkaart. Modellen alleen waar genoemd; geen opnamen, texturen, fonts of logo\'s.', url: 'https://github.com/bart6114/leuven.site' },
  { name: 'freesound (xkeril)', text: 'Achtergrondstemmen op terrassen en de warenmarkt (public/audio/Terras.mp3, twee fragmenten van Crowd walla (french english) EXT door xkeril, bewerkt in leuven.site): freesound.org, CC0', url: 'https://freesound.org/people/xkeril/sounds/741283/' },
  { name: 'Poly Haven', text: 'Texturen en HDRI’s: Poly Haven, CC0', url: 'https://polyhaven.com/' },
  { name: 'Poly Haven HDRI: Kloofendal 43d Clear (Pure Sky)', text: 'Luchtfoto helder (?beeld=2: koepel, omgevingslicht en spiegelingen; public/sky/sky-helder*.webp), Greg Zaal, CC0; bovenste halfrond, zonneschijf verwijderd, verkleind en ingepakt als 8-bit kleur + helderheidskaart', url: 'https://polyhaven.com/a/kloofendal_43d_clear_puresky' },
  { name: 'Poly Haven HDRI: Kloofendal 48d Partly Cloudy (Pure Sky)', text: 'Luchtfoto half bewolkt (?beeld=2: koepel, omgevingslicht en spiegelingen; public/sky/sky-half*.webp), Greg Zaal en Jarod Guest, CC0; bovenste halfrond, zonneschijf verwijderd, verkleind en ingepakt als 8-bit kleur + helderheidskaart', url: 'https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky' },
  { name: 'Poly Haven HDRI: Kloofendal Overcast (Pure Sky)', text: 'Luchtfoto grijs Hollands (?beeld=2: koepel, omgevingslicht en spiegelingen; public/sky/sky-grijs*.webp), Greg Zaal, CC0; bovenste halfrond, zonneschijf verwijderd, verkleind en ingepakt als 8-bit kleur + helderheidskaart', url: 'https://polyhaven.com/a/kloofendal_overcast_puresky' },
  { name: 'Poly Haven HDRI: Qwantani Sunset (Pure Sky)', text: 'Luchtfoto avondrood (?beeld=2: koepel, omgevingslicht en spiegelingen; public/sky/sky-avond*.webp), Greg Zaal en Jarod Guest, CC0; bovenste halfrond, zonneschijf verwijderd, verkleind en ingepakt als 8-bit kleur + helderheidskaart', url: 'https://polyhaven.com/a/qwantani_sunset_puresky' },
  { name: 'Poly Haven HDRI: Kloppenheim 07 (Pure Sky)', text: 'Luchtfoto nacht (?beeld=2: koepel, omgevingslicht en spiegelingen; public/sky/sky-nacht*.webp), Greg Zaal en Jarod Guest, CC0; bovenste halfrond, zonneschijf verwijderd, verkleind en ingepakt als 8-bit kleur + helderheidskaart', url: 'https://polyhaven.com/a/kloppenheim_07_puresky' },
  { name: 'Poly Haven', text: 'Texturen, normal maps (baksteen, pleister) en HDRI’s: Poly Haven, CC0', url: 'https://polyhaven.com/' },
  { name: 'Poly Haven (grondscans)', text: 'PBR-grond (?grond=2, public/textures/grond/: kleur, normal map, occlusie, ruwheid, hoogte): Herringbone Brick 03 (Charlotte Baglioni), Pavement 06 (Jan Martens), Concrete Tiles en Clean Asphalt (Dimitrios Savva), Cobblestone Floor 08 (Rob Tuytel); Poly Haven, CC0', url: 'https://polyhaven.com/textures' },
  { name: 'OpenOV / OVapi', text: 'Buslijnen, bestemmingen en haltenamen: GTFS-dienstregeling van OpenOV/OVapi, CC0', url: 'https://openov.nl/' },
  { name: 'RDW Open Data', text: 'Kleurverdeling van het Nederlandse personenautopark (lakkleuren van rijdende en geparkeerde auto’s): RDW Open Data, Gekentekende voertuigen, CC0', url: 'https://opendata.rdw.nl/' },
  { name: 'Kenney', text: 'Voetstappen: Kenney Impact Sounds, CC0', url: 'https://kenney.nl/assets/impact-sounds' },
  { name: 'Kenney', text: 'Spelerpersonage, voetgangers en animaties: Kenney Animated Characters, CC0', url: 'https://kenney.nl/assets/animated-characters-protagonists' },
  { name: 'MakeHuman + NPC male Steve', text: 'Bronnen van Survivor.glb: MakeHuman-basismesh, huid-, oog- en haarassets (Data Collection AB, Joel Palmius, Jonas Hauquier) en supersteve\'s NPC male Steve (opengameart.org), CC0', url: 'https://opengameart.org/content/npc-male-steve' },
  { name: 'Kenney', text: 'Oude spelerpersonage, voetgangers en animaties (?mensen=0): Kenney Animated Characters, CC0', url: 'https://kenney.nl/assets/animated-characters-protagonists' },
  { name: 'Google Fonts', text: 'Lettertypen op de (fictieve) reclameposters, alleen als beeld, en als 3D-letters op gebakken panden (Lobster van Impallari Type, Archivo, Playfair Display, Archivo Black van Omnibus-Type, Bebas Neue van Dharma Type, Varela Round van Joe Prince, Abril Fatface van TypeTogether, Alfa Slab One van JM Solé, Pacifico van Vernon Adams, Courier Prime en Anton; in huisstijl bij echte winkelnamen): Anton (Vernon Adams), Archivo (Omnibus-Type), Playfair Display (Claus Eggers Sørensen), Space Grotesk (Florian Karsten), Public Sans (USWDS), Caveat Brush (Impallari Type) en Courier Prime (Alan Dague-Greene), SIL Open Font License 1.1. De posters zelf (fictieve merken en partijen) zijn eigen ontwerp, CC0', url: 'https://github.com/google/fonts' },
];

// Wat NIET uit een bron komt maar door ons verzonnen of geschat is (eerlijk naast de open data).
const INVENTED = [
  'Geparkeerde en rijdende auto’s: plek langs de stoep is geschat (alleen de parkeervakken zijn gemeentedata), model en kleurverdeling komen uit het RDW-autopark; de kentekens en wie waar staat zijn verzonnen.',
  'Verlichte ramen, winkelverlichting en lichtkleuren in de avond: verzonnen; ook welke panden ’s avonds licht hebben.',
  'Gevelkleur, -materiaal en -stijl waar geen straatbeeld of foto beschikbaar was: geschat uit luchtfoto, bouwjaar en omgeving.',
  'Winkelnamen, reclameposters en campagnes: huisstijl nagebouwd of fictief; echte merken alleen als nagebouwd logo op de gevel.',
  'Voetgangers, fietsers, verkeer, duiven, eenden en vlinders: verzonnen gedrag en aantallen (alleen de drukte op hoofdwegen is geijkt op NDW-metingen).',
  'Weer, dag/nacht, seizoenen, de kerstmarkt en de versiering: verzonnen of benaderd; bomen, struiken en straatmeubilair waar de bron ze mist.',
  'Ruimte binnen panden en alle details op straat die geen bron hebben (bankjes, afval, gevelplanten): ons eigen ontwerp.',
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
  const hv = document.createElement('h3'); hv.textContent = t('credits.invented');
  const iv = document.createElement('ul');
  for (const x of INVENTED) { const li = document.createElement('li'); li.textContent = x; iv.append(li); }
  el.append(hv, iv);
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
