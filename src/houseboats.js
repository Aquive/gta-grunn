// Woonboten in de Groningse grachten: drie typen (ark, omgebouwd vrachtschip, moderne woonark), deterministisch
// per boot uit de OSM-rechthoek (x, z, rot, l, w). Alles wordt gemerged tot 3 meshes (romp/opbouw met vertex-kleur,
// donker glas, verlicht glas met emissive dat de dagcyclus 's nachts aanzet): +3 draw calls voor alle boten samen.
// Lokale assen: x = langs (boeg naar +x), z = dwars, y = omhoog vanaf de waterlijn (y = 0).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash01 } from './lib/quays.js';
import { GROUND } from './layers.js';

/** Celgrootte (m) waarin de woonboten tot meshes worden samengevoegd (frustum culling per cel). */
export const CELL = 320;
/** LOD-afstanden (m): volledig detail tot LOD_NEAR, dozen tot LOD_FAR_END (mist begint op 350 m, dicht op 1100 m). */
export const LOD_NEAR = 300, LOD_FAR_END = 800;
export const HB_TYPES = ['ark', 'schip', 'modern'];

const HULL = ['#1f3a2c', '#1a1c1e', '#233f66', '#8e2f27', '#6e5238', '#2d4a3e'];
const CABIN = ['#e8e2d2', '#8a6a48', '#3f6a4a', '#2f4f72', '#9a3b2e', '#d8c9a6', '#5d6b70', '#efece4'];
const ROOF = ['#3b3d40', '#8a9094', '#2c2e30', '#5c7a45', '#6b4a3a'];
const WOOD = ['#9a6b44', '#7d5636', '#4b3a2d', '#b08a5a'];
const LEAF = ['#4f7a3c', '#648a43', '#3d6a38', '#a05a6a'];
const WATERLINE = '#2a2d22'; // aanslag/alg op de waterlijn
const GLASS = '#2f404b', FRAME = '#e9e6dc', DARK = '#202326', WALK = '#7a6a52', RUST = '#7b4a30', BRASS = '#a8854a';

const pick = (arr, h) => arr[Math.min(arr.length - 1, Math.floor(h * arr.length))];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Typekeuze uit maten en positie (stabiel per boot). */
export function houseboatType(hb) {
  const asp = hb.l / Math.max(hb.w, 1), h = hash01(hb.x, hb.z, 3);
  if (hb.l < 9) return h < 0.6 ? 'ark' : 'modern';
  if (asp >= 4 && hb.l >= 14) return h < 0.62 ? 'schip' : h < 0.82 ? 'modern' : 'ark';
  if (asp <= 2.8) return h < 0.55 ? 'ark' : 'modern';
  return h < 0.4 ? 'ark' : h < 0.7 ? 'schip' : 'modern';
}

/**
 * Past de OSM-rechthoek in het water: alle steekpunten moeten in water liggen en niet bij een brug; zo niet, dan
 * wordt de boot kleiner gemaakt. Geeft de aangepaste boot terug of null (liggen over de kade / in een brug).
 */
export function fitHouseboat(hb, inWater, nearBridge = () => false) {
  const c = Math.cos(hb.rot), s = Math.sin(hb.rot);
  // OSM-rechthoek en watervlak liggen soms een paar meter uit elkaar: schuif dwars op de vaarrichting naar het water
  for (const sh of [0, 0.75, -0.75, 1.5, -1.5, 2.25, -2.25, 3, -3, 4.5, -4.5, 6, -6]) {
    const cx = hb.x - sh * s, cz = hb.z + sh * c;
    for (const [fl, fw] of [[1, 1], [1, 0.85], [0.9, 0.85], [0.85, 0.7], [0.7, 0.7]]) {
      const l = hb.l * fl, w = hb.w * fw, pts = [];
      for (const fa of [-0.48, -0.24, 0, 0.24, 0.48]) for (const fb of [-0.48, 0, 0.48]) pts.push([cx + fa * l * c - fb * w * s, cz + fa * l * s + fb * w * c]);
      if (pts.every(([x, z]) => inWater(x, z)) && !pts.some(([x, z]) => nearBridge(x, z))) return { ...hb, x: cx, z: cz, l, w };
    }
  }
  return null;
}

