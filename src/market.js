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
import { rowMarket, kindOf, marketPhase } from './lib/marketLayout.js';
import { stallFrameGeometry, canopyGeometry, batchGeometries, VAN_TINTS, signCells, signAtlas, signMaterial, BANNER_AT, PRICE_AT } from './marketStalls.js';
import { createMarketLife } from './marketLife.js';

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
export const FOUNTAIN_CLEARANCE = 1.45 + 1.5; // bakrand (r ≈ 1,45 m, zoals lib/kerstmarkt.js clearOfFountains) + looppad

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
  // Fonteinen (city.props kind 'fountain'): kraam minstens FOUNTAIN_CLEARANCE m van het midden.
  const fountains = (city.props ?? []).filter((p) => p.kind === 'fountain').map((f) => ({ p: [f.x, f.z], box: polyBox([[f.x, f.z]], FOUNTAIN_CLEARANCE) }));
  return { roads, buildings, trees, fountains };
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
  for (const f of obstacles.fountains ?? []) {
    if (!boxesTouch(box, f.box)) continue;
    if (polylineDistance(rect, [f.p, f.p]) < FOUNTAIN_CLEARANCE) return false;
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

const CANOPY_COLORS = ['#d23a2f', '#2f9a4a', '#2f5fb8', '#ffffff'];
/** Luifelkleur voor kraam i: rood-wit, groen-wit, blauw-wit of effen wit (deterministisch; effen wit komt het meest voor). */
export function stallStyle(i) { const h = hash01(i * 7 + 3); return h < 0.4 ? 3 : Math.floor((h - 0.4) / 0.6 * 3); }

/** Hindernissen binnen `box` (+marge): scheelt bij het indelen van een plein ~10× rekenwerk. */
function obstaclesIn(ob, box, pad = 10) {
  const b = { minX: box.minX - pad, maxX: box.maxX + pad, minZ: box.minZ - pad, maxZ: box.maxZ + pad };
  const f = (list) => (list ?? []).filter((o) => boxesTouch(o.box, b));
  return { roads: f(ob.roads), buildings: f(ob.buildings), trees: f(ob.trees), fountains: f(ob.fountains) };
}

/** Kramen, verkoopwagens, busjes en aanhangers van de warenmarkt (Vismarkt: lib/marketLayout.js rowMarket; Grote Markt: placeStalls). */
export function marketLayout(city, obstacles = createObstacles(city)) {
  const find = (name) => city.plazas?.find((p) => p.name === name);
  const vis = find('Vismarkt'), gm = find('Grote Markt');
  const out = { stalls: [], vehicles: [], walks: [], stacks: [] };
  if (vis) {
    const ob = obstaclesIn(obstacles, polyBox(vis.polygon));
    const fits = (r) => r.slice(0, 4).every((c) => pointInPolygon(c, vis.polygon)) && isClear(r, ob, CLEARANCE);
    const L = rowMarket(vis.polygon, { axis: pcaAxis(vis.polygon), fits });
    out.stalls.push(...L.stalls); out.vehicles.push(...L.vehicles); out.walks.push(...L.walks); out.stacks.push(...L.stacks);
  }
  if (gm) {
    const ob = obstaclesIn(obstacles, polyBox(gm.polygon));
    const g = placeStalls(gm.polygon, { obstacles: ob, axis: [0, 1], blocks: 2, region: GROTE_MARKT_REGION, clearance: GROTE_MARKT_CLEARANCE, maxStalls: GROTE_MARKT_MAX });
    // Grote Markt: meer groente/fruit en bloemen, dezelfde kraamstijl; soort per plek deterministisch.
    g.forEach((st, i) => out.stalls.push({ x: st.x, z: st.z, rot: st.rot, kind: kindOf(5000 + i), type: 'stall', w: STALL_W, d: STALL_D }));
    if (g.length) out.stacks.push({ x: g[0].x, z: g[0].z, rot: g[0].rot });
  }
  return out;
}

/** Kraam-onderdelen: instanced frame + zeilen, één BatchedMesh (waren, wagens, busjes, stapels), opschriften. */
function buildStallMeshes(group, layout) {
  const { stalls, vehicles, stacks } = layout;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const at = (x, y, z, ry = 0) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one).clone();
  const ground = (o) => surfaceY(o.x, o.z);
  const kramen = stalls.map((s, i) => [s, i]).filter(([s]) => s.type === 'stall');
  const kraamM = kramen.map(([s]) => at(s.x, ground(s), s.z, s.rot));
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const frame = instanced(stallFrameGeometry(), std({ vertexColors: true }), kraamM, null, 'markt-kramen');
  const canopy = instanced(canopyGeometry(), canopyMaterial(), kraamM, kramen.map(([, i]) => new THREE.Color(CANOPY_COLORS[stallStyle(i)])), 'markt-kappen');
  group.add(frame, canopy);

  // BatchedMesh: één draw call voor alle waren, verkoopwagens, busjes, aanhangers en stapels
  const geos = batchGeometries();
  let verts = 0;
  for (const g of Object.values(geos)) verts += g.attributes.position.count;
  const nInst = stalls.length + vehicles.length + stacks.length;
  const batch = new THREE.BatchedMesh(Math.max(nInst, 1), verts, 0, std({ vertexColors: true, roughness: 0.75 }));
  batch.name = 'markt-batch';
  batch.castShadow = batch.receiveShadow = true;
  batch.frustumCulled = false; // omvallende kramen verplaatsen instances
  const geoId = {};
  for (const [k, g] of Object.entries(geos)) geoId[k] = batch.addGeometry(g);
  const white = new THREE.Color('#ffffff');
  const add = (key, mx, color = white) => { const id = batch.addInstance(geoId[key]); batch.setMatrixAt(id, mx); batch.setColorAt(id, color); return id; };
  const stallM = stalls.map((s) => at(s.x, ground(s), s.z, s.rot));
  const goodsId = stalls.map((s, i) => add(s.type === 'truck' ? `truck:${s.kind === 'kaas' ? 'kaas' : 'vis'}` : `goods:${s.kind}`, stallM[i]));
  const vehicleId = vehicles.map((v) => add(v.type, at(v.x, ground(v), v.z, v.rot), new THREE.Color(VAN_TINTS[v.tint % VAN_TINTS.length])));
  const stackId = stacks.map((s, k) => add('stack', at(s.x, ground(s), s.z, s.rot + (k % 2) * 0.15)));
  group.add(batch);

  // Opschriften: kraambord + prijsbordjes, één InstancedMesh met atlascel per instantie
  const cells = signCells();
  const signs = [];   // {stall, mx, cell}
  const local = new THREE.Matrix4(), rx = new THREE.Matrix4();
  stalls.forEach((s, i) => {
    const t = s.type === 'truck' ? 'truck' : 'stall';
    const put = ([x, y, z, w, h, tilt], cell) => {
      local.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, 1));
      if (tilt) local.multiply(rx.makeRotationX(tilt));
      signs.push({ stall: i, mx: stallM[i].clone().multiply(local), cell });
    };
    const b = cells.banner[s.kind], p = cells.price[s.kind];
    put(BANNER_AT[t], b[Math.floor(hash01(i * 19 + 2) * b.length)]);
    PRICE_AT[t].forEach((spot, k) => put(spot, p[Math.floor(hash01(i * 23 + k * 7) * p.length)]));
  });
  let sign = null;
  if (signs.length && typeof document !== 'undefined') {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(signs.map((s) => s.cell)), 1));
    sign = instanced(geo, signMaterial(signAtlas(cells.list)), signs.map((s) => s.mx), null, 'markt-opschrift');
    sign.castShadow = false;
    group.add(sign);
  }
  // Per kraam/wagen de instances die meebewegen (omvallen, wegzetten)
  const parts = stalls.map((s, i) => [[batch, goodsId[i]]]);
  kramen.forEach(([, i], k) => parts[i].unshift([frame, k], [canopy, k]));
  if (sign) signs.forEach((s, k) => parts[s.stall].push([sign, k]));
  return { parts, batch, vehicleId, stackId, goodsId, frame, canopy, sign, instM: (m, k) => (m === sign ? signs[k].mx : kraamM[k]) };
}

