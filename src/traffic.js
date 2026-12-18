import * as THREE from 'three';
import { carBatchMaterials } from './carMaterials.js';
import { createBatchedMesh } from './instancedBatch.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wrapAngle } from './lib/pose.js';
import { createBusGeometries, createBusMaterials, createBusWheelGeometry, BUS } from './bus-mesh.js';
import { layerMaterial } from './layers.js';
import { plateGeometry, taxiGeometry, createPlateTexture } from './taxi-mesh.js';
import { taxiColor } from './lib/taxi.js';
import { PASSENGER_CAR_KINDS, carProfile } from './car-mesh.js';
import { lodCarGeometries } from './lib/carLod.js';
import { bikeFrameGeometry, bikeWheelGeometry } from './lib/bikeModels.js';
import { vehiclesV2 } from './lib/vehicleLook.js';
import { createBusGeometriesV1, createBusWheelGeometryV1 } from './bus-mesh-v1.js';
import { carModelFor, carPaint, wheelFootprint } from './lib/carModels.js';
import { beamDrape } from './lib/beamDrape.js';
import { footprintPose, surfaceY } from './lib/surface.js';
import { getPeople } from './people.js';
import { createBusPassengers } from './busPassengers.js';
import { doorOpen } from './lib/busBoarding.js';
import { steerAngle } from './lib/busSteer.js';
import { lineupFigures } from './lib/people.js';
import { signalColor } from './lib/signalColors.js';
import { trafficCullEnabled, measureAgents, compactOrder, inView, wantLod, CULL_FAR, CULL_RADIUS } from './lib/trafficCull.js';

// Verkeer: auto's als BatchedMeshes (alle carrosserieën in één geometrie-set per materiaal: lak, details, wielen = 3 draw
// calls), bus (5 materialen, zie bus-mesh.js), fiets (frame, wielen = 2; de fietser is een VAT-figuur in src/people.js), gele kentekens voor alle niet-taxi's
// (1; z per soort via de instance-schaal), taxi-opbouw (blauw kenteken + TAXI-daklicht, 1), rem-/knipperlichten en
// 's avonds de koplampen (1) en de lichtvlek van de koplampen op de weg (1, ook bussen) = 14 draw calls. Taxi = agent.taxi uit de simulatie (OSM-toegang, ~12 %): altijd de 'taxi'-carrosserie, donker gespoten.
// Wielen draaien niet; geen schaduw (budget). Carrosserie, kleur en rijstijl: lib/carModels.js (NL-wagenpark).

const BIKE_FRAMES = ['#1c1c1f', '#2b2b2e', '#3a4a5a', '#7a2a2a', '#2f5a3a', '#c8c8c2', '#6a5a3a', '#2a4a8a'];

/** Lakkleur van een (niet-taxi) auto: NL-kleurverdeling, per carrosserie (bestelauto's vaker wit). */
export function carColor(id, model = carModelFor(id)) {
  return carPaint(id, model);
}

/** Carrosserie per verkeersagent; taxi's (a.taxi) krijgen de taxi-carrosserie, alle andere het NL-wagenpark. */
export function trafficCarKind(id, taxi = false) {
  return carModelFor(id, taxi);
}

/** Model en lak van een verkeersagent (voor de overdracht naar de speler). */
export function agentLook(a) {
  const kind = trafficCarKind(a.id, a.taxi);
  return { kind, color: a.taxi ? taxiColor(a.id) : carColor(a.id, kind) };
}

/** Voor- en achterkant (bumper) en daktop van een carrosserie, uit de samengevoegde geometrie. */
export function extentOf(cg) {
  const box = new THREE.Box3();
  for (const g of [cg.body, cg.detail]) { g.computeBoundingBox(); box.union(g.boundingBox); }
  return { front: -box.min.z, rear: box.max.z, top: box.max.y, width: box.max.x - box.min.x };
}