function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Verzamelaar van geometrie voor één boot (lokale ruimte). */
function parts() {
  const P = { body: [], glass: [], lit: [], far: [] };
  P.add = (g, color, list = 'body') => { P[list].push(paint(g, color)); };
  /** Alleen in het verre detailniveau (LOD): doos met onderkant y0, midden (x, z). */
  P.farBox = (w, h, d, x, y0, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y0 + h / 2, z); P.add(g, color, 'far'); };
  /** Doos met onderkant y0, midden (x, z). */
  P.box = (w, h, d, x, y0, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y0 + h / 2, z); P.add(g, color); };
  P.cyl = (r, h, x, y0, z, color, seg = 6) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.translate(x, y0 + h / 2, z); P.add(g, color); };
  /** Plat vlak tegen een wand: side 'z+','z-','x+','x-'; along = positie langs de wand, wall = halve wandafstand. */
  P.face = (geo, side, along, yc, wall, off, color, list = 'body') => {
    if (side === 'z-') geo.rotateY(Math.PI); else if (side === 'x+') geo.rotateY(Math.PI / 2); else if (side === 'x-') geo.rotateY(-Math.PI / 2);
    const sgn = side.endsWith('+') ? 1 : -1;
    if (side[0] === 'z') geo.translate(along, yc, sgn * (wall + off)); else geo.translate(sgn * (wall + off), yc, along);
    P.add(geo, color, list);
  };
  /** Raam met lichte kozijnrand; lit bepaalt of het glas 's nachts brandt. */
  P.window = (side, along, yc, wall, w, h, lit, frame = FRAME) => {
    P.face(new THREE.PlaneGeometry(w + 0.16, h + 0.16), side, along, yc, wall, 0.012, frame);
    P.face(new THREE.PlaneGeometry(w, h), side, along, yc, wall, 0.026, GLASS, lit ? 'lit' : 'glass');
  };
  P.porthole = (side, along, yc, wall, r, lit) => {
    P.face(new THREE.CircleGeometry(r + 0.06, 10), side, along, yc, wall, 0.012, BRASS);
    P.face(new THREE.CircleGeometry(r, 10), side, along, yc, wall, 0.026, GLASS, lit ? 'lit' : 'glass');
  };
  P.door = (side, along, y0, wall, color, hMax = 2.04) => {
    const h = Math.min(2.04, hMax);
    P.face(new THREE.PlaneGeometry(1.0, h), side, along, y0 + h / 2, wall, 0.012, FRAME);
    P.face(new THREE.PlaneGeometry(0.84, h - 0.08), side, along, y0 + h / 2 - 0.04, wall, 0.026, color);
  };
  /** Prisma langs x: profiel [[z, y], …] (gesloten), van x0 tot x1, onderkant op yBase. */
  P.prism = (profile, x0, x1, yBase, color) => {
    const sh = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 1 });
    g.rotateY(Math.PI / 2); // extrusie langs +x
    g.translate(x0, yBase, 0);
    P.add(g, color);
  };
  return P;
}

/** Dakvorm boven een opbouw: flat (met dakrand), curved (tonvormig), pitched (zadeldak). */
function roof(P, kind, x0, x1, hw, yTop, roofC, edgeC) {
  const ov = 0.16;
  if (kind === 'curved') {
    const rise = Math.min(0.55, hw * 0.4), pts = [[-hw - ov, 0]];
    for (let i = 0; i <= 8; i++) { const z = -hw + (2 * hw * i) / 8; pts.push([z, rise * (1 - (z / hw) ** 2) + 0.06]); }
    pts.push([hw + ov, 0]);
    P.prism(pts, x0 - ov, x1 + ov, yTop, roofC);
    return rise + 0.06;
  }
  if (kind === 'pitched') {
    const rise = Math.min(0.9, hw * 0.55);
    P.prism([[-hw - 0.22, 0], [0, rise], [hw + 0.22, 0]], x0 - 0.2, x1 + 0.2, yTop, roofC);
    return rise;
  }
  P.box(x1 - x0 + 0.4, 0.14, 2 * hw + 0.4, (x0 + x1) / 2, yTop, 0, edgeC); // dakrand
  P.box(x1 - x0 + 0.28, 0.05, 2 * hw + 0.28, (x0 + x1) / 2, yTop + 0.14, 0, roofC);
  return 0.19;
}

