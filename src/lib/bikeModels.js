import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Geparkeerde fietsen en rekken. De fiets zelf (wielen met 12 spaken, velg, spatbord, frame, zadel, stuur, trapas,
// standaard, drager) is een JS-port van `bicycle()` uit leuven.site `cities/leuven/bake/display_bicycle.py`
// (MIT, (c) 2026 Living Boston contributors, https://github.com/bart6114/leuven.site): zelfde maten en onderdelen,
// minder segmenten. Groningse aanpassingen bovenop: varianten (omafiets/heren/transport/studentenbarrel met krat/
// moederfiets/bakfiets), kleuren, nietjes en etagerek.
// Alles is één geometrie met per hoekpunt een onderdeelnummer (`bpart`); welke onderdelen een instance toont staat in een
// bitmasker in het rood-kanaal van de instancekleur (r = lakrood + 2 × masker, `encodeBikeColor`): alle varianten in één
// InstancedMesh (+0 draw calls) en de variant volgt vanzelf de celvolgorde van cellCull.js.
// Vertexkleur heeft 4 kanalen: alpha 1 = lak (× framekleur), alpha 0 = vaste kleur. Voorkant = -z. Puur (geen DOM).

/** Bewegende delen van de eigen fiets (attribuut `bspin`, alleen in bikeRideGeometries; bikeRideShader). */
export const SPIN = { none: 0, crank: 1, pedalR: 2, pedalL: 3, steer: 4 };

/** Onderdelen (bit = id − 1). */
export const BIKE_PARTS = {
  base: 1,      // achterbouw, zadel, stuur, spatbord achter, kettingkast, drager, standaard
  top: 2,       // horizontale bovenbuis (herenframe)
  low: 3,       // lage dubbele buis (damesframe / omafiets)
  fork: 4,      // gewone voorvork + spatbord + lamp
  carrier: 5,   // voordrager aan het balhoofd (transportfiets)
  crate: 6,     // krat op de voordrager (studentenbarrel)
  childSeat: 7, // kinderzitje achter
  basket: 8,    // rieten mand aan het stuur
  bak: 9,       // bakfiets: houten bak, lang frame, klein voorwiel onder de bak
  hoop: 10,     // nietje (fietsenrek)
  etage: 11,    // etagerek (twee lagen, stationsstalling)
};
const bit = (p) => 1 << (BIKE_PARTS[p] - 1);
/** Varianten → bitmasker. */
export const BIKE_VARIANTS = {
  oma: bit('base') | bit('low') | bit('fork'),
  heren: bit('base') | bit('top') | bit('fork'),
  transport: bit('base') | bit('top') | bit('fork') | bit('carrier'),
  barrel: bit('base') | bit('low') | bit('fork') | bit('carrier') | bit('crate'),
  moeder: bit('base') | bit('low') | bit('fork') | bit('childSeat') | bit('basket'),
  bakfiets: bit('base') | bit('low') | bit('bak'),
  nietje: bit('hoop'),
  etage: bit('etage'),
};
/** Verdeling in een gewoon rek (gewichten, som 100): veel omafietsen en barrels, enkele bakfiets. */
const MIX = [['oma', 34], ['heren', 22], ['barrel', 16], ['transport', 12], ['moeder', 11], ['bakfiets', 5]];
/** Hollandse framekleuren: veel zwart, donkerblauw, mat groen, bordeaux, crème, grijs. */
export const BIKE_PAINTS = ['#151517', '#151517', '#1d1f22', '#1c2b44', '#2c3f2e', '#5a1e22', '#d8d2bf', '#6b7176', '#24465f', '#8a6d4a', '#3b3b3f', '#a3242a'];

/** Deterministische variant voor fiets k in een rek (hash op k en seed). */
export function bikeVariantFor(k, seed = 0) {
  let h = Math.imul((k + 1) ^ Math.imul(seed | 0, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  let r = h % 100;
  for (const [name, w] of MIX) { if (r < w) return name; r -= w; }
  return 'oma';
}

/** Instancekleur-r met masker: r + 2 × masker (g en b blijven de lak). */
export const encodeBikeColor = (color, mask) => { color.r = Math.min(color.r, 0.999) + 2 * mask; return color; };
/** Omgekeerd (tests): {r, mask}. */
export const decodeBikeColor = (r) => { const mask = Math.floor(r * 0.5); return { r: r - 2 * mask, mask }; };
/** Of onderdeel `part` (id) zichtbaar is in masker `mask`. */
export const partVisible = (mask, part) => part === 0 || Math.floor(mask / 2 ** (part - 1)) % 2 === 1;

// ---------------- geometrie ----------------

const C = new THREE.Color();
function finish(geo, color, paintMask, part) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  C.set(color);
  const n = g.attributes.position.count, col = new Float32Array(n * 4), bp = new Float32Array(n).fill(part);
  for (let i = 0; i < n; i++) { col[i * 4] = C.r; col[i * 4 + 1] = C.g; col[i * 4 + 2] = C.b; col[i * 4 + 3] = paintMask; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setAttribute('bpart', new THREE.BufferAttribute(bp, 1));
  return g;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4();
/** Ronde buis tussen twee punten [x,y,z]. */
function tubeGeo(p0, p1, r, seg = 6) {
  _a.set(...p0); _b.set(...p1);
  const len = _a.distanceTo(_b);
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
  _q.setFromUnitVectors(_up, _b.clone().sub(_a).normalize());
  g.applyMatrix4(_m.compose(_a.clone().add(_b).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1)));
  return g;
}
const boxGeo = (w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
// --- port van leuven.site display_bicycle.py (x = langs de fiets, +x = voor; y omhoog; z = dwars) ---
const LV = { black: '#181c20', dark: '#252b31', steel: '#797d82', zinc: '#a6a6a0', tyre: '#181716', saddle: '#523324' };
/** Ring in het xy-vlak op diepte z (straal r, dikte t), van hoek a0 tot a1. */
function lvRing(x, y, z, r, t, a0 = 0, a1 = Math.PI * 2, n = 16) {
  return new THREE.TorusGeometry(r, t, 4, n, a1 - a0).rotateZ(a0).translate(x, y, z);
}
/** Staaf van a naar b (3D), straal r, n zijden. */
const lvRod = (a, b, r, n = 6) => tubeGeo(a, b, r, n);
/** Ovaal (ellipsoïde) met halve assen w, h, d. */
const lvOval = (x, y, z, w, h, d, n = 8) => new THREE.SphereGeometry(1, n, 5).scale(w, h, d).translate(x, y, z);
/** Doos met middelpunt (x, y, z), maten (w, h, d) en rol om z. */
const lvBox = (x, y, z, w, h, d, roll = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(roll).translate(x, y, z);

/**
 * Onderdelen als lijst {geo, color, paint, part}. De Leuvense fiets wordt in zijn eigen assen gebouwd en daarna een
 * kwartslag gedraaid (+x → -z); de Groningse toevoegingen staan direct in fietsruimte (-z = voor).
 */
function bikeParts({ ride = false } = {}) {
  const P = BIKE_PARTS, out = [];
  let wheel = null; // 'rear' | 'front' tijdens het bouwen van een wiel (tyre/velg/spaken/naaf, niet het spatbord): voor bikeRideGeometries
  let spin = SPIN.none; // bewegend deel op de eigen fiets (bikeRideShader): crank, pedaal, stuur
  const add = (part, geo, color = '#ffffff', paint = 1) => out.push({ geo, color, paint, part: P[part], wheel, spin: part === 'fork' && !wheel ? SPIN.steer : spin });
  const lv = (part, geo, color = '#ffffff', paint = 1) => add(part, geo.rotateY(Math.PI / 2), color, paint);
  const tube = (part, a, b, r = 0.018, color = null) => lv(part, lvRod([...a, 0], [...b, 0], r), color ?? '#ffffff', color ? 0 : 1);
  const rear = [-0.517, 0.337], front = [0.517, 0.337], saddle = [-0.18, 0.804], axle = [-0.069, 0.284], neck = [0.323, 0.799];
  // wielen: band, velg, spatbord (stuk ring), 12 spaken, naaf; voorwiel hoort bij 'fork' (bakfiets heeft een eigen voorwiel)
  for (const [[cx, y], part] of [[rear, 'base'], [front, 'fork']]) {
    wheel = part === 'base' ? 'rear' : 'front';
    lv(part, lvRing(cx, y, 0, 0.317, 0.024, 0, Math.PI * 2, 14), LV.tyre, 0);
    lv(part, lvRing(cx, y, 0, 0.291, 0.009, 0, Math.PI * 2, 12), LV.steel, 0);
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      lv(part, lvRod([cx, y, 0], [cx + 0.289 * Math.cos(a), y + 0.289 * Math.sin(a), 0], 0.0047, 3), LV.zinc, 0);
    }
    lv(part, lvRod([cx, y, -0.043], [cx, y, 0.043], 0.033, 6), LV.steel, 0);
    wheel = null;
    lv(part, lvRing(cx, y, 0, 0.359, 0.012, 0.213 * Math.PI, 0.889 * Math.PI, 6));        // spatbord (lak)
  }
  // frame (lak): achterdriehoek, onderbuis, voorvork + balhoofd; bovenbuis heren ('top') of laag instappen ('low')
  for (const [a, b] of [[rear, axle], [axle, saddle], [saddle, rear], [axle, [0.38, 0.677]]]) tube('base', a, b);
  tube('fork', front, [0.378, 0.651]); tube('base', [0.378, 0.651], neck); // vork (draait mee: 'fork' = SPIN.steer), balhoofd
  tube('top', saddle, neck); tube('low', [-0.101, 0.431], neck);
  tube('bak', [0.378, 0.651], [0.42, 0.45]); // bakfiets: korte vorkstomp naar het lange frame
  tube('base', saddle, [-0.212, 0.931], 0.017, LV.steel);                               // zadelpen
  lv('base', lvOval(-0.195, 0.923, 0, 0.137, 0.043, 0.092), LV.saddle, 0);              // zadel
  spin = SPIN.steer;
  tube('base', neck, [0.29, 0.996], 0.016, LV.steel);                                   // stuurpen
  lv('base', lvRod([0.29, 0.996, -0.236], [0.29, 0.996, 0.236], 0.017), LV.steel, 0);   // stuur
  for (const side of [-1, 1]) lv('base', lvRod([0.29, 0.996, side * 0.232], [0.185, 1.027, side * 0.243], 0.024), LV.black, 0); // handvatten
  spin = SPIN.crank;
  lv('base', lvRod([-0.069, 0.284, 0.025], [-0.069, 0.284, 0.071], 0.085, 10), LV.steel, 0); // kettingblad
  lv('base', lvRod([-0.069, 0.284, 0.081], [0.029, 0.173, 0.081], 0.019), LV.dark, 0);   // crank
  spin = SPIN.pedalR;
  lv('base', lvBox(0.036, 0.168, 0.129, 0.099, 0.031, 0.118), LV.black, 0);             // trapper
  if (ride) { // eigen fiets: ook de linkercrank en -trapper (een halve slag verder), anders zie je maar één pedaal draaien
    spin = SPIN.crank;
    lv('base', lvRod([-0.069, 0.284, -0.081], [-0.167, 0.395, -0.081], 0.019), LV.dark, 0);
    spin = SPIN.pedalL;
    lv('base', lvBox(-0.174, 0.4, -0.129, 0.099, 0.031, 0.118), LV.black, 0);
  }
  spin = SPIN.none;
  lv('base', lvRod([-0.125, 0.27, -0.018], [-0.18, 0, -0.177], 0.013), LV.dark, 0);      // standaard
  lv('base', lvBox(-0.48, 0.739, 0, 0.475, 0.032, 0.147), LV.black, 0);                 // drager
  tube('base', rear, [-0.686, 0.741], 0.011, LV.dark);                                  // dragerpoot
  lv('base', lvBox(-0.695, 0.692, 0.031, 0.048, 0.063, 0.068), '#c93e27', 0);           // achterlicht/reflector
  // --- Groningse toevoegingen (fietsruimte: -z = voor) ---
  const BLACK = '#121314';
  add('fork', new THREE.CylinderGeometry(0.035, 0.03, 0.06, 8).rotateX(Math.PI / 2).translate(0, 0.62, -0.52), BLACK, 0); // koplamp
  // voordrager aan het balhoofd (transportfiets)
  add('carrier', boxGeo(0.36, 0.02, 0.42, 0, 0.8, -0.6), BLACK, 0);
  for (const x of [-0.16, 0.16]) add('carrier', tubeGeo([x, 0.8, -0.78], [x * 0.3, 0.34, -0.52], 0.008, 4), BLACK, 0);
  // krat op de voordrager (studentenbarrel)
  const CRATE = '#2d6a3e';
  add('crate', boxGeo(0.36, 0.02, 0.44, 0, 0.82, -0.6), CRATE, 0);
  for (const [w, d, x, z] of [[0.36, 0.02, 0, -0.81], [0.36, 0.02, 0, -0.39], [0.02, 0.44, -0.17, -0.6], [0.02, 0.44, 0.17, -0.6]]) add('crate', boxGeo(w, 0.28, d, x, 0.96, z), CRATE, 0);
  for (const z of [-0.82, -0.38]) add('crate', boxGeo(0.12, 0.04, 0.024, 0, 1.05, z), '#0d1a10', 0);
  // kinderzitje op de drager
  add('childSeat', boxGeo(0.3, 0.06, 0.3, 0, 0.79, 0.46), '#2b2d30', 0);
  add('childSeat', boxGeo(0.3, 0.38, 0.05, 0, 0.98, 0.61), '#2b2d30', 0);
  for (const x of [-0.14, 0.14]) add('childSeat', boxGeo(0.03, 0.18, 0.28, x, 0.89, 0.47), '#2b2d30', 0);
  // rieten mand voor het stuur
  spin = SPIN.steer; // de mand hangt aan het stuur
  add('basket', new THREE.CylinderGeometry(0.17, 0.13, 0.2, 10, 1, true).scale(1, 1, 0.8).translate(0, 0.86, -0.44), '#8a6a3c', 0);
  add('basket', new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2).scale(1, 1, 0.8).translate(0, 0.76, -0.44), '#6e5230', 0);
  spin = SPIN.none;
  // bakfiets: lang frame, houten bak met bankje, klein voorwiel onder de bak
  add('bak', tubeGeo([0, 0.3, 0.07], [0, 0.26, -1.38], 0.022));
  const BAK = '#a77a47', BAK_D = '#6d4c2a';
  add('bak', boxGeo(0.62, 0.03, 0.74, 0, 0.36, -1.0), BAK_D, 0);
  for (const [w, d, x, z] of [[0.62, 0.025, 0, -1.37], [0.62, 0.025, 0, -0.63], [0.025, 0.74, -0.3, -1.0], [0.025, 0.74, 0.3, -1.0]]) add('bak', boxGeo(w, 0.4, d, x, 0.57, z), BAK, 0);
  add('bak', boxGeo(0.56, 0.05, 0.16, 0, 0.62, -0.72), BAK_D, 0);
  add('bak', new THREE.TorusGeometry(0.25, 0.022, 4, 16).rotateY(Math.PI / 2).translate(0, 0.25, -1.38), LV.tyre, 0);
  add('bak', new THREE.TorusGeometry(0.23, 0.008, 3, 12).rotateY(Math.PI / 2).translate(0, 0.25, -1.38), LV.steel, 0);
  for (let k = 0; k < 6; k++) add('bak', new THREE.BoxGeometry(0.006, 0.44, 0.006).rotateX((k * Math.PI) / 6).translate(0, 0.25, -1.38), LV.zinc, 0);
  // nietje (omgekeerde U, verzinkt)
  const ZINC = '#9ea4a8';
  for (const z of [-0.4, 0.4]) add('hoop', tubeGeo([0, 0, z], [0, 0.62, z], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.62, -0.4], [0, 0.75, -0.32], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.75, -0.32], [0, 0.75, 0.32], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.75, 0.32], [0, 0.62, 0.4], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.3, -0.4], [0, 0.3, 0.4], 0.016, 6), ZINC, 0);
  // etagerek: goot onder, schuine goot boven op een staander (één module)
  const GALV = '#a9afb2';
  add('etage', boxGeo(0.1, 0.06, 1.9, 0, 0.05, 0), GALV, 0);
  add('etage', boxGeo(0.06, 1.25, 0.06, 0, 0.62, 0.95), GALV, 0);
  add('etage', boxGeo(0.12, 0.05, 1.9, 0, 1.18, -0.1, 0.06), GALV, 0);
  add('etage', tubeGeo([0, 1.25, 0.95], [0, 1.2, 0.5], 0.02, 5), GALV, 0);
  add('etage', boxGeo(0.45, 0.06, 0.06, 0, 1.9, 0.95), GALV, 0);
  return out;
}