export function buildMarket(city) {
  const group = new THREE.Group();
  const obstacles = createObstacles(city);
  const layout = marketLayout(city, obstacles);
  const all_ = layout.stalls;
  const kraamIdx = all_.map((s, i) => i).filter((i) => all_[i].type === 'stall');
  // Kramen vallen om (zacht); verkoopwagens, busjes en aanhangers blokkeren als auto's.
  const stalls = kraamIdx.map((i) => all_[i]);
  const collisionPolygons = stalls.map((s) => stallRect(s.x, s.z, s.rot));
  const solidPolys = [
    ...all_.filter((s) => s.type === 'truck').map((s) => Object.assign(stallRect(s.x, s.z, s.rot, s.w, s.d), { stallIndex: all_.indexOf(s) })),
    ...layout.vehicles.map((v) => stallRect(v.x, v.z, v.rot, v.w, v.d)),
  ];
  const meshes = buildStallMeshes(group, layout);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const at = (x, y, z, ry = 0) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, ry, 0)), one).clone();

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
  const { parts, batch, vehicleId, stackId, goodsId, frame, canopy, sign } = meshes;
  // Omrijden (lib/softHit.js): kramen zakken scheef in, terrassets en -decor vallen om.
  const falls = [];
  const nSets = all.sets.length, nDecor = collisionPolygons.length - stalls.length - nSets;
  const stallPolys = collisionPolygons.slice(0, stalls.length), setPolys = collisionPolygons.slice(stalls.length, stalls.length + nSets);
  const decorPolys = collisionPolygons.slice(stalls.length + nSets);
  if (stalls.length) falls.push(createInstanceFall({ parts: kraamIdx.map((j) => parts[j]), polys: stallPolys, mass: MASS.kraam, maxAngle: 0.4 }));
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
  collisionPolygons.push(...solidPolys); // wagens en busjes: na de zachte delen (indices hierboven tellen niet mee)

  let open = true, goodsOut = true;
  const hidden = new Set(); // index in layout.stalls: kramen die een evenement (Winterstad, src/kerstmarkt.js) tijdelijk weghaalt
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const refresh = () => {
    all_.forEach((s, j) => batch.setVisibleAt(goodsId[j], open && !hidden.has(j) && (s.type === 'truck' || goodsOut)));
    for (const id of vehicleId) batch.setVisibleAt(id, open);
    for (const id of stackId) batch.setVisibleAt(id, !open);
    for (const p of solidPolys) p.broken = !open || hidden.has(p.stallIndex);
  };
  const closedOff = () => { for (let i = 0; i < stallPolys.length; i++) if (!open || hidden.has(kraamIdx[i])) stallPolys[i].broken = true; }; // reset/tidy zetten broken terug: dichte kramen blijven uit
  const fall = { step: (dt) => { for (const f of falls) f.step(dt); }, reset: () => { for (const f of falls) f.reset(); closedOff(); }, tidy: (x, z) => { for (const f of falls) f.tidy?.(x, z); closedOff(); } };
  const setOpen = (v) => {
    if (v === open) return;
    open = v;
    for (const m of [frame, canopy, sign]) if (m) m.visible = v;
    for (const p of stallPolys) p.broken = !v;
    closedOff();
    refresh();
  };
  /** Kramen met middelpunt in `rect` {minX,maxX,minZ,maxZ} weghalen (hide) of terugzetten; botsing volgt. */
  const hideStallsIn = (rect, hide) => {
    let changed = false;
    all_.forEach((st, j) => {
      if (st.x < rect.minX || st.x > rect.maxX || st.z < rect.minZ || st.z > rect.maxZ || hidden.has(j) === hide) return;
      if (hide) hidden.add(j); else hidden.delete(j);
      changed = true;
      for (const [m, k] of parts[j]) {
        if (m.isBatchedMesh) continue; // waren/wagen: zichtbaarheid via refresh
        m.setMatrixAt(k, hide ? zero : meshes.instM(m, k)); m.instanceMatrix.needsUpdate = true;
      }
      const k = kraamIdx.indexOf(j);
      if (k >= 0) stallPolys[k].broken = hide || !open;
    });
    if (changed) refresh();
  };
  // Kooplui, klanten en wandelaars (src/marketLife.js, gedeelde mensen)
  const life = typeof document === 'undefined' ? null : createMarketLife({ stalls: all_, walks: layout.walks, stallShown: (j) => !hidden.has(j) });
  /** Per frame: waren uitgestald (opbouw/afbouw zonder waren) en het leven op de markt. */
  const update = ({ hours, player, dt = 0, paused = false } = {}) => {
    const g = marketPhase(hours ?? 12).goods;
    if (g !== goodsOut) { goodsOut = g; refresh(); }
    life?.update({ open, hours: hours ?? 12, player, dt, paused });
  };
  refresh();
  return { group, collisionPolygons, obstaclePolys: [...stallPolys, ...solidPolys], stalls, layout, life, terraces: all, glowMaterial, setOpen, hideStallsIn, update, fall, get open() { return open; } };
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
