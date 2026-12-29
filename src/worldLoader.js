// WorldLoader (stap 5 van 'main.js opknippen'): stadsdata laden en de statische stad bouwen, in exact de volgorde
// die main.js had (aanmaakvolgorde van three-objecten = sortering; laadbalk en window.__loadTimes gelijk).
// Plak a: `loadCityData` = workers/fetches starten, city.json + tegels, gebouwen, BGT, plaatsfixes, GTFS/busvloot,
// gevelstijlen, straatref, panden, bestrating, grondprofielen, initSurface, Forum/toren betreedbaar.
import { startGraffitiAtlas, buildGraffiti } from './graffiti.js';
import { loadBuildings, buildWorld } from './world.js';
import { decodeStyles, applyFacadeStyles } from './lib/facadeStyleData.js';
import { loadStreetRefs, applyStreetRefsToCity } from './straatref.js';
import { loadShopInteriors, setShopInteriors, shopInteriorOf } from './shopInterior.js';
import { validateBuildings, decodeBuildings } from './lib/bag.js';
import { loadLandmarkInfo } from './lib/landmarkInfo.js';
import { applyPlaceFixes } from './lib/placeFixes.js';
import { busLabels, applyGtfsStopNames } from './lib/gtfsMatch.js';
import { planFleet, gtfsStopsOnRoute, hourlyFor } from './lib/busFleet.js';
import { gameDateAtLoad } from './lib/gameDate.js';
import { preparePavingTextures } from './materials.js';
import { initSurface, footprintY, surfaceY, baseY } from './lib/surface.js';
import { prepareRoadLanes, startRoadLanes, lanesIfValid } from './roadLanes.js';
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
import { loadCityTiles, createTileCuller } from './hoogkerk.js';
import { loadBuildingsInWorker } from './tileLoader.js';
import { tileWorkerEnabled, buildingPositions } from './lib/tileCodec.js';
import { loadPanden, markPandenInCity, createPandenStream, pandenEmissives } from './panden.js';
import { botsingPolygons, botsingVervangt } from './lib/panden.js';
import { createForumBinnen, forumBaseY, forumBinnenEnabled } from './lib/forumBinnen.js';
import { createTorenUitzicht, torenEnabled } from './lib/torenUitzicht.js';
import { combineWalkables } from './lib/walkables.js';
import { pointInPolygon } from './lib/polygon.js';
import * as THREE from 'three';
import { buildSigns } from './signs.js';
import { modelSegments, nearPois } from './signObstacles.js';
import { buildLandmarks, landmarkCentre } from './landmarks.js';
import { buildFacadeDetails } from './facades.js';
import { buildStreetStyles } from './streetstyles.js';
import { buildCanals } from './canals.js';
import { createBridgeOpen } from './bridgeOpen.js';
import { brugOpenMode } from './lib/bridgeOpenings.js';
import { buildRailways } from './rails.js';
import { createCarMesh } from './car-mesh.js';
import { installCellCull, propCullEnabled } from './cellCull.js';
import { parseClock } from './lib/dayclock.js';
import { createArrow, createTargetMarker } from './arrow.js';
import { buildProps } from './props.js';
import { createVerkiezingsbord } from './verkiezingsbord.js';
import { createPrikbord } from './prikbord.js';
import { buildReclamezuilen } from './reclamezuil.js';
import { buildStoepborden } from './stoepbord.js';
import { buildRaamposters } from './raamposter.js';
import { buildLantaarnposters } from './lantaarnposter.js';
import { buildKunst } from './kunst.js';
import { busStopsAtShelters } from './lib/abriPlacement.js';
import { haltePalen } from './lib/haltepaal.js';
import { stopBoard } from './lib/stopBoard.js';
import { createSiteIndex } from './lib/abriGround.js';
import { createHaltePalen } from './haltepaal.js';
import { buildMarket } from './market.js';
import { createDronken } from './dronken.js';
import { createKerstsfeer } from './kerstsfeer.js';
import { createKerstmarkt } from './kerstmarkt.js';
import { buildFurniture } from './furniture.js';
import { buildVerkeersborden } from './verkeersborden.js';
import { createGrid } from './lib/collision.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { createTraffic, CAR_SPACING } from './lib/traffic.js';
import { flowWeightsFor } from './lib/ndwIntensity.js';
import { createTrafficMeshes } from './traffic.js';
import { taxiOptions } from './lib/taxi.js';
import { bezorgerOptions } from './lib/bezorgers.js';
import { createSeagulls } from './seagulls.js';
import { createRoeken } from './roeken.js';
import { buildPlantsoen } from './plantsoen.js';
import { buildHoornseplas, plasEnabled } from './hoornseplas.js';
import { buildWallAds } from './billboards.js';
import { buildSpandoeken } from './spandoek.js';
import { buildBouwhek } from './bouwhek.js';
import { buildVlaggen } from './vlag.js';
import { getAdAtlas } from './adAtlas.js';
import { createPedestrianSystem } from './pedestrians.js';
import { createPoliceSystem } from './police.js';
import { createWrongWayWatch } from './lib/wrongWay.js';
import { createPedZoneWatch } from './lib/pedZone.js';
import { createHorse } from './horse.js';
import { createBoys } from './boys.js';
import { buildRoadDetails } from './roadDetails.js';
import { buildParkedCars } from './parked.js';
import { buildBuildingDetails } from './buildingDetails.js';
import { createStudents } from './students.js';
import { rectCircles, terraceCircles, createTemporaryObstacles } from './lib/obstacles.js';
import { HORSE } from './lib/horse.js';
import { createRedLight } from './redLight.js';
import { carriagewayTest } from './lib/carriageway.js';
import { buildRampGround, buildUnderpassDecks, liftStatic, liftBuildings } from './terrain.js';
import { rampPaving, groundPavingMaterialFor } from './ground.js';
import { inDiepenring } from './lib/diepenring.js';
import { buildViaducts } from './viaducts.js';
import { createEdge } from './edge.js';
import { loadContext } from './context.js';
import { buildCountryside } from './countryside.js';
import { createTufts } from './tufts.js';
import { landmarkEmissives } from './landmarks-grotemarkt.js';
import { createWaterReflection } from './waterReflection.js';
import { createCarProbe } from './carProbe.js';
import { spiegelMode } from './lib/spiegel.js';
import { waterMode } from './lib/waterReflection.js';
import { getPeople } from './people.js';
import { fpsOpt } from './lib/fpsOpt.js';
import { nightOf } from './lib/crowd.js';
import { lodCamera } from './lib/lodFade.js';
import { createCityLight } from './cityLight.js';
import { createTownLight } from './townLight.js'; // ?licht=2: hemelafscherming, teruggekaatst zonlicht, luchtperspectief (naar Volta)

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