/** Opbouwhoogte van een dak (zelfde maten als roof()), om de boot onder een maximale hoogte te houden. */
export function roofRise(kind, hw) {
  return kind === 'curved' ? Math.min(0.55, hw * 0.4) + 0.06 : kind === 'pitched' ? Math.min(0.9, hw * 0.55) : 0.19;
}
/** Hoogte van de opbouw zodat de dakrand niet hoger komt dan `cap` boven de waterlijn (minimaal minH). */
export function fitCabinHeight(hc, yD, rise, cap, minH = 1.9) {
  return cap == null ? hc : Math.max(Math.min(hc, minH), Math.min(hc, cap - yD - rise));
}

function bike(P, x, y0, z, rot, color) {
  const parts2 = [];
  for (const dx of [-0.52, 0.52]) { const w = new THREE.CylinderGeometry(0.33, 0.33, 0.05, 8); w.rotateX(Math.PI / 2); w.translate(dx, 0.33, 0); parts2.push([w, '#191919']); }
  const bar = (len, ang, cx, cy) => { const b = new THREE.BoxGeometry(len, 0.04, 0.04); b.rotateZ(ang); b.translate(cx, cy, 0); parts2.push([b, color]); };
  bar(1.0, 0, 0, 0.62); bar(0.55, 1.0, -0.26, 0.5); bar(0.6, -0.9, 0.2, 0.55);
  const hbar = new THREE.BoxGeometry(0.04, 0.04, 0.5); hbar.translate(0.5, 0.95, 0); parts2.push([hbar, '#222']);
  const seat = new THREE.BoxGeometry(0.22, 0.05, 0.1); seat.translate(-0.4, 0.95, 0); parts2.push([seat, '#222']);
  for (const [g, c] of parts2) { g.rotateY(rot); g.translate(x, y0, z); P.add(g, c); }
}

function planter(P, x, y0, z, r, along = 0.9) {
  P.box(along, 0.3, 0.4, x, y0, z, '#6b4f36');
  P.box(along - 0.1, 0.28, 0.32, x, y0 + 0.3, z, pick(LEAF, r));
}

/** Reling langs x (twee kanten), van x0 tot x1 op hoogte y0. */
function rail(P, x0, x1, zHalf, y0, color) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.95));
  for (const s of [1, -1]) {
    for (let i = 0; i <= n; i++) P.box(0.04, 0.85, 0.04, x0 + ((x1 - x0) * i) / n, y0, s * zHalf, color);
    P.box(x1 - x0, 0.04, 0.04, (x0 + x1) / 2, y0 + 0.85, s * zHalf, color);
  }
}

/** Twee banden romp als doos: donkere waterlijnband en gekleurde romp, bovenkant op yD. */
function boxHull(P, L, W, yD, hullC) {
  P.box(L + 0.04, 0.85, W + 0.04, 0, -0.6, 0, WATERLINE);
  P.box(L, yD - 0.25, W, 0, 0.25, 0, hullC);
  P.farBox(L, yD + 0.35, W, 0, -0.1, 0, hullC);
}

const plan = (L, W, bowLen, sl = 1, sw = 1) => {
  const xs = (-L / 2) * sl, xb = (L / 2 - bowLen) * sl, xe = (L / 2) * sl, hw = (W / 2) * sw, c = 0.4, bl = bowLen * sl;
  const sh = new THREE.Shape();
  sh.moveTo(xs + c, -hw); sh.lineTo(xb, -hw); sh.quadraticCurveTo(xb + bl * 0.55, -hw, xe, 0);
  sh.quadraticCurveTo(xb + bl * 0.55, hw, xb, hw); sh.lineTo(xs + c, hw); sh.lineTo(xs, hw - c); sh.lineTo(xs, -hw + c);
  return sh;
};
const slab = (shape, y0, depth) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g; };

