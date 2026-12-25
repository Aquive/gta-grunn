// WorldLoader (stap 5 van 'main.js opknippen'): stadsdata laden en de statische stad bouwen, in exact de volgorde
// die main.js had (aanmaakvolgorde van three-objecten = sortering; laadbalk en window.__loadTimes gelijk).
// Plak a: `loadCityData` = workers/fetches starten, city.json + tegels, gebouwen, BGT, plaatsfixes, GTFS/busvloot,
// gevelstijlen, straatref, panden, bestrating, grondprofielen, initSurface, Forum/toren betreedbaar.
import { startGraffitiAtlas } from './graffiti.js';
import { loadBuildings } from './world.js';
import { decodeStyles, applyFacadeStyles } from './lib/facadeStyleData.js';
import { loadStreetRefs, applyStreetRefsToCity } from './straatref.js';
import { loadShopInteriors, setShopInteriors } from './shopInterior.js';
import { validateBuildings, decodeBuildings } from './lib/bag.js';
import { loadLandmarkInfo } from './lib/landmarkInfo.js';
import { applyPlaceFixes } from './lib/placeFixes.js';
import { busLabels, applyGtfsStopNames } from './lib/gtfsMatch.js';
import { planFleet, gtfsStopsOnRoute, hourlyFor } from './lib/busFleet.js';
import { gameDateAtLoad } from './lib/gameDate.js';
import { preparePavingTextures } from './materials.js';
import { initSurface, footprintY } from './lib/surface.js';
import { prepareRoadLanes, startRoadLanes } from './roadLanes.js';
import { applyPaving } from './lib/paving.js';
import { applyGroundProfiles, isRaised, kerbCarriage } from './lib/groundSurface.js';
import { inrittenFor } from './lib/inritten.js';
import { createLiftField } from './lib/ramps.js';
import { railViaductsFor } from './lib/railViaducts.js';
import { plantsoenEnabled, PARK_POLY, isParkWater, plantingOf, parkTerrainFor } from './lib/plantsoen.js';
import { festivalEnabled } from './lib/festival.js';
import { preparePark } from './lib/plantsoenDecor.js';
import { decodeTerrain } from './lib/plantsoenTerrain.js';
import { decodeGround, assignGroundTiles } from './lib/bgt.js';
import { loadCityTiles } from './hoogkerk.js';
import { loadBuildingsInWorker } from './tileLoader.js';
import { tileWorkerEnabled, buildingPositions } from './lib/tileCodec.js';
import { loadPanden, markPandenInCity } from './panden.js';
import { botsingPolygons, botsingVervangt } from './lib/panden.js';
import { createForumBinnen, forumBaseY, forumBinnenEnabled } from './lib/forumBinnen.js';
import { createTorenUitzicht, torenEnabled } from './lib/torenUitzicht.js';
import { combineWalkables } from './lib/walkables.js';
import { pointInPolygon } from './lib/polygon.js';