/**
 * Plak b: de statische stad bouwen (laadbalk 35 → 78, laadmetingen `pavingWait` t/m `paint78`), in exact de volgorde
 * van vroeger in main.js: aanmaakvolgorde van three-objecten = sortering (doorzichtig), dus niets herordenen.
 * deps: { scene, renderer, shadowCache, precompile, lt, paintLoading, showFault, data (uit loadCityData),
 *         contextAfter (promise: contextring pas na 'Klaar' + eerste frames), dronkenAudio ({context, hey}),
 *         extraObstacles (() => cirkels; verkeer remt ervoor, bv. de kroketdief) }
 * → { group (de wereldgroep), collisionPolygons, grid, softSets, props, furniture, market, kerstsfeer, kerstmarkt,
 *     traffic, trafficMeshes, peds, boys, students, redLight, parked, police, horse, … } (zie return)
 */
export async function buildCity({ scene, renderer, shadowCache, precompile, lt, paintLoading, showFault, data, contextAfter, dronkenAudio, extraObstacles }) {
  const { city, positions, pandenData, pavingP, graffitiP, lanesP, ndwP, gtfsP } = data;
  let haltePaalen = null; // omrijdbare haltepalen ({step, reset})
  await pavingP; // meestal al klaar; anders schildert pavingTextures() zelf
  lt('pavingWait');
  const softSets = (() => { const list = []; return { add(f) { if (f) list.push(f); }, step(d) { for (const f of list) f.step(d); }, reset() { for (const f of list) f.reset(); }, tidy(x, z) { for (const f of list) f.tidy?.(x, z); } }; })();
  const { group: world, collisionPolygons } = buildWorld(city, positions);
  scene.add(world);
  lt('buildWorld');
  buildCountryside(city, world); // sloten, hekken/schrikdraad, heggen, struiken (per tegel; countryside.js)
  lt('countryside');
  const tufts = createTufts(world.userData.groundMask); // 3D-grasplukjes/bloemen/riet rond de camera (+1 call)
  if (tufts) scene.add(tufts.mesh);
  lt('tufts');
  scene.add(buildLandmarks(city));
  lt('landmarks');
  getAdAtlas().setAreas(city); // reclamegebieden (lib/adAreas.js: binnenstad, winkel-/uitgaansstraten, hoofdroutes) voor de verdeler (lib/adMix.js)
  const brugMode = brugOpenMode(location.search); // ?brugopen=0 = alles statisch, =nu = dichtstbijzijnde brug meteen open
  const canals = buildCanals(city, { movable: brugMode !== 'off' }); // vóór de props: leuninglampen op een val draaien mee (props skipRail)
  const props = buildProps(city, { skipRail: (x, z) => canals.movable?.some((d) => d.model?.moving?.inLeaf(x, z)) });
  scene.add(props.group);
  lt('props');
  const zuilen = buildReclamezuilen(); props.group.add(zuilen.group); collisionPolygons.push(...zuilen.collisionPolygons); // reclamezuilen (src/reclamezuil.js, frame +1 draw call; posters op de gedeelde reclame-atlas); in props.group voor liftStatic en cel-culling
  const stoepborden = buildStoepborden({ city }); props.group.add(stoepborden.group); collisionPolygons.push(...stoepborden.collisionPolygons); // stoepborden (src/stoepbord.js): A-bord op de stoep vóór winkel/horeca, alleen als de zaak open is; frame/posters op de gedeelde reclame-atlas
  const raamposters = buildRaamposters({ city }); props.group.add(raamposters.group); // winkelraamposters (src/raamposter.js): poster in de etalageruit, ~1 op 3 winkel/horeca; posters op de gedeelde reclame-atlas
  const lposters = buildLantaarnposters(props.lampSites ?? []); props.group.add(lposters.group); const cityLight = createCityLight({ renderer, city, lampSites: props.lampSites ?? [], groundAt: surfaceY }); const townLight = createTownLight({ renderer, scene, city, groundAt: surfaceY }); // stadslichtkaart (src/cityLight.js, ?licht=0 = uit): lantaarns/etalages verlichten straat en gevels
  if (props.lamps) { props.lamps.onBreak = (i) => { lposters.breakLamp(i); cityLight?.breakLamp(i); }; props.lamps.onReset = () => { lposters.reset(); cityLight?.reset(); }; } // lantaarnposters (src/lantaarnposter.js, frame +1 draw call; posters op de gedeelde reclame-atlas); volgen de lantaarn-LOD en omrijden
  props.trees?.bake(renderer)?.then((t) => { if (!t) showFault('boom-impostors (verre bomen blijven echt)'); shadowCache?.invalidate('impostors'); }); // boom-impostors: 8 aanzichten per model in één atlas (treeImpostor.js)
  lt('treeImpostors');
  collisionPolygons.push(...props.collisionPolygons);
  const graffiti = buildGraffiti(city, positions, await graffitiP); scene.add(graffiti.group); collisionPolygons.push(...graffiti.collisionPolygons);
  lt('graffiti');
  const signsGroup = buildSigns(city, positions, { extraWalls: modelSegments(pandenData.placements, pandenData.glbs, { near: nearPois(city) }) }); // uitsteeksels van gebakken panden vóór buurborden (signObstacles.js)
  scene.add(signsGroup);
  lt('signs');
  const furniture = buildFurniture(city); scene.add(furniture.group); collisionPolygons.push(...furniture.collisionPolygons);
  const kunst = buildKunst(city); scene.add(kunst.group); collisionPolygons.push(...kunst.collisionPolygons); // OSM-kunstwerken (src/kunst.js)
  lt('furniture');
  const bordenNdw = buildVerkeersborden(city); scene.add(bordenNdw.group); collisionPolygons.push(...bordenNdw.collisionPolygons);
  lt('verkeersborden');
  globalThis.__bordAtlas = { signs: signsGroup.children[0]?.material.map ?? null, borden: bordenNdw.atlas?.texture ?? null }; // dev/test: pixelvergelijking van de borden-atlassen
  const market = buildMarket(city); scene.add(market.group); collisionPolygons.push(...market.collisionPolygons);
  const kerstsfeer = createKerstsfeer({ scene, city, lampSites: props.lampSites ?? [], collisionPolygons }); // lichtsnoeren dwars over winkelstraten, boompjes bij winkeldeuren, kransen aan lantaarns; lazy gebouwd
  if (props.lamps) { const prev = props.lamps.onBreak; props.lamps.onBreak = (i) => { prev?.(i); kerstsfeer.breakLamp(i); }; const prevReset = props.lamps.onReset; props.lamps.onReset = () => { prevReset?.(); kerstsfeer.reset(); }; }
  const kerstmarkt = createKerstmarkt({ scene, city, floor: (x, z) => surfaceY(x, z), collisionPolygons }); // kramen/rad/tunnel/ijsbaan van 27 nov t/m 3 jan; botsing staat uit tot de markt actief is
  lt('market');
  const facadeDetails = buildFacadeDetails(city, positions); scene.add(facadeDetails);
  lt('facadeDetails');
  const buildingDetails = buildBuildingDetails(city); scene.add(buildingDetails);
  lt('buildingDetails');
  scene.add(buildStreetStyles(city));
  const pandenStream = (() => { const byId = new Map(city.buildings.map((b) => [String(b.id), b])); return createPandenStream(pandenData, { interiorOf: (id) => shopInteriorOf(byId.get(id) ?? { id }), onChange: () => shadowCache?.invalidate('panden') }); })(); // gebakken panden: per afstand gestreamd (src/panden.js, lib/pandenStream.js; +3 draw calls)
  scene.add(pandenStream.group); globalThis.__panden.stream = pandenStream.stats;
  { const q0 = new URLSearchParams(location.search), px = Number(q0.get('x')), pz = Number(q0.get('z')); if (q0.has('x') && q0.has('z') && Number.isFinite(px) && Number.isFinite(pz)) pandenStream.prefetch(px, pz); } // spawn-URL: gebakken panden rond de spawn nu al ophalen (preload wacht er straks op)
  lt('streetStyles');
  scene.add(canals.group); collisionPolygons.push(...canals.collisionPolygons);
  const clockHps = parseClock(location.search).hoursPerSecond;
  const brugOpen = createBridgeOpen(canals.movable, {
    mode: brugMode, hps: () => clockHps,
    rail: props.railMoved, railGeometry: props.railMoved?.length ? props.deckLampGeometry() : null, railMaterial: props.railMoved?.length ? props.getLampMaterial() : null, // leuninglampen draaien mee met het val
    traffic: () => traffic.agents, walkers: () => peds.sim.peds, // wie nog op het val staat: de brug laat hen eerst uitrijden/-lopen
    evict: (inside) => { traffic.evict(inside); peds.sim.evict(inside); }, // en wie er dan nog staat, wordt netjes weggezet
  }); scene.add(brugOpen.group); // bruggen gaan open (src/bridgeOpen.js, +1 draw call)
  lt('canals');
  const railways = buildRailways(city); scene.add(railways.group); collisionPolygons.push(...railways.collisionPolygons);
  lt('railways');
  precompile();
  await paintLoading(58, 'Straten en gebouwen bouwen');
  lt('paint58');
  const arrow = createArrow(), targetMarker = createTargetMarker(); scene.add(arrow.mesh, targetMarker.mesh);
  const edge = createEdge(city); scene.add(edge.mesh); const tileCuller = createTileCuller(city, world, loadContext(scene, city, undefined, { after: contextAfter })); // rijgrens + contextring (async) + tegel-culling
  lt('edge+context');
  const lanes = lanesIfValid(await lanesP, city.roads);
  lt('lanesWait');
  let roadGraph = buildRoadGraph(city.roads, { roadAt: carriagewayTest(baseY), turns: city.turnRestrictions, lanes: lanes?.lanes });
  if (lanes && roadGraph.edges.length !== lanes.edges) { console.warn('rijstroken-worker: ander aantal kanten, hoofdthread rekent'); roadGraph = buildRoadGraph(city.roads, { roadAt: carriagewayTest(baseY), turns: city.turnRestrictions }); }
  if (new URLSearchParams(location.search).get('debug') === '1') globalThis.__roadGraph = roadGraph; // dev/test: worker- vs hoofdthreadrijstroken vergelijken
  lt('roadGraph');
  await paintLoading(62, 'Wegennet'); // de bouw tussen 58 en 78 (~3 s) in stukken: de laadbalk blijft lopen
  const flow = flowWeightsFor(roadGraph, city.roads, await ndwP, CAR_SPACING); // NDW-ijking van de drukte per weg
  lt('ndwFlow');
  if (new URLSearchParams(location.search).get('debug') === '1') console.info('[ndw] gekoppeld', flow?.matched.length ?? 0, 'meetpunten,', flow?.inherited ?? 0, 'kanten geërfd');
  const traffic = createTraffic(roadGraph, { flowWeights: flow?.weights ?? null, cars: Math.min(400, Number(new URLSearchParams(location.search).get('cars'))) || undefined, buses: city.busRoutes ?? [], stops: busStopsAtShelters(city), signals: (city.props ?? []).filter((p) => p.kind === 'signal'), center: null, ...taxiOptions(city, location.search), ...bezorgerOptions(city, location.search) }), trafficMeshes = createTrafficMeshes(traffic, createCarMesh); scene.add(trafficMeshes.group);
  lt('traffic');
  await paintLoading(66, 'Verkeer plaatsen');
  { // GTFS-haltes zonder bushokje: haltepaal aan de stoeprand, binnen het speelgebied, met naambord (+2 draw calls)
    const gtfs = await gtfsP;
    const palen = haltePalen(city.busRoutes, busStopsAtShelters(city), 25, { site: createSiteIndex(city), playArea: city.playArea ?? null });
    for (const p of palen) p.board = gtfs && p.idx >= 0 ? stopBoard(gtfs, p.idx) : [];
    globalThis.__haltepalen = palen; // dev/test: posities van de palen
    const paal = createHaltePalen(palen); if (paal) { scene.add(paal); haltePaalen = paal.userData.fall; collisionPolygons.push(...paal.userData.collisionPolygons); }
  }
  const peds = createPedestrianSystem(city); scene.add(peds.group);
  lt('pedestrians');
  const boys = createBoys(city); // twee jongens (8 en 10) in de Kerkstraat bij nr. 86
  lt('boys');
  const students = createStudents(city, positions, { obstacles: collisionPolygons }); scene.add(students.group); collisionPolygons.push(...students.collisionPolygons); // studentenverenigingen: spandoeken + studenten met bier (+2 draw calls); bierfiets botst
  lt('students');
  const redLight = createRedLight(city, positions); globalThis.__gtaRedLight = redLight; scene.add(redLight.group); collisionPolygons.push(...redLight.collisionPolygons); // rosse buurt Nieuwstad: raamvitrines, neon, scooters, kijkers (+4 draw calls)
  lt('redLight');
  const roadDetailsGroup = buildRoadDetails(city).group; scene.add(roadDetailsGroup);
  lt('roadDetails');
  const parked = buildParkedCars(city, collisionPolygons, createCarMesh, carriagewayTest(baseY)); scene.add(parked.group); collisionPolygons.push(...parked.collisionPolygons);
  if (shadowCache) for (const k of ['remove', 'add']) { const f = parked[k]; parked[k] = (...a) => { shadowCache.invalidate('geparkeerd'); return f(...a); }; } // instance weg/erbij: statische schaduw opnieuw
  lt('parked');
  // Brugopritten (terrain.js): statische grondobjecten op het hoogteveld leggen, grondlap over de opritten (+1 draw call).
  // Wat al op surfaceY/footprintY staat (verkeer, voetgangers, geparkeerde auto's, terrassen) loopt vanzelf mee.
  for (const [obj, maxHeight] of [[world, 1.5], [props.group, Infinity], [furniture.group, Infinity], [bordenNdw.group, Infinity], [railways.group, Infinity], [roadDetailsGroup, Infinity], [edge.mesh, Infinity]]) liftStatic(obj, { maxHeight, maxEdge: 4 });
  // panden aan een bruggenhoofd op de oprit (niet ~1 m erin), met wat aan hun gevels hangt (zelfde veld, per vertex)
  liftBuildings(world, { tallOnly: true });
  for (const obj of [facadeDetails, buildingDetails, signsGroup, graffiti.group]) liftBuildings(obj);
  lt('liftStatic');
  await paintLoading(70, 'Straten afwerken');
  const rampGround = city.ground?.length
    ? buildRampGround(city, groundPavingMaterialFor(), { paving: rampPaving(inDiepenring) }) // bestrating, geen effen lap
    : buildRampGround(city, world.getObjectByName('grondvlak')?.material ?? new THREE.MeshLambertMaterial({ color: '#8a8478' }));
  if (rampGround) world.add(rampGround);
  const underDecks = buildUnderpassDecks(new THREE.MeshLambertMaterial({ color: '#9a968e' })); // dekplaat boven onderdoorgangen (+1 draw call)
  if (underDecks) world.add(underDecks);
  const viaducts = buildViaducts(city); world.add(viaducts.group); collisionPolygons.push(...viaducts.collisionPolygons); // spoorviaducten: landhoofden, pijlers, borstweringen, keermuren (+1 draw call, lib/railViaducts.js)
  lt('rampGround');
  const billboards = buildWallAds(city, signsGroup.userData.rects, signsGroup.userData.frontIndex); // gevel- en vrijstaande billboards (campagnesysteem)
  scene.add(billboards.group);
  const spandoeken = buildSpandoeken(city); // straat- en gevelspandoeken (banner 3:1, gedeelde atlas)
  scene.add(spandoeken.group);
  const bouwhek = buildBouwhek(city); scene.add(bouwhek.group); collisionPolygons.push(...bouwhek.collisionPolygons); // bouwhekken met reclamedoeken (src/bouwhek.js; 0 extra draw calls)
  const vlaggen = buildVlaggen(city); // mast- en gevelvlaggen (flag 2:3, wapperen in de vertex-shader, gedeelde atlas)
  scene.add(vlaggen.group);
  lt('wallAds');
  // gedeelde reclame-atlas (src/adAtlas.js): alle postervlakken (abri, zuil, verkiezingsbord, lantaarn, billboard) in 2 meshes
  // (`reclame-posters`, `reclame-billboards`) en alle constructies in 1 BatchedMesh (`reclame-frames`); vóór de cel-culling
  const ads = getAdAtlas();
  const verkiezing = createVerkiezingsbord({ scene, ads });
  createPrikbord({ scene, ads }); // prikbord: kurkborden met flyers (aan gevels + Vismarkt)
  ads.build(scene);
  lt('reclame');
  if (propCullEnabled()) globalThis.__propcull = installCellCull(scene, { roots: [props.group, furniture.group, bordenNdw.group, billboards.group], shared: new Set([props.lampMaterial]) }); // culling per cel (cellCull.js)
  lt('propcull');
  await paintLoading(74, 'Straten afwerken');
  const gulls = createSeagulls(city); scene.add(gulls.group);
  const roekenAt = new URLSearchParams(location.search).get('roeken') === '0' ? null : landmarkCentre(city, 'martinitoren');
  const roeken = roekenAt ? createRoeken({ x: roekenAt.x, y: surfaceY(roekenAt.x, roekenAt.z), z: roekenAt.z }) : null; // roeken boven de Martinitoren (+1 draw call, ?roeken=0 = uit)
  if (roeken) scene.add(roeken.mesh);
  lt('gulls');
  const plantsoen = plantsoenEnabled(location.search) ? buildPlantsoen(city) : null; // Noorderplantsoen: struiken, rozen, riet, watervogels
  if (plantsoen) { scene.add(plantsoen.group); collisionPolygons.push(...plantsoen.collisionPolygons); } // + lantaarns, terras, festival (src/festival.js)
  lt('plantsoen');
  const plas = plasEnabled(location.search) ? buildHoornseplas(city) : null; // Hoornseplas: strandleven, zwemmers, bootjes (+4)
  if (plas) scene.add(plas.group);
  lt('hoornseplas');
  // omrijdbare sets van overige bronnen (zuilen, stoepborden, markt, bouwhek, ...): step/reset/tidy (lib/softHit.js)
  softSets.add(zuilen.fall); softSets.add(stoepborden.fall); softSets.add(market.fall); softSets.add(bouwhek.fall); softSets.add(graffiti.fall); softSets.add(redLight.fall); softSets.add(canals.fall); softSets.add(plantsoen?.fall);
  const grid = createGrid(collisionPolygons, 50);
  kerstsfeer.attachGrid(grid); kerstmarkt.attachGrid(grid); // lazy gebouwde kerstpolygonen (bomen, kramen) komen er alsnog in
  const dronken = createDronken({ scene, city, floor: (x, z) => surfaceY(x, z), collisionGrid: () => grid, audio: dronkenAudio, search: location.search });
  lt('grid');
  peds.setGrid(grid);
  const police = createPoliceSystem(city, grid); scene.add(police.group); shadowCache?.addDynamic(police.group);
  lt('police');
  const wrongWay = createWrongWayWatch(city.roads);
  const pedZone = createPedZoneWatch(city.roads);
  const horse = createHorse(city, { police }); scene.add(horse.group); shadowCache?.addDynamic(horse.group); // Haflinger in de Kerkstraat (Hoogkerk); botst via police.nearbyRects
  { // obstakels: verkeer remt voor paard en bierfiets, voetgangers lopen om terrassen, bierfiets en paard heen (lib/obstacles.js)
    const bikeCircles = students.beerbikes.flatMap((b) => rectCircles(b.x, b.z, b.heading, b.len, b.wid));
    const hs = horse.sim?.state, horseCircles = () => (hs ? rectCircles(hs.x + Math.sin(hs.heading) * HORSE.rectForward, hs.z - Math.cos(hs.heading) * HORSE.rectForward, hs.heading, HORSE.length, HORSE.width) : []);
    traffic.setObstacles(() => bikeCircles.concat(horseCircles(), extraObstacles())); // + de wegrennende kroketdief (src/snackcorner.js)
    peds.setBlockers(terraceCircles(market.terraces).concat(bikeCircles), horseCircles);
    peds.setTemporary([createTemporaryObstacles(market.obstaclePolys), createTemporaryObstacles(kerstmarkt.obstaclePolys)]); // kramen: alleen een hindernis als de markt staat
    traffic.setHolds(brugOpen.holds); peds.sim.setGates(brugOpen.gates); peds.crowd.setGates(brugOpen.gates); // open brug: wachten vóór de slagboom
  }
  lt('wrongWay+horse');
  precompile();
  await paintLoading(78, 'Verkeer plaatsen');
  lt('paint78');
  let frame = null; // per-frame-afhankelijkheden (attachFrame)
  return { group: world, collisionPolygons, grid, softSets, tufts, canals, props, stoepborden, graffiti, signsGroup, furniture, kunst, bordenNdw,
    market, kerstsfeer, kerstmarkt, pandenStream, brugOpen, railways, arrow, targetMarker, edge, tileCuller, traffic, trafficMeshes, haltePaalen,
    peds, boys, students, redLight, parked, billboards, ads, verkiezing, gulls, roeken, plantsoen, plas, dronken, police, wrongWay, pedZone, horse,
    /** Plak c: avondverlichting aanmelden bij de dagcyclus (zelfde volgorde als vroeger in main.js, na env.applyStartHours). */
    attachDay(day) {
      if (canals.houseboatGlow) day.registerEmissive(canals.houseboatGlow, 1.1); // woonbootramen branden 's nachts
      if (canals.bridgeGlow) day.registerEmissive(canals.bridgeGlow, 1.4); // brugseinen en brugwachtershuisjes branden 's nachts
      if (props.lampMaterial) day.registerEmissive(props.lampMaterial, 1.4); // lantaarns branden 's nachts
      if (props.abriGlowMaterial) day.registerEmissive(props.abriGlowMaterial, 1.0); // abri: lichtstrook, dakrand en DRIS-scherm 's nachts
      if (plantsoen?.lightMaterial) day.registerEmissive(plantsoen.lightMaterial, plantsoen.lightOn); // parklantaarns, lichtsnoeren, festival ('s avonds)
      verkiezing.useDay(day); // verkiezingsborden: alleen in de weken rond een stemdag (speldatum)
      ads.setDate(day.date); // campagnekeuze op de speldatum; na middernacht opnieuw (alleen als campagnes een datum hebben)
      day.onDayChange((date) => ads.setDate(date));
      day.registerEmissive(ads.materials.portrait, 0.85); // abri's en zuilen verlicht (per vlak; verkiezing/lantaarn niet)
      day.registerEmissive(ads.materials.wide, 0.85); // billboards verlicht
      if (market.glowMaterial) day.registerEmissive(market.glowMaterial, 1.6); // terrasheaters gloeien 's avonds
      for (const [m, on] of [...landmarkEmissives(), ...pandenEmissives()]) day.registerEmissive(m, on); // Martinitoren, -kerk en Stadhuis aangelicht
      day.registerHeadlights(police); // politie: koplampen/achterlichten gloeien 's nachts
      day.registerHeadlights(trafficMeshes); // koplampen + lichtvlek van het verkeer 's avonds
    },
    /**
     * Plak c: spiegelreflectie in het grachtwater (src/waterReflection.js; ?water=0 oud, ?water=sky alleen lucht, ?waterres=0.35,
     * ?waterfar=450). Mensen, meeuwen, regen/sneeuw, pollen en regen-extra's niet in de spiegel. → waterRefl of null.
     */
    attachWater({ sun, weather, snow, rainExtras, warmCam }) {
      const waterInfo = world.userData.water, wMode = waterMode(location.search), q = new URLSearchParams(location.search);
      const v2 = spiegelMode(location.search) === 2; // ?spiegel=2: Volta-spiegelingen (water + cubemap voor lak/ruiten)
      const waterRefl = waterInfo && wMode !== 'off' ? createWaterReflection({
        renderer, scene, sun, weather, material: waterInfo.material, positions: waterInfo.positions, mode: wMode,
        scale: Math.min(1, Math.max(0.15, +(q.get('waterres') ?? 0.5) || 0.5)), far: +(q.get('waterfar') ?? 450) || 450,
        v2, occlusion: q.get('wq') !== '0', probe: v2 && q.get('probe') !== '0' ? createCarProbe({ renderer, scene }) : null, // ?wq=0 / ?probe=0: meting
      }) : null;
      if (waterRefl) {
        if (v2) { window.__probe = waterRefl.probe?.stats; window.__spiegel = waterRefl; } // dev/meting: setV2, probe.setEnabled
        waterRefl.exclude(getPeople().group, gulls.group, weather.points, snow.mesh, tufts?.mesh, ...(rainExtras?.meshes ?? []));
        window.__water = waterRefl.stats;
        waterRefl.precompile(warmCam);
      }
      return waterRefl;
    },
    /**
     * Plak d: per frame de levende stad. `attachFrame` één keer vóór de framelus (safe, game, day, camera, onFoot, car, audio
     * en de in main.js gemaakte rainExtras/dieren/vliegtuig/snackcorner). `update(dt, now)` direct na env.lateUpdate,
     * `updateMeshes(now, alpha)` na render.followSun (alpha = interpolatie tussen vaste stappen). De volgorde is die van
     * vroeger in main.js en moet zo blijven: hij bepaalt de Math.random-volgorde (A/B-beeld).
     */
    attachFrame(deps) { frame = deps; },
    update(dt, now) {
      const { safe, game, day, camera, onFoot, car, audio, rainExtras, dieren, vliegtuig, snackcorner } = frame;
      safe('stadslicht', () => cityLight?.update(camera.position, scene.userData.dayMode, scene.userData.dayHours));
      if (townLight) safe('stadslicht-dag', () => townLight.update(camera.position, scene.userData.dayMode));
      safe('rosse-buurt-licht', () => redLight.update(nightOf(scene.userData.dayMode)));
      if (roeken) safe('roeken', () => roeken.update(now / 1000, scene.fog?.color, nightOf(scene.userData.dayMode)));
      safe('regen', () => rainExtras?.update(dt, camera));
      safe('meeuwen', () => gulls.update(dt));
      safe('plantsoen', () => plantsoen?.update(dt, camera, day.hours, { date: day.date, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, speed: onFoot.active ? 0 : Math.abs(car.speed) / 6 }));
      safe('hoornseplas', () => plas?.update(dt, camera, { month: day.date.m, hours: day.hours, rain: scene.userData.rain ?? 0 }));
      safe('markt', () => market.update({ hours: day.hours, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, dt, paused: game.paused }));
      safe('kerstmarkt', () => kerstmarkt.update({ date: day.date, hours: day.hours, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, dt, night: nightOf(scene.userData.dayMode), paused: game.paused }));
      safe('kerstsfeer', () => kerstsfeer.update({ date: day.date, night: nightOf(scene.userData.dayMode), camera }));
      safe('dronken', () => dronken.update({ dt, camera, hours: day.hours, car: onFoot.active ? null : { x: car.x, z: car.z, speed: car.speed }, paused: game.paused }));
      safe('dieren', () => dieren?.update({ dt, camera, player: onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z, inCar: false } : { x: car.x, z: car.z, inCar: true }, hours: day.hours, date: day.date, rain: scene.userData.rain ?? 0, paused: game.paused }));
      safe('vliegtuig', () => vliegtuig.update({ dt: game.paused ? 0 : dt, camera, hours: day.hours }));
      safe('snackcorner', () => snackcorner.update({ dt, camera, player: onFoot.active ? onFoot.actor : null, paused: game.paused, hours: day.hours }));
      safe('meubilair', () => furniture.update?.(traffic.time));
      safe('paard', () => horse.update(game.paused ? 0 : dt, onFoot.actor, audio));
      lodCamera.value?.set(camera.position.x, 0, camera.position.z); // schaduwdither van de tegel-LOD (lib/lodFade.js)
      safe('tegels', () => tileCuller.update(camera.position.x, camera.position.z)); // Hoogkerk-tegels in detail rond de camera (ook in inspectie)
      safe('pollen', () => tufts?.update(camera.position.x, camera.position.z));
    },
    updateMeshes(now, alpha) {
      const { safe, camera } = frame;
      safe('bomen', () => props.trees?.update(camera.position, now / 1000)); // boom-LOD (vertakt < 120 m) + wind
      safe('verkeer-mesh', () => trafficMeshes.update(alpha, now / 1000, fpsOpt() ? camera.position : null, camera)); // na de camera-update: culling per instance met de camerastand van dit frame (lib/trafficCull.js, ?trafficcull=0 = uit)
      safe('mensen', () => getPeople().update(camera, alpha, now)); // voetgangers + fietsers (VAT-figuren, LOD op cameraafstand)
    },
  };
}