/** Vertex-kleuren uit het materiaal, zodat delen met verschillende materialen samen één mesh worden. */
function painted(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.clearGroups();
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

/** Splits createCarMesh() in drie samengevoegde geometrieën: lak, details (glas/bumpers/lichten), wielen. */
export function carGeometries(carMeshFactory, kind = 'hatchback') {
  const { group } = carMeshFactory(kind);
  group.updateMatrixWorld(true);
  const parts = { body: [], detail: [], wheels: [] };
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return; // verborgen lichtkegels horen er niet bij
    const mat = o.material;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const isWheel = o.userData.carPart === 'wheel' || o.geometry.type === 'CylinderGeometry';
    // lak krijgt de instance-kleur (wit materiaal × instanceColor)
    const isPaint = o.userData.carPart === 'paint';
    (isWheel ? parts.wheels : isPaint ? parts.body : parts.detail).push(painted(geo, isPaint ? '#ffffff' : mat.color));
  });
  return Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, mergeGeometries(v)]));
}

/**
 * Stadsfiets op de maat van de Kenney-figuren (korte benen, lange armen, zie scripts/bake-people.mjs): het Hollandse
 * fietsmodel uit lib/bikeModels.js (heren- of damesframe met spatborden, kettingkast, drager, lamp) verkleind tot zadel
 * ~0,62 m, stuur opgetrokken tot ~0,82 m, wielen r 0,22 m op ±0,44 m. Lak wit (instancekleur = framekleur).
 */
function bikeGeometries() {
  if (!vehiclesV2()) return bikeGeometriesV1();
  const S = [0.62, 0.62, 0.78], RAISE = 0.27; // schaal x/y/z; stuur omhoog (m, op ware maat)
  const frame = bikeFrameGeometry({ parts: ['base', 'low', 'fork'], plain: true });
  const pos = frame.attributes.position;
  for (let i = 0; i < pos.count; i++) { // stuur, handvatten en bel omhoog: de stuurpen rekt mee
    if (pos.getY(i) > 0.95 && pos.getZ(i) < -0.05) pos.setY(i, pos.getY(i) + RAISE);
  }
  frame.scale(...S);
  const r = 0.35 * S[1];
  const wheel = (z) => bikeWheelGeometry({ textured: false, plain: true }).scale(r, r, r).translate(0, r, z * S[2]);
  const wheels = mergeGeometries([wheel(-0.56), wheel(0.56)]);
  return { frame, wheels };
}

/** Oude fiets (A/B: ?voertuigen=0). */
function bikeGeometriesV1() {
  // buis in het yz-vlak van (y1, z1) naar (y2, z2)
  const tube = (y1, z1, y2, z2, w = 0.035, color = '#ffffff', x = 0) => {
    const dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dy, dz);
    const g = new THREE.BoxGeometry(w, w, len);
    g.rotateX(Math.atan2(-dy, dz));
    g.translate(x, (y1 + y2) / 2, (z1 + z2) / 2);
    return painted(g, color);
  };
  const box = (w, h, d, x, y, z, color) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  const dark = '#2a2a2c';
  const frame = mergeGeometries([
    tube(0.35, 0.0, 0.56, 0.17),                 // zadelbuis
    tube(0.54, 0.15, 0.6, -0.33),                // bovenbuis
    tube(0.35, 0.0, 0.55, -0.34),                // onderbuis
    tube(0.35, 0.0, 0.26, 0.45, 0.025, '#ffffff', 0.05), tube(0.35, 0.0, 0.26, 0.45, 0.025, '#ffffff', -0.05), // liggende achtervork
    tube(0.54, 0.15, 0.26, 0.45, 0.022, '#ffffff', 0.05), tube(0.54, 0.15, 0.26, 0.45, 0.022, '#ffffff', -0.05), // staande achtervork
    tube(0.7, -0.33, 0.26, -0.45, 0.03),          // voorvork
    tube(0.7, -0.33, 0.8, -0.3, 0.03, dark),      // stuurpen
    box(0.46, 0.03, 0.03, 0, 0.81, -0.29, dark),  // stuur
    box(0.13, 0.05, 0.22, 0, 0.6, 0.2, dark),     // zadel
    box(0.16, 0.02, 0.3, 0, 0.53, 0.42, dark),    // bagagedrager
    box(0.05, 0.05, 0.05, 0, 0.35, 0.0, dark),    // trapas
  ]);
  const wheel = (z) => { const g = new THREE.TorusGeometry(0.25, 0.03, 4, 14); g.rotateY(Math.PI / 2); g.translate(0, 0.26, z); return painted(g, '#111111'); };
  const wheels = mergeGeometries([wheel(-0.45), wheel(0.45)]);
  return { frame, wheels };
}

