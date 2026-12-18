import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bboxOf, pointInPolygon, distToSegment } from './lib/polygon.js';
import { cityTerraces, SET_SIZE, PARASOL_R, BISTRO_W, BISTRO_D } from './lib/terrace.js';
import { groundY as surfaceY } from './lib/surface.js';
import * as furniture from './terraceFurniture.js';
import { styleOf, SET_STYLES } from './terraceFurniture.js';
import { terraceLanternGeometry } from './terraceLanterns.js';
import { createFallGroup, createVertexTilt } from './lib/breakable.js';
import { createInstanceFall } from './instanceFall.js';
import { MASS, markSoft } from './lib/softHit.js';
import { windSway } from './wind.js';

export const STALL_W = 4;
export const STALL_D = 2;
export const AISLE = 3.5;      // pad tussen twee dubbele rijen
export const GAP = 1.5;        // speling tussen kramen in een rij
export const CLEARANCE = 1.5;  // minimale vrije afstand tot weg, gebouw en landmark
export const GROTE_MARKT_MAX = 30;
/** Open midden van de Grote Markt, ten oosten van het Stadhuis en ten westen van het boomeiland (x ~ 94-110); kraammiddens. */
export const GROTE_MARKT_REGION = { minX: 58, maxX: 86, minZ: 45, maxZ: 100 };
/** Vrije afstand van de Grote Markt-kramen tot gevels en rijbanen (m): midden op het plein, niet tegen de wand. */
export const GROTE_MARKT_CLEARANCE = 6;

/** Deterministische pseudo-random in [0,1) op basis van index. */
export function hash01(i) {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Hoofdas (eenheidsvector, x >= 0 of z > 0 bij x = 0) van de hoekpunten via PCA; lange richting van het plein. */
export function pcaAxis(polygon) {
  const pts = polygon.length > 1 && polygon[0][0] === polygon[polygon.length - 1][0] && polygon[0][1] === polygon[polygon.length - 1][1]
    ? polygon.slice(0, -1) : polygon;
  let mx = 0, mz = 0;
  for (const [x, z] of pts) { mx += x; mz += z; }
  mx /= pts.length; mz /= pts.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of pts) { sxx += (x - mx) ** 2; szz += (z - mz) ** 2; sxz += (x - mx) * (z - mz); }
  const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  let ux = Math.cos(a), uz = Math.sin(a);
  if (ux < -1e-9 || (Math.abs(ux) < 1e-9 && uz < 0)) { ux = -ux; uz = -uz; }
  return [ux, uz];
}

/** Rechthoek (gesloten ring, 5 punten) van een kraam: midden (x,z), breedte langs lokale x, diepte langs lokale z, rot = draaiing om y. */
export function stallRect(x, z, rot = 0, w = STALL_W, d = STALL_D) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pt = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const hw = w / 2, hd = d / 2;
  const a = pt(-hw, -hd), b = pt(hw, -hd), cc = pt(hw, hd), dd = pt(-hw, hd);
  return [a, b, cc, dd, [...a]];
}

function polyBox(pts, pad = 0) {
  const b = bboxOf(pts);
  return { minX: b.minX - pad, maxX: b.maxX + pad, minZ: b.minZ - pad, maxZ: b.maxZ + pad };
}
const boxesTouch = (a, b) => a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ;

const orient = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
/** Echte kruising van twee segmenten (met tolerantie: collineaire of rakende segmenten tellen niet; die vangt de afstandsmeting op). */
function properCross(a, b, c, d) {
  const e = 1e-6;
  const d1 = orient(c, d, a), d2 = orient(c, d, b), d3 = orient(a, b, c), d4 = orient(a, b, d);
  return ((d1 > e && d2 < -e) || (d1 < -e && d2 > e)) && ((d3 > e && d4 < -e) || (d3 < -e && d4 > e));
}

/** Kortste afstand tussen twee polylijnen/ringen (0 als ze snijden of de een in de ander ligt). `ringB` = B is gesloten ring. */
export function polylineDistance(A, B, ringB = false) {
  for (let i = 0; i < A.length - 1; i++) {
    for (let j = 0; j < B.length - 1; j++) if (properCross(A[i], A[i + 1], B[j], B[j + 1])) return 0;
  }
  if (B.some((p) => pointInPolygon(p, A))) return 0;
  if (ringB && A.some((p) => pointInPolygon(p, B))) return 0;
  let m = Infinity;
  for (const p of A) for (let j = 0; j < B.length - 1; j++) m = Math.min(m, distToSegment(p, B[j], B[j + 1]));
  for (const p of B) for (let i = 0; i < A.length - 1; i++) m = Math.min(m, distToSegment(p, A[i], A[i + 1]));
  return m;
}