const litOf = (hb, a, b, k) => hash01(hb.x + a * 7.3 + b * 3.1, hb.z + a * 1.7, 50 + k) < 0.55;

// ---------------------------------------------------------------------------------------------------- typen

function buildArk(P, hb, L, W, r, qs) {
  const yD = 0.7, hullC = pick(HULL, r(1)), cabinC = pick(CABIN, r(2)), roofC = pick(ROOF, r(4));
  boxHull(P, L, W, yD, hullC);
  P.box(L - 0.1, 0.02, W - 0.1, 0, yD, 0, WALK);
  const hw = (W - 0.8) / 2, fore = Math.min(2.4, L * 0.25);
  const kind = r(7) < 0.4 ? 'flat' : r(7) < 0.75 ? 'curved' : 'pitched';
  const hc = fitCabinHeight(2.1 + r(6) * 0.7, yD, roofRise(kind, hw), P.cap);
  const x0 = -L / 2 + 0.35, x1 = L / 2 - fore, mid = (x0 + x1) / 2;
  P.box(x1 - x0, hc, 2 * hw, mid, yD, 0, cabinC);
  P.farBox(x1 - x0, hc + 0.2, 2 * hw, mid, yD, 0, cabinC);
  const edgeC = r(8) < 0.5 ? FRAME : '#2c2e30';
  const rise = roof(P, kind, x0, x1, hw, yD + hc, roofC, edgeC);
  // ramen en deur
  const n = Math.max(1, Math.floor((x1 - x0 - 0.6) / 1.7)), step = (x1 - x0) / n;
  const doorSlot = Math.floor(r(9) * n), doorSide = qs || (r(10) < 0.5 ? 1 : -1);
  for (const s of [1, -1]) {
    const side = s > 0 ? 'z+' : 'z-';
    for (let i = 0; i < n; i++) {
      const along = x0 + step * (i + 0.5);
      if (i === doorSlot && s === doorSide) P.door(side, along, yD, hw, pick(HULL, r(11)), hc - 0.1);
      else P.window(side, along, yD + hc * 0.56, hw, 1.05, 1.0, litOf(hb, i, s, 1));
    }
  }
  if (W > 3.6) P.window('x-', 0, yD + hc * 0.56, -x0, 0.9, 0.9, litOf(hb, 9, 1, 2)); // achterwand (wall = |x0|)
  // schoorsteen en dakdetail
  P.cyl(0.08, 0.9, x0 + (x1 - x0) * (0.25 + r(12) * 0.4), yD + hc + rise - 0.1, hw * 0.3, '#2a2c2e');
  P.cyl(0.13, 0.05, x0 + (x1 - x0) * 0.5, yD + hc + rise + 0.7, hw * 0.3, '#2a2c2e');
  // voordek: planten, fietsen, reling
  const fx = L / 2 - fore / 2;
  if (r(13) < 0.8) planter(P, x1 + 0.5, yD, W / 2 - 0.45, r(14));
  if (r(15) < 0.6) planter(P, x1 + 0.5, yD, -W / 2 + 0.45, r(16));
  const bikes = r(17) < 0.35 ? 0 : r(17) < 0.75 ? 1 : 2;
  for (let b = 0; b < bikes; b++) bike(P, fx + 0.1, yD, (b ? -1 : 1) * (W / 2 - 1.0 - b * 0.1) * 0.55, b ? 0.2 : -0.1, pick(['#6b7c85', '#9a3b2e', '#1f3a66', '#c9b037'], r(18 + b)));
  if (r(20) < 0.6) rail(P, x1 + 0.1, L / 2 - 0.1, W / 2 - 0.12, yD, '#e9e6dc');
  P.box(0.5, 0.35, 0.9, x0 - 0.15, yD, 0, '#5a4636'); // stapel hout/vuilnisbak bij de achterdeur
  return { yD, hcMax: hc };
}

