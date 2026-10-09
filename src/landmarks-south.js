import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { extrudeRing, orientedBox } from './geometry.js';
import { skinMaterial } from './materials.js';
import { bboxOf } from './lib/polygon.js';
import { facingEdges } from './lib/rails.js';
import { ROAD } from './layers.js';
import { project } from './lib/coords.js';

/**
 * Landmarks ten zuiden van de Diepenring (taak 35): Hoofdstation, Groninger Museum, De Oosterpoort.
 * Wordt in landmarks.js in BUILDERS/FALLBACK opgenomen; zelfde signatuur (rings, x, z, city) → Group.
 * Draw calls: de builder van 'station' bouwt alle drie en voegt ze samen tot 3 meshes (skin, effen kleuren via
 * vertex colors, metaal/glas via vertex colors); 'museum' en 'oosterpoort' geven een lege groep.
 */
export const SOUTH_FALLBACK = {
  station: [53.2105, 6.5640], museum: [53.2125, 6.5660], oosterpoort: [53.2140, 6.5762],
};

const lambert = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  sand: lambert('#d9cfb8'), slate: lambert('#4a4f5a'), door: lambert('#26303b'),
  plinth: lambert('#b9b4aa'), concrete: lambert('#a9a49a'),
  gold: new THREE.MeshStandardMaterial({ color: '#d8a21a', metalness: 0.5, roughness: 0.35 }),
  ochre: lambert('#e2b84b'), sky: lambert('#8fb7d9'), red: lambert('#c23b3b'), blue: lambert('#2f5fa8'),
  brown: lambert('#4a3a2e'), brownRoof: lambert('#3a2e25'),
  glass: new THREE.MeshStandardMaterial({ color: '#1b2a3a', metalness: 0.6, roughness: 0.2 }),
  mullion: lambert('#9aa0a6'),
};

const area = (ring) => { const b = bboxOf(ring); return (b.maxX - b.minX) * (b.maxZ - b.minZ); };
const largest = (rings) => rings.reduce((a, r) => (area(r) > area(a) ? r : a));

/** BoxGeometry met uv in meters per zijvlak, zodat skin-texturen (repeat per meter) kloppen. */
function metricBox(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, uv.getX(f * 4 + k) * dims[f][0], uv.getY(f * 4 + k) * dims[f][1]);
  return geo;
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(metricBox(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}
function extrude(ring, height, side, cap) {
  const m = new THREE.Mesh(extrudeRing(ring, height), [cap, side]);
  m.castShadow = true;
  return m;
}
/** Zadeldakprisma: nok langs lokale x, `len` lang, `span` breed, nokhoogte `rise` boven y0. */
function gable(len, span, rise, material, x, y0, z, rotY = 0) {
  const tri = new THREE.Shape();
  tri.moveTo(-span / 2, 0); tri.lineTo(span / 2, 0); tri.lineTo(0, rise);
  const geo = new THREE.ExtrudeGeometry(tri, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len / 2);
  geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y0, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  return m;
}
function cylinder(r, h, material, x, y, z, segments = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}

/**
 * Lokale groep op de georiënteerde bbox van `ring`: x langs de lengteas. side 'north': lokale +z wijst zo
 * veel mogelijk naar het noorden (-z, voorzijde); 'east': lokale +x wijst naar het oosten.
 */
function frame(ring, side) {
  const ob = orientedBox(ring, { longest: true });
  let { theta } = ob;
  // rotation.y = -theta: lokale +x → (cos θ, sin θ), lokale +z → (-sin θ, cos θ)
  if (side === 'north' && Math.cos(theta) > 0) theta += Math.PI;
  if (side === 'east' && Math.cos(theta) < 0) theta += Math.PI;
  const g = new THREE.Group();
  g.position.set(ob.cx, 0, ob.cz);
  g.rotation.y = -theta;
  return { g, L: ob.length, W: ob.width, theta, cx: ob.cx, cz: ob.cz };
}

/**
 * Hoofdstation (1896): rode baksteen met zandstenen banden en rondboogvensters (skin 'station'), vleugels met
 * leien zadeldak; middenrisaliet met hoog zadeldak, geflankeerd door 2 hoektorens met leien spits (6 m).
 */
function station(rings) {
  const skin = skinMaterial('station');
  const g = new THREE.Group();
  const H = 14;
  for (const ring of rings) g.add(extrude(ring, H, skin, M.slate));
  const { g: l, L, W } = frame(largest(rings), 'north');
  const fz = W / 2;
  l.add(box(L, 0.5, W + 0.4, M.sand, 0, H - 0.5, 0)); // kroonlijst
  l.add(gable(L * 0.98, W * 0.9, 5, M.slate, 0, H, 0)); // vleugeldaken
  // middenrisaliet: steekt 1,5 m voor de gevel uit, 22 m hoog met hoog zadeldak (nok dwars op de gevel)
  const rw = Math.min(26, 0.22 * L), rd = W + 1.5, rz = 0.75, RH = 22;
  l.add(box(rw, RH, rd, skin, 0, 0, rz));
  for (const y of [7, 14.5, RH - 0.6]) l.add(box(rw + 0.3, 0.45, rd + 0.3, M.sand, 0, y, rz));
  l.add(gable(rd, rw, 10, M.slate, 0, RH, rz, Math.PI / 2));
  // entree: grote rondboog in zandsteen met donkere deur
  const door = new THREE.Shape();
  door.moveTo(-3, 0); door.lineTo(-3, 5); door.absarc(0, 5, 3, Math.PI, 0, true); door.lineTo(3, 0); door.closePath();
  const surround = new THREE.Mesh(new THREE.ShapeGeometry(door), M.sand);
  surround.scale.set(1.2, 1.12, 1);
  surround.position.set(0, 0.01, rz + rd / 2 + 0.05);
  const opening = new THREE.Mesh(new THREE.ShapeGeometry(door), M.door);
  opening.position.set(0, 0, rz + rd / 2 + 0.1);
  l.add(surround, opening);
  // 2 hoektorens op de voorhoeken van het risaliet, leien spits 6 m
  const tw = 4.5, TH = 27;
  for (const sx of [-1, 1]) {
    const tx = sx * (rw / 2 + tw / 2 - 1), tz = rz + rd / 2 - tw / 2 + 0.5;
    l.add(box(tw, TH, tw, skin, tx, 0, tz), box(tw + 0.3, 0.45, tw + 0.3, M.sand, tx, TH - 0.45, tz));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.72, 6, 4), M.slate);
    spire.position.set(tx, TH + 3, tz);
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;
    l.add(spire);
  }
  g.add(l);
  return g;
}