/** Hindernissen voor kramen: wegassen (group 'road') met halve breedte, gebouw/landmark-footprints en bomen. */
const TREE_CLEARANCE = 1.5;

export function createObstacles(city) {
  const roads = [];
  for (const r of city.roads ?? []) {
    if (r.group !== 'road') continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1];
      roads.push({ a, b, half: (r.width ?? 6) / 2, box: polyBox([a, b], (r.width ?? 6) / 2 + 3) });
    }
  }
  const buildings = (city.buildings ?? []).map((b) => ({ ring: b.footprint, box: polyBox(b.footprint, 3) }));
  // Bomen: stam + onderste takken; kraam minstens TREE_CLEARANCE m van het stammidden.
  const trees = (city.props ?? []).filter((p) => p.kind === 'tree').map((t) => ({ p: [t.x, t.z], box: polyBox([[t.x, t.z]], TREE_CLEARANCE) }));
  return { roads, buildings, trees };
}

/** Vrij van alle hindernissen? `rect` is een ring; `clearance` in m (wegen: tot de rand van het wegdek = width/2). */
export function isClear(rect, obstacles, clearance = CLEARANCE) {
  if (!obstacles) return true;
  const box = polyBox(rect);
  for (const r of obstacles.roads) {
    if (!boxesTouch(box, r.box)) continue;
    if (polylineDistance(rect, [r.a, r.b]) < r.half + clearance) return false;
  }
  for (const b of obstacles.buildings) {
    if (!boxesTouch(box, b.box)) continue;
    if (polylineDistance(rect, b.ring, true) < clearance) return false;
  }
  for (const t of obstacles.trees ?? []) {
    if (!boxesTouch(box, t.box)) continue;
    if (polylineDistance(rect, [t.p, t.p]) < TREE_CLEARANCE) return false;
  }
  return true;
}

/**
 * Kramen in dubbele rijen (rug aan rug) langs `axis` (default: PCA-hoofdas), met paden van `aisle` m ertussen.
 * Voorkant van elke kraam kijkt naar het pad. Retourneert [{x, z, rot, row}] met rot = draaiing om y (lokale +z = voorkant).
 * Opties: obstacles (createObstacles), maxStalls, prefer ([dx,dz]: dubbele rijen het verst in die richting eerst, `blocks` = max aantal),
 * region (bbox {minX,maxX,minZ,maxZ} voor kraammiddens), occupancy (kans per plek, deterministisch), margin (afstand tot plein-rand).
 */
export function placeStalls(polygon, { axis, obstacles, maxStalls = Infinity, prefer, blocks = Infinity, occupancy = 0.92, aisle = AISLE, gap = GAP, margin = 0.5, clearance = CLEARANCE, region } = {}) {
  const [ux, uz] = axis ?? pcaAxis(polygon);
  const nx = -uz, nz = ux;
  const proj = polygon.map(([x, z]) => [x * ux + z * uz, x * nx + z * nz]);
  const b = bboxOf(proj);
  const rowPitch = STALL_W + gap;
  const blockPitch = 2 * STALL_D + aisle;
  const nBlocks = Math.floor((b.maxZ - b.minZ - aisle) / blockPitch) + 1;
  const found = []; // per blok
  for (let k = 0; k < nBlocks; k++) {
    const backN = b.minZ + aisle / 2 + STALL_D + k * blockPitch; // rugvlak van het blok (in n)
    const stalls = [];
    for (let s = 0; ; s++) {
      const pu = b.minX + STALL_W / 2 + s * rowPitch;
      if (pu > b.maxX) break;
      for (const side of [1, -1]) {
        const pn = backN + side * STALL_D / 2;
        const x = pu * ux + pn * nx, z = pu * uz + pn * nz;
        const fx = side * nx, fz = side * nz; // rug aan rug: voorkant wijst van het rugvlak af, naar het pad
        const rot = Math.atan2(fx, fz);
        const rect = stallRect(x, z, rot);
        const grown = stallRect(x, z, rot, STALL_W + 2 * margin, STALL_D + 2 * margin);
        if (region && (x < region.minX || x > region.maxX || z < region.minZ || z > region.maxZ)) continue;
        if (!grown.slice(0, 4).every((c) => pointInPolygon(c, polygon))) continue;
        if (!isClear(rect, obstacles, clearance)) continue;
        stalls.push({ x, z, rot, row: side > 0 ? 1 : 0, k, s });
      }
    }
    found.push({ k, cn: backN, stalls });
  }
  let chosen = found;
  if (prefer) {
    const dn = prefer[0] * nx + prefer[1] * nz;
    const most = Math.max(...found.map((f) => f.stalls.length));
    chosen = [...found].filter((f) => f.stalls.length >= 0.6 * most).sort((a, c) => dn * (c.cn - a.cn)).slice(0, blocks);
  }
  const out = [];
  let i = 0;
  for (const f of chosen) for (const st of f.stalls) if (hash01(i++) < occupancy) out.push(st);
  return out.slice(0, maxStalls);
}

