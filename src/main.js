import { createSnow } from './snow.js'; // EERST: installeert de centrale sneeuwpatch op Material.prototype (vóór alle materialen)
import * as THREE from 'three';
import { buildSigns } from './signs.js';
import { modelSegments, nearPois } from './signObstacles.js';
import { buildGraffiti, startGraffitiAtlas } from './graffiti.js';
import { buildWorld, loadBuildings } from './world.js';
import { decodeStyles, applyFacadeStyles } from './lib/facadeStyleData.js';
import { loadStreetRefs, applyStreetRefsToCity } from './straatref.js';
import { loadShopInteriors, setShopInteriors, shopInteriorOf } from './shopInterior.js';
import { validateBuildings, decodeBuildings } from './lib/bag.js';
import { buildLandmarks, landmarkCentre } from './landmarks.js';
import { landmarkEmissives } from './landmarks-grotemarkt.js';
import { buildFacadeDetails } from './facades.js';
import { buildStreetStyles } from './streetstyles.js';
import { buildCanals } from './canals.js';
import { createBridgeOpen } from './bridgeOpen.js';
import { createBoten } from './boten.js';
import { RO_SUNKEN, SHADOW_ONLY } from './layers.js';
import { brugOpenMode } from './lib/bridgeOpenings.js';
import { buildRailways } from './rails.js';
import { createTrains } from './trains.js';
import { createOv } from './ov.js'; // meerijden in de bus (E), halteomroep, reizigers op het perron (?ov=0 = uit)
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGeluid, geluidEnabled } from './geluid.js';
import { createCarMesh, createSwappableCarMesh } from './car-mesh.js';
import { createVehicleSwap } from './vehicles.js';
import { createInteractions } from './interactions.js';
import { createInteractionSystem } from './interactionSystem.js';
import { BASE_FOV, drivingFov } from './lib/viewMode.js';
import { createFootprintIndex, clearDistance } from './lib/facadeAnchors.js';
import { abriItems, facadeItems, plateItems, bannerItems, kunstItems, bridgeItems, adItems } from './lib/interactSources.js';
import { getLandmarkInfo } from './lib/landmarkInfo.js';
import { createSky, skyEnvironment } from './sky.js';
import { createDayCycle } from './daycycle.js';
import { createGuard, guardedLoop } from './lib/guard.js';
import { createFramePerf, createGpuTimer } from './lib/framePerf.js';
import { fastBatchedCull } from './batchedCull.js';
import { skipInShadowPass, SHADOW_PASS_SKIP } from './shadowPass.js';
import { installShadowCache } from './shadowCache.js';
import { shadowCacheEnabled } from './lib/shadowCache.js';
import { installCellCull, propCullEnabled } from './cellCull.js';
import { fpsOpt } from './lib/fpsOpt.js';
import { formatClock, pedestrianDensity, trafficDensity, bikeDensity, busDensity, parseClock } from './lib/dayclock.js';
import { nightOf } from './lib/crowd.js';
import { terraceDiners } from './lib/terraceMix.js';
import { getLitMaterials, preparePavingTextures } from './materials.js';
import { createChaseCamera, createDragOrbit } from './camera.js';
import { createCamClip, cityPrismSource, ringBase, camClipEnabled } from './lib/camClip.js';
import { cityEpoch } from './lib/cityVersion.js';
import { createChangelog } from './changelog.js';
import { createBigMap } from './bigmap.js';
import { createFreeCam } from './freecam.js';
import { createHelpOverlay } from './helpOverlay.js';
import { createMenu } from './menu.js';
import { createHud } from './hud.js';
import { createVerken } from './verken.js';
import { createAnsicht } from './ansicht.js';
import { createVideoRec } from './videoRec.js'; // video-opname (toets Y), downloadt direct
import { createNavigatie, navigatieEnabled } from './navigatie.js'; // navigatie & delen (leuven.site, MIT): gouden lijn, wandelroutes
import { createBewaren } from './bewaren.js'; // deel-link, terugkeerpunt, kijkinstellingen, tips, voortgang
import { loadLandmarkInfo } from './lib/landmarkInfo.js';
import { createMonumentSign } from './monumentSign.js';
import { LANDMARK_SPOT, RING_RADIUS, pickTarget, createMission, isArrived, scoreFor, distanceTo, kindFor, pickLandmarkTarget, missionText, missionResultText, photoProgress, LANDMARK_NAMES } from './lib/missions.js';
import { comboMultiplier, driftPoints, loadHighscores, saveHighscore } from './score.js';
import { createArrow, createTargetMarker } from './arrow.js';
import { insideRing } from './lib/playArea.js';
import { returnPoints, usableReturn } from './lib/returnPoint.js';
import { loadResume, saveResume, resumeState, wantsResume, resumeDate } from './lib/devResume.js';
import { createDevNotes } from './devNotes.js';
import { applyPlaceFixes } from './lib/placeFixes.js';
import { createMissionUi } from './missions-ui.js';
import { createCar, stepCar, tuningFor } from './lib/car.js';
import { wheelFootprint } from './lib/carModels.js';
import { interpolatePose } from './lib/pose.js';
import { buildProps } from './props.js';
import { createVerkiezingsbord } from './verkiezingsbord.js';
import { createPrikbord } from './prikbord.js';
import { buildReclamezuilen } from './reclamezuil.js';
import { buildStoepborden } from './stoepbord.js';
import { buildRaamposters } from './raamposter.js';
import { buildLantaarnposters } from './lantaarnposter.js';
import { buildKunst } from './kunst.js';
import { busStopsAtShelters } from './lib/abriPlacement.js';
import { busLabels, applyGtfsStopNames } from './lib/gtfsMatch.js';
import { planFleet, gtfsStopsOnRoute, hourlyFor } from './lib/busFleet.js';
import { haltePalen } from './lib/haltepaal.js';
import { stopBoard } from './lib/stopBoard.js';
import { createSiteIndex } from './lib/abriGround.js';
import { createHaltePalen } from './haltepaal.js';
import { buildMarket } from './market.js';
import { createDronken } from './dronken.js'; // twee dronken studenten bij de bomen tegenover Vindicat ('s nachts); ?dronken=1|0
import { kerstStartHours } from './lib/kerstsfeer.js';
import { createKerstsfeer } from './kerstsfeer.js'; // kerstsfeer binnenstad: lichtsnoeren, boompjes, kransen (aan/uit/auto, ?kerst=1|0)
import { createKerstmarkt } from './kerstmarkt.js'; // Winterstad op de Grote Markt (leuven.site kerstmarkt, MIT); ?kerstmarkt=1|0
import { marketStandsAt, nextMarketVisit } from './lib/marketSchedule.js';
import { buildFurniture } from './furniture.js';
import { buildVerkeersborden } from './verkeersborden.js';
import { createGrid, resolveCollisions, lastImpact, takeBroken, pointBlocked } from './lib/collision.js';
import { dispatchBreak } from './lib/breakable.js';
import { shakeFor, shakeDecay } from './lib/softHit.js';
import { takeKnocks } from './lib/knockdown.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { createTraffic, CAR_SPACING } from './lib/traffic.js';
import { flowWeightsFor } from './lib/ndwIntensity.js';
import { createTrafficMeshes } from './traffic.js';
import { taxiOptions } from './lib/taxi.js';
import { bezorgerOptions } from './lib/bezorgers.js';
import { createWeather } from './weather.js';
import { createRainExtras } from './rainExtras.js';
import { parseWeer, weatherForDate } from './lib/rain.js';
import { createWaterReflection } from './waterReflection.js';
import { waterMode } from './lib/waterReflection.js';
import { parseDateParam, formatDate, addDays } from './lib/sun.js';
import { dayTypeOf, weekdayLife } from './lib/dayType.js';
import { createShopHours } from './shopHours.js';
import { rainOnDate } from './lib/season.js';
import { createSeagulls } from './seagulls.js';
import { createWind } from './wind.js';
import { createRoeken } from './roeken.js';
import { buildPlantsoen } from './plantsoen.js';
import { createVliegtuig } from './vliegtuig.js'; // reclamevliegtuig met sleepbanner en grappige teksten; ?vliegtuig=1 meteen, ?vliegtuig=0 uit
import { createDieren } from './dieren.js'; // duiven, eenden, vlinders, carillon, orgel (leuven.site)
import { dierenEnabled } from './lib/dieren.js';
import { buildHoornseplas, plasEnabled } from './hoornseplas.js';
import { buildWallAds } from './billboards.js';
import { buildSpandoeken } from './spandoek.js';
import { buildBouwhek } from './bouwhek.js';
import { buildVlaggen } from './vlag.js';
import { getAdAtlas } from './adAtlas.js';
import { initLang, t } from './strings.js';
import { addPhotoFacades } from './photofacades.js';
import { createExtras, resolveCarKind, chaseFor } from './extras.js';
import { createPedestrianSystem } from './pedestrians.js';
import { getPeople } from './people.js';
import { createPoliceSystem } from './police.js';
import { createWrongWayWatch, WRONG_WAY } from './lib/wrongWay.js';
import { createPedZoneWatch } from './lib/pedZone.js';
import { createHorse } from './horse.js';
import { createBoys } from './boys.js';
import { buildRoadDetails } from './roadDetails.js';
import { buildParkedCars } from './parked.js';
import { setupDepth } from './depth.js';
import { createOnFootSystem } from './player.js';
import { buildBuildingDetails } from './buildingDetails.js';
import { createFpsCounter } from './fps.js';
import { createDynRes, effectiveRatio } from './lib/dynRes.js';
import { createPost } from './post.js';
import { parsePostParam, postConfig, postSizes } from './lib/post.js';
import { loadSettings } from './menu.js';
import { installContextGuard } from './contextLoss.js';
import { createEco } from './lib/ecoMode.js';
import { createStudents } from './students.js';
import { rectCircles, terraceCircles, createTemporaryObstacles } from './lib/obstacles.js';
import { HORSE } from './lib/horse.js';
import { createRedLight } from './redLight.js';
import { initSurface, footprintPose, footprintY, surfaceY, baseY, liftY, groundLowY } from './lib/surface.js';
import { carriagewayTest } from './lib/carriageway.js';
import { prepareRoadLanes, startRoadLanes, lanesIfValid } from './roadLanes.js';
import { createUnstuck } from './unstuck.js';
import { createBikeRide, ridingEnabled } from './rideBike.js';
import { createGlijden } from './glijden.js';
import { createVervoer } from './vervoer.js'; // direct wisselen 1–4 + Verken 'Doen' (lib/vervoer.js, lib/activiteiten.js)
import { parseVervoer } from './lib/vervoer.js'; // paragliden + longboard zoals in leuven.site (MIT)
import { createLevend } from './levend.js'; // levende stad: bellen, praten, terugzwaaien (leuven.site, MIT; ?levend=0 = uit)
import { rushFactor } from './lib/levend.js';
import { createMinigames } from './minigames.js'; // friet inpakken bij een snackbar, koffie zetten in een café (leuven.site, MIT; ?minigames=0 = uit)
import { createSnackcorner } from './snackcorner.js'; // Big Snack Hoek: kroketdief + bedelaar (?snackcorner=1 meteen, =0 uit)
import { createBewegen } from './bewegen.js'; // springen + tokkelbaan (leuven.site, MIT; ?bewegen=0 = uit)
import { createRideSmoother } from './lib/rideSmooth.js';
import { buildRampGround, buildUnderpassDecks, liftStatic, liftBuildings } from './terrain.js';
import { applyPaving } from './lib/paving.js';
import { applyGroundProfiles, isRaised, kerbCarriage } from './lib/groundSurface.js';
import { inrittenFor } from './lib/inritten.js';
import { rampPaving, groundPavingMaterialFor } from './ground.js';
import { inDiepenring } from './lib/diepenring.js';
import { createLiftField } from './lib/ramps.js';
import { railViaductsFor } from './lib/railViaducts.js';
import { plantsoenEnabled, PARK_POLY, isParkWater, plantingOf, parkTerrainFor } from './lib/plantsoen.js';
import { festivalEnabled } from './lib/festival.js';
import { preparePark } from './lib/plantsoenDecor.js';
import { decodeTerrain } from './lib/plantsoenTerrain.js';
import { buildViaducts } from './viaducts.js';
import { createEdge } from './edge.js';
import { loadContext } from './context.js';
import { lodCamera } from './lib/lodFade.js';
import { decodeGround, assignGroundTiles } from './lib/bgt.js';
import { loadCityTiles, playEdgeBrake, clampToPlay, createTileCuller } from './hoogkerk.js';
import { buildCountryside } from './countryside.js';
import { createTufts } from './tufts.js';
import { createLoadTimer } from './lib/loadTiming.js';
import { loadBuildingsInWorker } from './tileLoader.js';
import { tileWorkerEnabled, buildingPositions } from './lib/tileCodec.js';
import { loadPanden, markPandenInCity, createPandenStream, pandenEmissives } from './panden.js'; // gebakken panden (docs/panden.md)
import { botsingPolygons, botsingVervangt } from './lib/panden.js';
import { createForumBinnen, forumBaseY, forumBinnenEnabled } from './lib/forumBinnen.js'; // Forum van binnen (docs/panden/forum.md)
import { createForumInterior, createForumPeople } from './forumBinnen.js';
import { createTorenUitzicht, torenEnabled } from './lib/torenUitzicht.js'; // Martinitoren beklimmen (docs/panden/martinitoren.md)
import { createTorenUitzicht3D } from './torenUitzicht.js';
import { combineWalkables } from './lib/walkables.js';
import { pointInPolygon } from './lib/polygon.js';
import { parseCamPose, applyCamPose } from './lib/camPose.js';

