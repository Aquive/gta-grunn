import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { extrudeRing, orientedBox } from './geometry.js';
import { skinMaterial, registerLitMaterial, WINDOW_UNIFORMS, WINDOW_GATE_GLSL, WINDOW_TINT_GLSL } from './materials.js';
import { bboxOf } from './lib/polygon.js';
import { facingEdges } from './lib/rails.js';
import { ROAD } from './layers.js';
import { project } from './lib/coords.js';

/**
 * Landmarks ten zuiden van de Diepenring (taak 35): Hoofdstation, Groninger Museum, De Oosterpoort.
 * Wordt in landmarks.js in BUILDERS/FALLBACK opgenomen; zelfde signatuur (rings, x, z, city) → Group.
 * Draw calls: de builder van 'station' bouwt alle drie en voegt ze samen tot 4 meshes (skin, effen kleuren via
 * vertex colors, metaal/glas via vertex colors, verlicht via vertex colors); 'museum' en 'oosterpoort' geven een lege groep.
 */
export const SOUTH_FALLBACK = {
  station: [53.2105, 6.5640], museum: [53.2125, 6.5660], oosterpoort: [53.2140, 6.5762],
};

const lambert = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  sand: lambert('#d9cfb8'), slate: lambert('#4a4f5a'), door: lambert('#26303b'),
  concrete: lambert('#a9a49a'),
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
 * Groninger Museum (Mendini 1994, met Starck, De Lucchi en Coop Himmelb(l)au), in het Verbindingskanaal. Lokaal
 * frame op de georiënteerde bbox van de footprint: u west → oost (139,5 m), v noord → zuid (46,8 m); bij een
 * andere footprint (fallback-vierkant) schalen u en v mee. West → oost:
 * - De Lucchi: bakstenen onderbouw (6,5 m) met daarop de zilveren cilinder van Starck (aluminium ribben);
 * - groene gang en een turquoise trappentoren naar de luchtbrug over de passage van de fiets-/voetbrug
 *   (Museumeiland ↔ H.N. Werkmanbrug), die op straatniveau vrij blijft (MUSEUM_PASSAGE);
 * - Mendini: de goudgele toren (30 m, tegelbanden en voegen; 's nachts aangelicht) tussen twee zalmroze
 *   paviljoens met groene en blauwe banden, en een turquoise entreehal met trappenzone naar de toren;
 * - groene gang met de blauwe ronde schakel, dan het oostpaviljoen: lichte Mendini-onderbouw met daarop de
 *   gekantelde staalplaten, roestplaten en glasscherven van Coop Himmelb(l)au, uitkragend boven het water.
 * Raambanden en glasscherven (glow 2) gaan per cel aan en uit met de klok (windowGate); de toren (glow 1) gloeit.
 */
const MUSEUM_REF = { L: 139.5, W: 46.8 };
/** Vrije passage op straatniveau (lokale u, meter): het fietspad loopt tussen u ≈ -18,3 en -13,8. */
export const MUSEUM_PASSAGE = { u0: -19.6, u1: -12.4, clearY: 5 };
const glowMat = (color, glow) => { const m = lambert(color); m.userData.glow = glow; return m; };
const MM = {
  brick: lambert('#8c4632'), brickBand: lambert('#6c3324'),
  silver: new THREE.MeshStandardMaterial({ color: '#cdd1d6', metalness: 0.55, roughness: 0.3 }),
  silverRib: new THREE.MeshStandardMaterial({ color: '#959ba2', metalness: 0.55, roughness: 0.3 }),
  salmon: lambert('#e8977f'), salmonLight: lambert('#f2b39c'), green: lambert('#3d9a5c'), blue: lambert('#2b62b0'),
  turq: lambert('#2fb3ad'), turqDark: lambert('#1f8c8c'), cream: lambert('#d8d4c8'), rust: lambert('#9a5132'),
  steel: new THREE.MeshStandardMaterial({ color: '#5d6d7a', metalness: 0.55, roughness: 0.3 }),
  steelGreen: new THREE.MeshStandardMaterial({ color: '#7d8f88', metalness: 0.55, roughness: 0.3 }),
  gold: glowMat('#f0bd22', 1), goldDeep: glowMat('#e3aa16', 1), goldJoint: glowMat('#b98912', 1),
  glass: glowMat('#22313c', 2),
};

function museum(rings, city) {
  const g = new THREE.Group();
  const { g: l, L, W, cx, cz } = frame(largest(rings), 'east');
  const su = L / MUSEUM_REF.L, sv = W / MUSEUM_REF.W;
  const part = (name, m) => { m.userData.part = name; l.add(m); return m; };
  /** As-uitgelijnd blok in lokale meters (u0..u1, v0..v1, y0..y1). */
  const blk = (name, u0, u1, v0, v1, y0, y1, mat) =>
    part(name, box((u1 - u0) * su, y1 - y0, (v1 - v0) * sv, mat, (u0 + u1) / 2 * su, y0, (v0 + v1) / 2 * sv));
  const cyl = (name, u, v, r, y0, h, mat, seg = 40) => part(name, cylinder(r * Math.min(su, sv), h, mat, u * su, y0, v * sv, seg));
  /** Gekantelde plaat/blok (Coop Himmelb(l)au): rotatie in radialen om x, y, z. */
  const tilt = (name, w, h, d, mat, u, y, v, rx, ry, rz) => {
    const m = part(name, box(w * su, h, d * sv, mat, u * su, y, v * sv));
    m.rotation.set(rx, ry, rz);
    return m;
  };
  /** Driehoekige/vierhoekige wig: profiel [u,y] extrudeert `depth` langs v, rotatie in radialen om x, y, z. */
  const wedge = (name, mat, pts, depth, u, y, v, rx, ry, rz) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, yy], i) => (i ? sh.lineTo(x, yy) : sh.moveTo(x, yy)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depth * sv, bevelEnabled: false });
    geo.scale(su, 1, 1);
    geo.translate(0, 0, -depth * sv / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(u * su, y, v * sv);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.userData.part = name;
    l.add(m);
    return m;
  };
  const WATER_Y = -2.1; // wanden lopen door tot in het kanaal (WATER = -2), 0,4 m binnen de kademuur

  // --- West: De Lucchi (baksteen) + Starck (zilveren cilinder) ---
  blk('baksteen', -69.4, -38.1, -15.6, 15.7, WATER_Y, 6.5, MM.brick);
  for (const y of [2.2, 5.8]) blk('baksteen', -69.6, -37.9, -15.8, 15.9, y, y + 0.35, MM.brickBand);
  const su0 = -53.7, r0 = 14.3;
  cyl('starck', su0, 0, r0 - 0.8, 6.5, 0.9, MM.glass, 40); // verlichte glasband tussen baksteen en cilinder
  cyl('starck', su0, 0, r0, 7.4, 9.2, MM.silver, 48);
  cyl('starck', su0, 0, r0 + 0.25, 16.6, 0.5, MM.silverRib, 48);
  cyl('starck', su0, 0, r0 + 0.25, 7.2, 0.35, MM.silverRib, 48);
  for (let i = 0; i < 24; i++) { // verticale aluminium ribben
    const a = (i / 24) * Math.PI * 2, rr = r0 * Math.min(su, sv) + 0.1;
    const rib = part('starck', box(0.3, 9.2, 0.35, MM.silverRib, su0 * su + Math.cos(a) * rr, 7.4, Math.sin(a) * rr));
    rib.rotation.y = -a;
  }

  // --- Gang naar de passage, turquoise trappentoren, luchtbrug over het fietspad ---
  blk('gang', -37.9, -24.5, -1.6, 1.6, WATER_Y, 4.2, MM.green);
  blk('gang', -38.0, -24.4, -1.7, 1.7, 2.0, 3.1, MM.glass);
  cyl('trap', -22.8, 0, 2.7, WATER_Y, 12.1, MM.turq, 24);
  cyl('trap', -22.8, 0, 2.9, 10, 0.5, MM.turqDark, 24);
  blk('luchtbrug', -22, -12, -4.6, 4.6, 5.6, 9.4, MM.blue);
  blk('luchtbrug', -22.1, -11.9, -4.7, 4.7, 6.6, 8.0, MM.glass);
  blk('luchtbrug', -22, -12, -4.8, 4.8, 9.4, 9.8, MM.green);

  // --- Westvleugels naast de passage (zalmroze) ---
  blk('roze', -27.6, -19.8, -23.0, -10.6, WATER_Y, 7, MM.salmon);
  blk('roze', -27.6, -19.8, 10.7, 23.0, WATER_Y, 7, MM.salmon);
  blk('roze', -27.8, -19.6, -23.2, -10.4, 7, 7.6, MM.green);
  blk('roze', -27.8, -19.6, 10.5, 23.2, 7, 7.6, MM.blue);

  // --- Midden: Mendini, goudgele toren tussen zalmroze paviljoens, turquoise entreehal en trappenzone ---
  const tu0 = -2, tu1 = 10, tv0 = -4.6, tv1 = 3.9, TH = 30, slab = 1.25;
  for (let i = 0, y = 0; y < TH; i++, y += slab) blk('toren', tu0, tu1, tv0, tv1, y, Math.min(TH, y + slab), i % 2 ? MM.goldDeep : MM.gold);
  const joints = (n, f) => { for (let k = 1; k < n; k++) f(k / n); };
  joints(6, (t) => { // verticale voegen tussen de tegelpanelen
    const u = tu0 + (tu1 - tu0) * t;
    blk('toren', u - 0.07, u + 0.07, tv0 - 0.06, tv0, 0, TH, MM.goldJoint);
    blk('toren', u - 0.07, u + 0.07, tv1, tv1 + 0.06, 0, TH, MM.goldJoint);
  });
  joints(4, (t) => {
    const v = tv0 + (tv1 - tv0) * t;
    blk('toren', tu0 - 0.06, tu0, v - 0.07, v + 0.07, 0, TH, MM.goldJoint);
    blk('toren', tu1, tu1 + 0.06, v - 0.07, v + 0.07, 0, TH, MM.goldJoint);
  });
  blk('toren', tu0 - 0.25, tu1 + 0.25, tv0 - 0.25, tv1 + 0.25, TH, TH + 0.7, MM.goldJoint);
  blk('roze', -12.2, 15.0, -23.0, tv0, WATER_Y, 10, MM.salmon); // noordpaviljoen
  blk('roze', -12.3, 15.1, -23.1, tv0 + 0.1, 9.4, 10.2, MM.green);
  blk('roze', -12.2, 15.0, tv1, 23.0, WATER_Y, 8, MM.salmon); // zuidpaviljoen, met opbouw
  blk('roze', -12.3, 15.1, tv1 - 0.1, 23.1, 7.4, 8.2, MM.blue);
  blk('roze', -6, 9, 8, 19, 8.2, 12.5, MM.salmonLight);
  blk('roze', tu1, 16.2, tv0, tv1, WATER_Y, 6, MM.salmon);
  for (const [v0, v1] of [[-23.08, -22.98], [22.98, 23.08]]) { // raambanden op de kanaalgevels
    blk('roze', -11, 13.8, v0, v1, 2.6, 3.8, MM.glass);
    blk('roze', -11, 13.8, v0, v1, 5.6, 6.8, MM.glass);
  }
  blk('roze', -26.5, -20.9, -23.08, -22.98, 3, 4.6, MM.glass);
  blk('roze', -26.5, -20.9, 22.98, 23.08, 3, 4.6, MM.glass);
  blk('entree', -12.2, tu0, tv0, tv1, 0, 7, MM.turq);
  blk('entree', -12.3, -12.2, -3.4, 2.7, 0, 4.4, MM.glass); // glazen entree aan de passage
  for (let s = 0; s < 4; s++) blk('entree', -11 + s * 2.2, tu0, tv0 + 0.6, tv1 - 0.6, 7, 8 + s, s % 2 ? MM.turqDark : MM.turq);

  // --- Schakel naar het oosten: groene gang met blauwe ronde trommel ---
  blk('schakel', 16.2, 37.1, -1.3, 1.6, WATER_Y, 4.5, MM.green);
  blk('schakel', 16.1, 37.2, -1.4, 1.7, 2.2, 3.3, MM.glass);
  cyl('schakel', 25.6, 0, 5.3, WATER_Y, 9.1, MM.blue, 36);
  cyl('schakel', 25.6, 0, 5.55, 7, 0.6, MM.gold, 36);

  // --- Oost: Mendini-onderbouw + Coop Himmelb(l)au ---
  blk('oost', 37.3, 69.4, -15.7, 15.9, WATER_Y, 7, MM.cream);
  blk('oost', 37.2, 69.5, -15.8, 16.0, 2.6, 3.8, MM.glass);
  blk('oost', 37.2, 69.5, -15.8, 16.0, 6.3, 7.0, MM.blue);
  // Coop Himmelb(l)au: scheefgezette staalwiggen, roestplaten en schuin glas, elkaar overlappend (geen blokken)
  wedge('coop', MM.steelGreen, [[-13, 0], [13, 0], [9, 13], [-13, 7]], 18, 53, 6.8, 2, 0, 0.16, 0.05); // hoofdwig, dak loopt schuin op
  wedge('coop', MM.steel, [[-9, 0], [11, 0], [11, 4], [-9, 11]], 11, 59, 9, -6, 0, -0.5, 0.12); // tweede wig, tegengesteld gekanteld
  wedge('coop', MM.steelGreen, [[0, 0], [18, 3], [18, 7], [0, 5]], 7, 49, 8.5, -11, 0, 0.22, -0.2); // uitkragend boven het water
  wedge('coop', MM.rust, [[-8, 0], [8, 0], [-8, 14]], 0.7, 46, 6.8, 9, 0, 0.5, 0.1); // roestdriehoek aan de zuidkant
  wedge('coop', MM.rust, [[0, 0], [14, 0], [14, 9]], 0.8, 55, 15, -3, 0.15, -0.4, 0.3); // schuine dakplaat
  wedge('coop', MM.steel, [[0, 0], [10, 0], [0, 12]], 0.6, 41, 7, -2, 0, 1.0, -0.15); // staande hoekplaat
  tilt('coop', 14, 0.5, 9, MM.rust, 66, 14.2, 5, 0.3, 0.4, 0.28); // losse dakplaten
  tilt('coop', 10, 0.5, 8, MM.steel, 48, 16.5, -2, -0.28, -0.3, -0.22);
  tilt('coop', 13, 8, 0.35, MM.glass, 47, 8, 12.6, 0.28, 0.3, 0.12); // schuine glasscherven, naar buiten hellend
  tilt('coop', 9, 7, 0.35, MM.glass, 61, 9, -11.8, -0.3, -0.4, 0.15);
  tilt('coop', 0.35, 9, 7, MM.glass, 68.2, 8, 2, 0.12, 0, -0.3);
  tilt('coop', 8, 5, 0.35, MM.glass, 51, 14, 6.5, 0.5, -0.5, 0.2);
  g.add(l);
  return g;
}

