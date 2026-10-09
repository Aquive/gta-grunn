import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { centroid, bboxOf } from './lib/polygon.js';
import { extrudeRing, orientedBox } from './geometry.js';
import { project } from './lib/coords.js';
import { skinMaterial } from './materials.js';

const FALLBACK = {
  martinitoren: [53.2194, 6.5683], martinikerk: [53.2196, 6.5690], forum: [53.2176, 6.5688],
  academiegebouw: [53.2193, 6.5629], aakerk: [53.2172, 6.5620], stadhuis: [53.2188, 6.5660],
};

const mat = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  sandBand: mat('#6b5a44'), roofGreen: mat('#3f7d5a'), slate: mat('#4a4f5a'),
  darkRoof: mat('#3a3f47'), darkSpire: mat('#2f3338'), plate: mat('#cfcfca'), white: mat('#f1ede4'),
};

/** uv van niet-extrude-geometrie naar meters, zodat skinTexture (repeat per meter) klopt. */
function scaleUv(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
/** BoxGeometry met uv in meters per zijvlak (volgorde: +x, -x, +y, -y, +z, -z). */
function metricBox(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
    }
  }
  return geo;
}

function extrude(ring, height, material) {
  const m = new THREE.Mesh(extrudeRing(ring, height), material);
  m.castShadow = true;
  return m;
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(metricBox(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}
function spire(radius, h, material, x, y, z, segments = 4) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, h, segments), material);
  m.position.set(x, y + h / 2, z);
  if (segments === 4) m.rotation.y = Math.PI / 4;
  return m;
}
function octagon(radius, h, material, x, y, z) {
  const geo = new THREE.CylinderGeometry(radius, radius, h, 8);
  scaleUv(geo, 8 * 2 * radius * Math.sin(Math.PI / 8), h);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}

/** Martinitoren: vier geledingen 20→16→12→8 m (laatste achthoekig), groene spits tot 97 m, kroonlijsten. */
function martinitoren(x, z) {
  const g = new THREE.Group();
  const skin = skinMaterial('martinitoren');
  const tiers = [[20, 0, 40], [16, 40, 62], [12, 62, 80]];
  for (const [w, y0, y1] of tiers) {
    g.add(box(w, y1 - y0, w, skin, x, y0, z));
    g.add(box(w + 0.4, 0.6, w + 0.4, M.sandBand, x, y1 - 0.6, z));
  }
  g.add(octagon(4, 8, skin, x, 80, z));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.6, 8), M.sandBand);
  band.position.set(x, 87.7, z);
  g.add(band);
  g.add(spire(4.5, 9, M.roofGreen, x, 88, z, 8));
  return g;
}
/** Extrudeert alle footprints; extras komen op (x, z) van de grootste footprint. */
function withFootprint(rings, x, z, height, material, extra = () => []) {
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, height, material));
  for (const m of extra(x, z, rings)) g.add(m);
  return g;
}
function largestBox(rings) {
  const r = rings.reduce((a, c) => (bboxArea(c) > bboxArea(a) ? c : a));
  const b = bboxOf(r);
  return { w: b.maxX - b.minX, d: b.maxZ - b.minZ };
}

/** Zadeldakprisma in lokale ruimte: nok langs x, `len` lang, `span` breed, basis op y0, nokhoogte `rise`. */
function gablePrism(len, span, rise, material, x, y0, z, rotY = 0) {
  const tri = new THREE.Shape();
  tri.moveTo(-span / 2, 0); tri.lineTo(span / 2, 0); tri.lineTo(0, rise);
  const geo = new THREE.ExtrudeGeometry(tri, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2); // nok langs x
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y0, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  return m;
}

/** Der Aa-kerk: alles langs de lengteas van de footprint, toren op het westelijke uiteinde (kleinste x). */
function aakerk(rings, x, z) {
  const main = rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));
  const ob = orientedBox(main);
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 22, skinMaterial('aakerk')));
  if (!ob) return g;
  const { theta, cx, cz, length: L, width: B } = ob;
  const local = new THREE.Group(); // lokale x = lengteas
  local.position.set(cx, 0, cz);
  local.rotation.y = -theta;
  const s = Math.cos(theta) >= 0 ? -1 : 1; // teken van het westelijke uiteinde op de lokale x-as
  const towerX = s * (L / 2 - 6);
  local.add(gablePrism(L, B, B / 2, M.darkRoof, 0, 22, 0));
  local.add(gablePrism(B * 1.1, B * 0.7, B * 0.35, M.darkRoof, -s * (0.6 * L - L / 2), 22, 0, Math.PI / 2));
  local.add(box(12, 54, 12, skinMaterial('aakerk'), towerX, 0, 0));
  const onion = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 8), M.darkSpire);
  onion.scale.set(1, 0.8, 1);
  onion.position.set(towerX, 57, 0);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5, 8), M.darkSpire);
  lantern.position.set(towerX, 63, 0);
  local.add(onion, lantern, spire(2.2, 10, M.darkSpire, towerX, 65.5, 0, 8));
  g.add(local);
  return g;
}