const FIXED_DT = 1 / 60;
const rideSmooth = createRideSmoother();

const loadingTitle = document.getElementById('title');
const loadingBar = loadingTitle?.querySelector('.loading');
const loadingFill = loadingTitle?.querySelector('.loading-fill');
const loadingStatus = loadingTitle?.querySelector('.loading-status');
const startPrompt = loadingTitle?.querySelector('.press');
const loadingLabel = loadingStatus?.querySelector('.loading-label');
const loadingPct = loadingStatus?.querySelector('.loading-pct');

function loadingProgress(value, label) {
  const percentage = Math.max(0, Math.min(100, Math.round(value)));
  if (loadingFill) loadingFill.style.width = `${percentage}%`;
  loadingBar?.setAttribute('aria-valuenow', String(percentage));
  // label + geanimeerde puntjes (CSS) + percentage; de puntjes blijven staan zodat de animatie doorloopt
  if (loadingLabel) loadingLabel.textContent = label;
  if (loadingPct) loadingPct.textContent = `${percentage}%`;
}

function paintLoading(value, label) {
  loadingProgress(value, label);
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function loadingReady() {
  loadingProgress(100, 'Klaar');
  if (loadingStatus) loadingStatus.textContent = 'Klaar · 100%';
  if (startPrompt) startPrompt.hidden = false;
}

function showError(msg) {
  const el = document.getElementById('error');
  el.style.display = 'grid';
  el.textContent = msg;
  if (loadingStatus) loadingStatus.textContent = 'Laden mislukt';
  loadingBar?.setAttribute('aria-invalid', 'true');
}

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

async function main() {
  const { step: lt, times: loadTimes } = createLoadTimer(); globalThis.__loadTimes = loadTimes; // laadtijd per onderdeel
  const titleReady = {}; titleReady.promise = new Promise((ok) => { titleReady.resolve = ok; }); // na "Klaar" + eerste frame: uitgesteld werk (contextring)
  await paintLoading(4, 'Kaartgegevens laden');
  const pavingP = preparePavingTextures(); // bestratingstexturen in een worker, parallel aan het laden
  const graffitiP = startGraffitiAtlas();
  const lanesPrep = prepareRoadLanes(); // rijstroken-worker nu al opstarten (src/roadLanes.js)
  const ndwP = loadNdwIntensity(); // NDW-drukte nu al ophalen (nodig bij het wegennet, na de bouw) // graffiti-atlas in een worker (OffscreenCanvas): geen raster in het laadframe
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
  catch (e) { showError(`Kaart kon niet laden (${e.message}). Draai: npm run build:city`); return; }
  await loadLandmarkInfo(city); // Wikidata-namen en infokaartjes (optioneel; ontbreekt het bestand dan leeg)
  city.parkingBays = await parkingP;
  const groundBuf = await groundP;
  city.parkTerrain = decodeTerrain(await terrainP); // null = vlak
  city.ground = groundBuf ? assignGroundTiles(decodeGround(groundBuf), city.core) : [];
  try { positions = tileWorker ? buildingPositions(await bldP, city.buildings) : decodeBuildings(await bldP, city.buildings); validateBuildings(city, positions.length); } // v5 of v6 (gecomprimeerd)
  catch (e) { showError(`Gebouwen konden niet laden (${e.message}). Draai: npm run build:city`); return; }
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
  let haltePaalen = null; // omrijdbare haltepalen ({step, reset})
  let gameDayType = 'wk', fleetLabels = [];
  { // GTFS: officiële haltenamen op de abri's en echt lijnnummer + bestemming op de bussen (OSM blijft terugval)
    const gtfs = await gtfsP;
    if (gtfs) applyGtfsStopNames(city.props ?? [], gtfs, 40, city.busRoutes ?? []);
    const labels = busLabels(city.busRoutes ?? [], gtfs);
    const q0 = new URLSearchParams(location.search); // speldatum al hier nodig: dagtype (wk/sa/su) bepaalt de busfrequentie
    const date0 = resumeDate(q0, import.meta.env.DEV && wantsResume(q0) ? loadResume(sessionStorage) : null);
    gameDayType = dayTypeOf(parseDateParam(date0 ? `?date=${date0}` : ''));
    fleetLabels = labels;
    const hourly = hourlyFor(labels, gameDayType);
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
    const { index, replaced } = applyGroundProfiles(city, { lifted: (x, z) => lf.lift(x, z) > 0.03 }) // rand van een lift (< 3 cm) is bijna coplanair met de BGT: BGT tekent;
    city.groundCover = { at: index.at, replaced }; // voor trottoirbanden en markering (roadDetails.js)
    // afgeschuinde inritten/oversteken: verlaagde band + hellingen (lib/inritten.js, puur; surface.js en roadDetails.js lezen city.inrit)
    city.inrit = inrittenFor(city.ground, index, { markings: city.markings, isRaised, isCarriage: kerbCarriage, skip: (x, z) => lf.lift(x, z) > 0.005 });
  }
  lt('applyGroundProfiles');
  initSurface(city); // hoogte van het bovenste oppervlak: voertuigen en voeten staan niet op y = 0 (lib/surface.js)
  const lanesP = startRoadLanes(lanesPrep, city); // rijstrookliggingen in een worker, parallel aan de bouw hieronder (src/roadLanes.js; ?roadworker=0 = hier)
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

  // Wereldbrede depth-precision; valt in Three.js automatisch terug als EXT_clip_control ontbreekt (zie src/depth.js).
  // post-processing (src/post.js): ?post=0 = oude directe render, ?post=ao,bloom,agx,cas[,msaa] = losse stappen; anders per kwaliteit.
  // Met post tekent de scène in een eigen (MSAA-)doel; het canvas zelf heeft dan geen MSAA nodig.
  const postParam = parsePostParam(new URLSearchParams(location.search).get('post'));
  const renderer = new THREE.WebGLRenderer({ antialias: !postConfig(loadSettings().quality, postParam), reversedDepthBuffer: true });
  renderer.info.autoReset = false; // meerdere render()-aanroepen per frame (post): telling per frame in frameStep
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  document.getElementById('app').appendChild(renderer.domElement);
  installContextGuard(renderer.domElement); // contextverlies: melding + herladen (src/contextLoss.js)

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b8c6d4');
  scene.fog = new THREE.Fog('#b8c6d4', 350, 1100);
  const hemi = new THREE.HemisphereLight('#dfe8f2', '#8a7f72', 2.6), ambient = new THREE.AmbientLight('#ffffff', 0.5);
  scene.add(hemi, ambient);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-180, 220, 140); // laag in het zuidwesten: zijlicht op gevels
  sun.castShadow = true;
  sun.shadow.camera.layers.enable(SHADOW_ONLY); // verborgen speler in fiets-FP werpt nog schaduw
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -250;
  sun.shadow.camera.right = sun.shadow.camera.top = 250;
  sun.shadow.camera.far = 1200;
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2;
  sun.shadow.blurSamples = 8;
  scene.add(sun, sun.target);
  setupDepth(renderer, sun);
  const SUN_OFFSET = sun.userData.offset = sun.position.clone(); // daycycle past dit aan
  // schaduwcache (src/shadowCache.js): statische kaart alleen hertekenen als nodig + kleine kaart voor bewegende werpers; ?shadowcache=0 = uit
  const shadowCache = shadowCacheEnabled() ? installShadowCache(renderer, scene, sun) : null;
  if (shadowCache) globalThis.__shadowcache = Object.assign(shadowCache.stats, { invalidate: shadowCache.invalidate });
  const SNAP = 2;
  // Shaders voorcompileren terwijl de stad nog gebouwd wordt: renderer.compile maakt de programma's aan zonder op de
  // GPU te wachten (de driver compileert parallel), zodat het eerste frame niet op de compilatie blokkeert. De
  // omgevingsmap staat er al vóór, anders tellen de MeshStandardMaterials straks een andere shadervariant.
  const skyEnv = skyEnvironment(renderer);
  scene.environment = skyEnv;
  const warmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.0, 1500);
  const precompile = () => { try { renderer.compile(scene, warmCam); } catch (e) { console.warn('voorcompileren mislukt', e); } };
  await paintLoading(35, 'Renderer starten');
  lt('renderer');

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
  const lposters = buildLantaarnposters(props.lampSites ?? []); props.group.add(lposters.group); if (props.lamps) { props.lamps.onBreak = lposters.breakLamp; props.lamps.onReset = lposters.reset; } // lantaarnposters (src/lantaarnposter.js, frame +1 draw call; posters op de gedeelde reclame-atlas); volgen de lantaarn-LOD en omrijden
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
  const edge = createEdge(city); scene.add(edge.mesh); const tileCuller = createTileCuller(city, world, loadContext(scene, city, undefined, { after: titleReady.promise })); // rijgrens + contextring (async) + tegel-culling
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
  const wind = createWind(); // stadswind (wind.js): wapperende luifels, vlaggetjes, parasols; sterkte volgt het weer; ?wind=0 = stil
  const windReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  const dronken = createDronken({ scene, city, floor: (x, z) => surfaceY(x, z), collisionGrid: () => grid, audio: { context: () => audio?.context?.(), hey: () => audio?.hey?.() }, search: location.search });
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
    traffic.setObstacles(() => bikeCircles.concat(horseCircles(), snackcorner.obstacles())); // + de wegrennende kroketdief (src/snackcorner.js)
    peds.setBlockers(terraceCircles(market.terraces).concat(bikeCircles), horseCircles);
    peds.setTemporary([createTemporaryObstacles(market.obstaclePolys), createTemporaryObstacles(kerstmarkt.obstaclePolys)]); // kramen: alleen een hindernis als de markt staat
    traffic.setHolds(brugOpen.holds); peds.sim.setGates(brugOpen.gates); peds.crowd.setGates(brugOpen.gates); // open brug: wachten vóór de slagboom
  }
  lt('wrongWay+horse');
  precompile();
  await paintLoading(78, 'Verkeer plaatsen');
  lt('paint78');

  const q = new URLSearchParams(location.search);
  initLang();
  // dev: na herladen verder waar je was (lib/devResume.js); ?fresh=1 of een expliciete ?x=&z= gaat voor
  const resume = import.meta.env.DEV && wantsResume(q) ? loadResume(sessionStorage) : null;
  const gameDate = resumeDate(q, resume); // ?date= of de vorige sessie, anders vandaag
  const daySearch = new URLSearchParams(location.search); if (gameDate) daySearch.set('date', gameDate);
  const searchWithDate = `?${daySearch}`;
  // Regen & natte stad (leuven.site, MIT; src/rainExtras.js): ?weer=regen|buien|droog, zonder = per speldatum; ?regen=0 = oud weer (A/B)
  const regenNieuw = q.get('regen') !== '0', weerKeuze = parseWeer(location.search, parseDateParam(searchWithDate), rainOnDate);
  const weather = createWeather(scene, world.userData.roadMaterials, regenNieuw ? { mode: weerKeuze.mode } : { nieuw: false, rain: q.get('weather') === 'rain' || (q.get('weather') === 'auto' && rainOnDate(parseDateParam(searchWithDate))) }); scene.add(weather.points); // weather=auto: regenkans per maand (lib/season.js)
  lt('weather');
  // terugkeerpunt (lib/returnPoint.js): zonder spawn-URL/dev-stand verder op de laatste plek; ?navigatie=0 of ?fresh=1 = standaardspawn
  const returnSaved = navigatieEnabled(location.search) && !resume && wantsResume(q) && !q.has('cam') ? returnPoints().saved : null;
  const returnSpawn = returnSaved && usableReturn(returnSaved, (x, z) => !city.playArea || insideRing(city.playArea, x, z)) ? { x: returnSaved.x, z: returnSaved.z, heading: returnSaved.yaw } : null;
  const spawn = q.has('x') && q.has('z') && Number.isFinite(Number(q.get('x'))) && Number.isFinite(Number(q.get('z')))
    ? { x: Number(q.get('x')), z: Number(q.get('z')), heading: Number(q.get('h')) || 0 }
    : resume ? { x: resume.x, z: resume.z, heading: resume.h } : (returnSpawn ?? city.spawn);
  // spawn in het Forum (of &fy=<m boven de begane grond>, bv. 44 = dakterras): auto buiten de westingang, speler te voet op de plek
  let forumSpawn = forumB && (forumB.inside(spawn.x, spawn.z) || q.has('fy'))
    ? { x: spawn.x, z: spawn.z, heading: spawn.heading, y: forumB.y0 + (Number(q.get('fy')) || 0) } : null;
  if (forumSpawn) Object.assign(spawn, forumB.outsideSpot());
  if (toren && q.get('toren') === 'omloop') { // ?toren=omloop: te voet op de eerste trans, auto voor het portaal
    forumSpawn = { ...toren.gallerySpot(), heading: q.has('h') ? spawn.heading : Math.atan2(-toren.U[0], toren.U[1]) };
    const [ex, ez] = toren.toWorld(-16, -5); Object.assign(spawn, { x: ex, z: ez }); // auto op de Grote Markt, niet vóór het portaal
  }
  const pandenPreload = pandenStream.preload(spawn.x, spawn.z); // gebakken panden rond de spawn ophalen terwijl de rest laadt (vóór paint90 klaar)
  const carKind = resolveCarKind(q), tuning = tuningFor(carKind);
  const car = createCar(spawn);
  car.tuning = tuning;
  const carMesh = createSwappableCarMesh(carKind);
  scene.add(carMesh.group); shadowCache?.addDynamic(carMesh.group);
  // Terrasgeroezemoes: bezette tafels van de terrassen (lib/terraceMix.js); ?terras=0 zet ook dit uit
  const terrasDiners = new URLSearchParams(location.search).get('terras') === '0' ? null : terraceDiners(market.terraces, surfaceY);
  const terrasDir = new THREE.Vector3(); let terrasTick = 0;
  const onFoot = createOnFootSystem({ car, grid, carMesh });
  scene.add(onFoot.group); shadowCache?.addDynamic(onFoot.group);
  const boten = createBoten(city, { brugOpen, mode: new URLSearchParams(location.search).get('boten') === '0' ? 'off' : 'on' }); // rondvaartboten, roeiers en het bootje van de speler (src/boten.js, +2 draw calls; ?boten=0 uit)
  scene.add(boten.group); shadowCache?.addDynamic(boten.group);
  lt('car+onFoot');
  const vehicles = createVehicleSwap({ car, carMesh, onFoot, traffic, parked, grid, police });
  const sky = createSky(scene, renderer, skyEnv); const day = createDayCycle(scene, { hemi, ambient, sun, carMesh }, getLitMaterials(), searchWithDate);
  day.onDayChange((date) => { gameDayType = dayTypeOf(date); lifeStep = -1; traffic.setBusFrequencies(hourlyFor(fleetLabels, gameDayType)); }); // na middernacht: volgend dagtype (drukte, buskeertijden; abri-borden lezen gameDayType via getter)
  const snow = createSnow({ scene, hemi, date: () => day.date }); // sneeuw (src/snow.js): laag, vlokken, sfeer; menu + ?sneeuw=1|0
  let trains = null;
  { // treinen bij het hoofdstation (trains.js): schema uit trains.json, rijden in echte tijd op de spelklok
    const sched = await trainsP;
    if (sched) {
      trains = createTrains(city, sched, { rate: parseClock(searchWithDate).hoursPerSecond * 60 || 1 });
      scene.add(trains.group); shadowCache?.addDynamic(trains.group);
      const setTrainDay = (date) => trains.setDayTypes(dayTypeOf(date), dayTypeOf(addDays(date, -1)));
      setTrainDay(day.date);
      day.onDayChange(setTrainDay); // na middernacht: dagtype van vandaag, nachtritten uit het schema van gisteren
      day.registerEmissive(trains.material, 1.0); // ramen en koplampen gloeien 's nachts
    }
  }
  const shopHours = createShopHours(city); // openingstijden → etalageverlichting (shopHours.js), eens per speltijd-minuut
  lt('vehicles+sky+day');
  if (q.get('debug') === '1') window.__game = { peds, boten, brugOpen, police, trains, bordenNdw, car, grid, onFoot, traffic, trafficMeshes, parked, carMesh, vehicles, props, market, city, renderer, scene, day, weather, get rainExtras() { return rainExtras; }, get camera() { return camera; } };
  if (resume && !q.has('time')) day.hours = resume.hours;
  { const start = kerstStartHours({ mode: kerstsfeer.mode, hasTime: q.has('time') || q.has('hours'), resumed: !!resume }); if (start != null) day.hours = start; } // kerst expliciet aan: begin op een winteravond (18:30)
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
  const rainExtras = regenNieuw ? createRainExtras({ scene, weather, traffic, car, onFoot, people: getPeople(), abriPlacements: props.abriViews?.placements, market, wallClear: (x, z) => !pointBlocked(grid, x, z, 0) }) : null;
  if (rainExtras) { day.registerHeadlights(rainExtras); if (!weerKeuze.forced) day.onDayChange((date) => weather.setMode(weatherForDate(date, rainOnDate))); } // koplampen op nat wegdek; weer volgt de speldatum
  lt('emissives');
  // spiegelreflectie in het grachtwater (src/waterReflection.js; ?water=0 oud, ?water=sky alleen lucht, ?waterres=0.35)
  const waterInfo = world.userData.water, wMode = waterMode(location.search);
  const waterRefl = waterInfo && wMode !== 'off' ? createWaterReflection({
    renderer, scene, sun, weather, material: waterInfo.material, positions: waterInfo.positions, mode: wMode,
    scale: Math.min(1, Math.max(0.15, +(q.get('waterres') ?? 0.5) || 0.5)), far: +(q.get('waterfar') ?? 450) || 450,
  }) : null;
  if (waterRefl) {
    waterRefl.exclude(getPeople().group, gulls.group, weather.points, snow.mesh, tufts?.mesh, ...(rainExtras?.meshes ?? []));
    window.__water = waterRefl.stats;
    waterRefl.precompile(warmCam);
  }
  lt('water');
  await pandenPreload; lt('pandenPreload'); // vóór het voorcompileren: de BatchedMeshes van de panden zijn dan gevuld
  precompile();
  await paintLoading(90, 'Speler en omgeving voorbereiden');
  lt('paint90');

  // Inspectiecamera: ?cam=<landmark-id> of ?cam=x,z; vast, auto en HUD verborgen.
  let inspect = null;
  const carFront = q.get('cam') === 'car'; // ?cam=car: camera 7 m voor de auto, auto en HUD zichtbaar
  let camPose = parseCamPose(location.search); // ?campos=x,h,z&look=x,h,z&fov= (scripts/verify-pand.mjs)
  if (import.meta.env.DEV && camPose) globalThis.__setCamPose = (search) => { camPose = parseCamPose(search) ?? camPose; if (inspect) { inspect.x = camPose.pos[0]; inspect.z = camPose.pos[2]; } }; // inspect volgt mee: schaduw rond het nieuwe standpunt (scripts/verken-fotos.mjs) // verify-pand: ander standpunt zonder herladen
  if (camPose && !q.has('cam')) { inspect = { x: camPose.pos[0], z: camPose.pos[2] }; onFoot.group.visible = false; }
  if (q.has('cam') && !carFront) {
    const v = q.get('cam');
    const m = v.split(',').map(Number);
    const c = m.length === 2 && v.split(',').every((t) => t.trim() !== '') && m.every(Number.isFinite) ? { x: m[0], z: m[1] } : landmarkCentre(city, v);
    if (c) inspect = c;
    else console.warn(`?cam=${v}: onbekend landmark`);
  }
  if (inspect) {
    carMesh.group.visible = false;
    document.getElementById('hud').style.display = 'none';
  }

  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.0, 1500);
  const chase = createChaseCamera(camera, chaseFor(carKind));
  const walkChase = createChaseCamera(camera, { back: 5.5, up: 2.65, lookUp: 1.55, rate: 10, lookAhead: 0.1, maxAhead: 1 });
  const dragOrbit = createDragOrbit(renderer.domElement);
  // camera niet door gebouwen (lib/camClip.js): direct inkorten, langzaam terug; ?camclip=0 = oud gedrag
  const camClip = camClipEnabled(location.search) ? createCamClip(cityPrismSource(city, { baseOf: (r) => ringBase(r, groundLowY), epoch: cityEpoch, extraRings: botsingPolygons(pandenData.placements) })) : null;
  const input = createInput();
  const hud = createHud(city);
  const monumentSign = createMonumentSign(city, () => game.paused);
  lt('hud+input');
  hud.setTraffic(traffic.agents.filter((a) => a.kind === 'bus'));
  const dierenOn = dierenEnabled(location.search); // ?dieren=0 = oude toestand (oud carillon op een vaste timer, geen duiven/eenden/vlinders)
  const audio = createAudio({ tower: landmarkCentre(city, 'martinitoren'), carillon: !dierenOn });
  const ride = ridingEnabled() ? createBikeRide({ scene, props, onFoot, grid, floor: surfaceY, audio, flash: (m) => ui.flash(m, 1800), peds, carNear: () => onFoot.active && Math.hypot(onFoot.actor.x - car.x, onFoot.actor.z - car.z) <= 3, invalidateShadows: () => shadowCache?.invalidate('fiets'), shadowCache }) : null; // zelf fietsen (src/rideBike.js, uit leuven.site)
  if (window.__game) window.__game.ride = ride;
  let fpCam = null; // fiets first person: {fov, pivot} van ride.applyCamera of null
  if (window.__game) window.__game.camClip = camClip; // ?debug=1: meten (scripts in fix-camera-report)
  const dieren = dierenOn ? createDieren({ city, nav: { positionOpen: (p) => !pointBlocked(grid, p.x, p.z, 0.4) }, audio, tower: landmarkCentre(city, 'martinitoren'), church: landmarkCentre(city, 'martinikerk'), search: location.search }) : null;
  if (dieren) scene.add(dieren.group);
  peds.crowd.onBark = (g, pan, pitch) => audio.bark(g, pan, pitch); // hondenblaf (src/crowd.js)
  const helpEl = document.getElementById('help');
  const helpBase = helpEl.textContent;
  let audioOn = false;
  if (inspect || carFront || resume) document.getElementById('title')?.remove();
  if (!inspect) {
    const go = () => {
      document.getElementById('title')?.remove();
      audio.start();
      if (audio.getState() === 'running') { removeEventListener('keydown', go); removeEventListener('pointerdown', go); }
    };
    addEventListener('keydown', go);
    addEventListener('pointerdown', go);
  }
  const game = { paused: false };
  const clOpen = () => document.getElementById('changelog')?.hidden === false;
  let escHadChangelog = false;
  addEventListener('keydown', (e) => { if (e.code === 'Escape') escHadChangelog = clOpen(); }); // vóór changelog's eigen Esc-handler
  const changelog = createChangelog(game);
  // dynamische resolutie: ?dynres=0 uit, ?dynres=<schaal> vast (A/B), anders regelaar (alleen kwaliteit hoog)
  const dynParam = new URLSearchParams(location.search).get('dynres');
  const dynFixed = dynParam != null && dynParam !== '' && +dynParam > 0 ? Math.min(1, Math.max(0.3, +dynParam)) : null;
  const dyn = {
    low: false, off: dynParam === '0', ctl: createDynRes(dynFixed != null ? { initial: dynFixed } : {}),
    scale: dynFixed ?? 1, prev: 0,
    ratio() { return this.low ? 1 : effectiveRatio(Math.min(devicePixelRatio, 2), this.scale); },
    // met post: canvas op volle basisratio, alleen de scène (intern doel) op dynRes-schaal; CAS schaalt op (src/post.js)
    apply(scale = this.scale, base = Math.min(devicePixelRatio, 2)) {
      if (post.config) {
        renderer.setPixelRatio(base); renderer.setSize(innerWidth, innerHeight);
        post.configure(post.config, postSizes(innerWidth, innerHeight, base, scale));
      } else { renderer.setPixelRatio(this.low ? 1 : effectiveRatio(base, scale)); renderer.setSize(innerWidth, innerHeight); }
    },
    // per frame: frametijd aan de regelaar; wijziging = setPixelRatio + setSize (hooguit ~1×/s)
    tick(now) {
      const ms = this.prev ? now - this.prev : 0; this.prev = now;
      if (this.low || this.off || dynFixed != null || !ms || game.paused) return;
      const s = this.ctl.push(now, ms);
      if (s != null) { this.scale = s; this.apply(); }
    },
  };
  const post = createPost(renderer);
  const eco = createEco(); let ecoPrev = 0; const ecoOn = new URLSearchParams(location.search).get('eco') !== '0'; // ?eco=0 = uit
  const postNight = () => nightOf(scene.userData.dayMode);
  let afterDraw = null; // video-opname (src/videoRec.js) neemt het beeld direct na het tekenen over
  const draw = () => { post.render(scene, camera, { night: postNight(), time: performance.now() / 1000, fog: scene.fog }); afterDraw?.(); };
  if (q.get('debug') === '1' || import.meta.env.DEV) window.__post = post;
  const showEdges = q.get('edges') === '1'; // Gebouwranden kunnen flikkeren bij beweging. Alleen aan voor vergelijking.
  const setQuality = (qv) => {
    const low = qv === 'laag';
    const pc = postConfig(qv, postParam);
    post.configure(pc, postSizes(innerWidth, innerHeight, Math.min(devicePixelRatio, 2), dyn.scale));
    renderer.shadowMap.enabled = !low;
    waterRefl?.setLow(low); // laag: oud water, geen spiegelpass
    dyn.low = low; dyn.apply(); // pixelratio: laag = 1, anders basis × dynamische schaal (lib/dynRes.js)
    sun.castShadow = !low;
    scene.traverse((o) => {
      if (o.isLineSegments) o.visible = showEdges && !low;
      if (o.material) o.material.needsUpdate = true;
    });
  };

  let respawnCar = () => {};
  let tidyAt = 0, shadowRedoAt = -1; // omrijden: statische schaduw opnieuw zodra een omgereden object ligt
  let shake = 0; const shakeOff = new THREE.Vector3(); // camera-schok bij omrijden (lib/softHit.js)
  // dakhoogte van de huidige auto (per model één keer gemeten), voor de missiepijl
  const roofCache = new Map(), roofBox = new THREE.Box3();
  const carTop = () => {
    const k = carMesh.kind ?? 'car';
    if (!roofCache.has(k)) {
      const g = carMesh.group, p = g.position.clone(), r = g.rotation.clone();
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      const h = roofBox.setFromObject(g).max.y;
      g.position.copy(p); g.rotation.copy(r); g.updateMatrixWorld(true);
      roofCache.set(k, Number.isFinite(h) && h > 0.5 ? Math.min(h, 4.5) : 1.6);
    }
    return roofCache.get(k);
  };
  const bigmap = createBigMap(city, game);
  lt('bigmap');
  const freecam = createFreeCam(camera, renderer.domElement, game);
  if (window.__game) window.__game.freecam = freecam; // ?debug=1: scripts kunnen de camera plaatsen (freecam.flyTo)
  const menu = createMenu(game, { audio, setQuality, respawn: () => respawnCar() });
  addPhotoFacades(scene, menu); // echte gevelfoto's (taak 47), ?photos=0 schakelt uit
  lt('menu+photos');
  const footIndex = createFootprintIndex(city.buildings);
  const siteIdx = createSiteIndex(city);
  const unstuck = createUnstuck({ city, grid, site: siteIdx, roadAt: carriagewayTest(baseY), liftY });
  const interact = createInteractions({ camera, onFoot, vehicles, clearance: (x, z, dx, dz, max) => clearDistance(footIndex, x, z, dx, dz, max) });
  if (q.get('debug') === '1') window.__interact = interact;
  if (!inspect && !carFront) { // bekijkbare dingen aanmelden: abri-posters + gevels met info (Wikidata/RCE)
    const groundY = (x, z) => surfaceY(x, z);
    if (props.abriViews) interact.registry.addMany(abriItems(props.abriViews.stops, props.abriViews.placements, groundY, () => day.hours, () => gameDayType, (i, side) => ads.assetOf(ads.abriSurfaceIdOf?.(i, side))));
    { // reclame (zuil, verkiezingsbord, billboard, lantaarnposter): campagnenaam en slogan; verkiezingsborden alleen als ze er staan
      let adIds = [];
      const addAds = () => {
        for (const id of adIds) interact.registry.remove(id);
        const list = adItems(ads.surfaces().filter((s) => ads.surfaceVisible(s.id)), groundY, ads.assetOf);
        adIds = list.map((it) => it.id);
        interact.registry.addMany(list);
      };
      addAds();
      ads.onChange(addAds);
    }
    const li = getLandmarkInfo();
    if (li) interact.registry.addMany(facadeItems(city.buildings, li, groundY, footIndex));
    interact.registry.addMany(plateItems(furniture.plates ?? [], groundY));
    interact.registry.addMany(bannerItems(students.layouts ?? [], groundY));
    interact.registry.addMany(kunstItems(kunst.items, groundY));
    interact.registry.addMany(bridgeItems(city.bridges ?? [], groundY));
  }
  lt('interact');
  const helpOverlay = createHelpOverlay({ dev: import.meta.env.DEV });
  const extras = createExtras({ scene, city, car, input, menu, carKind, inspect, sharePlace: () => devState() });
  lt('help+extras');
  const b = city.bounds;

  // Missies: 'rij naar straat X'. Gepauzeerd in inspectiemodus.
  const ui = createMissionUi();
  // paragliden (E op een startplek) en longboard (F), src/glijden.js; ?x=252&z=53&fy=44 = Forumdak
  const glijden = createGlijden({ scene, city, floor: (x, z) => surfaceY(x, z), base: baseY, footValid: unstuck.footValid, classAt: (x, z) => siteIdx.classAt(x, z), flash: (m, ms) => ui.flash(m, ms), lamps: () => nightOf(scene.userData.dayMode) });
  if (q.get('debug') === '1') window.__glijden = glijden;
  const bewegen = createBewegen({ scene, floor: (x, z) => surfaceY(x, z), flash: (m, ms) => ui.flash(m, ms), enabled: q.get('bewegen') !== '0' }); // Spatie = springen; E bij de toren = tokkelbaan
  if (q.get('debug') === '1') window.__bewegen = bewegen;
  const levend = createLevend(peds, { enabled: q.get('levend') !== '0', say: (m, ms) => ui.flash(m, ms), clock: () => ({ hours: day.hours, date: day.date, rain: scene.userData.rain ?? 0 }) });
  globalThis.__gtaLevend = levend; // dev/meting: active, stats()
  const minigames = createMinigames({ pois: city.pois, game, flash: (m, ms) => ui.flash(m, ms), enabled: q.get('minigames') !== '0' }); // E bij een snackbar/café
  const snackcorner = createSnackcorner({ scene, floor: (x, z) => surfaceY(x, z), audio, flash: (m, ms) => ui.flash(m, ms), effectsLevel: () => geluid?.levels.effects ?? 1 }); // src/snackcorner.js
  if (q.get('debug') === '1') window.__minigames = minigames;
  const SCORE_KEY = 'gta-grun-score';
  let score = 0;
  try { score = Number(localStorage.getItem(SCORE_KEY)) || 0; } catch { /* geen storage */ }
  ui.setScore(score);
  let mission = null, pathLen = 0, prevHit = false, nextMissionAt = null, started = false;
  const landmarkList = Object.entries(LANDMARK_SPOT).filter(([id]) => city.buildings.some((bd) => bd.landmark === id))
    .map(([id, [x, z]]) => ({ id, name: LANDMARK_NAMES[id], x, z }));
  let missionIndex = 0, streak = 0, driftAcc = 0;
  const today = () => new Date().toISOString().slice(0, 10);
  function addScore(n) {
    score += n;
    try { localStorage.setItem(SCORE_KEY, String(score)); } catch { /* geen storage */ }
    ui.setScore(score);
  }
  function startMission(now) {
    const actor = onFoot.actor;
    const kind = kindFor(missionIndex++);
    let t = kind === 'street' ? null : pickLandmarkTarget(landmarkList, actor, kind);
    const mk = t ? kind : 'street';
    if (!t) t = pickTarget(city.roads, actor);
    if (!t) t = pickTarget(city.roads, actor, Math.random, { maxDist: 1200 });
    if (!t) { mission = null; ui.hide(); hud.setTarget(null); nextMissionAt = now + 5000; return; }
    mission = createMission(t, now, { x: actor.x, z: actor.z }, mk);
    pathLen = 0; prevHit = false; nextMissionAt = null;
    hud.setTarget(t.point);
    ui.show(missionText(mk, t.name)); ui.setPhoto(0);
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    dyn.apply(); // canvas + interne post-doelen
  });

  // fps: statische BatchedMeshes (bomen, geparkeerde auto's) met celgewijze culling; platte bovenlagen niet in de VSM-schaduwpass
  if (fpsOpt()) for (const m of [...(props.trees?.meshes ?? []), ...parked.group.children]) if (m.isBatchedMesh) fastBatchedCull(m);
  if (fpsOpt()) { const skip = []; scene.traverse((o) => { if (SHADOW_PASS_SKIP.includes(o.name)) skip.push(o); }); skipInShadowPass(renderer, skip); }
  chase.snap();
  // dev: stand elke seconde bewaren (herladen = verder hier); F8 = melding naar de backlog-inbox
  const devState = () => resumeState({ x: onFoot.actor.x, z: onFoot.actor.z, heading: onFoot.actor.heading, foot: onFoot.active, hours: day.hours, date: formatDate(day.date) });
  const devNotes = import.meta.env.DEV && !inspect ? createDevNotes({ game, state: devState, canvas: renderer.domElement }) : null;
  let lastResumeSave = 0;
  const statsEl = q.get('stats') === '1' ? document.getElementById('help') : null; // dev-only
  let lastStats = 0;
  const fpsCounter = createFpsCounter(renderer, () => dyn.low ? 1 : dyn.scale);
  let last = performance.now(), acc = 0;
  let prev = { x: car.x, z: car.z, heading: car.heading };
  if (resume?.foot || forumSpawn || (returnSpawn && returnSaved.foot)) { vehicles.interact(); prev = { x: onFoot.actor.x, z: onFoot.actor.z, heading: onFoot.actor.heading }; walkChase.snap(); } // dev: te voet verder
  if (q.get('boat') === '1' && !boten.driving) { const st = boten.vessel.step; onFoot.placeOnFoot({ x: st.x, z: st.z, heading: -st.yaw }); boten.embark(onFoot.actor); prev = { x: onFoot.actor.x, z: onFoot.actor.z, heading: onFoot.actor.heading }; walkChase.snap(); } // ?boat=1: meteen aan boord
  const forumInt = forumB ? createForumInterior(scene, forumB) : null; // binnenmesh: alleen zichtbaar als je binnen bent
  if (forumB && forumInt) createForumPeople(forumB, forumInt); // bezoekers en personeel (stilstaand)
  if (forumB && q.get('debug') === '1') window.__forum = { fb: forumB, int: forumInt, footY: () => footY, walker: () => onFoot.actor, onFoot: () => onFoot.active };
  const torenFx = toren ? createTorenUitzicht3D(scene, toren, { dom: renderer.domElement, viewMode: q.get('torenzicht') !== '0' }) : null; // hekwerk, deuren, bordjes, overgang, verrekijker
  if (toren && q.get('debug') === '1') window.__toren = { tu: toren, fx: torenFx, footY: () => footY, walker: () => onFoot.actor };
  const ov = createOv({ scene, camera, traffic, gtfs: await gtfsP, trains, city, audio, onFoot, flash: (m, ms) => ui.flash(m, ms), open: (x, z) => !pointBlocked(grid, x, z, 0.3) }); // openbaar vervoer (src/ov.js): bus als passagier, perronreizigers
  const trainRate = parseClock(searchWithDate).hoursPerSecond * 60 || 1;
  if (q.get('debug') === '1') window.__ov = ov;
  // E-toets en E-prompt: src/interactionSystem.js (fiets, lift/klim, boot, paraglider, tokkelbaan, bus, minigame, bekijken, auto)
  const eActions = createInteractionSystem({ ride, walk, onFoot, interact, torenFx, boten, glijden, bewegen, ov, snackcorner, minigames, vehicles,
    flash: (m, ms) => ui.flash(m, ms), placeWalker: (to) => placeWalker(to), footY: () => footY,
    onVehicleChanged: () => { const a = onFoot.actor; prev = { x: a.x, z: a.z, heading: a.heading }; acc = 0; chase.snap(); walkChase.snap(); } });
  if (q.get('debug') === '1') window.__eActions = eActions;
  interact.setExtra(eActions.hint); // lift/klim, tokkelbaan, paragliden, bus, steiger, snackbar/café
  /** Te voet naar (x, z) op hoogte y (lift, Forum-spawn). */
  const placeWalker = (to) => {
    const w = onFoot.actor;
    Object.assign(w, { x: to.x, z: to.z, prevX: to.x, prevZ: to.z, speed: 0 });
    if (to.heading !== undefined) Object.assign(w, { heading: to.heading, prevHeading: to.heading });
    footY = walk.floorY(to.x, to.z, to.y) ?? to.y; w.surfY = footY;
    prev = { x: w.x, z: w.z, heading: w.heading }; acc = 0; walkChase.snap();
  };
  // Straatleven volgt de klok: iets minder voetgangers en verkeer 's nachts (stappen van 0,05 tegen onnodig herplaatsen)
  const gameDow = (d) => new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();
  let lifeStep = -1;
  function streetLife() {
    hud.setClock(formatClock(day.hours));
    if (shopHours.update(day.date, day.hours, gameDayType)) stoepborden.setOpen(); // stoepborden weg als de zaak dicht is
    market.setOpen(marketStandsAt(day.date, day.hours)); // kramen alleen di/vr/za (opbouw 6:00 - afbouw 18:30)
    market.hideStallsIn(kerstmarkt.zone, kerstmarkt.active); // Winterstad haalt de gewone kramen van de Grote Markt weg
    const wl = weekdayLife(gameDayType, day.hours); // za/zo (en feestdagen): rustiger ochtend, zondag stiller (lib/dayType.js)
    traffic.setLifeDensity({ bike: bikeDensity(day.hours) * wl.bike, bus: busDensity(day.hours) });
    const n = Math.round(nightOf(scene.userData.dayMode) * 20), key = n * 100 + Math.round(wl.ped * 20) + Math.round(rushFactor(day.hours, gameDow(day.date)) * 50) * 100000;
    if (key === lifeStep) return;
    lifeStep = key;
    peds.sim.density = pedestrianDensity(n / 20) * wl.ped * (q.get('levend') === '0' ? 1 : rushFactor(day.hours, gameDow(day.date)));
    traffic.setDensity(trafficDensity(n / 20) * wl.car);
  }
  // fout in één subsysteem: dat subsysteem uit, de framelus loopt door (anders bevriest alles); melding in beeld
  const guard = createGuard((name, err) => { console.error(`[${name}] uitgeschakeld na fout:`, err); showFault(name); });
  // ?perf=1 (dev): CPU-ms per subsysteem → window.__perf.report(); &perfgpu=1 ook GPU-ms (timer query; op Metal onbetrouwbaar en de uitleesaanroep remt zelf)
  const perf = q.get('perf') === '1' ? createFramePerf() : null;
  const gpuTimer = perf && q.get('perfgpu') === '1' ? createGpuTimer(renderer.getContext(), (ms) => perf.gpu(ms)) : null;
  if (perf) window.__perf = { report: () => ({ ...perf.report(), dynScale: dyn.scale, pixelRatio: renderer.getPixelRatio(), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, gpuTimer: !!gpuTimer }), reset: () => perf.reset() };
  const safe = perf ? perf.wrapGuard(guard) : guard;
  let footY = null; // voethoogte te voet (yHint voor surfaceY: onder een dek blijven)
  // Navigatie & delen (leuven.site, MIT; src/navigatie.js, src/bewaren.js): ?navigatie=0 = uit (A/B)
  const navOn = navigatieEnabled(location.search);
  const navActor = () => ({ x: onFoot.actor.x, z: onFoot.actor.z, heading: onFoot.actor.heading, foot: onFoot.active });
  const navigatie = navOn ? createNavigatie({ scene, city, game, footValid: unstuck.footValid, surfaceY: (x, z) => surfaceY(x, z), getActor: navActor, flash: (m, ms) => ui.flash(m, ms), setMapTarget: (p) => { if (!mission) hud.setTarget(p); } }) : null;
  hud.setRoute?.(() => navigatie?.routePoints ?? null); bigmap.setRoute?.(() => navigatie?.routePoints ?? null);
  const bewaren = navOn && !inspect ? createBewaren({ menu, game, flash: (m, ms) => ui.flash(m, ms), dragOrbit, getActor: navActor, getPlace: devState, inPlay: (x, z) => !city.playArea || insideRing(city.playArea, x, z) }) : null;
  // Verken-menu (toets V, src/verken.js): landmarks/verbeteringen erheen (te voet of vliegende camera), ansichtkaarten, ontdekken
  // Vervoer direct wisselen (1–4, Tab = keuzebalk, gamepad kruisje) en de ontdeklijst 'Doen' in Verken (src/vervoer.js)
  const vvToggles = {}; // gevuld bij de menuknoppen hieronder (Sneeuw, Kerstsfeer) + weer/tijd
  const vervoer = createVervoer({
    onFoot, car, ride, glijden, boten, ov, bewegen, unstuck, traffic, toren, torenFx, kerstmarkt, forum: forumB,
    bikeSlots: props.bikes?.slots ?? [], busStops: (await gtfsP)?.stops ?? [], footY: () => footY, flash: (m, ms) => ui.flash(m, ms), toggles: vvToggles, waypoint: (p) => (navigatie ? navigatie.goTo(p) : !mission && hud.setTarget([p.x, p.z])),
    resync(moved) { const w = onFoot.actor; prev = { x: w.x, z: w.z, heading: w.heading }; acc = 0; if (moved) footY = null; chase.snap(); walkChase.snap(); },
  });
  vvToggles.weer = { cycle: () => weather.toggle(), label: () => t(`weer.${weather.mode}`) };
  vvToggles.tijd = { cycle: () => day.toggle(), label: () => `Tijd: ${formatClock(day.hours)}` };
  let vervoerStart = parseVervoer(location.search); // ?vervoer=fiets|auto|lopen|board
  if (q.get('debug') === '1') window.__vervoer = vervoer;
  const verken = createVerken({
    city, game,
    doen: { available: (n) => vervoer.available(n), placeOf: (a, f) => vervoer.placeOf(a, f), done: vervoer.done, toggle: (a) => vervoer.toggle(a), label: (a) => vervoer.label(a), from: () => onFoot.actor },
    onWalk(tg) {
      if (freecam.active) freecam.stop();
      if (bigmap.isOpen) bigmap.close();
      interact.escape();
      const [x, z, h] = tg.walk;
      if (tg.market) { const v = nextMarketVisit(day.date, day.hours, addDays); if (v) { day.setDate(v.date); day.hours = v.hours; } } // warenmarkt: naar de eerstvolgende marktdag 10:00 als er nu geen markt is
      onFoot.placeOnFoot({ x, z, heading: h });
      prev = { x, z, heading: h }; footY = null; acc = 0;
      walkChase.snap();
      ui.flash(t('verken.going', { name: tg.name }), 1800);
    },
    onView(tg) {
      if (bigmap.isOpen) bigmap.close();
      interact.escape();
      const v = tg.view, g = surfaceY(v.pos[0], v.pos[2]); // h boven de grond, zoals ?campos= (lib/camPose.js)
      freecam.flyTo([v.pos[0], g + v.pos[1], v.pos[2]], [v.look[0], g + v.look[1], v.look[2]], v.fov ?? 60, 1.8);
      ui.flash(`${tg.name} · Esc terug · V verken · Enter PNG`, 3500);
    },
    onRoute: navigatie ? (d) => navigatie.goTo(d) : undefined, onTour: navigatie ? (t) => navigatie.startTour(t) : undefined,
    getPlace: () => ({ x: camera.position.x, z: camera.position.z, street: hud.currentStreet, date: day.date }),
    flash: (s) => ui.flash(s, 2600),
  });
  menu.addButton('verken.menuButton', () => { menu.close(); verken.open(); });
  { const b = menu.addButton('Sneeuw', () => { snow.cycle(); b.textContent = snow.label(); }); b.textContent = snow.label(); vvToggles.sneeuw = { cycle: () => { snow.cycle(); b.textContent = snow.label(); }, label: () => snow.label() }; }
  // Stadsgeluid (leuven.site, MIT; src/geluid.js): voetstappen per BGT-ondergrond, verkeersruis, water, regen; ?geluid=0 = uit
  const geluid = geluidEnabled(location.search) ? createGeluid({ audio, site: siteIdx, traffic, peds, market, surfaceY: (x, z) => surfaceY(x, z) }) : null;
  if (q.get('debug') === '1' && geluid) window.__geluid = geluid;
  // Beschutting (regen onder dak/brug dempen) en eigen rolgeluid (fiets/longboard) voor src/geluid.js
  function geluidVoertuig() {
    const inCar = !onFoot.active && !ride?.active && !boten.driving && !ov.riding && !glijden.active && !bewegen.zipping;
    const x = onFoot.active ? onFoot.actor.x : car.x, z = onFoot.active ? onFoot.actor.z : car.z;
    const out = { inCar, sheltered: rainExtras ? rainExtras.sheltered(x, surfaceY(x, z, camera.position.y - 2) + 1, z) : false };
    if (!onFoot.active) return { ...out, x, z };
    const vehicle = ride?.riding ? 'bike' : glijden.riding ? 'board' : null;
    return { ...out, vehicle, vehSpeed: onFoot.actor.speed, airborne: glijden.flying };
  }
  if (geluid) for (const [ch, naam] of [['effects', 'Effecten'], ['ambience', 'Omgeving']]) { const b = menu.addButton(naam, () => { geluid.cycle(ch); b.textContent = `${naam}: ${Math.round(geluid.levels[ch] * 100)}%`; }); b.textContent = `${naam}: ${Math.round(geluid.levels[ch] * 100)}%`; }
  { // Kerstsfeer: auto (27 nov–6 jan) / aan / uit, onthouden in localStorage; ?kerst=1|0 gaat voor
    const label = () => `${t('menu.kerst')}: ${t(`kerst.${kerstsfeer.mode}`)}`;
    const kb = menu.addButton('menu.kerst', () => { kerstsfeer.cycle(); kb.textContent = label(); });
    kb.textContent = label();
    vvToggles.kerstsfeer = { cycle: () => { kerstsfeer.cycle(); kb.textContent = label(); }, label };
  }
  const vliegtuig = createVliegtuig({ scene, audio, search: location.search, level: () => geluid?.levels.ambience ?? 1, ctx: () => ({ mode: ov.riding ? 'bus' : boten.driving ? 'boat' : glijden.flying ? 'glide' : glijden.riding ? 'board' : ride?.riding ? 'bike' : onFoot.active ? 'foot' : 'car', kmh: onFoot.active ? 0 : Math.abs(car.speed) * 3.6, score, weather: weather.mode, rain: scene.userData.rain ?? 0, wind: wind.strength, player: onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z } : { x: car.x, z: car.z } }) });
  bigmap.setPois?.(() => verken.mapPois(), (id, shift) => verken.go(id, shift && navigatie ? 'route' : 'walk'));
  bigmap.onWaypoint((p) => { if (!p) { navigatie?.clear(); if (!mission) hud.setTarget(null); } else if (navigatie) navigatie.goTo(p); else if (!mission) hud.setTarget([p.x, p.z]); }); // klik op de grote kaart = waypoint + gouden route
  bigmap.onTeleport((x, z) => { onFoot.placeOnFoot({ x, z, heading: onFoot.actor.heading }); prev = { x, z, heading: onFoot.actor.heading }; footY = null; acc = 0; walkChase.snap(); }); // alleen dev (Alt+klik)
  hud.setPois?.(() => verken.mapPois());
  const ansicht = createAnsicht({ freecam, camera, game, verken, getPlayer: () => (onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z } : { x: car.x, z: car.z }), flash: (m) => ui.flash(m, 2600) }); // kadermodus (toets I)
  const videoRec = createVideoRec({ canvas: renderer.domElement, audio, flash: (m) => ui.flash(m, 2600) }); // src/videoRec.js
  afterDraw = () => videoRec.afterDraw();
  if (q.get('debug') === '1') window.__videoRec = videoRec;
  if (q.get('debug') === '1') { window.__ansicht = ansicht; window.__verken = verken; window.__navigatie = navigatie; window.__bewaren = bewaren; }
  if (q.get('verken')) verken.open(q.get('verken')); // ?verken=landmarks|improvements|postcards (screenshots)
  const frame = guardedLoop(frameStep, undefined, (err, n) => { console.error('[frame] fout:', err); showFault(`frame${n > 1 ? ` (${n}×)` : ''}`); }, () => draw()); // na een mislukte frame toch tekenen: geen bevroren beeld
  let lodTick = 0;
  function frameStep(now) {
    perf?.begin();
    renderer.info.reset(); // autoReset staat uit (post): calls/triangles per hele frame
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1)); // eerste rAF-tijdstempel kan vóór performance.now() liggen
    acc += dt;
    last = now;
    if (input.consumeDayCycle()) day.toggle();
    if (input.consumeWeather()) { const m = weather.toggle(); if (typeof m === 'string') ui.flash(t(`weer.${m}`), 1200); }
    if (input.consumeChangelog() && !bigmap.isOpen && !menu.isOpen && !freecam.active) changelog.toggle();
    // Esc sluit alleen het bovenste overlay (changelog sluit zichzelf in changelog.js)
    if (input.consumeHelp() && !clOpen()) helpOverlay.toggle();
    const esc = input.consumeMenu();
    if (esc && helpOverlay.isOpen) helpOverlay.close();
    else if (esc && !escHadChangelog) { if (interact.escape()) { /* bekijkmodus verlaten, geen menu */ } else if (bigmap.isOpen) bigmap.close(); else if (freecam.active) freecam.stop(); else menu.toggle(); }
    if (input.consumeMap() && !menu.isOpen && !freecam.active && !clOpen()) bigmap.toggle();
    if (input.consumePhoto() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !inspect) freecam.toggle();
    if (input.consumeHighscores()) ui.toggleHighscores(loadHighscores(localStorage));
    if (input.consumeVideo()) videoRec.toggle();
    if (input.consumeAnsicht() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !helpOverlay.isOpen && !verken.isOpen && !inspect) ansicht.toggle();
    if (input.consumeVerken() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !helpOverlay.isOpen && !inspect) verken.toggle();
    if (game.paused) acc = 0;
    respawnCar = () => {
      props.lamps?.reset(); props.reset(); bordenNdw.reset(); furniture.reset(); haltePaalen?.reset(); softSets.reset();
      onFoot.respawn(); glijden.reset(); bewegen.reset();
      Object.assign(car, createCar(spawn));
      prev = { x: car.x, z: car.z, heading: car.heading };
      chase.snap(); walkChase.snap();
    };
    if (input.consumeRespawn() && !game.paused) respawnCar();
    if (input.consumeUnstuck() && !game.paused && !inspect && !freecam.active && !bigmap.isOpen && !menu.isOpen && !clOpen()) {
      if (unstuck.activate(onFoot.active ? onFoot.actor : car, onFoot.active)) {
        const a = onFoot.active ? onFoot.actor : car;
        prev = { x: a.x, z: a.z, heading: a.heading }; footY = null; acc = 0;
        chase.snap(); walkChase.snap();
      } else ui.flash('Geen vrije plek in de buurt', 1500);
    }
    if (forumSpawn && onFoot.active && !onFoot.busy) { placeWalker(forumSpawn); forumSpawn = null; }
    const inp0 = input.read(), inp = interact.viewing || torenFx?.busy || ov.riding ? { throttle: 0, steer: 0, handbrake: false, run: false } : inp0; // bekijken: speler staat stil
    if (input.consumeInteract() && !game.paused && !inspect && !carFront && !freecam.active && !bigmap.isOpen && !clOpen()) {
      eActions.press(); // src/interactionSystem.js
    }
    if (input.consumeBoard() && !game.paused && !inspect && !freecam.active && !bigmap.isOpen && !clOpen() && onFoot.active && !onFoot.busy) {
      const msg = glijden.pressBoard(onFoot.actor, footY); // F: longboard (op het Forumdak: ringenparcours)
      if (msg) { ui.flash(msg, 2200); prev = { x: onFoot.actor.x, z: onFoot.actor.z, heading: onFoot.actor.heading }; acc = 0; }
    }
    if (vervoerStart && !forumSpawn && !onFoot.busy && !game.paused) { vervoer.go(vervoerStart, { quiet: true }); vervoerStart = null; } // ?vervoer=
    safe('vervoer', () => vervoer.update(dt, input, { blocked: game.paused || !!inspect || freecam.active || bigmap.isOpen || menu.isOpen || clOpen() || verken.isOpen || interact.viewing }));
    if (!onFoot.active && (glijden.active || bewegen.zipping)) { glijden.reset(); bewegen.reset(); } // ingestapt
    if (!inspect) {
      if (!started && (inp.throttle || inp.steer)) { started = true; nextMissionAt = now + 3000; ui.flash(t('greeting'), 2000); }
      if (input.consumeSkip() && started) startMission(now);
      else if (nextMissionAt != null && now >= nextMissionAt) startMission(now);
    }
    safe('extras', () => extras.update(game.paused ? 0 : dt, now, game.paused));
    safe('lantaarns', () => props.lamps?.update(game.paused ? 0 : dt));
    safe('verkeersborden', () => bordenNdw.update(game.paused ? 0 : dt));
    safe('meubilair-vallen', () => {
      const d = game.paused ? 0 : dt; furniture.step(d); props.step(d); haltePaalen?.step(d); softSets.step(d);
      if (shadowRedoAt > 0 && (shadowRedoAt -= d) <= 0) { shadowRedoAt = -1; shadowCache?.invalidate('omrijden'); }
      if ((tidyAt -= d) <= 0) { tidyAt = 2; const a = onFoot.actor; for (const f of [furniture, props, haltePaalen, softSets]) f?.tidy?.(a.x, a.z); } // buiten beeld weer rechtop
    });
    if (input.consumeMute()) menu.setMuted(audio.toggleMute());
    if (input.consumeBell() && ride?.riding && !game.paused) ride.bell(now / 1000);
    if (input.consumeBikeView() && ride?.active && !game.paused && !freecam.active) ui.flash(ride.toggleView(), 1600); // fiets: Q = first person (src/rideBike.js, lib/fietsCam.js)
    ride?.setLook(inp0.look?.[0] ?? 0, inp0.look?.[1] ?? 0); // rechterstick: rondkijken in FP
    let impact = 0;
    while (!game.paused && acc >= FIXED_DT) {
      const actor = onFoot.actor;
      prev = { x: actor.x, z: actor.z, heading: actor.heading };
      let hit;
      if (ov.riding) ov.follow(actor); // passagier: zit op zijn stoel en rijdt mee (geen looptoestand)
      else if (onFoot.active && boten.driving) {
        boten.step(inp, FIXED_DT, actor); // aan boord: het bootje bepaalt de plek van de speler
      } else if (onFoot.active) {
        hit = bewegen.zipping && !onFoot.busy
          ? bewegen.zip.step(FIXED_DT, onFoot.walker)
          : ride?.active ? ride.step(inp, FIXED_DT, traffic.nearbyRects(actor))
          : glijden.active && !onFoot.busy
          ? glijden.step(inp, FIXED_DT, onFoot.walker, () => resolveCollisions(onFoot.walker, grid, traffic.nearbyRects(actor), police.nearbyRects(actor)))
          : onFoot.step(inp, FIXED_DT, traffic.nearbyRects(actor), police.nearbyRects(actor));
      } else {
        stepCar(car, inp, FIXED_DT, car.tuning);
        hit = resolveCollisions(car, grid, traffic.nearbyRects(car), police.nearbyRects(car));
      }
      safe('verkeer', () => traffic.step(FIXED_DT, actor));
      const caught = safe('politie', () => police.step(FIXED_DT, actor), false);
      if (hit) impact = Math.max(impact, lastImpact());
      for (const b of takeBroken()) { if (!b.shock) { dispatchBreak(b.poly, b.dx, b.dz); shadowRedoAt = 0.8; } else b.poly.onShock?.(b.dx, b.dz); impact = Math.max(impact, b.impact ?? 0); shake = Math.max(shake, shakeFor(b.impact)); } // omrijden (lib/softHit.js): klap + camera-schok
      if (mission) {
        pathLen += Math.hypot(actor.x - actor.prevX, actor.z - actor.prevZ);
        if (hit && !prevHit) { mission.collisions++; streak = 0; }
      }
      const pedHits = safe('voetgangers', () => peds.step(FIXED_DT, onFoot.active ? (ride?.riding ? ride.walker : null) : car), 0) + safe('jongens', () => boys.step(FIXED_DT, onFoot.active ? null : car), 0);
      safe('levende-stad', () => levend.step(FIXED_DT, onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z, onFoot: true } : { x: car.x, z: car.z, onFoot: false }));
      safe('rosse-buurt', () => redLight.step(FIXED_DT));
      if (takeKnocks()) audio.hey?.(); // aangereden voetganger/fietser: 'hé!' (lib/knockdown.js)
      if (pedHits) { addScore(-50 * pedHits); ui.flash('Kijk uit! −50', 1200); if (mission) { mission.collisions += pedHits; streak = 0; } }
      if (!caught && !onFoot.active) police.incident((hit?.agent && hit.agent.kind !== 'police' && !prevHit ? 1 : 0) + pedHits);
      if (safe('spookrijden', () => wrongWay.step(FIXED_DT, onFoot.active ? null : car), false)) {
        ui.flash('Je rijdt tegen het verkeer in!', 2000);
        if (police.nearest < WRONG_WAY.copRadius) police.incident(1); // politie in de buurt ziet het
      }
      if (safe('voetgangersstraat', () => pedZone.step(FIXED_DT, onFoot.active ? null : car), false)) {
        ui.flash('Je rijdt door een voetgangersgebied!', 2000);
        police.incident(1); // politie is alert op voetgangersstraten
      }
      if (caught) { addScore(-500); police.busted(); respawnCar(); }
      prevHit = !!hit;
      const dp = onFoot.active ? 0 : driftPoints(Math.atan2(Math.abs(car.lateral), Math.max(Math.abs(car.speed), 0.1)), Math.abs(car.speed), FIXED_DT);
      if (dp > 0) driftAcc += dp;
      else if (driftAcc > 0) { const n = Math.round(driftAcc); driftAcc = 0; if (n > 0) { addScore(n); ui.flashDrift(`+${n} drift`); } }
      if (!onFoot.active) playEdgeBrake(car, city, FIXED_DT); // zacht afremmen tegen de rijgrens (alleen rijdend); de klem hieronder blijft de harde grens
      clampToPlay(actor, city); // speelgebied-polygoon (binnenstad + Hoendiep + Hoogkerk)
      acc -= FIXED_DT;
    }
    if (!game.paused && !inspect) safe('verken', () => verken.update(onFoot.actor.x, onFoot.actor.z, now)); // ontdekken (vinkjes)
    if (navigatie && !game.paused && !inspect) safe('navigatie', () => navigatie.update(now));
    if (bewaren && !inspect) safe('bewaren', () => bewaren.update({ now, onFoot: onFoot.active && !freecam.active, flying: glijden.flying, paused: game.paused || menu.isOpen || bigmap.isOpen || verken.isOpen, yaw: onFoot.actor.heading + dragOrbit.yaw }));
    if (!game.paused && !inspect) {
      const ua = onFoot.actor;
      safe('vastzitten', () => unstuck.update(dt, { onFoot: onFoot.active, wantsMove: Math.abs(inp.throttle) > 0.2, x: ua.x, z: ua.z, ok: glijden.flying || bewegen.zipping || (onFoot.active && walk.ok(ua.x, ua.z, footY)) }));
    }
    safe('boten', () => boten.update(game.paused ? 0 : dt, { camera: camera.position, actor: onFoot.actor, onFootActive: onFoot.active, paused: game.paused })); // rondvaart, roeiers, bootje (src/boten.js)
    const actor = onFoot.actor;
    const pose = interpolatePose(prev, actor, acc / FIXED_DT);
    const carPose = onFoot.active ? car : pose;
    const wfp = wheelFootprint(carMesh.kind ?? carKind); // banden per carrosserie (WHEEL_SPEC)
    const foot = footprintPose(carPose.x, carPose.z, carPose.heading, wfp.hl, wfp.hw);
    const carFoot = rideSmooth(carPose.x, carPose.z, foot.y, foot.pitch, dt, foot.roll); // vering: zacht de stoep op/af (lib/rideSmooth.js)
    carMesh.group.position.set(carPose.x, carFoot.y, carPose.z);
    carMesh.group.rotation.set(carFoot.pitch, -carPose.heading, carFoot.roll, 'YXZ'); // oprit: kantelt mee; half op de stoep: rolt
    carMesh.update(car, onFoot.active ? 0 : dt);
    if (onFoot.active && glijden.flying) footY = glijden.y; // in de lucht: hoogte van de vleugel
    else if (onFoot.active && bewegen.zipping) footY = pose.footY = bewegen.zip.footY; // tokkelbaan: klimmen/hangen aan de kabel
    else if (onFoot.active) { // voethoogte vóór de figuur: in het Forum de vloer/roltrap/het dak (lib/forumBinnen.js), anders surfaceY
      const fy = walk.footY(pose.x, pose.z, footY, dt);
      if (fy !== null) pose.footY = fy;
      footY = fy ?? (boten.driving ? boten.footY : null) ?? surfaceY(pose.x, pose.z, footY ?? undefined); // yHint: onder een dek blijven; aan boord het dek van het bootje
      if (boten.driving && boten.footY != null) pose.footY = boten.footY;
    } else footY = null;
    if (onFoot.active) glijden.beforeCharacter(onFoot.walker);
    onFoot.setRenderOrder(onFoot.active && boten.driving ? RO_SUNKEN : 0); // aan boord ligt de figuur onder de grond-uitsparing (world.js): mee in de verdiepte pass, anders zie je alleen het hoofd boven het water
    onFoot.update(pose, dt);
    safe('fiets', () => ride?.update(pose, dt, acc / FIXED_DT)); // alpha: stuur/helling/crank tussen de vaste stappen
    if (onFoot.active) safe('glijden', () => glijden.afterCharacter(onFoot.group, onFoot.walker, pose, dt, acc / FIXED_DT));
    if (onFoot.active) safe('bewegen', () => { bewegen.update(game.paused ? 0 : dt, { handbrake: inp.handbrake, allowed: !game.paused && !onFoot.busy && !interact.viewing && !glijden.flying && !boten.driving && !torenFx?.busy, ground: footY ?? 0 }); bewegen.afterCharacter(onFoot.group, dt); }); // springen (Spatie) + tokkelbaanhouding
    safe('geparkeerd-lod', () => { if ((lodTick++ & 3) === 0) parked.updateLod(camera.position.x, camera.position.z); }); // verre carrosserie (src/parked.js)
    safe('voetgangers-mesh', () => peds.update(acc / FIXED_DT)); safe('politie-mesh', () => police.update(acc / FIXED_DT, now));
    if (!onFoot.active) footY = carFoot.y;
    safe('forum-binnen', () => forumInt?.update({ x: pose.x, z: pose.z, y: footY }, camera));
    car.surfY = carFoot.y; if (onFoot.active) onFoot.actor.surfY = footY; // hoogteband van botsvlakken (spoorviaducten, lib/collision.js inBand)
    const view = { ...pose, speed: actor.speed, y: footY }; // y: camera volgt de oprit
    if (inspect && camPose) applyCamPose(camera, camPose, surfaceY);
    else if (inspect) {
      // 110 m vanuit het zuidwesten (west = -x, zuid = +z), 60 m hoog, kijkend naar 20 m boven het centroid
      // optioneel &from=n|ne|e|se|s|sw|w|nw (standaard sw) voor als het zuidwesten door een ander gebouw geblokkeerd is
      const dirs = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };
      const fromKey = q.get('from');
      const [dx, dz] = Object.hasOwn(dirs, fromKey) ? dirs[fromKey] : dirs.sw;
      // optioneel &d=<afstand m>&y=<hoogte m> voor close-ups (standaard 110 / 60, kijkdoel 20 m hoog, bij lage y op y/2)
      const dist = Number(q.get('d')) > 0 ? Number(q.get('d')) : 110;
      const camY = Number(q.get('y')) > 0 ? Number(q.get('y')) : 60;
      const d = dist / Math.hypot(dx, dz);
      camera.position.set(inspect.x + dx * d, camY, inspect.z + dz * d);
      camera.lookAt(inspect.x, Number(q.get('ly')) || Math.min(20, camY / 2), inspect.z); // &ly=<kijkhoogte m>
    } else {
      dragOrbit.update(dt);
      camera.position.sub(shakeOff); shakeOff.set(0, 0, 0); // schok van vorige frame eraf vóór de volgcamera
      camClip?.restore(camera);
      if (!freecam.active && !(onFoot.active && glijden.camera(camera, view, dt, dragOrbit))) {
        const cc = onFoot.active ? walkChase : chase;
        cc.update(view, dt, dragOrbit);
        // fiets first person (Q): oog op de fiets, ná de volgcamera (die vloeit bij het verlaten vanzelf terug)
        if (ride?.wantsFp && ride.fpWeight === 0) camClip?.idle(camera); // near van camClip eerst terug
        fpCam = ride ? safe('fiets-fp', () => ride.applyCamera(camera, dt, dragOrbit), null) : null;
        if (camClip) safe('camclip', () => fpCam ? camClip.apply(camera, fpCam.pivot, null, dt) : camClip.apply(camera, cc.pivot, cc.look, dt));
      } else { camClip?.idle(camera); fpCam = null; }
      if (onFoot.active && !fpCam && !glijden.active && !freecam.active && walk.clampCamera(camera.position, pose.x, pose.z, footY)) camera.lookAt(pose.x, footY + 1.55, pose.z); // binnen: niet door gevel of plafond; toren: niet in de kern
      shake = shakeDecay(shake, dt);
      if (shake > 0.005 && !freecam.active && !inspect) { shakeOff.set((Math.random() - 0.5) * 2 * shake, (Math.random() - 0.5) * shake, (Math.random() - 0.5) * 2 * shake); camera.position.add(shakeOff); }
      interact.applyCamera(dt, fpCam && !freecam.active ? BASE_FOV + (fpCam.fov - BASE_FOV) * ride.fpWeight : onFoot.active || freecam.active ? BASE_FOV : drivingFov(car.speed)); // bekijkmodus: camera vloeit naar de framing (en terug)
      safe('ov', () => { ov.update(game.paused ? 0 : dt, inp0, day.hours); if (!freecam.active) ov.applyCamera(acc / FIXED_DT); if (ov.takeChanged()) { const w = onFoot.actor; prev = { x: w.x, z: w.z, heading: w.heading }; acc = 0; chase.snap(); walkChase.snap(); } }); // passagier: camera op de zitplaats, halteomroep
      if (torenFx && !freecam.active) safe('toren-uitzicht', () => torenFx.update({ x: pose.x, z: pose.z, y: footY, heading: pose.heading, viewing: interact.viewing }, camera, dt)); // verrekijker na de bekijkcamera
      interact.update(!game.paused && !menu.isOpen && !bigmap.isOpen && !freecam.active && !clOpen());
      if (carFront) {
        camera.position.set(pose.x + Math.sin(pose.heading) * 7, 2.5, pose.z - Math.cos(pose.heading) * 7);
        camera.lookAt(pose.x, 0.8, pose.z);
      }
      hud.update(view);
      { hud.setMode({ mode: ov.riding ? 'bus' : boten.driving ? 'boat' : glijden.flying ? 'glide' : glijden.riding ? 'board' : ride?.riding ? 'bike' : onFoot.active ? 'foot' : 'car', fp: !!ride?.wantsFp, mission: !!mission, route: !!navigatie?.active }); if (bigmap.waypoint && navigatie && !navigatie.active) bigmap.clearWaypoint(); } // contexttoetsen naast de minimap (lib/controls.js)
      monumentSign.update(view);
      bigmap.update(view, mission?.target.point ?? navigatie?.target); freecam.update(dt);
      // te voet: kleinere pijl net boven het hoofd, alleen als het doel > 30 m weg is (dichtbij volstaat HUD/minimap; vanuit de lage camera leek hij anders een zwevende balk vóór etalages)
      const inRing = mission && distanceTo(mission, actor) <= RING_RADIUS; // in de gele ring: pijl weg (PR 2)
      const aTarget = mission ? mission.target.point : navigatie?.active ? navigatie.target : null;
      const aFar = !onFoot.active || (aTarget && Math.hypot((Array.isArray(aTarget) ? aTarget[0] : aTarget.x) - pose.x, (Array.isArray(aTarget) ? aTarget[1] : aTarget.z) - pose.z) > 30);
      if (aTarget && aFar && !inRing) arrow.update({ ...pose, y: view.y + (onFoot.active ? 2.0 : carTop() + 0.6) }, aTarget, now / 1000, onFoot.active ? 0.38 : 0.62); // auto: boven het dak, ook op hoge grond
      else arrow.update(pose, null);
      targetMarker.update(mission?.target, now / 1000);
      edge.update(pose, now);
      if (mission) {
        if (isArrived(mission, { street: hud.currentStreet, x: actor.x, z: actor.z, speed: actor.speed }, now)) {
          const r = scoreFor(mission, now, pathLen);
          if (mission.collisions === 0) streak++; else streak = 0;
          const mult = comboMultiplier(streak);
          const pts = Math.round(r.points * mult);
          addScore(pts);
          saveHighscore(localStorage, { score: pts, date: today() });
          ui.flash(missionResultText(pts, r.avgKmh, mult));
          mission = null; ui.hide(); ui.setPhoto(0); hud.setTarget(null);
          nextMissionAt = now + 2500;
        } else { ui.update(distanceTo(mission, actor), (now - mission.startedAt) / 1000, inRing && mission.kind === 'photo' ? t('mission.hold') : ''); ui.setPhoto(photoProgress(mission, now)); }
      }
      if (terrasDiners && (++terrasTick & 7) === 0) { // geroezemoes van terrassen (src/terraceSound.js, ~7 Hz bemonsterd)
        const dir = camera.getWorldDirection(terrasDir);
        audio.terrace(camera.position, { x: dir.x, z: dir.z }, terrasDiners, day.hours, () => false, !game.paused);
      }
      if (geluid) safe('geluid', () => geluid.update({ camera, dt, paused: game.paused, onFoot: onFoot.active && !ride.active && !glijden.active && !boten.driving && !ov.riding && !bewegen.zipping, x: onFoot.actor.x, z: onFoot.actor.z, speed: onFoot.actor.speed, gait: onFoot.gait, flying: glijden.flying, rain: scene.userData.rain ?? 0, ...geluidVoertuig() }));
      const inCar = !onFoot.active && !ride.active && !boten.driving && !ov.riding && !glijden.active && !bewegen.zipping;
      audio.update(car, { engine: inCar && !game.paused, collision: !onFoot.active && impact > 0, impact, handbrake: !onFoot.active && inp.handbrake, throttle: onFoot.active ? 0 : inp.throttle, siren: game.paused ? 0 : police.siren });
      if (!statsEl && (audio.getState() === 'running') !== audioOn) {
        audioOn = !audioOn;
        helpEl.textContent = audioOn ? `${helpBase} ♪` : helpBase;
      }
    }
    sky.update(dt); day.update(dt);
    safe('bruggen-open', () => {
      brugOpen.update({ hours: day.hours, date: day.date, now, player: onFoot.actor });
      const actor = onFoot.actor, k = boten.driving ? null : brugOpen.kick(actor); // (aan boord onder een open brug door: geen kick) // op het val terwijl het opengaat: netjes vóór de slagboom zetten
      if (k) {
        actor.x = actor.prevX = k.x; actor.z = actor.prevZ = k.z; actor.heading = actor.prevHeading = k.heading;
        if ('speed' in actor) actor.speed = 0;
        if ('lateral' in actor) actor.lateral = 0;
        prev = { x: k.x, z: k.z, heading: k.heading }; acc = 0;
        chase.snap(); walkChase.snap();
        ui.flash(t('bridgeOpening'), 1800);
      }
    }); safe('panden', () => pandenStream.update(camera.position)); // gebakken panden laden/weggooien naar afstand (lib/pandenStream.js), ná het plaatsen van de camera
    safe('treinen', () => trains?.update(day.hours * 60)); safe('perron', () => ov.updateRail(day.hours * 60, camera.position, trainRate)); safe('straatleven', streetLife); safe('rosse-buurt-licht', () => redLight.update(nightOf(scene.userData.dayMode))); safe('weer', () => weather.update(dt, camera)); safe('sneeuw', () => snow.update(dt)); safe('wind', () => wind.update(game.paused ? 0 : dt, windReduced)); if (roeken) safe('roeken', () => roeken.update(now / 1000, scene.fog?.color, nightOf(scene.userData.dayMode))); safe('regen', () => rainExtras?.update(dt, camera)); safe('meeuwen', () => gulls.update(dt)); safe('plantsoen', () => plantsoen?.update(dt, camera, day.hours, { date: day.date, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, speed: onFoot.active ? 0 : Math.abs(car.speed) / 6 })); safe('hoornseplas', () => plas?.update(dt, camera, { month: day.date.m, hours: day.hours, rain: scene.userData.rain ?? 0 })); safe('markt', () => market.update({ hours: day.hours, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, dt, paused: game.paused })); safe('kerstmarkt', () => kerstmarkt.update({ date: day.date, hours: day.hours, player: onFoot.active ? onFoot.actor : { x: car.x, z: car.z }, dt, night: nightOf(scene.userData.dayMode), paused: game.paused })); safe('kerstsfeer', () => kerstsfeer.update({ date: day.date, night: nightOf(scene.userData.dayMode), camera })); safe('dronken', () => dronken.update({ dt, camera, hours: day.hours, car: onFoot.active ? null : { x: car.x, z: car.z, speed: car.speed }, paused: game.paused })); safe('dieren', () => dieren?.update({ dt, camera, player: onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z, inCar: false } : { x: car.x, z: car.z, inCar: true }, hours: day.hours, date: day.date, rain: scene.userData.rain ?? 0, paused: game.paused })); safe('vliegtuig', () => vliegtuig.update({ dt: game.paused ? 0 : dt, camera, hours: day.hours }));
    safe('snackcorner', () => snackcorner.update({ dt, camera, player: onFoot.active ? onFoot.actor : null, paused: game.paused, hours: day.hours }));
    safe('meubilair', () => furniture.update?.(traffic.time)); safe('paard', () => horse.update(game.paused ? 0 : dt, onFoot.actor, audio));
    lodCamera.value?.set(camera.position.x, 0, camera.position.z); // schaduwdither van de tegel-LOD (lib/lodFade.js)
    safe('tegels', () => tileCuller.update(camera.position.x, camera.position.z)); // Hoogkerk-tegels in detail rond de camera (ook in inspectie)
    safe('pollen', () => tufts?.update(camera.position.x, camera.position.z));
    // Schaduwcamera rond de auto: met de cache springt het doel per ~85 m, vooruit in de rijrichting (src/shadowCache.js), anders een 2 m-raster
    const fx = inspect ? inspect.x : pose.x, fz = inspect ? inspect.z : pose.z;
    if (!shadowCache) {
      const sx = Math.round(fx / SNAP) * SNAP, sz = Math.round(fz / SNAP) * SNAP;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx + SUN_OFFSET.x, SUN_OFFSET.y, sz + SUN_OFFSET.z);
      sun.target.updateMatrixWorld();
    }
    safe('bomen', () => props.trees?.update(camera.position, now / 1000)); // boom-LOD (vertakt < 120 m) + wind
    safe('verkeer-mesh', () => trafficMeshes.update(acc / FIXED_DT, now / 1000, fpsOpt() ? camera.position : null, camera)); // na de camera-update: culling per instance met de camerastand van dit frame (lib/trafficCull.js, ?trafficcull=0 = uit)
    safe('mensen', () => getPeople().update(camera, acc / FIXED_DT, now)); // voetgangers + fietsers (VAT-figuren, LOD op cameraafstand)
    if (shadowCache) safe('schaduwcache', () => shadowCache.update(fx, fz)); // na alle mesh-updates: wijzigingen in de stad nog dit frame in de kaart
    gpuTimer?.begin();
    if (waterRefl) { if (perf) perf.time('water', () => waterRefl.update(camera, dt)); else waterRefl.update(camera, dt); }
    if (perf) perf.time('render', draw); else draw();
    gpuTimer?.end(); gpuTimer?.poll();
    if (verken.pendingCard) { // ansichtkaart van het huidige beeld (vol formaat, zoals de PNG in fotomodus)
      if (dyn.scale < 1) { dyn.apply(1); draw(); }
      safe('ansichtkaart', () => verken.capture(renderer.domElement));
      if (dyn.scale < 1) dyn.apply();
    }
    if (ansicht.wantsShot) { // ansichtkaart uit het kader: volle resolutie (min. 2× pixelratio), zonder HUD (src/ansicht.js)
      const hi = Math.min(devicePixelRatio, 2) < 2 || dyn.scale < 1;
      if (hi) { dyn.apply(1, 2); draw(); }
      safe('ansicht', () => ansicht.finish(renderer.domElement));
      if (hi) dyn.apply();
    }
    if (freecam.consumeShot()) {
      if (dyn.scale < 1) { dyn.apply(1); draw(); } // schermafbeelding altijd op volle resolutie (met post)
      const nm = `gta-grunn-${Math.round(camera.position.x)}-${Math.round(camera.position.z)}.png`;
      renderer.domElement.toBlob((bl) => { if (!bl) return; const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
      if (dyn.scale < 1) dyn.apply();
    }
    dyn.tick(now);
    { // eco-stand (src/lib/ecoMode.js): pas als de dynamische resolutie op zijn minimum zit; niet tijdens titelscherm/pauze
      const ms = ecoPrev ? now - ecoPrev : 0; ecoPrev = now;
      const st = menu.settings;
      const q = eco.push(now, ms, { quality: st.quality, enabled: ecoOn && st.eco, busy: game.paused || !!document.getElementById('title') || document.hidden, pixelFloor: dyn.low || dyn.off || dynFixed != null || dyn.scale <= 0.6 });
      if (q) { menu.ecoLower(q); ui.flash(t('eco.flash', { q: t(`menu.q.${q}`) }), 6000); }
    }
    devNotes?.afterRender();
    if (import.meta.env.DEV && !inspect && now - lastResumeSave > 1000) { lastResumeSave = now; saveResume(sessionStorage, devState()); }
    if (statsEl && now - lastStats > 1000) {
      lastStats = now;
      statsEl.textContent = `calls ${renderer.info.render.calls} · triangles ${renderer.info.render.triangles}`;
    }
    fpsCounter.update(now);
    perf?.end();
  }
  lt('rest');
  loadingReady();
  { let n = 0; const tf = () => requestAnimationFrame(() => { lt(`raf${++n}`); if (n === 2) titleReady.resolve(); if (n < 4) tf(); }); tf(); } // eerste frames (shadercompile/upload); daarna het uitgestelde werk
  requestAnimationFrame(frame);
}

main();

/** Kleine melding linksboven als een subsysteem door createGuard is uitgeschakeld (blijft tot herladen). */
function showFault(name) {
  let box = document.getElementById('faults');
  if (!box) {
    box = document.createElement('div');
    box.id = 'faults';
    box.style.cssText = 'position:fixed;left:12px;top:44px;z-index:50;font:13px/1.35 system-ui,sans-serif;color:#fff;pointer-events:none';
    document.body.appendChild(box);
  }
  const row = document.createElement('div');
  row.style.cssText = 'background:rgba(160,30,30,.88);padding:4px 9px;border-radius:6px;margin-bottom:4px';
  row.textContent = `⚠ ${name} uitgezet na een fout — herlaad om te herstellen (details in de console)`;
  box.appendChild(row);
}