async function loadCity() {
  const res = await fetch('./city.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return loadCityTiles(await res.json()); // + city-<tegel>.json van de Hoogkerk-uitbreiding
}

/** Gemeten gevelstijlen (scripts/facade-styles.mjs); ontbreekt het bestand of ?styles=0: generatorstandaard. */
async function loadFacadeStyles() {
  if (new URLSearchParams(location.search).get('styles') === '0') return new Map();
  try { const res = await fetch('./facade-styles.json'); return res.ok ? decodeStyles(await res.json()) : new Map(); } catch { return new Map(); }
}

/** OpenOV-GTFS (npm run fetch:gtfs): haltenamen en buslijnen; ontbreekt het bestand → OSM-gegevens. */
async function loadGtfs() {
  try { const res = await fetch('./gtfs.json'); return res.ok ? await res.json() : null; } catch { return null; }
}

/** Parkeervakken gemeente Groningen (npm run fetch:parkeervakken): vakken voor markering en geparkeerde auto's; ?parkeren=0 of ontbrekend bestand = oude plaatsing. */
async function loadParkingBays() {
  if (new URLSearchParams(location.search).get('parkeren') === '0') return [];
  try { const res = await fetch('./parkeervakken.json'); return res.ok ? (await res.json()).bays ?? [] : []; } catch { return []; }
}

/** NDW-verkeersintensiteit per meetpunt (npm run fetch:ndw-intensiteit): ijkt de autodrukte per hoofdweg; ?ndw=0 of ontbrekend bestand = vlakke verdeling. */
async function loadNdwIntensity() {
  if (new URLSearchParams(location.search).get('ndw') === '0') return null;
  try { const res = await fetch('./ndw-intensiteit.json'); return res.ok ? await res.json() : null; } catch { return null; }
}

/**
 * Plak a: alle stadsdata laden en voorbereiden (laadbalk 4 → 24, laadmetingen `data` t/m `initSurface`).
 * Fout bij city.json of buildings.bin → `showError(...)` en `null`.
 * → { city, positions, pandenData, forumB, toren, walk, resume, gameDate, gameDayType, fleetLabels,
 *     pavingP, graffitiP, ndwP, trainsP, gtfsP, lanesP } (de promises lopen door; de bouw wacht er zelf op).
 */
export async function loadCityData({ lt, paintLoading, showError }) {
  await paintLoading(4, 'Kaartgegevens laden');
  const pavingP = preparePavingTextures(); // bestratingstexturen in een worker, parallel aan het laden
  const graffitiP = startGraffitiAtlas(); // graffiti-atlas in een worker (OffscreenCanvas): geen raster in het laadframe
  const lanesPrep = prepareRoadLanes(); // rijstroken-worker nu al opstarten (src/roadLanes.js)
  const ndwP = loadNdwIntensity(); // NDW-drukte nu al ophalen (nodig bij het wegennet, na de bouw)
  // treinschema station Groningen (npm run fetch:trains → public/trains.json); ?trains=0 = geen treinen
  const trainsP = new URLSearchParams(location.search).get('trains') === '0' ? Promise.resolve(null) : fetch('./trains.json').then((r) => (r.ok ? r.json() : null), () => null);
  // buildings.bin ophalen + decoderen in src/tileWorker.js (uit leuven.site), posities komen overgedragen terug; ?worker=0 = oude pad.
  // city.json blijft bewust op de hoofdthread: via postMessage gekloonde objecten maken de verkeersopbouw 2× trager (docs/map.md)
  const tileWorker = tileWorkerEnabled(location.search);
  const bldP = tileWorker ? loadBuildingsInWorker('./buildings.bin') : loadBuildings('./buildings.bin');
  const gtfsP = loadGtfs(), cityP = loadCity(), stylesP = loadFacadeStyles(), streetRefsP = loadStreetRefs(), pandenP = loadPanden(), interiorsP = loadShopInteriors();
  // BGT-grondlaag (npm run fetch:bgt + build:city); ?bgt=0 = oude OSM-ondergrond. Ontbreekt → leeg.
  const groundP = new URLSearchParams(location.search).get('bgt') === '0' ? Promise.resolve(null) : fetch('./ground.bin').then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
  // glooiend maaiveld Noorderplantsoen (AHN4, build-city → lib/plantsoenTerrain.js); ?plantsoen=0 = vlak (oud gedrag)
  const terrainP = plantsoenEnabled(location.search) ? fetch('./plantsoen-terrain.bin').then((r) => (r.ok ? r.arrayBuffer() : null), () => null) : Promise.resolve(null);
  bldP.catch(() => {}); // fout wordt hieronder gemeld; voorkomt unhandled rejection als city.json eerst faalt
  // kleine bestanden die pas na city.json nodig zijn: nu al ophalen (anders één netwerkronde per stuk na elkaar)
  const parkingP = loadParkingBays();
  const wegwijzersP = new URLSearchParams(location.search).get('wegwijzers') !== '0' ? fetch('./wegwijzers.json').then((r) => (r.ok ? r.json() : null), () => null).catch(() => null) : Promise.resolve(null);
  let city, positions;
  try { city = await cityP; }
  catch (e) { showError(`Kaart kon niet laden (${e.message}). Draai: npm run build:city`); return null; }
  await loadLandmarkInfo(city); // Wikidata-namen en infokaartjes (optioneel; ontbreekt het bestand dan leeg)
  city.parkingBays = await parkingP;
  const groundBuf = await groundP;
  city.parkTerrain = decodeTerrain(await terrainP); // null = vlak
  city.ground = groundBuf ? assignGroundTiles(decodeGround(groundBuf), city.core) : [];
  try { positions = tileWorker ? buildingPositions(await bldP, city.buildings) : decodeBuildings(await bldP, city.buildings); validateBuildings(city, positions.length); } // v5 of v6 (gecomprimeerd)
  catch (e) { showError(`Gebouwen konden niet laden (${e.message}). Draai: npm run build:city`); return null; }
  { // plaatsfixes per object (lib/placeFixes.js): verkeerd geplaatste bomen/banken/borden weg, verplaatst of toegevoegd
    const fixed = applyPlaceFixes(city.props ?? []);
    city.props = fixed.props;
    for (const f of fixed.unmatched) console.warn('plaatsfix zonder treffer:', f);
  }
  // Noorderplantsoen ronde 2: festivalplan (rond de vijver; ?festival=0 = uit) en ruig gras, vóór bomen en grondmasker
  if (plantsoenEnabled(location.search)) preparePark(city, { festival: festivalEnabled(location.search), park: PARK_POLY, isParkWater, plantingOf, height: parkTerrainFor(city)?.lift ?? null });
  { // bewegwijzering (scripts/build-wegwijzers.mjs): wegwijzers en fietsknooppunten delen de verkeersbordenmesh; ?wegwijzers=0 = uit
    const ww = await wegwijzersP; // optioneel; ?wegwijzers=0 = uit
    if (ww) city.props = city.props.concat(ww.props ?? []);
  }
  let when, fleetLabels;
  { // GTFS: officiële haltenamen op de abri's en echt lijnnummer + bestemming op de bussen (OSM blijft terugval)
    const gtfs = await gtfsP;
    if (gtfs) applyGtfsStopNames(city.props ?? [], gtfs, 40, city.busRoutes ?? []);
    const labels = busLabels(city.busRoutes ?? [], gtfs);
    // speldatum al hier nodig: dagtype (wk/sa/su) bepaalt de busfrequentie; één keer bepaald, main.js gebruikt hetzelfde
    when = gameDateAtLoad(new URLSearchParams(location.search), { dev: import.meta.env.DEV, storage: globalThis.sessionStorage });
    fleetLabels = labels;
    const hourly = hourlyFor(labels, when.dayType);
    const counts = planFleet(hourly);
    city.busRoutes = (city.busRoutes ?? []).map((r, i) => ({ ...r, label: { ref: labels[i].ref, dest: labels[i].dest }, count: counts[i], perHour: hourly[i],
      gtfsStops: gtfs && labels[i].stopIdx ? gtfsStopsOnRoute(r.points, labels[i].stopIdx, gtfs.stops) : [] }));
  }
  applyFacadeStyles(city.buildings, await stylesP); // bld.ps: kleur/materiaal/ritme per pand uit de fotometing
  globalThis.__straatref = applyStreetRefsToCity(city, await streetRefsP); // straatreferentie-specs (docs/straatref.md) gaan voor de fotometing
  setShopInteriors(await interiorsP); // etalage-interieur per soort zaak (lib/shopInterior.js), vóór gevels en panden
  const pandenData = await pandenP; globalThis.__panden = markPandenInCity(city, pandenData, positions); // gebakken panden: generatordetails wijken, schil onder het model (docs/panden.md)
  city.pandBotsing = botsingPolygons(pandenData.placements); // bordes/trappen van gebakken panden buiten de footprint (world.js)
  city.pandBotsingVervangt = botsingVervangt(pandenData.placements); // Forum: eigen botsvlak i.p.v. de (afwijkende) footprint
  lt('data');
  await paintLoading(24, 'Stadsgegevens verwerken');
  lt('paint24');
  applyPaving(city); // bestrating binnen de diepenring (winkelklinker/visgraat, paveWidth tot de gevels), dus vóór initSurface
  lt('applyPaving');
  // Eén bron per oppervlak: BGT-materiaal per vlak (straatprofielen), OSM-stroken alleen nog waar geen BGT ligt (lib/groundSurface.js)
  if (city.ground.length) {
    const lf = createLiftField(city.bridges ?? [], { roads: city.roads, viaducts: railViaductsFor(city) }); // zelfde veld als initSurface (onderdoorgangen, spoorviaducten), zonder parkmaaiveld: daar tekent de BGT gewoon (opgetild)
    const { index, replaced } = applyGroundProfiles(city, { lifted: (x, z) => lf.lift(x, z) > 0.03 }); // rand van een lift (< 3 cm) is bijna coplanair met de BGT: BGT tekent
    city.groundCover = { at: index.at, replaced }; // voor trottoirbanden en markering (roadDetails.js)
    // afgeschuinde inritten/oversteken: verlaagde band + hellingen (lib/inritten.js, puur; surface.js en roadDetails.js lezen city.inrit)
    city.inrit = inrittenFor(city.ground, index, { markings: city.markings, isRaised, isCarriage: kerbCarriage, skip: (x, z) => lf.lift(x, z) > 0.005 });
  }
  lt('applyGroundProfiles');
  initSurface(city); // hoogte van het bovenste oppervlak: voertuigen en voeten staan niet op y = 0 (lib/surface.js)
  const lanesP = startRoadLanes(lanesPrep, city); // rijstrookliggingen in een worker, parallel aan de bouw (src/roadLanes.js; ?roadworker=0 = hier)
  lt('initSurface');
  // Forum betreedbaar (lib/forumBinnen.js): ingangen, vloeren, roltrappen, lift; ?forumbinnen=0 = dicht botsvlak zoals eerst
  const forumDeel = forumBinnenEnabled() ? pandenData.placements?.find((p) => p.naam === 'forum')?.delen?.[0] : null;
  const forumB = forumDeel ? createForumBinnen(forumBaseY(forumDeel, footprintY)) : null;
  if (forumB) {
    const ring = city.pandBotsing.find((r) => pointInPolygon([256, 52], r));
    if (ring) ring.open = forumB.open; // binnen of op een verdieping botst de buitenring niet (lib/collision.js inBand)
    city.pandBotsing.push(...forumB.colliders());
  }
  // Martinitoren beklimmen (lib/torenUitzicht.js): ingang in het torenportaal, omloop op de eerste trans; ?toren=0 = uit
  const torenDeel = torenEnabled() ? pandenData.placements?.find((p) => p.naam === 'martinitoren')?.delen?.[0] : null;
  const toren = torenDeel ? createTorenUitzicht(torenDeel, forumBaseY(torenDeel, footprintY)) : null;
  if (toren) {
    for (const b of city.buildings) if ((b.landmark === 'martinitoren' || b.landmark === 'martinikerk') && b.footprint) b.footprint.open = toren.open; // omloop ligt binnen de footprint
    city.pandBotsing.push(...toren.colliders());
  }
  const walk = combineWalkables([forumB, toren]); // betreedbare panden samen (lib/walkables.js)
  return { city, positions, pandenData, forumB, toren, walk, resume: when.resume, gameDate: when.gameDate, gameDayType: when.dayType, fleetLabels,
    pavingP, graffitiP, ndwP, trainsP, gtfsP, lanesP };
}