/** Streeppatroon: wit = accentstreep (krijgt de kleur van de kraam), zwart = blijft wit. Alleen het R-kanaal telt (zie canopyMaterial). */
function stripeTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#000000' : '#ffffff'; g.fillRect(i * 8, 0, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Luifelmateriaal: instantiekleur alleen waar de streeptextuur wit is; effen wit = instantiekleur wit. */
function canopyMaterial() {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, map: stripeTexture() });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', 'float stripeK = texture2D( map, vMapUv ).r;')
      .replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, stripeK );\n#endif');
  };
  mat.customProgramCacheKey = () => 'markt-luifel';
  return windSway(mat, 'canopy'); // wapperende voorrand en schortje (wind.js, ?wind=0 = stil)
}

function instanced(geo, mat, matrices, colors, name = '') {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(matrices.length, 1));
  m.name = name;
  m.count = matrices.length;
  matrices.forEach((mx, i) => { m.setMatrixAt(i, mx); if (colors) m.setColorAt(i, colors[i]); });
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

/** Eén box op (cx,cy,cz) met afmetingen, eventueel gekanteld om x, met vertexkleur (merge-klaar, zonder uv-afhankelijkheid). */
function part(w, h, d, cx, cy, cz, color, rx = 0, uv = true) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(cx, cy, cz);
  const col = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (!uv) g.deleteAttribute('uv');
  return g;
}

/** Statisch kraamframe (lokaal: breedte langs x, voorkant +z): 4 palen, tafelblad, achterwand, zijzeil. */
export function stallFrameGeometry() {
  const hx = STALL_W / 2 - 0.1, hz = STALL_D / 2 - 0.1;
  const P = 0.06, pole = '#9a9a9a';
  const parts = [];
  for (const sx of [-1, 1]) {
    parts.push(part(P, 2.45, P, sx * hx, 1.225, hz, pole, 0, false));   // voorpalen iets hoger: luifel loopt af naar achter
    parts.push(part(P, 2.35, P, sx * hx, 1.175, -hz, pole, 0, false));
  }
  parts.push(part(STALL_W - 0.3, 0.04, STALL_D - 0.4, 0, 0.9, 0.1, '#b08a5a', 0, false)); // tafelblad
  parts.push(part(STALL_W - 0.3, 0.8, 0.04, 0, 0.45, 0.86, '#8a6a42', 0, false));             // tafelkast/voorplaat
  parts.push(part(STALL_W - 0.1, 1.55, 0.03, 0, 1.6, -hz, '#d8ccb0', 0, false));             // achterzeil
  parts.push(part(0.03, 1.0, STALL_D - 0.3, -hx, 1.85, 0, '#d8ccb0', 0, false));            // zijzeil links
  return mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g));
}

/** Luifel (schuin dak met rand) en tafelschortje; wordt per kraam gekleurd door canopyMaterial. */
export function canopyGeometry() {
  const slope = Math.atan2(0.1, STALL_D + 0.2);
  const parts = [
    part(STALL_W + 0.3, 0.04, STALL_D + 0.2, 0, 2.42, 0.1, '#ffffff', -slope),
    part(STALL_W + 0.3, 0.22, 0.03, 0, 2.33, STALL_D / 2 + 0.2, '#ffffff'),   // luifelrand voor
    part(STALL_W - 0.3, 0.45, 0.03, 0, 0.66, 0.91, '#ffffff'),   // schortje onder het blad, hangt voor de voorplaat
  ];
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('color'); return g.index ? g.toNonIndexed() : g; }));
}

