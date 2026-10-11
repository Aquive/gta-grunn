import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundY as surfaceY } from './lib/surface.js';
import {
  HOOGKERK_TARGET, createHorseSim, footfalls, hoofGain, horsePose, nearestRoadPath, parseHorseParam, pickKerkstraat,
} from './lib/horse.js';

// Haflinger met amazone in de Kerkstraat (Hoogkerk). Eén SkinnedMesh met vertexkleuren en starre botten (paard, zadel,
// roze schabrak, hoofdstel, teugels, cap, paardenstaart, laarzen) + één SkinnedMesh voor de amazone (Kenney-figuur,
// in rijhouding gezet met 2-bot-IK en daarna statisch gebakken, met eigen geschilderde skin) = 2 draw calls.
// Teugels: voorkant hangt aan het hoofdbot, achterkant aan het ruiterbot, dus ze rekken mee met het hoofdknikken.
// Debug: ?horse=1 (bij de spawn) of ?horse=x,z (dichtstbijzijnde weg), &horsestill=<fase>&horseh=<heading> (stil).

const COL = {
  coat: '#b86522', coatDark: '#a3561b', coatLight: '#c97a35', muzzle: '#8a6249', flax: '#f0dcae', flax2: '#e2c58c',
  hoof: '#3a302b', white: '#f6f1e7', eye: '#17100c', nostril: '#2a1c16',
  leather: '#4a2b17', leatherDark: '#2e1b10', pink: '#f07db0', padRim: '#fde7f0', metal: '#c9ccd2',
  helmet: '#1c2233', hair: '#2b1712', boot: '#141210',
};

// ---------- botten (rustpositie in modelruimte: y omhoog, vooruit = −z, rechts = +x)
const BONES = [
  ['root', null, [0, 0, 0]],
  ['body', 'root', [0, 1.0, 0]],
  ['neck', 'body', [0, 1.2, -0.6]],
  ['head', 'neck', [0, 1.7, -0.96]],
  ['tail', 'body', [0, 1.28, 0.8]],
  ['FLu', 'body', [-0.155, 0.95, -0.46]], ['FRu', 'body', [0.155, 0.95, -0.46]],
  ['HLu', 'body', [-0.16, 0.97, 0.47]], ['HRu', 'body', [0.16, 0.97, 0.47]],
  ['FLl', 'FLu', [-0.155, 0.5, -0.46]], ['FRl', 'FRu', [0.155, 0.5, -0.46]],
  ['HLl', 'HLu', [-0.16, 0.52, 0.58]], ['HRl', 'HRu', [0.16, 0.52, 0.58]],
  ['rider', 'body', [0, 1.37, -0.06]],
];
const B = Object.fromEntries(BONES.map(([n], i) => [n, i]));

// ---------- geometrie-hulpjes
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = v3(0, 1, 0);
function boxFrom(fn) {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(Math.sign(p.getX(i)), Math.sign(p.getY(i)), Math.sign(p.getZ(i))));
  return g;
}
/** Afgeknotte balk langs +y: onder w0×d0, boven w1×d1. */
const taper = (w0, d0, w1, d1, len) => boxFrom((sx, sy, sz) => (sy < 0 ? [sx * w0 / 2, 0, sz * d0 / 2] : [sx * w1 / 2, len, sz * d1 / 2]));
/** Zet een +y-gerichte geometrie van a naar b. */
function between(geo, a, b) {
  const d = b.clone().sub(a);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()));
  return geo.translate(a.x, a.y, a.z);
}
function cyl(a, b, r0, r1, n = 6, sz = 1) {
  const len = a.distanceTo(b), g = new THREE.CylinderGeometry(r1, r0, len, n);
  g.translate(0, len / 2, 0); g.scale(1, 1, sz);
  return between(g, a, b);
}
function seg(a, b, w0, d0, w1, d1) { return between(taper(w0, d0, w1, d1, a.distanceTo(b)), a, b); }
function ell(c, rx, ry, rz, w = 10, h = 7) { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); return g.translate(c.x, c.y, c.z); }