/** Vertex-kleur-geometrieën van alle personenauto-carrosserieën in één BatchedMesh per onderdeel (lak/details/wielen). */
export function createCarBatches(carMeshFactory, kinds, capacity, materials, extraDetail = null, withLod = false) {
  const geos = Object.fromEntries(kinds.map((k) => {
    const cg = carGeometries(carMeshFactory, k);
    if (extraDetail) cg.detail = extraDetail(k, cg) ?? cg.detail;
    return [k, cg];
  }));
  // verre carrosserie (alleen personenauto's; bus/bestelbus blijven zoals ze zijn): zelfde batch, andere geometrie-id
  const lods = withLod ? Object.fromEntries(kinds.filter((k) => PASSENGER_CAR_KINDS.includes(k)).map((k) => [k, lodCarGeometries(geos[k], carProfile(k))])) : {};
  return ['body', 'detail', 'wheels'].map((part, i) => {
    const verts = kinds.reduce((n, k) => n + geos[k][part].attributes.position.count + (lods[k] ? lods[k][part].attributes.position.count : 0), 0);
    const bm = createBatchedMesh(Math.max(1, capacity), verts, verts, materials[i]);
    bm.sortObjects = false;
    // three berekent de omhullende bol van een BatchedMesh één keer en ververst hem niet bij setMatrixAt: rijdende
    // auto's buiten die bol verdwenen (alleen lichten/kenteken zichtbaar). Selectie per auto (perObjectFrustumCulled) blijft.
    bm.frustumCulled = false;
    const ids = Object.fromEntries(kinds.map((k) => [k, bm.addGeometry(geos[k][part])]));
    const lodIds = withLod ? Object.fromEntries(kinds.map((k) => [k, lods[k] ? bm.addGeometry(lods[k][part]) : ids[k]])) : null;
    return { mesh: bm, ids, lodIds, geos };
  });
}

/** Lokale positie van kenteken, achterlichten en koplampen per carrosserie (zie car-mesh.js). */
export function anchorsOf(kind) {
  const p = carProfile(kind);
  return {
    rear: p.L / 2, front: p.L / 2, width: p.W, tailY: p.belt - 0.17, plateDy: Math.max(0, p.clear + 0.18 - 0.35),
    // koplampen: box op x = ±(W/2 − 0,27), y = neus − 0,12; de neus loopt in (warp: × (1 − noseTaper) aan de voorkant)
    lampX: (p.W / 2 - 0.27) * (1 - p.noseTaper), lampY: p.nose - 0.12,
  };
}

/**
 * Lichtvlek van de koplampen op de weg (lokaal: −z = vooruit, start bij de bumper): trapezium van 1,8 → 7 m breed
 * over BEAM_LENGTH m, als raster met vertexkleur (helderheid) voor additief mengen; vlakke y = 0.
 */