/** Waren op het tafelblad: gekleurde kistjes en blokjes (vertexkleuren, per kraam getint). */
export function goodsGeometry() {
  const y = 0.92;
  const c = ['#d9482b', '#e8b02a', '#5aa23a', '#f08a2c', '#8b3a8f', '#d8ccb0'];
  const parts = [];
  const z0 = 0.1;
  for (let i = 0; i < 6; i++) {
    const x = -1.55 + i * 0.62;
    parts.push(part(0.5, 0.18, 0.5, x, y + 0.11, z0 - 0.3, '#a07a4a', 0, false));  // kistje
    parts.push(part(0.42, 0.08, 0.42, x, y + 0.24, z0 - 0.3, c[i], 0, false));      // inhoud
    parts.push(part(0.18, 0.16, 0.18, x + 0.05, y + 0.1, z0 + 0.3, c[(i + 2) % 6], 0, false));
    parts.push(part(0.14, 0.12, 0.14, x - 0.14, y + 0.08, z0 + 0.35, c[(i + 4) % 6], 0, false));
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()));
}

const CANOPY_COLORS = ['#d23a2f', '#2f9a4a', '#2f5fb8', '#ffffff'];
/** Luifelkleur voor kraam i: rood-wit, groen-wit, blauw-wit of effen wit (deterministisch). */
export function stallStyle(i) { return Math.floor(hash01(i * 7 + 3) * CANOPY_COLORS.length); }