function buildSchip(P, hb, L, W, r, qs) {
  const yD = 0.55, hullC = pick(HULL, r(1)), cabinC = pick(CABIN, r(2)), roofC = pick(ROOF, r(4));
  const bowLen = Math.min(4.2, L * 0.24), xs = -L / 2, xb = L / 2 - bowLen;
  P.add(slab(plan(L, W, bowLen, 1.015, 1.015), -0.6, 0.85), WATERLINE);
  P.add(slab(plan(L, W, bowLen), -0.1, yD + 0.1), hullC, 'far');
  P.add(slab(plan(L, W, bowLen), 0.25, yD - 0.25), hullC);
  P.add(slab(plan(L, W, bowLen, 0.97, 0.94), yD, 0.02), WALK);
  const ring = plan(L, W, bowLen);
  ring.holes.push(new THREE.Path(plan(L, W, bowLen, 0.975, 0.93).getPoints(6)));
  P.add(slab(ring, yD, 0.3), hullC);
  // roest en schrammen op de romp
  if (r(70) < 0.65) for (let i = 0; i < 3; i++) for (const s of [1, -1]) if (r(71 + i + (s > 0 ? 5 : 0)) < 0.5) P.box(0.5 + r(80 + i) * 0.9, 0.18, 0.03, xs + 2 + (xb - xs - 4) * r(81 + i), 0.3, s * (W / 2 + 0.01), RUST);
  // stuurhuis achter
  const swW = W * 0.56 / 2, sx = xs + 0.55, sL = 2.3, sh = fitCabinHeight(1.55, yD, 0.19, P.cap, 1.3);
  P.box(sL, sh, 2 * swW, sx + sL / 2, yD, 0, cabinC);
  P.farBox(sL, sh + 0.2, 2 * swW, sx + sL / 2, yD, 0, cabinC);
  roof(P, 'flat', sx, sx + sL, swW, yD + sh, roofC, r(8) < 0.5 ? FRAME : '#2c2e30');
  P.window('x+', 0, yD + sh * 0.6, sx + sL, 1.05, 0.62, litOf(hb, 1, 1, 3));
  P.window('x-', 0, yD + sh * 0.6, -(sx), 0.9, 0.6, litOf(hb, 2, 1, 3));
  for (const s of [1, -1]) P.window(s > 0 ? 'z+' : 'z-', sx + sL * 0.6, yD + sh * 0.6, swW, 0.8, 0.6, litOf(hb, 3, s, 3));
  // roef (lage opbouw) met patrijspoorten
  const rx0 = sx + sL + 0.6, rx1 = Math.min(xb - 1.6, rx0 + L * 0.44);
  if (rx1 - rx0 > 2.2) {
    const rw = W * 0.31, kind = r(10) < 0.5 ? 'curved' : 'flat', rh = fitCabinHeight(0.95 + r(9) * 0.3, yD, roofRise(kind, rw), P.cap, 0.8);
    const roefC = r(11) < 0.5 ? cabinC : pick(CABIN, r(12));
    P.box(rx1 - rx0, rh, 2 * rw, (rx0 + rx1) / 2, yD, 0, roefC);
    P.farBox(rx1 - rx0, rh + 0.2, 2 * rw, (rx0 + rx1) / 2, yD, 0, roefC);
    const rise = roof(P, kind, rx0, rx1, rw, yD + rh, roofC, FRAME);
    const k = Math.max(2, Math.floor((rx1 - rx0 - 0.5) / 1.2));
    for (let i = 0; i < k; i++) for (const s of [1, -1]) P.porthole(s > 0 ? 'z+' : 'z-', rx0 + 0.45 + ((rx1 - rx0 - 0.9) * i) / Math.max(1, k - 1), yD + rh * 0.55, rw, 0.17, litOf(hb, i, s, 4));
    P.cyl(0.08, 1.1, (rx0 + rx1) / 2, yD + rh + rise - 0.1, rw * 0.25, '#2a2c2e');
    P.cyl(0.13, 0.05, (rx0 + rx1) / 2, yD + rh + rise + 0.95, rw * 0.25, '#2a2c2e');
  }
  // voordek: luik, reling, optioneel mast en fiets
  P.box(1.1, 0.28, 0.9, xb - 0.6, yD, 0, DARK);
  rail(P, rx1 + 0.4 < xb - 0.2 ? rx1 + 0.4 : xb - 1.0, xb + 0.8, W / 2 - 0.22, yD + 0.3, '#e9e6dc');
  if (r(60) < 0.35) {
    P.cyl(0.09, 5.5, xb - 1.9, yD, 0, '#5a4636', 6);
    P.box(2.6, 0.07, 0.07, xb - 3.1, yD + 1.7, 0, '#5a4636');
  }
  if (r(61) < 0.4) bike(P, rx1 + 0.9, yD, 0.0, 0.0, '#6b7c85');
  return { yD };
}

