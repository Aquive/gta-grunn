import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wrapAngle } from './lib/pose.js';
import { createBusGeometries, createBusMaterials } from './bus-mesh.js';
import { plateGeometry, taxiGeometry, createPlateTexture } from './taxi-mesh.js';
import { taxiColor } from './lib/taxi.js';
import { PASSENGER_CAR_KINDS, carProfile } from './car-mesh.js';
import { carModelFor, carPaint } from './lib/carModels.js';

// Verkeer: auto's als BatchedMeshes (alle carrosserieën in één geometrie-set per materiaal: lak, details, wielen = 3 draw
// calls), bus (5 materialen, zie bus-mesh.js), fiets (frame, wielen, fietser = 3), gele kentekens voor alle niet-taxi's
// (1; z per soort via de instance-schaal), taxi-opbouw (blauw kenteken + TAXI-daklicht, 1) en rem-/knipperlichten (1)
// = 14 draw calls. Taxi = agent.taxi uit de simulatie (OSM-toegang, ~12 %): altijd de 'taxi'-carrosserie, donker gespoten.
// Wielen draaien niet; geen schaduw (budget). Carrosserie, kleur en rijstijl: lib/carModels.js (NL-wagenpark).

const JACKETS = ['#c0392b', '#2c3e50', '#f1c40f', '#27ae60', '#8e44ad', '#ecf0f1'];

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

function bikeGeometries() {
  const box = (w, h, d, x, y, z, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateX(rx);
    g.translate(x, y, z);
    return painted(g, '#2b2b2e');
  };
  const frame = mergeGeometries([
    box(0.05, 0.05, 0.95, 0, 0.75, 0),            // bovenbuis
    box(0.05, 0.5, 0.05, 0, 0.55, 0.25, -0.2),    // zadelbuis
    box(0.05, 0.55, 0.05, 0, 0.55, -0.45, 0.3),   // voorvork
    box(0.55, 0.04, 0.04, 0, 1.0, -0.5),          // stuur
    box(0.18, 0.06, 0.25, 0, 0.88, 0.3),          // zadel
  ]);
  const wheel = (z) => { const g = new THREE.TorusGeometry(0.33, 0.035, 4, 14); g.rotateY(Math.PI / 2); g.translate(0, 0.35, z); return painted(g, '#111111'); };
  const wheels = mergeGeometries([wheel(-0.55), wheel(0.55)]);
  const rider = new THREE.CapsuleGeometry(0.2, 0.8, 3, 8);
  rider.translate(0, 1.45, 0.15);
  return { frame, wheels, rider: painted(rider, '#ffffff') };
}

/** Vertex-kleur-geometrieën van alle personenauto-carrosserieën in één BatchedMesh per onderdeel (lak/details/wielen). */
export function createCarBatches(carMeshFactory, kinds, capacity, materials, extraDetail = null) {
  const geos = Object.fromEntries(kinds.map((k) => {
    const cg = carGeometries(carMeshFactory, k);
    if (extraDetail) cg.detail = extraDetail(k, cg) ?? cg.detail;
    return [k, cg];
  }));
  return ['body', 'detail', 'wheels'].map((part, i) => {
    const verts = kinds.reduce((n, k) => n + geos[k][part].attributes.position.count, 0);
    const bm = new THREE.BatchedMesh(Math.max(1, capacity), verts, verts, materials[i]);
    bm.sortObjects = false;
    const ids = Object.fromEntries(kinds.map((k) => [k, bm.addGeometry(geos[k][part])]));
    return { mesh: bm, ids, geos };
  });
}

/** Lokale positie van kenteken en achterlichten per carrosserie (zie car-mesh.js). */
export function anchorsOf(kind) {
  const p = carProfile(kind);
  return { rear: p.L / 2, width: p.W, tailY: p.belt - 0.17, plateDy: Math.max(0, p.clear + 0.18 - 0.35) };
}