export function buildMarket(city) {
  const group = new THREE.Group();
  const find = (name) => city.plazas.find((p) => p.name === name);
  const vis = find('Vismarkt'), gm = find('Grote Markt');
  const obstacles = createObstacles(city);

  const stalls = [];
  if (vis) stalls.push(...placeStalls(vis.polygon, { obstacles }));
  if (gm) stalls.push(...placeStalls(gm.polygon, { obstacles, axis: [0, 1], blocks: 2, region: GROTE_MARKT_REGION, clearance: GROTE_MARKT_CLEARANCE, maxStalls: GROTE_MARKT_MAX }));
  const collisionPolygons = stalls.map((s) => stallRect(s.x, s.z, s.rot));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const at = (x, y, z, ry = 0) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one).clone();
  const stallM = stalls.map((s) => at(s.x, surfaceY(s.x, s.z), s.z, s.rot));
  const canopyColors = stalls.map((s, i) => new THREE.Color(CANOPY_COLORS[stallStyle(i)]));
  const goodsTint = stalls.map((s, i) => new THREE.Color().setHSL(hash01(i * 13 + 1), 0.25, 0.85));
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  group.add(instanced(stallFrameGeometry(), std({ vertexColors: true }), stallM, null, 'markt-kramen'));
  group.add(instanced(canopyGeometry(), canopyMaterial(), stallM, canopyColors, 'markt-kappen'));
  group.add(instanced(goodsGeometry(), std({ vertexColors: true }), stallM, goodsTint, 'markt-waren'));

  // Terrassen (lib/terrace.js): Poeleplein met middenblok, Grote Markt alleen langs de gevels bij horecazaken (o.a. News Café).
  // +2 draw calls: één InstancedMesh met terrassets, één samengevoegde mesh met bistrotafels, windschermen, plantenbakken en heaters.
  const all = cityTerraces(city);
  // Botsing per tafelgroep (niet per stoel): set = 1,5 m vierkant, bistrotafel met stoelen, windscherm en plantenbak
  for (const sct of all.sets) collisionPolygons.push(stallRect(sct.x, sct.z, sct.rot, 1.5, 1.5));
  for (const b of all.bistros ?? []) collisionPolygons.push(stallRect(b.x, b.z, b.rot, BISTRO_W, BISTRO_D));
  for (const sc of all.screens ?? []) collisionPolygons.push(stallRect(sc.x, sc.z, sc.rot, sc.len, 0.4));
  for (const pl of all.planters ?? []) collisionPolygons.push(stallRect(pl.x, pl.z, pl.rot, 1.6, 0.5));
  for (const h of all.heaters ?? []) collisionPolygons.push(stallRect(h.x, h.z, 0, 0.5, 0.5));
  let glowMaterial = null;
  // ?terras=0 = oud gedrag (één set-mesh, simpele meubels); anders SET_STYLES stijlen (+2 draw calls) met meer detail (terraceFurniture.js)
  const detailed = typeof location === 'undefined' || new URLSearchParams(location.search).get('terras') !== '0';
  const setParts = all.sets.map(() => null); // omrijden: per terrasset [[mesh, index]]
  if (all.sets.length) {
    const setMat = tintedMaterial();
    const mk = (list, geo, name) => {
      if (!list.length) return;
      const mesh = instanced(geo, setMat, list.map((s) => at(s.x, surfaceY(s.x, s.z), s.z, s.rot)),
        list.map((s) => new THREE.Color(PARASOL_COLORS[s.tint % PARASOL_COLORS.length])), name);
      list.forEach((s, k) => { setParts[all.sets.indexOf(s)] = [[mesh, k]]; });
      group.add(mesh);
    };
    if (detailed) {
      for (let st = 0; st < SET_STYLES; st++) mk(all.sets.filter((s) => styleOf(s.tint) === st), furniture.terraceSetGeometry(st, SET_SIZE), `terrassets-${st}`);
    } else mk(all.sets, terraceSetGeometryLegacy(), 'terrassets');
  }
  const decor = (detailed ? furniture.terraceDecorGeometry : terraceDecorGeometryLegacy)(all, surfaceY);
  if (decor) {
    glowMaterial = glowingMaterial();
    const dm = new THREE.Mesh(decor, glowMaterial);
    dm.name = 'terras-decor';
    dm.castShadow = dm.receiveShadow = true;
    group.add(dm);
  }
  // Lantaarntjes rond de parasols (leuven.site cafeLanterns): +1 draw call, 's avonds gloeiend; ?terras=0 = geen
  const lanterns = detailed ? terraceLanternGeometry(all, surfaceY) : null;
  if (lanterns) {
    glowMaterial ??= glowingMaterial();
    const lm = new THREE.Mesh(lanterns, glowMaterial);
    lm.name = 'terras-lantaarns';
    group.add(lm);
  }
  // Kramen staan alleen op marktdagen (lib/marketSchedule.js): onzichtbaar + botsing uit (`broken` slaat het grid over).
  const stallMeshes = group.children.filter((c) => c.name.startsWith('markt-'));
  // Omrijden (lib/softHit.js): kramen zakken scheef in, terrassets en -decor vallen om.
  const falls = [];
  const nSets = all.sets.length, nDecor = collisionPolygons.length - stalls.length - nSets;
  const stallPolys = collisionPolygons.slice(0, stalls.length), setPolys = collisionPolygons.slice(stalls.length, stalls.length + nSets);
  const decorPolys = collisionPolygons.slice(stalls.length + nSets);
  if (stalls.length) falls.push(createInstanceFall({ parts: stalls.map((_, i) => stallMeshes.map((m) => [m, i])), polys: stallPolys, mass: MASS.kraam, maxAngle: 0.4 }));
  if (nSets && setParts.every(Boolean)) falls.push(createInstanceFall({ parts: setParts, polys: setPolys, mass: MASS.terras }));
  else setPolys.forEach((p) => markSoft(p, MASS.terras));
  const dm = group.getObjectByName('terras-decor'), ranges = dm?.geometry.userData.itemRanges;
  const decorMass = [...(all.bistros ?? []).map(() => MASS.terras), ...(all.screens ?? []).map(() => MASS.hek), ...(all.planters ?? []).map(() => MASS.plantenbak), ...(all.heaters ?? []).map(() => MASS.terras)];
  if (dm && ranges?.length === nDecor) {
    const tilt = createVertexTilt(dm.geometry.attributes.position.array);
    ranges.forEach(([start, count, base], i) => tilt.add(i, start, count, base));
    decorPolys.forEach((p, i) => { p.mass = decorMass[i]; });
    falls.push(createFallGroup(nDecor, { polys: decorPolys, place: (i, angle = 0, dir = null) => { if (angle) tilt.apply(i, angle * (decorMass[i] >= MASS.plantenbak ? 0.3 : 1), dir); else tilt.restore(i); },
      touch: () => { dm.geometry.attributes.position.needsUpdate = true; dm.geometry.computeBoundingSphere(); } }));
  } else decorPolys.forEach((p, i) => markSoft(p, decorMass[i] ?? MASS.terras));
  let open = true;
  const hidden = new Set(); // kramen die een evenement (Winterstad, src/kerstmarkt.js) tijdelijk van het plein haalt
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const closedOff = () => { for (let i = 0; i < stallPolys.length; i++) if (!open || hidden.has(i)) stallPolys[i].broken = true; }; // reset/tidy zetten broken terug: dichte kramen blijven uit
  const fall = { step: (dt) => { for (const f of falls) f.step(dt); }, reset: () => { for (const f of falls) f.reset(); closedOff(); }, tidy: (x, z) => { for (const f of falls) f.tidy?.(x, z); closedOff(); } };
  const setOpen = (v) => {
    if (v === open) return;
    open = v;
    for (const m of stallMeshes) m.visible = v;
    for (const p of stallPolys) p.broken = !v;
  };
  /** Kramen met middelpunt in `rect` {minX,maxX,minZ,maxZ} weghalen (hide) of terugzetten; botsing volgt. */
  const hideStallsIn = (rect, hide) => {
    stalls.forEach((st, i) => {
      if (st.x < rect.minX || st.x > rect.maxX || st.z < rect.minZ || st.z > rect.maxZ || hidden.has(i) === hide) return;
      if (hide) hidden.add(i); else hidden.delete(i);
      for (const m of stallMeshes) { m.setMatrixAt(i, hide ? zero : stallM[i]); m.instanceMatrix.needsUpdate = true; }
      stallPolys[i].broken = hide || !open;
    });
  };
  return { group, collisionPolygons, stalls, terraces: all, glowMaterial, setOpen, hideStallsIn, fall, get open() { return open; } };
}