/**
 * Groninger Museum (1994): drie paviljoens op 1/3 van de lengte (west → oost): gouden cilinder 12 m, okergele
 * ronde kiosk, en oost het Coop Himmelb(l)au-dek (3 gekantelde lichtblauwe platen op 10 m) boven het gestapelde
 * Mendini-paviljoen (rood en blauw). Staat op het water: lichte plint en landhoofd-stroken bij de museumbrug.
 */
function museum(rings, city) {
  const g = new THREE.Group();
  for (const ring of rings) g.add(extrude(ring, 1.5, M.plinth, M.plinth));
  const { g: l, L, W, cx, cz } = frame(largest(rings), 'east');
  const third = L / 3, r = Math.min(third, W, 22) / 2;
  // west: gouden cilinder
  l.add(cylinder(r * 0.85, 12, M.gold, -third, 0, 0, 32));
  // midden: okergele ronde kiosk met plat kegeldak
  l.add(cylinder(r * 0.6, 8, M.ochre, 0, 0, 0, 24));
  const kroon = new THREE.Mesh(new THREE.ConeGeometry(r * 0.66, 1.6, 24), M.ochre);
  kroon.position.set(0, 8.8, 0);
  l.add(kroon);
  // oost: Mendini-paviljoen gestapeld, daarboven het gekantelde dek
  const ew = Math.min(third * 0.8, 22), ed = Math.min(W * 0.7, 14);
  l.add(box(ew, 5, ed, M.red, third, 0, 0));
  const top = box(ew * 0.8, 4.5, ed * 0.8, M.blue, third + 0.8, 5, -0.6);
  top.rotation.y = 0.12;
  l.add(top);
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 9), M.sky);
    p.position.set(third + (i - 1) * (third / 3.2), 10 + i * 0.8, (i - 1) * 2.5);
    p.rotation.z = (i % 2 ? -1 : 1) * 0.25;
    p.rotation.x = (i - 1) * 0.25;
    p.rotation.y = (i - 1) * 0.2;
    p.castShadow = true;
    l.add(p);
  }
  g.add(l);
  // landhoofd-stroken: betonnen stroken op de oevers aan beide einden van bruggen bij het museum
  const reach = Math.hypot(L, W) / 2 + 45;
  for (const br of city?.bridges ?? []) {
    if (Math.hypot(br.x - cx, br.z - cz) > reach) continue;
    const along = [Math.cos(br.rot), Math.sin(br.rot)];
    for (const e of [1, -1]) {
      const a = e * (br.length / 2 + 1);
      const s = box(2, 0.1, br.width + 3, M.concrete, br.x + along[0] * a, ROAD - 0.04, br.z + along[1] * a);
      s.rotation.y = -br.rot;
      s.castShadow = false;
      g.add(s);
    }
  }
  return g;
}