/** Landhoofd-stroken: betonnen stroken op de oevers aan beide einden van bruggen bij het museum (ook als het museum gebakken is). */
function museumAbutments(rings, city) {
  const g = new THREE.Group();
  const ob = orientedBox(largest(rings), { longest: true });
  const cx = ob.cx, cz = ob.cz;
  const reach = Math.hypot(ob.length, ob.width) / 2 + 45;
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
const solidsCache = new WeakMap();
/**
 * Botsingsringen (wereldcoördinaten, gesloten) van de gronddelen van het museum: elk blok dat op de grond/het water
 * staat (onderkant ≤ 0 m) volgt het model zelf, niet de OSM-footprint (die heeft uitsparingen en omvat de vrije
 * passage). Luchtbrug, Starck-cilinder en Coop-volumes boven de grond blijven vrij; dunne voegen tellen niet mee.
 */
export function museumSolids(city) {
  if (city && solidsCache.has(city)) return solidsCache.get(city);
  const group = museum(ringsOf(city, 'museum'), city);
  group.updateMatrixWorld(true);
  const rings = [], v = new THREE.Vector3(), bb = new THREE.Box3();
  group.traverse((o) => {
    if (!o.isMesh || !o.userData.part || o.userData.part === 'coop') return;
    bb.setFromObject(o);
    if (bb.min.y > 0.01 || bb.max.y < 1) return;
    const p = o.geometry.parameters ?? {};
    const local = [];
    if (o.geometry.type === 'CylinderGeometry') {
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; local.push([Math.cos(a) * p.radiusTop, Math.sin(a) * p.radiusTop]); }
    } else if (o.geometry.type === 'BoxGeometry') {
      if (Math.min(p.width, p.depth) < 0.5) return; // voegen en dunne banden
      local.push([-p.width / 2, -p.depth / 2], [p.width / 2, -p.depth / 2], [p.width / 2, p.depth / 2], [-p.width / 2, p.depth / 2]);
    } else return;
    const ring = local.map(([x, z]) => { v.set(x, 0, z).applyMatrix4(o.matrixWorld); return [v.x, v.z]; });
    ring.push(ring[0]);
    rings.push(ring);
  });
  if (city) solidsCache.set(city, rings);
  return rings;
}
/** Ongemergde museumgroep (meshes met userData.part), voor tests en inspectie. */
export function buildMuseum(city, rings = ringsOf(city, 'museum')) { return museum(rings, city); }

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
let GLOW = null;
/**
 * Verlichte delen (materiaal met userData.glow): Lambert met vertex colors; uv.x draagt het soort licht. 1 = aangelicht
 * (gloeit in de eigen kleur, de gouden toren), 2 = raam/glas (warm, per cel van 3 × 2 × 3 m aan/uit via windowGate).
 * De daycycle zet emissiveIntensity (registerLitMaterial): 0 overdag, ~0,8 's nachts.
 */