function buildModern(P, hb, L, W, r, qs) {
  const yD = 0.6, hullC = r(1) < 0.6 ? '#2c2e30' : pick(HULL, r(2)), wood = pick(WOOD, r(3)), roofC = pick(ROOF, r(4));
  boxHull(P, L, W, yD, hullC);
  P.box(L - 0.1, 0.02, W - 0.1, 0, yD, 0, WALK);
  const hw = (W - 0.6) / 2, hc = fitCabinHeight(2.5 + r(6) * 0.4, yD, 0.19, P.cap), x0 = -L / 2 + 0.3, x1 = L / 2 - Math.min(2.0, L * 0.22);
  P.box(x1 - x0, hc, 2 * hw, (x0 + x1) / 2, yD, 0, wood);
  P.farBox(x1 - x0, hc + 0.19, 2 * hw, (x0 + x1) / 2, yD, 0, wood);
  // plint en gevelbekleding: donkere voegen als verticale latten
  const nb = Math.floor((x1 - x0) / 0.9);
  for (let i = 1; i < nb; i++) for (const s of [1, -1]) P.box(0.04, hc - 0.2, 0.02, x0 + ((x1 - x0) * i) / nb, yD + 0.1, s * (hw + 0.012), '#3a2e24');
  const edge = r(8) < 0.5 ? '#2c2e30' : FRAME;
  const rise = roof(P, 'flat', x0, x1, hw, yD + hc, roofC, edge);
  // grote glaspartijen
  const gw = 2.1, n = Math.max(1, Math.floor((x1 - x0 - 0.6) / (gw + 0.5))), step = (x1 - x0) / n, doorSlot = Math.floor(r(9) * n);
  const doorSide = qs || (r(10) < 0.5 ? 1 : -1);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const side = s > 0 ? 'z+' : 'z-', along = x0 + step * (i + 0.5);
    if (i === doorSlot && s === doorSide) P.door(side, along, yD, hw, '#2c2e30', hc - 0.1);
    else P.window(side, along, yD + hc * 0.55, hw, gw, hc * 0.62, litOf(hb, i, s, 5), '#2c2e30');
  }
  P.window('x+', 0, yD + hc * 0.5, x1, 2 * hw - 0.7, hc * 0.7, litOf(hb, 8, 1, 5), '#2c2e30'); // glazen kopgevel naar het terras
  P.window('x-', 0, yD + hc * 0.55, -x0, 1.0, 1.0, litOf(hb, 9, 1, 5), '#2c2e30');
  // dakopbouw (tweede laag) bij lange boten
  if (L > 11 && r(11) < 0.45 && (P.cap == null || P.cap > yD + hc + 2.4)) {
    const ux0 = x0 + 0.5, ux1 = ux0 + (x1 - x0) * 0.5, uw = hw - 0.6, uh = 1.9, uy = yD + hc + 0.19;
    P.box(ux1 - ux0, uh, 2 * uw, (ux0 + ux1) / 2, uy, 0, pick(WOOD, r(12)));
    roof(P, 'flat', ux0, ux1, uw, uy + uh, roofC, edge);
    for (const s of [1, -1]) P.window(s > 0 ? 'z+' : 'z-', (ux0 + ux1) / 2, uy + uh * 0.55, uw, (ux1 - ux0) * 0.6, uh * 0.55, litOf(hb, 12, s, 6), '#2c2e30');
  } else if (r(13) < 0.5) {
    P.box(1.3, 0.05, 0.9, x0 + 1.5, yD + hc + rise, 0, '#1d2733'); // zonnepaneel
  }
  // terras voor: planten, fietsen
  planter(P, x1 + 0.5, yD, W / 2 - 0.4, r(14), 1.2);
  if (r(15) < 0.5) planter(P, x1 + 0.5, yD, -W / 2 + 0.4, r(16), 1.2);
  if (r(17) < 0.55) bike(P, x1 + 1.0, yD, 0, 0.1, pick(['#1f3a66', '#9a3b2e', '#6b7c85'], r(18)));
  P.box(0.5, 0.4, 0.5, x1 + 0.7, yD, -0.7 * (W / 2 - 0.5), '#6b4f36');
  if (r(19) < 0.5) rail(P, x1 + 0.1, L / 2 - 0.1, W / 2 - 0.12, yD, '#2c2e30');
  return { yD };
}

