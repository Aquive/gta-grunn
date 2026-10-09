import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wrapAngle } from './lib/pose.js';
import { footprintY } from './lib/surface.js';
import { createBusGeometries, createBusMaterials } from './bus-mesh.js';
import { plateGeometry, taxiGeometry, createPlateTexture } from './taxi-mesh.js';
import { taxiColor } from './lib/taxi.js';
import { PASSENGER_CAR_KINDS } from './car-mesh.js';

// Verkeer als InstancedMeshes: auto per carrosserie (4 soorten × lak/details/wielen = 12), bus (5 materialen, zie
// bus-mesh.js), fiets (frame, wielen, fietser = 3), gele kentekens voor alle niet-taxi's (1, z per soort via de
// instance-schaal) en taxi-opbouw (blauw kenteken + TAXI-daklicht, 1) = 22 draw calls.
// Taxi = agent.taxi uit de simulatie (OSM-toegang, ~12 %): altijd de 'taxi'-carrosserie, donker gespoten.
// Wielen draaien niet; geen schaduw (budget).

// NL-kleurverdeling: grijs 30 %, zwart 25 %, wit 20 %, blauw 10 %, rood 8 %, overig 7 %
const CAR_COLORS = [[0.30, '#8a8d91'], [0.25, '#1c1d20'], [0.20, '#e9e9e6'], [0.10, '#2a4d8f'], [0.08, '#b3261e'], [0.07, '#4f6b3a']];
const JACKETS = ['#c0392b', '#2c3e50', '#f1c40f', '#27ae60', '#8e44ad', '#ecf0f1'];

const frac = (n) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
export function carColor(id) {
  let r = frac(id), acc = 0;
  for (const [p, c] of CAR_COLORS) { acc += p; if (r < acc) return c; }
  return CAR_COLORS.at(-1)[1];
}

/**
 * Vaste maar gevarieerde carrosserie per verkeersagent. Taxi's zijn de agents met `taxi` (zie lib/taxi.js); alle andere
 * auto's (ook geparkeerde) verdelen zich over de niet-taxi-carrosserieën, dus geen taxi-model zonder taxi-rol.
 */
export function trafficCarKind(id, taxi = false) {
  if (taxi) return 'taxi';
  const r = frac(id * 1.731);
  if (r < 0.5) return 'hatchback';
  if (r < 0.83) return 'sedan';
  return 'sport';
}