export function createTrafficMeshes(traffic, carMeshFactory) {
  const group = new THREE.Group();
  const cars = traffic.agents.filter((a) => a.kind === 'car');
  const plain = cars.filter((a) => !a.taxi), taxis = cars.filter((a) => a.taxi);
  const buses = traffic.agents.filter((a) => a.kind === 'bus');
  const bikes = traffic.agents.filter((a) => a.kind === 'bike');
  const vc = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });

  const make = (geo, mat, list, perAgent = 1) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length * perAgent));
    m.count = list.length * perAgent;
    m.visible = list.length > 0;
    m.frustumCulled = false; // posities veranderen elke frame
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return { m, list };
  };
  const bg = bikeGeometries();
  const busG = createBusGeometries(), busM = createBusMaterials();

  // Auto's: alle carrosserieën in één BatchedMesh per onderdeel.
  const kindOf = cars.map((a) => trafficCarKind(a.id, a.taxi));
  const batches = createCarBatches(carMeshFactory, PASSENGER_CAR_KINDS, cars.length,
    [vc({ metalness: 0.35, roughness: 0.4 }), vc({ metalness: 0.4, roughness: 0.35 }), vc({ roughness: 0.9 })]);
  const instance = batches.map(({ mesh, ids }) => cars.map((a, i) => mesh.addInstance(ids[kindOf[i]])));
  const color = new THREE.Color();
  cars.forEach((a, i) => batches[0].mesh.setColorAt(instance[0][i], color.set(agentLook(a).color)));
  for (const { mesh } of batches) group.add(mesh);
  const anchors = Object.fromEntries(PASSENGER_CAR_KINDS.map((k) => [k, anchorsOf(k)]));

  const busSets = ['body', 'glass', 'livery', 'display', 'lights'].map((k) => make(busG[k], busM[k], buses));
  const bikeSets = [make(bg.frame, vc(), bikes), make(bg.wheels, vc({ roughness: 0.9 }), bikes), make(bg.rider, vc({ roughness: 0.8 }), bikes)];
  // Rem- en knipperlichten: één instanced overlay (4 per auto: rem L/R, knipper L/R) op de achterlichten.
  const signalMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const signals = make(new THREE.BoxGeometry(1, 1, 1), signalMat, cars, 4);
  // Kentekens en taxi-opbouw: één atlas-textuur, licht zelflichtend zodat letters en daklicht leesbaar blijven.
  // Gele platen: één mesh voor alle carrosserieën; de plaat ligt op z = ±1 en de instance-matrix schaalt z naar de bumper.
  const plateTex = createPlateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, emissiveMap: plateTex, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 });
  const plateSet = make(plateGeometry(1), plateMat, plain);
  plateSet.local = plain.map((a) => { const an = anchors[trafficCarKind(a.id)]; return new THREE.Matrix4().makeTranslation(0, an.plateDy, 0).multiply(new THREE.Matrix4().makeScale(1, 1, an.rear + 0.012)); });
  const taxiCg = batches[0].geos.taxi;
  const taxiExt = extentOf({ body: taxiCg.body, detail: taxiCg.detail });
  const taxiSet = make(taxiGeometry({ plateZ: anchors.taxi.rear + 0.012, signTop: taxiExt.top }), plateMat, taxis);
  const sets = [...busSets, ...bikeSets, plateSet, taxiSet];
  bikes.forEach((a, i) => bikeSets[0].m.setColorAt(i, color.set(JACKETS[a.id % JACKETS.length])));
  if (bikeSets[0].m.instanceColor) bikeSets[0].m.instanceColor.needsUpdate = true;

  // Lokale matrices van de 4 lichtjes per carrosserie.
  const signalLocal = Object.fromEntries(PASSENGER_CAR_KINDS.map((k) => {
    const an = anchors[k];
    const at = (x, w, h) => new THREE.Matrix4().makeTranslation(x, an.tailY, an.rear + 0.02).multiply(new THREE.Matrix4().makeScale(w, h, 0.03));
    return [k, [at(-(an.width / 2 - 0.3), 0.2, 0.1), at(an.width / 2 - 0.3, 0.2, 0.1), at(-(an.width / 2 - 0.13), 0.1, 0.1), at(an.width / 2 - 0.13, 0.1, 0.1)]];
  }));

  const mat = new THREE.Matrix4(), tmp = new THREE.Matrix4(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const pose = (a, alpha) => {
    const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
    const h = a.prevHeading + wrapAngle(a.heading - a.prevHeading) * alpha;
    mat.makeRotationY(-h);
    mat.setPosition(x, 0, z);
    return mat;
  };
  function update(alpha, nowSeconds = 0) {
    const show = traffic.placed !== false; // vóór de eerste stap staat alles nog op de oorsprong
    for (const { m, list, local } of sets) {
      m.count = show ? list.length : 0;
      m.visible = show && list.length > 0;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.removed) { m.setMatrixAt(i, hidden); continue; }
        pose(a, alpha);
        if (local) mat.multiply(local[i]);
        m.setMatrixAt(i, mat);
      }
      m.instanceMatrix.needsUpdate = true;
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
    const sm = signals.m;
    sm.count = show ? cars.length * 4 : 0;
    sm.visible = show && cars.length > 0;
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i], loc = signalLocal[kindOf[i]];
      if (a.removed) { for (let k = 0; k < 4; k++) sm.setMatrixAt(i * 4 + k, hidden); continue; }
      pose(a, alpha);
      for (let k = 0; k < 4; k++) {
        sm.setMatrixAt(i * 4 + k, tmp.multiplyMatrices(mat, loc[k]));
        const lit = k < 2 ? a.braking : blink && a.indicator === (k === 2 ? -1 : 1);
        sm.setColorAt(i * 4 + k, color.set(k < 2 ? (lit ? '#ff2418' : '#4a0806') : (lit ? '#ff9f1a' : '#241b0b')));
      }
    }
    sm.instanceMatrix.needsUpdate = true;
    if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
  }
  update(1);
  return { group, update };
}