const BUILDERS = { ark: buildArk, schip: buildSchip, modern: buildModern };

/** Loopplank, stootwillen en rotatie voor één boot → lokale geometrie in P. */
function finish(P, hb, L, W, yD, qs, quayDist, topY, type) {
  if (qs) {
    const z0 = W / 2 - 0.25, z1 = quayDist + 0.06, dz = z1 - z0, dy = topY - yD;
    if (dz > 0.4 && dy > -0.3 && dy < 3) {
      const len = Math.hypot(dz, dy), g = new THREE.BoxGeometry(0.75, 0.06, len);
      g.rotateX(-Math.atan2(dy, dz));
      g.translate(0, (yD + topY) / 2, (z0 + z1) / 2);
      if (qs < 0) g.rotateY(Math.PI);
      const ax = hash01(hb.x, hb.z, 90) - 0.5, off = ax * (L * 0.4);
      g.translate(off, 0, 0);
      P.add(g, WALK);
    }
    const nf = Math.floor(L / 3.5);
    for (let i = 0; i < nf; i++) {
      const x = -L / 2 + (L * (i + 0.5)) / nf;
      if (type === 'schip' && x > L / 2 - 4.5) continue;
      P.cyl(0.1, 0.55, x, 0.02, qs * (W / 2 + 0.1), DARK);
    }
  }
}

/**
 * Bouwt alle woonboten tot drie meshes. `ctx`: level(x, z) = waterpeil, inWater(x, z), nearBridge(x, z) en optioneel
 * quayTop(x, z) = kadehoogte (met oprit).
 * Geeft { meshes, lods, count, skipped, types, glow }; `lods` zijn de objecten die in de scène horen (per cel een THREE.LOD) — `glow` is het verlichte-glasmateriaal voor de dagcyclus.
 */