/** Parasoldoeken op de horecapleinen: crème, bordeaux, antraciet, flessengroen, marine. */
export const PARASOL_COLORS = furniture.PARASOL_COLORS;

/** Geometrie-onderdeel met vertexkleur en extra attribuut `tint` (1 = krijgt de instantiekleur) of `glow` (1 = gloeit 's avonds). */
function piece(geo, color, extra = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const col = new THREE.Color(color), n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const name of ['tint', 'glow']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n).fill(extra[name] ?? 0), 1));
  g.deleteAttribute('uv');
  return g;
}
const pbox = (w, h, d, x, y, z, color, extra) => piece(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, extra);
const pcyl = (rt, rb, h, x, y, z, color, seg = 8, extra) => piece(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), color, extra);

/** Stoel met de rug naar buiten op afstand `r` van het midden, kijkend naar richting `a` (rad, 0 = +z). */
function chairParts(r, a, color = '#2d2a26', seat = '#9c7444') {
  const parts = [
    pbox(0.42, 0.05, 0.42, 0, 0.45, 0, seat),
    pbox(0.42, 0.42, 0.04, 0, 0.68, -0.2, seat),
    pbox(0.04, 0.45, 0.04, -0.18, 0.225, 0.18, color), pbox(0.04, 0.45, 0.04, 0.18, 0.225, 0.18, color),
    pbox(0.04, 0.9, 0.04, -0.18, 0.45, -0.2, color), pbox(0.04, 0.9, 0.04, 0.18, 0.45, -0.2, color),
  ];
  for (const g of parts) { g.translate(0, 0, -r); g.rotateY(a); }
  return parts;
}

/** Terrasset (lokaal, voetpunt 0): parasol (doek getint per instantie), vierkante tafel, vier stoelen. */
export function terraceSetGeometryLegacy() {
  const parts = [
    pcyl(0.035, 0.035, 2.45, 0, 1.225, 0, '#d8d8d4', 6),
    piece(new THREE.ConeGeometry(PARASOL_R, 0.45, 8, 1, true).translate(0, 2.55, 0), '#ffffff', { tint: 1 }),
    pcyl(0.05, 0.05, 0.12, 0, 2.82, 0, '#d8d8d4', 6),
    pcyl(0.25, 0.3, 0.06, 0, 0.03, 0, '#3a3a3a', 8),
    pbox(0.75, 0.04, 0.75, 0, 0.74, 0, '#e8e4dc'),
    pcyl(0.05, 0.05, 0.72, 0.0, 0.36, 0.0, '#3a3a3a', 6),
  ];
  for (let k = 0; k < 4; k++) parts.push(...chairParts(SET_SIZE / 2 - 0.32, k * Math.PI / 2));
  return mergeGeometries(parts);
}