// Romp als ellipsoïden; schabrak/zadel/singel volgen het oppervlak (stralen vanaf de rugas y = 1.0)
const TORSO = [
  { c: [0, 1.0, 0], r: [0.3, 0.31, 0.62] }, // buik
  { c: [0, 1.04, -0.46], r: [0.27, 0.32, 0.3] }, // borst/schouder
  { c: [0, 1.06, 0.46], r: [0.315, 0.31, 0.33] }, // kruis/achterhand
];
const AXIS_Y = 1.0;
function surfR(th, z) {
  const s = Math.sin(th), c = Math.cos(th);
  let best = 0.05;
  for (const { c: [, cy, cz], r: [rx, ry, rz] } of TORSO) {
    const A = (s * s) / (rx * rx) + (c * c) / (ry * ry), Bq = (2 * (AXIS_Y - cy) * c) / (ry * ry);
    const Cq = ((AXIS_Y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 - 1, disc = Bq * Bq - 4 * A * Cq;
    if (disc >= 0) best = Math.max(best, (-Bq + Math.sqrt(disc)) / (2 * A));
  }
  return best;
}
const surfPt = (th, z, off) => { const r = surfR(th, z) + off; return [Math.sin(th) * r, AXIS_Y + Math.cos(th) * r, z]; };
/** Dikke plaat op het rompoppervlak: hoek th0..th1 (0 = rug, + = rechts), z0..z1, van offIn tot offOut (functie mag). */
function slab(th0, th1, z0, z1, offIn, offOut, n = 10, m = 6) {
  const out = typeof offOut === 'function' ? offOut : () => offOut;
  const P = (i, j, outer) => {
    const th = th0 + ((th1 - th0) * i) / n, z = z0 + ((z1 - z0) * j) / m;
    return surfPt(th, z, outer ? out(th, z) : offIn);
  };
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    quad(P(i, j, 1), P(i + 1, j, 1), P(i + 1, j + 1, 1), P(i, j + 1, 1));
    quad(P(i, j, 0), P(i, j + 1, 0), P(i + 1, j + 1, 0), P(i + 1, j, 0));
  }
  for (let i = 0; i < n; i++) for (const j of [0, m]) quad(P(i, j, 0), P(i + 1, j, 0), P(i + 1, j, 1), P(i, j, 1));
  for (let j = 0; j < m; j++) for (const i of [0, n]) quad(P(i, j, 0), P(i, j + 1, 0), P(i, j + 1, 1), P(i, j, 1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

// ---------- onderdelen verzamelen: elke vertex star aan één bot (of een menging, voor de teugels)
function partList() {
  const parts = [];
  const add = (geo, color, bone) => { parts.push({ geo, color, bone }); return geo; };
  return { parts, add };
}
function mergeParts(parts) {
  const geos = parts.map(({ geo, color, bone }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new THREE.Color(color);
    const col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      const w = typeof bone === 'function' ? bone(p.fromBufferAttribute(g.attributes.position, i)) : [[bone, 1]];
      w.forEach(([b, wt], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = wt; });
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    return g;
  });
  const merged = mergeGeometries(geos);
  merged.computeVertexNormals();
  return merged;
}

// Hoofdframe: lokale +y van de nek (achterhoofd) naar de neus, +z = voorkant gezicht
const HEAD = { poll: v3(0, 1.71, -0.95), dir: v3(0, -0.62, -0.78).normalize(), len: 0.56, w0: 0.2, d0: 0.3, w1: 0.14, d1: 0.17 };
const headMatrix = new THREE.Matrix4().compose(HEAD.poll, new THREE.Quaternion().setFromUnitVectors(Y, HEAD.dir), v3(1, 1, 1));
const NECK = { a: v3(0, 1.16, -0.56), b: v3(0, 1.66, -0.9), w0: 0.27, d0: 0.46, w1: 0.17, d1: 0.27 };
const neckLen = NECK.a.distanceTo(NECK.b);
const neckMatrix = new THREE.Matrix4().compose(NECK.a, new THREE.Quaternion().setFromUnitVectors(Y, NECK.b.clone().sub(NECK.a).normalize()), v3(1, 1, 1));
const headW = (y) => HEAD.w0 + (HEAD.w1 - HEAD.w0) * (y / HEAD.len);
const headD = (y) => HEAD.d0 + (HEAD.d1 - HEAD.d0) * (y / HEAD.len);
/** Punt in het hoofdframe → modelruimte. */
const hp = (x, y, z) => v3(x, y, z).applyMatrix4(headMatrix);
const BIT = [-1, 1].map((sx) => hp(sx * (HEAD.w1 / 2 + 0.014), 0.86 * HEAD.len, -0.01));

function buildHorseParts(add) {
  // romp
  for (const { c, r } of TORSO) add(ell(v3(...c), ...r, 12, 8), COL.coat, B.body);
  add(ell(v3(0, 1.31, -0.4), 0.13, 0.1, 0.22, 8, 5), COL.coat, B.body); // schoft
  add(ell(v3(0, 0.82, -0.05), 0.24, 0.12, 0.45, 10, 5), COL.coatDark, B.body); // buiklijn
  // nek (dik, met kam) + manen: lang en vol, vallend naar rechts
  add(between(taper(NECK.w0, NECK.d0, NECK.w1, NECK.d1, neckLen), NECK.a, NECK.b), COL.coat, B.neck);
  const crest = (u) => v3(0, u * neckLen, (NECK.d0 + (NECK.d1 - NECK.d0) * u) / 2).applyMatrix4(neckMatrix);
  const N = 8;
  for (let k = 0; k < N; k++) {
    const ca = crest(k / N - 0.02), cb = crest((k + 1) / N + 0.03);
    const drop = (i) => (i % 2 ? 0.27 : 0.37) * (0.75 + 0.25 * Math.sin((i / N) * Math.PI));
    for (const side of [1, -1]) {
      const long = side > 0;
      add(boxFrom((sx, sy, sz) => {
        const c = sz < 0 ? ca : cb, i = k + (sz < 0 ? 0 : 1);
        const u = Math.min(1, Math.max(0, i / N)), half = (NECK.w0 + (NECK.w1 - NECK.w0) * u) / 2;
        if (sy > 0) return [c.x + side * (sx * side < 0 ? -0.03 : 0.045), c.y + 0.04, c.z];
        const d = long ? drop(i) : 0.12 + 0.04 * (i % 2);
        return [c.x + side * (half + (sx * side < 0 ? 0.0 : 0.045)) * (long ? 1 : 0.9), c.y - d, c.z + 0.02];
      }), k % 2 ? COL.flax : COL.flax2, B.neck);
    }
  }
  // hoofd
  const H = (geo) => geo.applyMatrix4(headMatrix);
  add(H(taper(HEAD.w0, HEAD.d0, HEAD.w1, HEAD.d1, HEAD.len)), COL.coat, B.head);
  add(H(ell(v3(0, 0.13, -0.07), 0.105, 0.12, 0.1, 8, 5)), COL.coat, B.head); // ganasse
  add(H(taper(HEAD.w1 * 0.97 + 0.012, HEAD.d1 * 1.15 + 0.012, HEAD.w1 + 0.018, HEAD.d1 + 0.016, 0.12).translate(0, HEAD.len - 0.11, -0.004)), COL.muzzle, B.head);
  const face = (y) => headD(y) / 2;
  add(H(boxFrom((sx, sy, sz) => { // bles
    const y = sy < 0 ? 0.13 : 0.96 * HEAD.len, w = sy < 0 ? 0.022 : 0.034;
    return [sx * w, y, face(y) + (sz > 0 ? 0.006 : -0.004) + (sy > 0 ? 0.012 : 0)];
  })), COL.white, B.head);
  for (const sx of [-1, 1]) {
    add(H(new THREE.BoxGeometry(0.02, 0.04, 0.05).translate(sx * (headW(0.16) / 2 + 0.004), 0.16, 0.04)), COL.eye, B.head);
    add(H(new THREE.BoxGeometry(0.03, 0.02, 0.035).translate(sx * 0.038, HEAD.len + 0.012, 0.03)), COL.nostril, B.head);
    // oren
    const base = hp(sx * 0.06, 0.03, 0.05), tip = base.clone().add(v3(sx * 0.03, 0.14, -0.035));
    add(cyl(base, tip, 0.038, 0.006, 4, 0.7), COL.coat, B.head);
    // hoofdstel: wangstukken, bitring
    add(H(new THREE.BoxGeometry(0.012, 0.66 * HEAD.len - 0.04, 0.03).translate(sx * (headW(0.3) / 2 + 0.006), 0.36 * HEAD.len, 0.01)), COL.leatherDark, B.head);
    add(new THREE.BoxGeometry(0.016, 0.055, 0.055).translate(BIT[(sx + 1) / 2].x, BIT[(sx + 1) / 2].y, BIT[(sx + 1) / 2].z), COL.metal, B.head);
  }
  for (const [y, h] of [[0.66 * HEAD.len, 0.04], [0.035, 0.035]]) { // neusriem, kopstuk
    add(H(taper(headW(y) + 0.022, headD(y) + 0.02, headW(y + h) + 0.022, headD(y + h) + 0.02, h).translate(0, y, 0)), COL.leatherDark, B.head);
  }
  add(H(boxFrom((sx, sy, sz) => { // voorlok
    const y = sy < 0 ? -0.02 : 0.2;
    return [sx * (sy < 0 ? 0.05 : 0.035), y, face(Math.max(0, y)) + (sz > 0 ? 0.03 : 0.004)];
  })), COL.flax, B.head);
  // benen: voor (onderarm, knie, pijp, kogel, hoef) en achter (dij, schenkel, sprong, pijp)
  const leg = (sx, front) => {
    const u = front ? (sx < 0 ? B.FLu : B.FRu) : (sx < 0 ? B.HLu : B.HRu), l = u + 4;
    const x = sx * (front ? 0.155 : 0.16);
    if (front) {
      add(ell(v3(x, 0.8, -0.47), 0.08, 0.17, 0.1, 8, 5), COL.coat, u);
      add(cyl(v3(x, 0.92, -0.46), v3(x, 0.5, -0.46), 0.085, 0.062, 6, 1.1), COL.coat, u);
      add(ell(v3(x, 0.5, -0.455), 0.066, 0.06, 0.066, 6, 4), COL.coatDark, l);
      add(cyl(v3(x, 0.5, -0.46), v3(x, 0.14, -0.46), 0.052, 0.048, 6), COL.coatDark, l);
      add(ell(v3(x, 0.14, -0.462), 0.06, 0.056, 0.062, 6, 4), COL.coatDark, l);
      add(cyl(v3(x, 0.14, -0.465), v3(x, 0.075, -0.48), 0.046, 0.05, 6), COL.coatDark, l);
      add(cyl(v3(x, 0.0, -0.485), v3(x, 0.08, -0.48), 0.072, 0.056, 7), COL.hoof, l);
    } else {
      add(ell(v3(x * 1.05, 0.93, 0.47), 0.12, 0.26, 0.2, 8, 6), COL.coat, u);
      add(cyl(v3(x, 0.9, 0.44), v3(x, 0.52, 0.58), 0.09, 0.058, 6, 1.3), COL.coat, u);
      add(ell(v3(x, 0.52, 0.585), 0.058, 0.07, 0.07, 6, 4), COL.coatDark, l);
      add(cyl(v3(x, 0.52, 0.58), v3(x, 0.14, 0.54), 0.054, 0.049, 6), COL.coatDark, l);
      add(ell(v3(x, 0.14, 0.537), 0.06, 0.056, 0.062, 6, 4), COL.coatDark, l);
      add(cyl(v3(x, 0.14, 0.535), v3(x, 0.075, 0.52), 0.046, 0.05, 6), COL.coatDark, l);
      add(cyl(v3(x, 0.0, 0.515), v3(x, 0.08, 0.52), 0.072, 0.056, 7), COL.hoof, l);
    }
  };
  for (const sx of [-1, 1]) { leg(sx, true); leg(sx, false); }
  // staart: korte stomp + lange, volle vlasblonde staart
  add(cyl(v3(0, 1.31, 0.74), v3(0, 1.2, 0.86), 0.06, 0.045, 6), COL.coat, B.tail);
  const tail = [[v3(0, 1.29, 0.8), 0.055], [v3(0, 1.1, 0.9), 0.1], [v3(0, 0.82, 0.96), 0.12], [v3(0, 0.56, 0.98), 0.1], [v3(0, 0.4, 0.97), 0.045], [v3(0, 0.34, 0.965), 0.01]];
  for (let i = 0; i < tail.length - 1; i++) add(cyl(tail[i][0], tail[i + 1][0], tail[i][1], tail[i + 1][1], 7, 0.8), i % 2 ? COL.flax2 : COL.flax, B.tail);
  for (const sx of [-1, 1]) add(cyl(v3(sx * 0.03, 1.0, 0.94), v3(sx * 0.06, 0.45, 0.99), 0.05, 0.02, 5, 0.7), COL.flax, B.tail); // losse plukken
  // tuig: schabrak (roze, lichte rand), zadel, zweetbladen, singel
  add(slab(-1.4, 1.4, -0.43, 0.25, 0.006, 0.014, 14, 6), COL.padRim, B.body);
  add(slab(-1.33, 1.33, -0.4, 0.22, 0.014, 0.022, 14, 6), COL.pink, B.body);
  const seat = (th, z) => 0.06 + 0.06 * Math.max(0, 1 - (z + 0.27) / 0.07) + 0.07 * Math.max(0, 1 - (0.11 - z) / 0.08) - 0.02 * Math.abs(th);
  add(slab(-0.5, 0.5, -0.28, 0.11, 0.022, seat, 6, 8), COL.leather, B.body);
  for (const sx of [-1, 1]) add(slab(sx > 0 ? 0.48 : -1.12, sx > 0 ? 1.12 : -0.48, -0.27, 0.04, 0.022, 0.034, 5, 3), COL.leatherDark, B.body);
  add(slab(1.05, 2 * Math.PI - 1.05, -0.3, -0.22, 0.001, 0.016, 12, 1), COL.leatherDark, B.body);
}

/** Tuig dat van de amazone afhangt: stijgbeugels, teugels, cap, paardenstaart, laarzen. */
function buildRiderParts(add, info) {
  const R = B.rider;
  for (let k = 0; k < 2; k++) {
    const f = info.feet[k], sx = k ? 1 : -1;
    const top = v3(...surfPt(sx * 0.95, -0.12, 0.04));
    add(cyl(top, v3(f.x + sx * 0.005, f.y - 0.02, f.z), 0.012, 0.012, 4, 1.8), COL.leatherDark, B.body); // riem
    add(new THREE.BoxGeometry(0.1, 0.012, 0.07).translate(f.x, f.y - 0.075, f.z), COL.metal, B.body); // beugel
    for (const dx of [-0.05, 0.05]) add(new THREE.BoxGeometry(0.01, 0.07, 0.012).translate(f.x + dx, f.y - 0.04, f.z), COL.metal, B.body);
    // teugels: bit (hoofd) → doorhang → hand (ruiter)
    const a = BIT[k], h = info.hands[k], m = a.clone().lerp(h, 0.5).add(v3(0, -0.07, 0));
    const blend = (p) => { const t = Math.min(1, Math.max(0, (p.z - a.z) / (h.z - a.z))); return [[B.head, 1 - t], [R, t]]; };
    add(between(new THREE.BoxGeometry(0.02, a.distanceTo(m), 0.008).translate(0, a.distanceTo(m) / 2, 0), a, m), COL.leather, blend);
    add(between(new THREE.BoxGeometry(0.02, m.distanceTo(h), 0.008).translate(0, m.distanceTo(h) / 2, 0), m, h), COL.leather, blend);
    // laarzen (rijlaarzen tot onder de knie)
    const ank = info.ankles[k], kn = info.knees[k];
    add(cyl(ank.clone().lerp(kn, -0.12), ank.clone().lerp(kn, 0.86), info.shin + 0.014, info.shin + 0.02, 7), COL.boot, R);
  }
  // cap (rijhelm) met klep, paardenstaart
  const hb = info.head, c = hb.getCenter(v3()), s = hb.getSize(v3());
  const dome = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(s.x * 0.62, s.y * 0.5, s.z * 0.62).translate(c.x, hb.max.y - s.y * 0.42, c.z);
  add(dome, COL.helmet, R);
  add(boxFrom((sx, sy, sz) => [sx * s.x * 0.36, hb.max.y - s.y * 0.42 + (sy > 0 ? 0.012 : 0) - (sz < 0 ? 0.02 : 0), hb.min.z - (sz < 0 ? 0.085 : -0.02)]), COL.helmet, R);
  add(new THREE.BoxGeometry(0.035, 0.02, 0.035).translate(c.x, hb.max.y - s.y * 0.42 + s.y * 0.5, c.z), COL.helmet, R);
  const pt = v3(c.x, hb.min.y + s.y * 0.5, hb.max.z + 0.01);
  add(new THREE.BoxGeometry(0.075, 0.05, 0.05).translate(pt.x, pt.y, pt.z), COL.hair, R);
  add(seg(pt.clone().add(v3(0, 0, 0.02)), pt.clone().add(v3(0, -0.27, 0.08)), 0.075, 0.05, 0.035, 0.03), COL.hair, R);
}

// ---------- amazone: Kenney-figuur in rijhouding (runtime-IK, daarna gebakken)
const SKIN_ROOT = './models/';
const assetUrl = (f) => new URL(SKIN_ROOT + f, document.baseURI).href;
const RIDER_HEIGHT = 1.7, HEAD_SCALE = 0.74;

function loadImage(src) {
  return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
}

/** Skin: skaterFemaleA met donkerblauwe rijjas (+handschoenen), crème rijbroek, zwarte laarzen; gezicht/haar blijven. */
function riderTexture(img) {
  const w = img.width, h = img.height, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  ctx.fillStyle = '#1f2943'; ctx.fillRect(0, 0.478 * h, 0.624 * w, h); // jas (romp + mouwen)
  ctx.fillStyle = '#f4f0e8'; ctx.fillRect(0.25 * w, 0.478 * h, 0.12 * w, 0.03 * h); // plastron/kraag
  ctx.fillStyle = '#efe7d6'; ctx.fillRect(0.624 * w, 0, w, h); ctx.fillRect(0.597 * w, 0.746 * h, w, h); // rijbroek
  ctx.fillStyle = '#161311'; ctx.fillRect(0.624 * w, 0, w, 0.131 * h); ctx.fillRect(0.624 * w, 0.131 * h, 0.181 * w, 0.381 * h); // schoenen
  // groene haarlok → haarkleur
  const d = ctx.getImageData(0, 0, Math.ceil(0.624 * w), Math.ceil(0.478 * h));
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i], g = d.data[i + 1], b = d.data[i + 2];
    if (g > r + 40 && g > 120) { d.data[i] = 43; d.data[i + 1] = 23; d.data[i + 2] = 18; }
  }
  ctx.putImageData(d, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function poseRider(model, seatPos) {
  const bone = (n) => model.getObjectByName(n);
  const wpos = (n) => bone(n).getWorldPosition(v3());
  const qWorld = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  const rotateWorld = (b, q) => { b.quaternion.copy(qWorld(b.parent).invert().multiply(q.clone().multiply(qWorld(b)))); b.updateMatrixWorld(true); };
  const setWorldQ = (b, q) => { b.quaternion.copy(qWorld(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); };
  const aim = (b, from, to) => rotateWorld(b, new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()));
  function twoBone(rootN, midN, endN, target, pole) {
    const A = wpos(rootN), Bm = wpos(midN), C = wpos(endN);
    const l1 = A.distanceTo(Bm), l2 = Bm.distanceTo(C);
    const d = Math.min(Math.max(A.distanceTo(target), 1e-4), (l1 + l2) * 0.999);
    const dir = target.clone().sub(A).normalize();
    const pd = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const ang = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const Bt = A.clone().add(dir.clone().multiplyScalar(Math.cos(ang) * l1).add(pd.multiplyScalar(Math.sin(ang) * l1)));
    aim(bone(rootN), Bm.clone().sub(A), Bt.sub(A));
    const B2 = wpos(midN), C2 = wpos(endN);
    aim(bone(midN), C2.clone().sub(B2), target.clone().sub(B2));
  }
  model.rotation.y = Math.PI; // Kenney kijkt naar +z; vooruit is −z
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  model.scale.multiplyScalar(RIDER_HEIGHT / (box.max.y - box.min.y));
  model.updateMatrixWorld(true);
  bone('Head').scale.setScalar(HEAD_SCALE);
  model.position.add(seatPos.clone().sub(wpos('Hips')));
  model.updateMatrixWorld(true);
  const X = v3(1, 0, 0);
  rotateWorld(bone('Spine'), new THREE.Quaternion().setFromAxisAngle(X, -0.06));
  const feetQ = ['Left', 'Right'].map((s) => qWorld(bone(`${s}Foot`)));
  const out = { feet: [], hands: [], ankles: [], knees: [] };
  ['Left', 'Right'].forEach((side, k) => {
    const hip = wpos(`${side}UpLeg`), sx = Math.sign(hip.x) || (k ? 1 : -1);
    const legLen = hip.distanceTo(wpos(`${side}Leg`)) + wpos(`${side}Leg`).distanceTo(wpos(`${side}Foot`));
    const fx = sx * 0.33, reach = legLen * 0.97, dx = fx - hip.x;
    const foot = v3(fx, hip.y - Math.sqrt(Math.max(0.02, reach * reach - dx * dx - 0.0025)), seatPos.z - 0.02);
    twoBone(`${side}UpLeg`, `${side}Leg`, `${side}Foot`, foot, v3(sx * 0.35, 0, -1));
    setWorldQ(bone(`${side}Foot`), feetQ[k]);
    const hand = v3(sx * 0.11, seatPos.y + 0.24, seatPos.z - 0.36);
    twoBone(`${side}Arm`, `${side}ForeArm`, `${side}Hand`, hand, v3(sx * 0.5, -0.8, 0.4));
  });
  model.updateMatrixWorld(true);
  for (const side of ['Left', 'Right']) {
    out.ankles.push(wpos(`${side}Foot`)); out.knees.push(wpos(`${side}Leg`)); out.hands.push(wpos(`${side}Hand`));
    out.feet.push(wpos(`${side}Foot`).add(v3(0, -0.03, -0.03)));
  }
  out.neckY = wpos('Neck').y;
  // sx-volgorde normaliseren: [links (−x), rechts (+x)]
  for (const k of ['feet', 'hands', 'ankles', 'knees']) out[k].sort((a, b) => a.x - b.x);
  return out;
}

/** Gebakken (statische) rijhouding als geometrie in modelruimte + maten voor cap/laarzen. */
function bakeRider(model, seatPos) {
  let skinned = null;
  model.traverse((o) => { if (o.isSkinnedMesh && !skinned) skinned = o; });
  const root = new THREE.Group(); root.add(model);
  const info = poseRider(model, seatPos);
  root.updateMatrixWorld(true);
  const src = skinned.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3), v = v3();
  const head = new THREE.Box3(), shinD = [];
  const [ankL, ankR] = info.ankles, [knL, knR] = info.knees;
  for (let i = 0; i < n; i++) {
    skinned.getVertexPosition(i, v).applyMatrix4(skinned.matrixWorld);
    v.toArray(pos, i * 3);
    if (v.y > info.neckY + 0.04) head.expandByPoint(v);
    for (const [a, b] of [[ankL, knL], [ankR, knR]]) { // dikte van het onderbeen voor de laarzen
      const ab = b.clone().sub(a), t = v.clone().sub(a).dot(ab) / ab.lengthSq();
      if (t > 0.2 && t < 0.8) { const dd = v.distanceTo(a.clone().addScaledVector(ab, t)); if (dd < 0.15) shinD.push(dd); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (src.attributes.uv) geo.setAttribute('uv', src.attributes.uv.clone());
  if (src.index) geo.setIndex(src.index.clone());
  geo.computeVertexNormals();
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = B.rider; sw[i * 4] = 1; }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  info.head = head;
  info.shin = shinD.length ? Math.max(...shinD) : 0.05;
  return { geo, info };
}

// ---------- systeem

export function createHorse(city, { police = null } = {}, search = location.search) {
  const group = new THREE.Group();
  group.name = 'horse';
  const dbg = parseHorseParam(search, city.spawn ?? { x: 0, z: 0 });
  let sim = null;
  if (dbg) {
    if (dbg.still !== null) sim = createHorseSim(null, { start: dbg, still: dbg.still, heading: dbg.heading ?? 0 });
    else {
      const start = new URLSearchParams(search).get('horse') === '1' && city.spawn
        ? { x: dbg.x + Math.sin(city.spawn.heading ?? 0) * 14, z: dbg.z - Math.cos(city.spawn.heading ?? 0) * 14 } : dbg;
      const roads = (city.roads ?? []).filter((r) => r.group === 'road');
      sim = createHorseSim(nearestRoadPath(roads, start.x, start.z), { start, seed: 11 });
    }
  } else {
    const route = pickKerkstraat(city.roads, HOOGKERK_TARGET);
    if (route) sim = createHorseSim(route, { seed: 11 });
  }
  if (!sim) { group.visible = false; return { group, sim: null, update() {} }; }

  // botten + skelet (rustpose bij identiteit)
  const bones = BONES.map(([name]) => Object.assign(new THREE.Bone(), { name: `horse-${name}` }));
  BONES.forEach(([, parent, p], i) => {
    if (parent === null) { bones[i].position.set(...p); return; }
    const pp = BONES[B[parent]][2];
    bones[i].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]);
    bones[B[parent]].add(bones[i]);
  });
  bones[0].updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const rest = bones.map((b) => b.position.clone());

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const build = (riderInfo) => {
    const { parts, add } = partList();
    buildHorseParts(add);
    if (riderInfo) buildRiderParts(add, riderInfo);
    return mergeParts(parts);
  };
  const mesh = new THREE.SkinnedMesh(build(null), mat);
  mesh.add(bones[0]);
  mesh.bind(skeleton, new THREE.Matrix4());
  mesh.castShadow = true; mesh.frustumCulled = false;
  group.add(mesh);

  const seatPos = v3(0, 1.37 + 0.065, -0.06);
  (async () => {
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    const [model, img] = await Promise.all([
      new FBXLoader().loadAsync(assetUrl('character/characterMedium.fbx')),
      loadImage(assetUrl('people/skaterFemaleA.png')),
    ]);
    const { geo, info } = bakeRider(model, seatPos);
    const rider = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ map: riderTexture(img), roughness: 0.85, metalness: 0, flatShading: true }));
    rider.bind(skeleton, new THREE.Matrix4());
    rider.castShadow = true; rider.frustumCulled = false;
    group.add(rider);
    const old = mesh.geometry;
    mesh.geometry = build(info);
    old.dispose();
  })().catch((e) => console.warn('horse: amazone kon niet laden', e?.message ?? e));

  if (police) { // dynamisch obstakel: meeliften op de politie-rects (resolveCollisions neemt ze mee)
    const base = police.nearbyRects;
    police.nearbyRects = (actor) => sim.nearbyRects(base(actor), actor);
  }

  let total = sim.state.phase, lastPhase = sim.state.phase;
  const st = sim.state;
  function update(dt, actor, audio = null) {
    dt = Math.min(Math.max(dt, 0), 0.1);
    if (dt > 0) sim.step(dt, actor);
    const far = actor ? Math.hypot(st.x - actor.x, st.z - actor.z) : 0;
    group.visible = far < 700;
    if (!group.visible) return;
    group.position.set(st.x, surfaceY(st.x, st.z), st.z);
    group.rotation.y = -st.heading;
    // hoefslagen
    let dp = st.phase - lastPhase; if (dp < 0) dp += 1;
    const prevTotal = total; total += dp; lastPhase = st.phase;
    const n = dp > 0 && st.move > 0.3 ? footfalls(prevTotal, total, st.gait) : 0;
    if (n && audio?.hoof && far < 45) for (let i = 0; i < n; i++) audio.hoof(hoofGain(far));
    if (far > 250) return; // animatie alleen dichtbij
    const p = horsePose({ phase: st.phase, gait: st.gait, move: st.move, t: st.t });
    const set = (i, rx = 0, ry = 0, rz = 0) => { bones[i].rotation.set(rx, ry, rz); };
    bones[B.body].position.y = rest[B.body].y + p.bob;
    set(B.body, 0, 0, p.roll);
    set(B.neck, p.neck);
    set(B.head, p.head, p.headYaw);
    set(B.tail, -p.tailPitch, 0, p.tailYaw);
    ['FL', 'FR', 'HL', 'HR'].forEach((k, i) => { set(B[`${k}u`], p.legs[i].upper); set(B[`${k}l`], p.legs[i].lower); });
    bones[B.rider].position.y = rest[B.rider].y + p.riderUp;
    set(B.rider, -p.riderPitch, 0, -p.roll * 0.5);
  }

  return { group, sim, update };
}