export function buildHouseboats(list, ctx) {
  const cellSize = ctx.cell ?? CELL;
  const cells = new Map(); // celsleutel → { body, glass, lit }
  const cellOf = (x, z) => { const k = `${Math.floor(x / cellSize)},${Math.floor(z / cellSize)}`; let c = cells.get(k); if (!c) cells.set(k, c = { key: k, body: [], glass: [], lit: [], far: [], sx: 0, sz: 0, n: 0 }); return c; };
  const types = { ark: 0, schip: 0, modern: 0 };
  let count = 0, skipped = 0;
  for (const raw of list) {
    const fit = fitHouseboat(raw, ctx.inWater, ctx.nearBridge);
    if (!fit) { skipped++; continue; }
    const hb = fit, type = houseboatType(hb), r = (k) => hash01(hb.x, hb.z, k);
    const L = clamp(hb.l, 6, 28), W = clamp(hb.w, 2.6, 7);
    const flip = r(5) < 0.5, phi = -hb.rot + (flip ? Math.PI : 0);
    const toWorld = (a, b) => [hb.x + a * Math.cos(phi) + b * Math.sin(phi), hb.z - a * Math.sin(phi) + b * Math.cos(phi)];
    // kadezijde: kant waar het water het eerst ophoudt
    const dist = (s) => {
      for (let d = W / 2 + 0.3; d < W / 2 + 7; d += 0.25) {
        const [x, z] = toWorld(0, s * d);
        if (ctx.inWater(x, z)) continue;
        let lo = Math.max(W / 2, d - 0.25), hi = d; // waterrand tot op ~1 cm nauwkeurig: de loopplank mag de kademuur niet insnijden
        for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2, [mx, mz] = toWorld(0, s * m); if (ctx.inWater(mx, mz)) lo = m; else hi = m; }
        return hi;
      }
      return Infinity;
    };
    const dp = dist(1), dn = dist(-1), qs = Math.min(dp, dn) < W / 2 + 6 ? (dp <= dn ? 1 : -1) : 0, quayDist = qs > 0 ? dp : dn;
    const y = ctx.level(hb.x, hb.z);
    const P = parts();
    // dakrand niet hoger dan ~0,35 m boven de kade (boezempeil verschilt per zone: 0,5–3 m onder de kade)
    const qTopHere = ctx.quayTop ? ctx.quayTop(...(qs ? toWorld(0, qs * (quayDist + 0.06)) : [hb.x, hb.z])) : GROUND;
    P.cap = qTopHere - y + 0.35;
    const { yD } = BUILDERS[type](P, hb, L, W, r, qs);
    // loopplank naar de kade: die ligt bij een brugoprit hoger (ctx.quayTop = GROUND + lift), anders op GROUND
    const [qx, qz] = qs ? toWorld(0, qs * (quayDist + 0.06)) : [hb.x, hb.z];
    finish(P, hb, L, W, yD, qs, quayDist, (ctx.quayTop ? ctx.quayTop(qx, qz) : GROUND) - y, type);
    const cell = cellOf(hb.x, hb.z);
    cell.sx += hb.x; cell.sz += hb.z; cell.n++;
    for (const k of ['body', 'glass', 'lit', 'far']) for (const g of P[k]) { g.rotateY(phi); g.translate(hb.x, y, hb.z); cell[k].push(g); }
    types[type]++; count++;
  }
  const mk = (geos, mat, name, c) => {
    if (!geos.length) return null;
    for (const g of geos) if (!g.attributes.glow) g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(g.userData.lit ? 1 : 0), 1));
    const geo = mergeGeometries(geos, false);
    geo.translate(-c.cx, 0, -c.cz); // lokaal t.o.v. het celmidden, want THREE.LOD meet de afstand tot zijn positie
    const key = c.key, m = new THREE.Mesh(geo, mat);
    m.name = name; m.userData.cell = key; m.receiveShadow = true;
    return m;
  };
  // één materiaal: verlicht glas draagt vertex-attribuut `glow` = 1, de emissive (dagcyclus) geldt alleen daar
  const glow = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, emissive: '#ffc46a', emissiveIntensity: 0 });
  glow.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vGlow;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, vGlow);');
  };
  glow.customProgramCacheKey = () => 'houseboat-glow';
  const bodyMat = glow;
  // per cel een LOD: dichtbij alle detail (2 meshes: romp+donker glas, verlicht glas), op afstand dozen (1 mesh),
  // verder dan LOD_FAR_END niets (mist is dan al dicht). three culled elke cel op zijn omhullende bol.
  const meshes = [], lods = [];
  for (const c of cells.values()) {
    c.cx = c.sx / c.n; c.cz = c.sz / c.n;
    for (const g of c.lit) g.userData.lit = true;
    const near = [mk([...c.body, ...c.glass, ...c.lit], bodyMat, 'woonboten', c)].filter(Boolean);
    const far = mk(c.far, bodyMat, 'woonboten-ver', c);
    if (!near.length) continue;
    meshes.push(...near, far);
    const lod = new THREE.LOD();
    lod.name = 'woonboten-lod'; lod.userData.cell = c.key; lod.position.set(c.cx, 0, c.cz);
    const nearG = new THREE.Group(); nearG.add(...near);
    lod.addLevel(nearG, 0);
    lod.addLevel(far ?? new THREE.Group(), ctx.lodNear ?? LOD_NEAR);
    lod.addLevel(new THREE.Group(), ctx.lodFar ?? LOD_FAR_END);
    lods.push(lod);
  }
  return { meshes: meshes.filter(Boolean), lods, count, skipped, types, glow };
}