function placeParts(parts, x, y, z, rot, out) {
  (out.items ??= []).push([out.length, parts.length, x, y, z]); // omrijden: hoekpuntbereik per deel (furniture.mergeWithRanges)
  for (const g of parts) { g.rotateY(rot); g.translate(x, y, z); out.push(g); }
}

/** Alle losse terrasdelen in wereldcoördinaten samengevoegd: bistrotafels, windschermen, plantenbakken, heaters. */
export function terraceDecorGeometryLegacy({ bistros = [], screens = [], planters = [], heaters = [] }, yAt) {
  if (typeof yAt !== 'function') throw new Error('terraceDecorGeometry: yAt (grondhoogte, surfaceY) is verplicht');
  const out = [];
  for (const b of bistros) {
    placeParts([
      pcyl(0.3, 0.3, 0.03, 0, 0.74, 0, '#2a2a2a', 10), pcyl(0.035, 0.035, 0.72, 0, 0.36, 0, '#2a2a2a', 6),
      pcyl(0.2, 0.24, 0.04, 0, 0.02, 0, '#2a2a2a', 8),
      ...chairParts(0.55, -Math.PI / 2, '#1f1f1f', '#6f5a3a'), ...chairParts(0.55, Math.PI / 2, '#1f1f1f', '#6f5a3a'),
    ], b.x, yAt(b.x, b.z), b.z, b.rot, out);
  }
  for (const s of screens) {
    placeParts([
      pbox(s.len, 0.45, 0.32, 0, 0.225, 0, '#5b5650'),           // bak
      pbox(s.len - 0.1, 0.22, 0.26, 0, 0.55, 0, '#3f7a35'),      // groen
      pbox(s.len, 0.7, 0.03, 0, 0.95, -0.12, '#86a3ae'),        // windscherm (glas, mat)
      pbox(s.len, 0.04, 0.05, 0, 1.31, -0.12, '#2e2e2e'),       // bovenregel
    ], s.x, yAt(s.x, s.z), s.z, s.rot, out);
  }
  for (const p of planters) {
    placeParts([
      pbox(1.6, 0.5, 0.5, 0, 0.25, 0, '#5b5650'),
      pbox(1.5, 0.35, 0.42, 0, 0.66, 0, '#3f7a35'),
      pcyl(0.12, 0.18, 0.7, -0.5, 0.95, 0, '#4f8f3c', 6), pcyl(0.12, 0.18, 0.7, 0.5, 0.95, 0, '#4f8f3c', 6),
    ], p.x, yAt(p.x, p.z), p.z, p.rot, out);
  }
  for (const h of heaters) {
    placeParts([
      pcyl(0.22, 0.25, 0.08, 0, 0.04, 0, '#3a3a3a', 8),
      pcyl(0.04, 0.04, 2.0, 0, 1.0, 0, '#9a9a9a', 6),
      pcyl(0.1, 0.12, 0.35, 0, 2.0, 0, '#ff9a4a', 8, { glow: 1 }),   // brandkop
      pcyl(0.42, 0.08, 0.12, 0, 2.25, 0, '#9a9a9a', 10),             // reflectorkap
    ], h.x, yAt(h.x, h.z), h.z, 0, out);
  }
  return furniture.mergeWithRanges(out);
}

/** Instantiekleur alleen op onderdelen met tint = 1 (parasoldoek); de rest houdt zijn vertexkleur. */
function tintedMaterial() {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tint;')
      .replace('#include <color_vertex>', 'vColor = vec4( 1.0 );\n#ifdef USE_COLOR\n vColor.rgb *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, tint );\n#endif');
  };
  mat.customProgramCacheKey = () => 'terrace-tint';
  return windSway(mat, 'parasol'); // parasols wiegen mee met de wind (wind.js)
}

/** Vertexkleuren + emissive alleen waar glow = 1 (brandkop van de heaters); intensiteit volgt de dagcyclus. */
function glowingMaterial() {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow * vColor.rgb; // lantaarns/heaters gloeien in hun eigen kleur');
  };
  mat.customProgramCacheKey = () => 'terrace-glow';
  return mat;
}