const BUILDERS = {
  martinitoren: (rings, x, z) => martinitoren(x, z),
  martinikerk: (rings, x, z) => withFootprint(rings, x, z, 25, skinMaterial('martinikerk'), (cx, cz) => [box(14, 6, 60, M.slate, cx, 25, cz)]),
  forum: (rings, x, z) => withFootprint(rings, x, z, 45, skinMaterial('forum'), (cx, cz) => {
    // twee gekantelde platen: de kenmerkende schuine vlakken
    const a = box(26, 14, 26, M.plate, cx - 7, 45, cz - 5);
    a.rotation.z = 0.14; a.rotation.x = -0.1;
    const b = box(26, 14, 26, M.plate, cx + 7, 50, cz + 5);
    b.rotation.z = -0.14; b.rotation.x = -0.1;
    return [a, b];
  }),
  academiegebouw: (rings, x, z) => withFootprint(rings, x, z, 20, skinMaterial('academiegebouw'), (cx, cz) => [
    box(6, 12, 6, skinMaterial('academiegebouw'), cx - 10, 20, cz), box(6, 12, 6, skinMaterial('academiegebouw'), cx + 10, 20, cz),
    spire(4, 6, M.roofGreen, cx - 10, 32, cz), spire(4, 6, M.roofGreen, cx + 10, 32, cz),
  ]),
  aakerk: (rings, x, z) => aakerk(rings, x, z),
  stadhuis: (rings, x, z) => withFootprint(rings, x, z, 18, skinMaterial('stadhuis'), (cx, cz) => {
    const pillars = [];
    for (let i = -3; i <= 3; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 10, 10), M.white);
      p.position.set(cx + i * 3, 5, cz - 14);
      pillars.push(p);
    }
    return pillars;
  }),
};

const EDGE_COLORS = { forum: '#55555a' };
const edgeMats = new Map();
function edgeMaterial(color) {
  if (!edgeMats.has(color)) edgeMats.set(color, new THREE.LineBasicMaterial({ color }));
  return edgeMats.get(color);
}
/** Eén LineSegments per landmark: randen van alle meshes samengevoegd in wereldruimte. */
function addEdges(group, color) {
  group.updateMatrixWorld(true);
  const geos = [];
  group.traverse((o) => {
    if (!o.isMesh) return;
    const e = new THREE.EdgesGeometry(o.geometry, 40);
    e.applyMatrix4(o.matrixWorld);
    geos.push(e);
  });
  if (geos.length) group.add(new THREE.LineSegments(mergeGeometries(geos, false), edgeMaterial(color)));
}

function bboxArea(ring) {
  const b = bboxOf(ring);
  return (b.maxX - b.minX) * (b.maxZ - b.minZ);
}

/** Centroid (x, z) van de grootste footprint per landmark-id; fallback-coördinaat als de footprint ontbreekt. */
export function landmarkCentre(city, id) {
  let best = null;
  for (const b of city.buildings) {
    if (b.landmark === id && (!best || bboxArea(b.footprint) > bboxArea(best))) best = b.footprint;
  }
  if (best) { const [x, z] = centroid(best); return { x, z }; }
  return FALLBACK[id] ? project(...FALLBACK[id]) : null;
}

export function buildLandmarks(city) {
  const group = new THREE.Group();
  const byId = new Map();
  for (const b of city.buildings) {
    if (!b.landmark) continue;
    if (!byId.has(b.landmark)) byId.set(b.landmark, []);
    byId.get(b.landmark).push(b.footprint);
  }
  for (const id of Object.keys(BUILDERS)) {
    let rings = byId.get(id);
    let x, z;
    if (rings) {
      const largest = rings.reduce((a, r) => (bboxArea(r) > bboxArea(a) ? r : a));
      [x, z] = centroid(largest);
    } else {
      console.warn(`landmark ${id} niet in city.json; fallback-positie gebruikt`);
      ({ x, z } = project(...FALLBACK[id]));
      const s = 10;
      rings = [[[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s], [x - s, z - s]]];
    }
    const lm = BUILDERS[id](rings, x, z);
    addEdges(lm, EDGE_COLORS[id] ?? '#3a2a20');
    group.add(lm);
  }
  return group;
}