/**
 * De Oosterpoort (1973): donkerbruin blok van 8 m met één grote glaspui (metalness 0,6) over de volle
 * noordzijde: de randen van de footprint die naar de Trompsingel kijken.
 */
function oosterpoort(rings, city) {
  const g = new THREE.Group();
  const H = 8;
  for (const ring of rings) g.add(extrude(ring, H, M.brown, M.brownRoof));
  const main = largest(rings);
  const roads = (city?.roads ?? []).filter((r) => r.name === 'Trompsingel').map((r) => r.points);
  const edges = roads.length ? facingEdges(main, roads, { slack: 12, minLen: 1.5 }) : [];
  for (const [a, b] of edges) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    // buitennormaal: naar de kant waar de weg ligt (facingEdges koos de rand op die grond)
    let nx = -dz / len, nz = dx / len;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const probe = (s) => Math.min(...roads.flatMap((pts) => pts.map((p) => Math.hypot(p[0] - mid[0] - nx * s, p[1] - mid[1] - nz * s))));
    if (probe(5) > probe(-5)) { nx = -nx; nz = -nz; }
    const rot = -Math.atan2(dz, dx);
    const pane = box(len, H - 1, 0.3, M.glass, mid[0] + nx * 0.2, 0.5, mid[1] + nz * 0.2);
    pane.rotation.y = rot;
    g.add(pane);
    for (const y of [0.3, H - 0.6]) { // dorpel en kozijnbalk
      const t = box(len + 0.2, 0.3, 0.45, M.mullion, mid[0] + nx * 0.25, y, mid[1] + nz * 0.25);
      t.rotation.y = rot;
      g.add(t);
    }
    const posts = Math.max(1, Math.round(len / 3.5));
    for (let i = 0; i <= posts; i++) { // aluminium stijlen om de ~3,5 m
      const f = i / posts - 0.5;
      const p = box(0.15, H - 1, 0.4, M.mullion, mid[0] + dx * f + nx * 0.25, 0.5, mid[1] + dz * f + nz * 0.25);
      p.rotation.y = rot;
      g.add(p);
    }
  }
  return g;
}

const FLAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const METAL = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.3 });

/**
 * Voegt alle meshes van `group` samen tot hoogstens 3 meshes: textuur (skin, met uv), effen Lambert-kleuren en
 * Standard-metaal; kleuren per vertex. Meshes met een materiaal-array (extrude: deksel + zijkanten) worden per groep gesplitst.
 */
export function mergeSouth(group) {
  group.updateMatrixWorld(true);
  const buckets = { skin: [], flat: [], metal: [] };
  let skin = null;
  const add = (geo, material) => {
    const kind = material.map ? 'skin' : material.isMeshStandardMaterial ? 'metal' : 'flat';
    if (kind === 'skin') skin = material;
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
    if (kind === 'skin') { if (!geo.attributes.uv) return; }
    else {
      geo.deleteAttribute('uv');
      const c = material.color, n = geo.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    buckets[kind].push(geo);
  };
  group.traverse((o) => {
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    if (!Array.isArray(o.material)) { add(geo, o.material); return; }
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }];
    for (const gr of groups) {
      const part = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(geo.attributes)) {
        const k = attr.itemSize;
        part.setAttribute(name, new THREE.BufferAttribute(attr.array.slice(gr.start * k, (gr.start + gr.count) * k), k));
      }
      add(part, o.material[gr.materialIndex]);
    }
  });
  const out = new THREE.Group();
  for (const [kind, geos] of Object.entries(buckets)) {
    if (!geos.length) continue;
    const m = new THREE.Mesh(mergeGeometries(geos, false), kind === 'skin' ? skin : kind === 'metal' ? METAL : FLAT);
    m.castShadow = true;
    m.receiveShadow = true;
    out.add(m);
  }
  return out;
}

function ringsOf(city, id) {
  const rings = (city?.buildings ?? []).filter((b) => b.landmark === id).map((b) => b.footprint);
  if (rings.length) return rings;
  const [lat, lon] = SOUTH_FALLBACK[id];
  const { x, z } = project(lat, lon), s = 10;
  return [[[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s], [x - s, z - s]]];
}

/** Alle drie de zuid-landmarks in één groep van hoogstens 3 meshes. */
export function buildSouthLandmarks(city, stationRings = ringsOf(city, 'station')) {
  const g = new THREE.Group();
  g.add(station(stationRings), museum(ringsOf(city, 'museum'), city), oosterpoort(ringsOf(city, 'oosterpoort'), city));
  return mergeSouth(g);
}

export const SOUTH_BUILDERS = {
  station: (rings, x, z, city) => buildSouthLandmarks(city, rings),
  museum: () => new THREE.Group(), // zit in de groep van 'station'
  oosterpoort: () => new THREE.Group(),
};