/** Fietsgeometrie met alle onderdelen (wielen inbegrepen); `parts` = alleen deze onderdeelnamen (tests). */
export function bikeFrameGeometry({ parts = null } = {}) {
  const ids = parts ? new Set(parts.map((p) => BIKE_PARTS[p])) : null;
  return mergeGeometries(bikeParts().filter((p) => !ids || ids.has(p.part)).map((p) => finish(p.geo, p.color, p.paint, p.part)));
}

/**
 * De fiets voor de speler (src/rideBike.js): `frame` zonder de twee wielen en één `wheel` (band, velg, spaken, naaf; middelpunt
 * op de oorsprong, as = x) om twee keer te draaien. Zelfde onderdeelnummers/vertexkleuren als bikeFrameGeometry. Het voorwiel
 * staat op z = -0,517 (voor), het achterwiel op z = +0,517, beide op hoogte 0,337.
 */
export const BIKE_WHEEL = { y: 0.337, z: 0.517, radius: 0.341 };
export function bikeRideGeometries() {
  const all = bikeParts({ ride: true });
  const spun = (p, part = p.part, spin = p.spin) => {
    const g = finish(p.geo, p.color, p.paint, part);
    g.setAttribute('bspin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(spin), 1));
    return g;
  };
  const frame = mergeGeometries(all.filter((p) => !p.wheel).map((p) => spun(p)));
  const wheel = mergeGeometries(all.filter((p) => p.wheel === 'rear').map((p) => spun(p, BIKE_PARTS.base, SPIN.none)));
  wheel.translate(0, -BIKE_WHEEL.y, -BIKE_WHEEL.z);
  return { frame, wheel };
}

/**
 * Eigen fiets: bikeVariantShader + de bewegende delen (`bspin`) in de vertexshader, +0 draw calls. `uniforms` (gedeeld
 * tussen kleur- en dieptemateriaal): uCrank (draaihoek om de trapas-as x, lib/bikeSeat.js crankRotation), uSteerMat
 * (Matrix3 om de balhoofdas, steerMatrix) en uSteerPivot (BIKE_FIT.steerPivot). De pedalen draaien mee rond de trapas
 * maar blijven horizontaal.
 */
export function bikeRideUniforms() {
  return { uCrank: { value: 0 }, uSteerMat: { value: new THREE.Matrix3() }, uSteerPivot: { value: new THREE.Vector3(0, 0.651, -0.378) } };
}
const RIDE_BB = 'vec2(0.284, 0.069)', RIDE_PEDAL = 'vec2(-0.116, -0.105)'; // trapas (y, z) en rechterpedaal t.o.v. de trapas
export function bikeRideShader(mat, key, uniforms) {
  bikeVariantShader(mat, key);
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float bspin;
uniform float uCrank;
uniform mat3 uSteerMat;
uniform vec3 uSteerPivot;
mat2 crankRot() { float c = cos(uCrank), s = sin(uCrank); return mat2(c, s, -s, c); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
 if (bspin > 0.5 && bspin < 1.5) objectNormal.yz = crankRot() * objectNormal.yz;
 else if (bspin > 3.5) objectNormal = uSteerMat * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 if (bspin > 0.5 && bspin < 1.5) transformed.yz = ${RIDE_BB} + crankRot() * (transformed.yz - ${RIDE_BB});
 else if (bspin > 1.5 && bspin < 3.5) { vec2 pc = bspin < 2.5 ? ${RIDE_PEDAL} : -${RIDE_PEDAL}; transformed.yz += crankRot() * pc - pc; }
 else if (bspin > 3.5) transformed = uSteerPivot + uSteerMat * (transformed - uSteerPivot);`);
  };
  return mat;
}

/** Verre fiets (> LOD-afstand): frame als drie balkjes + twee zeskante wielringen; bak, nietje en etagerek grof. */
export function bikeFarGeometry() {
  const P = BIKE_PARTS, list = [];
  const add = (geo, color, paint, part) => list.push(finish(geo, color, paint, part));
  add(tubeGeo([0, 0.28, 0.07], [0, 0.8, 0.18], 0.03, 3), '#ffffff', 1, P.base);
  add(tubeGeo([0, 0.28, 0.07], [0, 0.8, -0.32], 0.03, 3), '#ffffff', 1, P.base);
  add(tubeGeo([0, 0.34, 0.517], [0, 0.28, 0.07], 0.025, 3), '#ffffff', 1, P.base);
  add(boxGeo(0.47, 0.04, 0.05, 0, 1.0, -0.29), '#202224', 0, P.base);
  add(new THREE.TorusGeometry(0.317, 0.03, 3, 6).rotateY(Math.PI / 2).translate(0, 0.337, 0.517), '#111111', 0, P.base);
  add(new THREE.TorusGeometry(0.317, 0.03, 3, 6).rotateY(Math.PI / 2).translate(0, 0.337, -0.517), '#111111', 0, P.fork);
  add(boxGeo(0.62, 0.42, 0.74, 0, 0.55, -1.0), '#a77a47', 0, P.bak);
  add(boxGeo(0.36, 0.3, 0.44, 0, 0.94, -0.6), '#2d6a3e', 0, P.crate);
  add(boxGeo(0.05, 0.75, 0.84, 0, 0.375, 0), '#9ea4a8', 0, P.hoop);
  add(boxGeo(0.1, 1.9, 1.9, 0, 0.95, 0), '#a9afb2', 0, P.etage);
  return mergeGeometries(list);
}

/**
 * Patcht een MeshStandardMaterial (vertexColors) voor de varianten: lak-hoekpunten (alpha 1) × instancekleur zonder het
 * masker, onderdelen buiten het masker van de instance vallen weg. Werkt ook voor een MeshDepthMaterial (schaduw).
 */
export function bikeVariantShader(mat, key = 'bike-variant') {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float bpart;\nfloat bikeMask() {\n#ifdef USE_INSTANCING_COLOR\n return floor(instanceColor.r * 0.5);\n#else\n return 2047.0;\n#endif\n}')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 if (bpart > 0.5 && mod(floor(bikeMask() / exp2(bpart - 1.0) + 0.001), 2.0) < 0.5) transformed = vec3(0.0);`)
      .replace('#include <color_vertex>', `#include <color_vertex>
#if defined(USE_COLOR_ALPHA) && defined(USE_INSTANCING_COLOR)
 { vec3 ic = vec3(instanceColor.r - 2.0 * bikeMask(), instanceColor.gb);
   vColor = vec4(color.rgb * mix(vec3(1.0), ic, color.a), 1.0); }
#elif defined(USE_COLOR_ALPHA)
 vColor.a = 1.0;
#endif`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