export const BEAM_LENGTH = 16;
export function headlightBeamGeometry(cols = 6, rows = 8) {
  const pos = [], col = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, z = -BEAM_LENGTH * t, hw = 0.9 + 2.6 * t;
    // helder vlak voor de auto, uitdovend naar voren; de eerste meter dooft in vanaf de bumper
    const along = Math.min(1, t * 8) * (1 - t) ** 1.6;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols * 2 - 1, across = 1 - u * u;
      pos.push(u * hw, 0, z);
      const v = along * across;
      col.push(v, v, v);
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * (cols + 1) + c, b = a + cols + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
/** Koplampkleur (lineair) bij koplampstand `level` (0..1): uit = null. */
export function headlampColor(level, out = new THREE.Color()) {
  if (!(level > 0.05)) return null;
  return out.setRGB(1.0, 0.94, 0.78).multiplyScalar(0.4 + 0.6 * Math.min(1, level));
}
// halve wielbasis en halve spoorbreedte per soort (m): de banden bepalen de hoogte op het oppervlak
/** Voetafdruk [halve wielbasis, track] per soort; auto's per carrosserie uit WHEEL_SPEC, fietsen apart. */
const WHEELS = { bike: [0.8, 0.05] };
const wheelsOf = (a) => {
  if (a.kind === 'bike') return WHEELS.bike;
  const w = wheelFootprint(a.kind === 'bus' ? 'bus' : trafficCarKind(a.id, a.taxi));
  return [w.hl, w.hw];
};

export function createTrafficMeshes(traffic, carMeshFactory) {
  const group = new THREE.Group();
  const cars = traffic.agents.filter((a) => a.kind === 'car');
  const plain = cars.filter((a) => !a.taxi), taxis = cars.filter((a) => a.taxi);
  const buses = traffic.agents.filter((a) => a.kind === 'bus');
  const bikes = traffic.agents.filter((a) => a.kind === 'bike');
  const vc = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });
  // Culling (lib/trafficCull.js): per frame een compacte volgorde per lijst; alle meshes van één lijst delen die volgorde,
  // zodat per-instance attributen (aDoor, cell, framekleur, drape) in dezelfde slots staan als de matrices.
  const cullOn = trafficCullEnabled();
  const order = (list, r, far) => ({ list, r, far, idx: new Int32Array(Math.max(1, list.length)), n: 0 });
  const busO = order(buses, CULL_RADIUS.bus, CULL_FAR.bus), wheelO = order(buses, CULL_RADIUS.bus, CULL_FAR.busWheel);
  const bikeO = order(bikes, CULL_RADIUS.bike, CULL_FAR.bike);
  const plainO = order(plain, CULL_RADIUS.car, CULL_FAR.plate), taxiO = order(taxis, CULL_RADIUS.car, CULL_FAR.taxi);
  const orders = [busO, wheelO, bikeO, plainO, taxiO];

  const make = (geo, mat, list, perAgent = 1, ord = null) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length * perAgent));
    m.count = list.length * perAgent;
    m.visible = list.length > 0;
    m.frustumCulled = false; // posities veranderen elke frame; culling per instance hieronder
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return { m, list, ord };
  };
  const bg = bikeGeometries();
  const busG = vehiclesV2() ? createBusGeometries() : createBusGeometriesV1(), busM = createBusMaterials(traffic.routes.map((r) => r.label ?? { ref: r.ref ?? '', dest: '' }));

  // Auto's: alle carrosserieën in één BatchedMesh per onderdeel (three cullt per auto); voorbij 75 m de verre carrosserie.
  const kindOf = cars.map((a) => trafficCarKind(a.id, a.taxi));
  const batches = createCarBatches(carMeshFactory, PASSENGER_CAR_KINDS, cars.length,
    carBatchMaterials(), null, cullOn);
  const instance = batches.map(({ mesh, ids }) => cars.map((a, i) => mesh.addInstance(ids[kindOf[i]])));
  const carLod = new Uint8Array(cars.length);
  const color = new THREE.Color();
  cars.forEach((a, i) => batches[0].mesh.setColorAt(instance[0][i], color.set(agentLook(a).color)));
  for (const { mesh } of batches) group.add(mesh);
  const anchors = Object.fromEntries(PASSENGER_CAR_KINDS.map((k) => [k, anchorsOf(k)]));

  const busSets = ['body', 'glass', 'livery', 'display', 'lights'].map((k) => make(busG[k], busM[k], buses, 1, busO));
  // displaytegel per bus: routenummer = rij in de display-atlas (bus-mesh.js); per frame in de compacte volgorde
  const cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, buses.length)), 1).setUsage(THREE.DynamicDrawUsage);
  buses.forEach((a, i) => cellAttr.setX(i, a.route));
  busG.display.setAttribute('cell', cellAttr);
  const doorAttr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, buses.length) * 2), 2).setUsage(THREE.DynamicDrawUsage);
  for (const k of ['body', 'glass', 'lights']) busG[k].setAttribute('aDoor', doorAttr); // deurstand per bus (bus-mesh.js busDoorShader)
  const passengers = createBusPassengers(buses);
  // wielen: eigen InstancedMesh (4 per bus), draaien met de gereden afstand
  const busWheels = make(vehiclesV2() ? createBusWheelGeometry() : createBusWheelGeometryV1(), busM.body, buses, 4);
  const wheelPos = BUS.axles.flatMap((az) => [-1, 1].map((sx) => ({ sx, az })));
  const wheelM = new THREE.Matrix4(), wheelSpin = new THREE.Matrix4();
  let lastT = null;
  const bikeSets = [make(bg.frame, vc(), bikes, 1, bikeO), make(bg.wheels, vc({ roughness: 0.9 }), bikes, 1, bikeO)];
  // fietsers: Kenney-figuur in trapcyclus via de gedeelde VAT-renderer (variaties op id, los van de voetgangers)
  getPeople().addSource({ list: bikes, kind: 'rider', idBase: 100000, visible: () => traffic.placed !== false });
  const lineup = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lineup'); // dev, zie lib/people.js
  if (lineup) {
    const { riders } = lineupFigures(...lineup.split(',').map(Number));
    for (const g of [bg.frame, bg.wheels]) {
      const m = new THREE.InstancedMesh(g, vc(), riders.length);
      riders.forEach((r, i) => m.setMatrixAt(i, new THREE.Matrix4().makeRotationY(-r.heading).setPosition(r.x, 0, r.z)));
      group.add(m);
    }
  }
  // Rem- en knipperlichten en koplampen: één instanced overlay (6 per auto: rem L/R, knipper L/R, koplamp L/R).
  // Overdag staan de koplampen verborgen (de lamp zelf zit in de detail-geometrie); 's avonds gloeien ze (Basic, onverlicht).
  const signalMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const PER_CAR = 6;
  const sigAgents = [...cars, ...buses]; // bussen: alleen de twee koplampen (achterlichten zitten in de bus-geometrie)
  const signals = make(new THREE.BoxGeometry(1, 1, 1), signalMat, sigAgents, PER_CAR);
  // Lichtvlek op de weg voor auto's en bussen: één additieve InstancedMesh, geen echte lichten.
  const beamMat = layerMaterial(new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, color: '#000000',
  }), 'MARKING');
  // additief: mist moet de vlek doven (niet naar mistkleur mengen), zodat verre lichtvlekken verdwijnen
  const beamCompile = beamMat.onBeforeCompile;
  beamMat.onBeforeCompile = (sh, r) => {
    beamCompile?.call(beamMat, sh, r);
    // volgt het wegdek: per instantie 4 hoogte-afwijkingen (lib/beamDrape.js), lineair geïnterpoleerd langs de lengte
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 drape;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 float dF = clamp(-position.z / ${BEAM_LENGTH.toFixed(1)}, 0.0, 1.0) * 3.0;
 transformed.y += dF < 1.0 ? mix(drape.x, drape.y, dF) : dF < 2.0 ? mix(drape.y, drape.z, dF - 1.0) : mix(drape.z, drape.w, dF - 2.0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);\n#endif');
  };
  beamMat.customProgramCacheKey = () => 'verkeer-lichtvlek-mist-v2';
  const beamAgents = [...cars, ...buses];
  const beams = make(headlightBeamGeometry(), beamMat, beamAgents);
  beams.m.renderOrder = 2; // na de wegen en markeringen
  const drapeAttr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, beamAgents.length) * 4), 4);
  drapeAttr.setUsage(THREE.DynamicDrawUsage);
  const drapeStore = new Float32Array(Math.max(1, beamAgents.length) * 4); // per agent; per frame naar de compacte slots
  const drapeSeen = new Int32Array(Math.max(1, beamAgents.length)).fill(-10); // laatste frame dat de vlek getekend werd
  beams.m.geometry = beams.m.geometry.clone(); // eigen kopie: de instantie-attribuut hoort bij deze mesh
  beams.m.geometry.setAttribute('drape', drapeAttr);
  const drapeTmp = [0, 0, 0, 0];
  let drapeFrame = 0;
  const beamLocal = beamAgents.map((a) => new THREE.Matrix4().makeTranslation(0, 0.04, -(a.kind === 'bus' ? BUS.hl + 0.05 : anchorsOf(trafficCarKind(a.id, a.taxi)).front + 0.05)));
  let head = 0;
  // Kentekens en taxi-opbouw: één atlas-textuur, licht zelflichtend zodat letters en daklicht leesbaar blijven.
  // Gele platen: één mesh voor alle carrosserieën; de plaat ligt op z = ±1 en de instance-matrix schaalt z naar de bumper.
  const plateTex = createPlateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, emissiveMap: plateTex, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 });
  const plateSet = make(plateGeometry(1), plateMat, plain, 1, plainO);
  plateSet.local = plain.map((a) => { const an = anchors[trafficCarKind(a.id)]; return new THREE.Matrix4().makeTranslation(0, an.plateDy, 0).multiply(new THREE.Matrix4().makeScale(1, 1, an.rear + 0.012)); });
  const taxiCg = batches[0].geos.taxi;
  const taxiExt = extentOf({ body: taxiCg.body, detail: taxiCg.detail });
  const taxiSet = make(taxiGeometry({ plateZ: anchors.taxi.rear + 0.012, signTop: taxiExt.top }), plateMat, taxis, 1, taxiO);
  const sets = [...busSets, ...bikeSets, plateSet, taxiSet];
  const bikeColors = bikes.map((a) => new THREE.Color(BIKE_FRAMES[a.id % BIKE_FRAMES.length]));
  bikes.forEach((a, i) => bikeSets[0].m.setColorAt(i, bikeColors[i]));

  // Lokale matrices van de 4 lichtjes per carrosserie.
  const signalLocal = Object.fromEntries(PASSENGER_CAR_KINDS.map((k) => {
    const an = anchors[k];
    const at = (x, w, h) => new THREE.Matrix4().makeTranslation(x, an.tailY, an.rear + 0.02).multiply(new THREE.Matrix4().makeScale(w, h, 0.03));
    const lamp = (x) => new THREE.Matrix4().makeTranslation(x, an.lampY, -an.front - 0.01).multiply(new THREE.Matrix4().makeScale(0.3, 0.085, 0.03));
    return [k, [at(-(an.width / 2 - 0.3), 0.2, 0.1), at(an.width / 2 - 0.3, 0.2, 0.1), at(-(an.width / 2 - 0.13), 0.1, 0.1), at(an.width / 2 - 0.13, 0.1, 0.1), lamp(-an.lampX), lamp(an.lampX)]];
  }));

  const busLamp = [-1, 1].map((sx) => new THREE.Matrix4().makeTranslation(sx * (BUS.hw - 0.3), 0.75, -BUS.hl - 0.01).multiply(new THREE.Matrix4().makeScale(0.34, 0.14, 0.03)));
  const mat = new THREE.Matrix4(), tmp = new THREE.Matrix4(), tilt = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const frustum = new THREE.Frustum(), projView = new THREE.Matrix4();
  const pose = (a, alpha) => {
    const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
    const h = a.prevHeading + wrapAngle(a.heading - a.prevHeading) * alpha;
    mat.makeRotationY(-h);
    if (a.gp) mat.multiply(tilt.makeRotationX(a.gp)); // op een brugoprit: neus mee omhoog/omlaag
    if (a.gr) mat.multiply(tilt.makeRotationZ(a.gr)); // half op de verhoogde stoep: dwars gekanteld
    mat.setPosition(x, a.gy ?? 0, z);
    return mat;
  };
  const setCarLod = (i, on) => {
    carLod[i] = on ? 1 : 0;
    for (let b = 0; b < batches.length; b++) {
      const { mesh, ids, lodIds } = batches[b];
      mesh.setGeometryIdAt(instance[b][i], (on ? lodIds : ids)[kindOf[i]]);
    }
  };
  let poseFrame = 0;
  /**
   * @param {number} alpha interpolatie tussen de vorige en huidige simulatiestap
   * @param {number} nowSeconds
   * @param {THREE.Vector3|null} cam camerapositie (fps-optimalisaties: verre hoogtes minder vaak)
   * @param {THREE.Camera|null} camera voor de culling (null = alles tekenen)
   */
  function update(alpha, nowSeconds = 0, cam = null, camera = null) {
    const show = traffic.placed !== false; // vóór de eerste stap staat alles nog op de oorsprong
    if (show) { // één hoogtebepaling per agent per frame (alle meshes van die agent delen hem)
      poseFrame++;
      const agents = traffic.agents;
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
        // fps: stilstaand → zelfde uitkomst, overslaan; > 200 m van de camera: elke 4e frame (hoogte verloopt traag)
        if (a.gx === x && a.gz === z && a.gh === a.heading) continue;
        if (cam && a.gx !== undefined && (poseFrame + i) % 4 !== 0 && (x - cam.x) ** 2 + (z - cam.z) ** 2 > 40000 && (x - a.gx) ** 2 + (z - a.gz) ** 2 < 25) continue;
        const [hl, hw] = wheelsOf(a);
        const f = footprintPose(x, z, a.heading, hl, hw);
        a.gy = f.y; a.gp = f.pitch; a.gr = f.roll; a.gx = x; a.gz = z; a.gh = a.heading;
      }
    }
    // culling: aanroepen NA de camera-update (main.js), dus met de camerastand van dit frame; marge in lib/trafficCull.js
    const culling = cullOn && show && !!camera;
    if (culling) {
      camera.updateMatrixWorld();
      projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projView, camera.coordinateSystem, camera.reversedDepth);
      const p = camera.matrixWorld.elements;
      measureAgents(traffic.agents, alpha, frustum.planes, p[12], p[13], p[14]);
    }
    for (const o of orders) o.n = show ? compactOrder(o.list, o.idx, culling, o.r, o.far) : 0;
    for (let j = 0; j < buses.length; j++) { // deuren: voor- en middendeur gaan samen open (dicht na afloop)
      const a = buses[j];
      a.doorT = a.removed ? 0 : doorOpen(a.dwell, a.dwellTotal);
    }
    for (let k = 0; k < busO.n; k++) { // per-instance attributen in de compacte volgorde van de bus-meshes
      const a = buses[busO.idx[k]];
      doorAttr.setXY(k, a.doorT, a.doorT);
      cellAttr.setX(k, a.route);
    }
    doorAttr.needsUpdate = true;
    cellAttr.needsUpdate = true;
    passengers.update(show ? cam : null);
    for (const { m, list, local, ord } of sets) {
      m.count = ord.n;
      m.visible = ord.n > 0;
      for (let k = 0; k < ord.n; k++) {
        const i = ord.idx[k];
        pose(list[i], alpha);
        if (local) mat.multiply(local[i]);
        m.setMatrixAt(k, mat);
      }
      if (ord.n) m.instanceMatrix.needsUpdate = true;
    }
    { // framekleur van de fietsen in de compacte volgorde
      const fm = bikeSets[0].m;
      for (let k = 0; k < bikeO.n; k++) fm.setColorAt(k, bikeColors[bikeO.idx[k]]);
      if (bikeO.n && fm.instanceColor) fm.instanceColor.needsUpdate = true;
    }
    { // buswielen: rolhoek uit de snelheid (alleen bij beweging), linkerwielen gespiegeld
      const dt = lastT === null ? 0 : Math.min(0.1, Math.max(0, nowSeconds - lastT)); lastT = nowSeconds;
      const wm = busWheels.m;
      wm.count = wheelO.n * 4;
      wm.visible = wheelO.n > 0;
      busM.lights.userData.night.value = head;
      for (let j = 0; j < buses.length; j++) {
        const a = buses[j];
        a.spin = ((a.spin ?? 0) + (a.speed ?? 0) * dt / BUS.wheelR) % (Math.PI * 2);
        { // stuurhoek uit de koersverandering van de laatste simulatiestap, vloeiend bijgetrokken
          const t = steerAngle(wrapAngle(a.heading - a.prevHeading), Math.hypot(a.x - a.prevX, a.z - a.prevZ));
          a.steer = (a.steer ?? 0) + ((t ?? a.steerTarget ?? 0) - (a.steer ?? 0)) * Math.min(1, dt * 8);
          if (t !== null) a.steerTarget = t;
        }
      }
      for (let w = 0; w < wheelO.n; w++) {
        const a = buses[wheelO.idx[w]];
        pose(a, alpha);
        for (let k = 0; k < 4; k++) {
          const { sx, az } = wheelPos[k];
          wheelM.makeTranslation(sx * BUS.wheelX, BUS.wheelY, az);
          if (az === BUS.axles[0]) wheelM.multiply(wheelSpin.makeRotationY(-a.steer)); // voorwielen sturen mee
          if (sx < 0) wheelM.multiply(wheelSpin.makeRotationY(Math.PI)).multiply(wheelSpin.makeRotationX(a.spin));
          else wheelM.multiply(wheelSpin.makeRotationX(-a.spin));
          wm.setMatrixAt(w * 4 + k, tmp.multiplyMatrices(mat, wheelM));
        }
      }
      if (wheelO.n) wm.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < cars.length; i++) { // verre carrosserie (lib/carLod.js) voor rijdende auto's buiten 75 m
      const a = cars[i];
      const want = culling && !a.removed && wantLod(a.camD, carLod[i] === 1);
      if (want !== (carLod[i] === 1)) setCarLod(i, want);
    }
    for (let b = 0; b < batches.length; b++) {
      const { mesh } = batches[b];
      mesh.visible = show && cars.length > 0;
      for (let i = 0; i < cars.length; i++) {
        const a = cars[i], id = instance[b][i];
        mesh.setVisibleAt(id, !a.removed);
        if (!a.removed) mesh.setMatrixAt(id, pose(a, alpha));
      }
    }
    const blink = Math.floor(nowSeconds * 2.2) % 2 === 0;
    const sm = signals.m, lamp = headlampColor(head, headCol);
    const sigFar = lamp ? CULL_FAR.signalNight : CULL_FAR.signal;
    let s = 0; // compacte slots: 6 per zichtbare auto, bussen alleen 's avonds (koplampen)
    for (let i = 0; show && i < cars.length; i++) {
      const a = cars[i], loc = signalLocal[kindOf[i]], o = s * PER_CAR;
      if (a.removed || (culling && !inView(a, CULL_RADIUS.car, sigFar))) continue;
      s++;
      pose(a, alpha);
      for (let k = 0; k < 4; k++) {
        sm.setMatrixAt(o + k, tmp.multiplyMatrices(mat, loc[k]));
        const lit = k < 2 ? a.braking : blink && a.indicator === (k === 2 ? -1 : 1);
        // 's avonds branden de achterlichten zachtjes mee (dimrood), remmen blijft feller
        sm.setColorAt(o + k, signalColor(k, lit, !!lamp));
      }
      for (let k = 4; k < PER_CAR; k++) {
        sm.setMatrixAt(o + k, lamp ? tmp.multiplyMatrices(mat, loc[k]) : hidden);
        if (lamp) sm.setColorAt(o + k, lamp);
      }
    }
    for (let j = 0; show && lamp && j < buses.length; j++) {
      const a = buses[j], o = s * PER_CAR;
      if (a.removed || (culling && !inView(a, CULL_RADIUS.bus, sigFar))) continue;
      s++;
      for (let k = 0; k < 4; k++) sm.setMatrixAt(o + k, hidden);
      pose(a, alpha);
      for (let k = 0; k < 2; k++) { sm.setMatrixAt(o + 4 + k, tmp.multiplyMatrices(mat, busLamp[k])); sm.setColorAt(o + 4 + k, lamp); }
    }
    sm.count = s * PER_CAR;
    sm.visible = s > 0;
    if (s) {
      sm.instanceMatrix.needsUpdate = true;
      if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
    }
    // lichtvlekken: alleen 's avonds/'s nachts
    const bm = beams.m, on = show && !!lamp && beamAgents.length > 0;
    let nb = 0;
    if (on) {
      for (let i = 0; i < beamAgents.length; i++) {
        const a = beamAgents[i];
        if (a.removed || (culling && !inView(a, CULL_RADIUS.beam, CULL_FAR.beam))) continue;
        // wegdek volgen: elke 3e frame per auto (de hoogtes veranderen traag) en meteen als de vlek weer in beeld komt;
        // vlek begint 0,05 m voor de bumper
        if ((drapeFrame + i) % 3 === 0 || drapeSeen[i] < drapeFrame - 1) {
          const front = (a.kind === 'bus' ? BUS.hl : anchorsOf(trafficCarKind(a.id, a.taxi)).front) + 0.05;
          const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
          beamDrape(surfaceY, x, z, a.heading, a.gy ?? 0, a.gp ?? 0, front, BEAM_LENGTH, drapeTmp);
          drapeStore.set(drapeTmp, i * 4);
        }
        drapeSeen[i] = drapeFrame;
        for (let c = 0; c < 4; c++) drapeAttr.array[nb * 4 + c] = drapeStore[i * 4 + c];
        bm.setMatrixAt(nb++, pose(a, alpha).multiply(beamLocal[i]));
      }
      drapeFrame++;
      if (nb) {
        drapeAttr.needsUpdate = true;
        bm.instanceMatrix.needsUpdate = true;
      }
    }
    bm.count = nb;
    bm.visible = nb > 0;
  }
  const headCol = new THREE.Color();
  update(1);
  return {
    group,
    update,
    /** Koplampstand 0..1 (daycycle registerHeadlights): koplampen en lichtvlekken aan vanaf ~0,05. */
    setLights(level) {
      head = Math.min(1, Math.max(0, Number(level) || 0));
      beamMat.color.setRGB(1.0, 0.86, 0.62).multiplyScalar(0.24 * head);
    },
  };
}