function glowMaterial() {
  if (GLOW) return GLOW;
  GLOW = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0 });
  GLOW.onBeforeCompile = (sh) => {
    sh.uniforms.uHour = WINDOW_UNIFORMS.uHour;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlowK;\nvarying vec3 vGlowW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlowK = uv.x;\nvGlowW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uHour;\nvarying float vGlowK;\nvarying vec3 vGlowW;\n${WINDOW_GATE_GLSL}${WINDOW_TINT_GLSL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vGlowK < 1.5) totalEmissiveRadiance *= vColor.rgb * 0.75;
else {
  vec3 gCell = floor(vGlowW / vec3(3.0, 2.0, 3.0));
  totalEmissiveRadiance *= vec3(1.0, 0.85, 0.56) * windowTint(wgHash(gCell + 41.0))
    * windowGate(uHour, 0.3, wgHash(gCell), wgHash(gCell + 11.0), wgHash(gCell + 23.0));
}`);
  };
  GLOW.customProgramCacheKey = () => 'museum-glow';
  registerLitMaterial(GLOW);
  return GLOW;
}
const METAL = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.3 });

/**
 * Voegt alle meshes van `group` samen tot hoogstens 4 meshes: textuur (skin, met uv), effen Lambert-kleuren,
 * Standard-metaal en verlicht (userData.glow, soort licht in uv.x); kleuren per vertex. Meshes met een materiaal-array (extrude: deksel + zijkanten) worden per groep gesplitst.
 */
export function mergeSouth(group) {
  group.updateMatrixWorld(true);
  const buckets = { skin: [], flat: [], metal: [], glow: [] };
  let skin = null;
  const add = (geo, material) => {
    const kind = material.userData.glow ? 'glow' : material.map ? 'skin' : material.isMeshStandardMaterial ? 'metal' : 'flat';
    if (kind === 'skin') skin = material;
    for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
    if (kind === 'skin') { if (!geo.attributes.uv) return; }
    else {
      geo.deleteAttribute('uv');
      const c = material.color, n = geo.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (kind === 'glow') {
        const uv = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) uv[i * 2] = material.userData.glow;
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      }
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
    const m = new THREE.Mesh(mergeGeometries(geos, false), kind === 'skin' ? skin : kind === 'metal' ? METAL : kind === 'glow' ? glowMaterial() : FLAT);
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

/** Heeft landmark `id` een gebakken model (docs/panden.md; lib/panden.js markPanden zet b.pand3d)? Dan vervalt de handgemaakte versie. */
const bakedLandmark = (city, id) => (city?.buildings ?? []).some((b) => b.landmark === id && b.pand3d);

/** Alle drie de zuid-landmarks in één groep van hoogstens 4 meshes; gebakken delen (Hoofdstation, Museum) vallen weg. */
export function buildSouthLandmarks(city, stationRings = ringsOf(city, 'station')) {
  const g = new THREE.Group();
  if (!bakedLandmark(city, 'station')) g.add(station(stationRings));
  if (!bakedLandmark(city, 'museum')) g.add(museum(ringsOf(city, 'museum'), city));
  g.add(museumAbutments(ringsOf(city, 'museum'), city), oosterpoort(ringsOf(city, 'oosterpoort'), city));
  return mergeSouth(g);
}

/** buildLandmarks (landmarks.js) slaat een gebakken landmark over; de station-builder doet dat zelf per deel. */
const stationBuilder = (rings, x, z, city) => buildSouthLandmarks(city, rings);
stationBuilder.handlesBaked = true;

export const SOUTH_BUILDERS = {
  station: stationBuilder,
  museum: () => new THREE.Group(), // zit in de groep van 'station'
  oosterpoort: () => new THREE.Group(),
};