/** Voor- en achterkant (bumper) en daktop van een carrosserie, uit de samengevoegde geometrie. */
function extentOf(cg) {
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

// halve wielbasis en halve spoorbreedte per soort (m): de banden bepalen de hoogte op het oppervlak
const WHEELS = { car: [1.3, 0.8], bus: [3.5, 1.1], bike: [0.8, 0.05] };

export function createTrafficMeshes(traffic, carMeshFactory) {
  const group = new THREE.Group();
  const cars = traffic.agents.filter((a) => a.kind === 'car');
  const plain = cars.filter((a) => !a.taxi), taxis = cars.filter((a) => a.taxi);
  const buses = traffic.agents.filter((a) => a.kind === 'bus');
  const bikes = traffic.agents.filter((a) => a.kind === 'bike');
  const vc = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });

  const make = (geo, mat, list) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    m.count = list.length;
    m.visible = list.length > 0;
    m.frustumCulled = false; // posities veranderen elke frame
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return { m, list };
  };
  const bg = bikeGeometries();
  const busG = createBusGeometries(), busM = createBusMaterials();

  const carSets = PASSENGER_CAR_KINDS.map((kind) => {
    const list = cars.filter((a) => trafficCarKind(a.id, a.taxi) === kind);
    const cg = carGeometries(carMeshFactory, kind);
    return {
      kind, list, ext: extentOf(cg),
      body: make(cg.body, vc({ metalness: 0.3, roughness: 0.45 }), list),
      detail: make(cg.detail, vc({ metalness: 0.4, roughness: 0.35 }), list),
      wheels: make(cg.wheels, vc({ roughness: 0.9 }), list),
    };
  });
  const busSets = ['body', 'glass', 'livery', 'display', 'lights'].map((k) => make(busG[k], busM[k], buses));
  const bikeSets = [make(bg.frame, vc(), bikes), make(bg.wheels, vc({ roughness: 0.9 }), bikes), make(bg.rider, vc({ roughness: 0.8 }), bikes)];
  // Knipperlichten en remlichten als kleine instanced overlays; toestand komt uit de pure verkeerssimulatie.
  const signalMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const indicatorSets = carSets.flatMap((set) => [-1, 1].map((side) => {
    const g = new THREE.BoxGeometry(0.18, 0.11, 0.055);
    g.translate(side * (set.ext.width / 2 - 0.24), 0.68, set.ext.rear + 0.065);
    return { ...make(g, signalMat, set.list), side };
  }));
  const brakeSets = carSets.map((set) => {
    const lamp = (side) => new THREE.BoxGeometry(0.24, 0.1, 0.055).translate(side * (set.ext.width / 2 - 0.34), 0.52, set.ext.rear + 0.067);
    return make(mergeGeometries([lamp(-1), lamp(1)]), signalMat, set.list);
  });
  // Kentekens en taxi-opbouw: één atlas-textuur, licht zelflichtend zodat letters en daklicht leesbaar blijven.
  // Gele platen: één mesh voor alle carrosserieën; de plaat ligt op z = ±1 en de instance-matrix schaalt z naar de bumper.
  const plateTex = createPlateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, emissiveMap: plateTex, emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.5 });
  const plateZ = new Map(carSets.map((s) => [s.kind, s.ext.rear + 0.005]));
  const plateSet = make(plateGeometry(1), plateMat, plain);
  plateSet.scaleZ = plain.map((a) => plateZ.get(trafficCarKind(a.id)));
  const taxiExt = carSets.find((s) => s.kind === 'taxi').ext;
  const taxiSet = make(taxiGeometry({ plateZ: taxiExt.rear + 0.005, signTop: taxiExt.top }), plateMat, taxis);
  const sets = [...carSets.flatMap((s) => [s.body, s.detail, s.wheels]), ...busSets, ...bikeSets, plateSet, taxiSet, ...indicatorSets, ...brakeSets];
  const color = new THREE.Color();
  for (const set of carSets) {
    set.list.forEach((a, i) => set.body.m.setColorAt(i, color.set(a.taxi ? taxiColor(a.id) : carColor(a.id))));
    if (set.body.m.instanceColor) set.body.m.instanceColor.needsUpdate = true;
  }
  bikes.forEach((a, i) => bikeSets[0].m.setColorAt(i, color.set(JACKETS[a.id % JACKETS.length])));
  if (bikeSets[0].m.instanceColor) bikeSets[0].m.instanceColor.needsUpdate = true;

  const mat = new THREE.Matrix4(), scl = new THREE.Matrix4();
  function update(alpha, nowSeconds = 0) {
    const show = traffic.placed !== false; // vóór de eerste stap staat alles nog op de oorsprong
    if (show) { // één hoogtebepaling per agent per frame (alle meshes van die agent delen hem)
      for (const a of traffic.agents) {
        const [hl, hw] = WHEELS[a.kind] ?? WHEELS.car;
        a.gy = footprintY(a.prevX + (a.x - a.prevX) * alpha, a.prevZ + (a.z - a.prevZ) * alpha, a.heading, hl, hw);
      }
    }
    for (const { m, list, scaleZ } of sets) {
      m.count = show ? list.length : 0;
      m.visible = show && list.length > 0;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        const x = a.prevX + (a.x - a.prevX) * alpha, z = a.prevZ + (a.z - a.prevZ) * alpha;
        const h = a.prevHeading + wrapAngle(a.heading - a.prevHeading) * alpha;
        mat.makeRotationY(-h);
        mat.setPosition(x, a.gy ?? 0, z);
        if (scaleZ) mat.multiply(scl.makeScale(1, 1, scaleZ[i]));
        m.setMatrixAt(i, mat);
      }
      m.instanceMatrix.needsUpdate = true;
    }
    const blink = Math.floor(nowSeconds * 2.2) % 2 === 0;
    for (const set of indicatorSets) {
      set.list.forEach((a, i) => set.m.setColorAt(i, color.set(blink && a.indicator === set.side ? '#ff9f1a' : '#241b0b')));
      if (set.m.instanceColor) set.m.instanceColor.needsUpdate = true;
    }
    for (const set of brakeSets) {
      set.list.forEach((a, i) => set.m.setColorAt(i, color.set(a.braking ? '#ff2418' : '#4a0806')));
      if (set.m.instanceColor) set.m.instanceColor.needsUpdate = true;
    }
  }
  update(1);
  return { group, update };
}
