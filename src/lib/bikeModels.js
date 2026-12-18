import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Hollandse fietsen (omafiets, herenfiets, transportfiets, studentenbarrel met krat, moederfiets, bakfiets) plus nietjes en
// een etagerek, als één geometrie met per hoekpunt een onderdeelnummer (`bpart`). Welke onderdelen een instance toont,
// staat in een bitmasker dat in het rood-kanaal van de instancekleur zit (r = lakrood + 2 × masker, zie `encodeBikeColor`):
// zo blijven alle varianten één InstancedMesh (+0 draw calls) en volgt de variant vanzelf de celvolgorde van cellCull.js.
// Vertexkleur heeft 4 kanalen: alpha 1 = lak (× framekleur), alpha 0 = vaste kleur (banden, zadel, krat, chroom).
// Maten op ware grootte (28-inch wielen r 0,35 m, wielbasis 1,12 m); voorkant = -z. Puur: geen DOM (spaaktextuur = DataTexture).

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

/** Wielpositie (z) en straal per variant: [achter, voor]. */
export const BIKE_WHEELS = {
  default: [{ z: 0.56, r: 0.35 }, { z: -0.56, r: 0.35 }],
  bakfiets: [{ z: 0.56, r: 0.35 }, { z: -1.38, r: 0.25 }],
};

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
/** Boog in het yz-vlak (spatbord): middelpunt (cy, cz), straal r, hoeken a0..a1 (0 = +z, π/2 = boven), breedte w. */
function arcGeo(cy, cz, r, a0, a1, w, t = 0.012, seg = 10) {
  const s = new THREE.Shape();
  const pts = [];
  for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * (i / seg); pts.push([Math.cos(a), Math.sin(a)]); }
  pts.forEach(([c, si], i) => (i ? s.lineTo(c * (r + t), si * (r + t)) : s.moveTo(c * (r + t), si * (r + t))));
  for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][0] * r, pts[i][1] * r);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 1 });
  // shape-x → z, shape-y → y, extrude-z → x
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  g.translate(-w / 2, cy, cz);
  return g;
}

/**
 * Bouwt de onderdelen als lijst {geo, color, paint, part}. Frame-maten: trapas (0, 0,30, 0); zadel boven de achterwielas.
 * `opts.parts` = welke onderdelen (namen); standaard alles.
 */
function bikeParts() {
  const P = BIKE_PARTS, out = [];
  const add = (part, geo, color = '#ffffff', paint = 1) => out.push({ geo, color, paint, part: P[part] });
  const BLACK = '#121314', CHROME = '#b9bec2', RUBBER = '#0c0c0d', SADDLE = '#2a1d16';
  const bb = [0, 0.3, 0], rearAx = [0, 0.35, 0.56], frontAx = [0, 0.35, -0.56];
  const seatTop = [0, 0.86, 0.17], headTop = [0, 0.92, -0.44], headBot = [0, 0.74, -0.47];
  // --- achterbouw (altijd) ---
  add('base', tubeGeo(bb, seatTop, 0.017));                                     // zadelbuis
  for (const x of [-0.05, 0.05]) {
    add('base', tubeGeo([x, 0.3, 0.02], [x, 0.35, 0.56], 0.01));                 // liggende achtervork
    add('base', tubeGeo([x * 0.4, 0.82, 0.16], [x, 0.35, 0.56], 0.009));         // staande achtervork
  }
  add('base', tubeGeo(headBot, headTop, 0.02));                                  // balhoofd
  add('base', tubeGeo([0, 0.86, 0.17], [0, 0.98, 0.2], 0.011, 5), CHROME, 0);     // zadelpen
  add('base', boxGeo(0.16, 0.05, 0.27, 0, 1.0, 0.21), SADDLE, 0);                // zadel (Brooks-vorm: breed achter)
  add('base', boxGeo(0.2, 0.035, 0.08, 0, 1.0, 0.31), SADDLE, 0);
  for (const x of [-0.06, 0.06]) add('base', tubeGeo([x, 0.95, 0.3], [x, 0.89, 0.32], 0.008, 4), CHROME, 0); // veren
  // stuur: stuurpen, terug gebogen (omafiets) met handvatten
  add('base', tubeGeo(headTop, [0, 1.02, -0.42], 0.012, 5), CHROME, 0);
  for (const s of [-1, 1]) {
    add('base', tubeGeo([0, 1.02, -0.42], [s * 0.2, 1.04, -0.4], 0.011, 5), CHROME, 0);
    add('base', tubeGeo([s * 0.2, 1.04, -0.4], [s * 0.29, 1.05, -0.24], 0.011, 5), CHROME, 0);
    add('base', tubeGeo([s * 0.29, 1.05, -0.24], [s * 0.3, 1.05, -0.13], 0.017, 5), BLACK, 0); // handvat
  }
  add('base', boxGeo(0.02, 0.006, 0.07, 0.24, 1.065, -0.3), CHROME, 0);           // bel-hendel
  add('base', new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8).translate(0.22, 1.07, -0.33), CHROME, 0); // bel
  // spatbord achter (lak), achterdrager (zwart), achterlicht, kettingkast (gesloten, lak), trapper, standaard
  add('base', arcGeo(0.35, 0.56, 0.39, -0.15, Math.PI * 0.95, 0.06));
  add('base', boxGeo(0.14, 0.015, 0.36, 0, 0.8, 0.52), BLACK, 0);
  for (const x of [-0.06, 0.06]) add('base', tubeGeo([x, 0.8, 0.68], [x, 0.36, 0.58], 0.006, 4), BLACK, 0);
  add('base', boxGeo(0.06, 0.04, 0.03, 0, 0.74, 0.72), '#b3121a', 0);
  const kk = new THREE.Shape(); // kettingkast: zijaanzicht als afgeronde druppel trapas → achteras
  kk.moveTo(0.0, -0.1); kk.lineTo(0.56, -0.07); kk.absarc(0.56, 0, 0.07, -Math.PI / 2, Math.PI / 2, false); kk.lineTo(0.0, 0.1); kk.absarc(0, 0, 0.1, Math.PI / 2, Math.PI * 1.5, false);
  const kg = new THREE.ExtrudeGeometry(kk, { depth: 0.045, bevelEnabled: false, curveSegments: 4 });
  kg.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); kg.translate(0.06, 0.3, 0);
  add('base', kg);
  for (const s of [-1, 1]) {
    add('base', tubeGeo([s * 0.07, 0.3, 0], [s * 0.1, 0.3 - s * 0.16, -s * 0.02], 0.012, 4), CHROME, 0); // crank
    add('base', boxGeo(0.09, 0.025, 0.06, s * 0.15, 0.3 - s * 0.16, -s * 0.02), RUBBER, 0);              // trapper
  }
  add('base', tubeGeo([-0.03, 0.33, 0.3], [-0.16, 0.01, 0.36], 0.01, 4), CHROME, 0); // zijstandaard (fiets leunt iets)
  // --- herenframe: bovenbuis ---
  add('top', tubeGeo([0, 0.83, 0.15], [0, 0.88, -0.45], 0.016));
  add('top', tubeGeo(bb, [0, 0.76, -0.46], 0.019));
  // --- damesframe: lage dubbele buis (omafiets) ---
  add('low', tubeGeo(bb, [0, 0.62, -0.47], 0.019));
  add('low', tubeGeo([0, 0.42, 0.05], [0, 0.76, -0.46], 0.015));
  // --- gewone voorkant: vork, spatbord, lamp ---
  for (const x of [-0.045, 0.045]) add('fork', tubeGeo([x, 0.74, -0.47], [x, 0.35, -0.56], 0.011, 5));
  add('fork', arcGeo(0.35, -0.56, 0.39, Math.PI * 0.12, Math.PI * 1.08, 0.06));
  add('fork', new THREE.CylinderGeometry(0.035, 0.03, 0.06, 8).rotateX(Math.PI / 2).translate(0, 0.66, -0.55), BLACK, 0);
  add('fork', new THREE.CircleGeometry(0.03, 8).rotateY(Math.PI).translate(0, 0.66, -0.582), '#f2f2e6', 0);
  // --- voordrager (aan het balhoofd vast) ---
  add('carrier', boxGeo(0.36, 0.02, 0.42, 0, 0.8, -0.62), BLACK, 0);
  for (const x of [-0.16, 0.16]) add('carrier', tubeGeo([x, 0.8, -0.8], [x * 0.3, 0.36, -0.57], 0.008, 4), BLACK, 0);
  add('carrier', tubeGeo([0, 0.8, -0.45], [0, 0.78, -0.47], 0.02, 4), BLACK, 0);
  // --- krat (studentenbarrel): open bak met handgrepen ---
  const CRATE = '#2d6a3e';
  add('crate', boxGeo(0.36, 0.02, 0.44, 0, 0.82, -0.62), CRATE, 0);
  for (const [w, d, x, z] of [[0.36, 0.02, 0, -0.83], [0.36, 0.02, 0, -0.41], [0.02, 0.44, -0.17, -0.62], [0.02, 0.44, 0.17, -0.62]]) add('crate', boxGeo(w, 0.28, d, x, 0.96, z), CRATE, 0);
  for (const z of [-0.84, -0.4]) add('crate', boxGeo(0.12, 0.04, 0.024, 0, 1.05, z), '#0d1a10', 0);
  // --- kinderzitje achter ---
  add('childSeat', boxGeo(0.3, 0.06, 0.3, 0, 0.87, 0.55), '#2b2d30', 0);
  add('childSeat', boxGeo(0.3, 0.38, 0.05, 0, 1.06, 0.7), '#2b2d30', 0);
  for (const x of [-0.14, 0.14]) add('childSeat', boxGeo(0.03, 0.18, 0.28, x, 0.97, 0.56), '#2b2d30', 0);
  add('childSeat', boxGeo(0.24, 0.3, 0.02, 0, 1.06, 0.68), '#d9d6cc', 0);
  // --- mand aan het stuur ---
  add('basket', new THREE.CylinderGeometry(0.17, 0.13, 0.2, 10, 1, true).scale(1, 1, 0.8).translate(0, 0.9, -0.58), '#8a6a3c', 0);
  add('basket', new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2).scale(1, 1, 0.8).translate(0, 0.8, -0.58), '#6e5230', 0);
  // --- bakfiets: lang frame, houten bak, stuurstang naar voren, klein voorwiel ---
  add('bak', tubeGeo([0, 0.36, 0], [0, 0.3, -1.38], 0.022));
  add('bak', tubeGeo([0, 0.74, -0.47], [0, 0.36, -0.42], 0.02));
  const BAK = '#a77a47', BAK_D = '#6d4c2a';
  add('bak', boxGeo(0.62, 0.03, 0.74, 0, 0.36, -1.0), BAK_D, 0);
  for (const [w, d, x, z] of [[0.62, 0.025, 0, -1.37], [0.62, 0.025, 0, -0.63], [0.025, 0.74, -0.3, -1.0], [0.025, 0.74, 0.3, -1.0]]) add('bak', boxGeo(w, 0.4, d, x, 0.57, z), BAK, 0);
  add('bak', boxGeo(0.56, 0.05, 0.16, 0, 0.62, -0.72), BAK_D, 0); // bankje in de bak
  add('bak', arcGeo(0.25, -1.38, 0.28, Math.PI * 0.2, Math.PI * 0.85, 0.06));
  for (const x of [-0.04, 0.04]) add('bak', tubeGeo([x, 0.3, -1.38], [x, 0.4, -1.38], 0.01, 4));
  // --- nietje (omgekeerde U, verzinkt) ---
  const ZINC = '#9ea4a8';
  for (const z of [-0.4, 0.4]) add('hoop', tubeGeo([0, 0, z], [0, 0.62, z], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.62, -0.4], [0, 0.75, -0.32], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.75, -0.32], [0, 0.75, 0.32], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.75, 0.32], [0, 0.62, 0.4], 0.024, 8), ZINC, 0);
  add('hoop', tubeGeo([0, 0.3, -0.4], [0, 0.3, 0.4], 0.016, 6), ZINC, 0);
  // --- etagerek: goot onder, uitschuifbare goot boven op een staander (één module, 0,45 m breed) ---
  const GALV = '#a9afb2';
  add('etage', boxGeo(0.1, 0.06, 1.9, 0, 0.05, 0), GALV, 0);
  add('etage', boxGeo(0.06, 1.25, 0.06, 0, 0.62, 0.95), GALV, 0);
  add('etage', boxGeo(0.12, 0.05, 1.9, 0, 1.18, -0.1, 0.06), GALV, 0);
  add('etage', tubeGeo([0, 1.25, 0.95], [0, 1.2, 0.5], 0.02, 5), GALV, 0);
  add('etage', boxGeo(0.45, 0.06, 0.06, 0, 1.9, 0.95), GALV, 0);
  return out;
}

/**
 * Fietsgeometrie (zonder wielen). `parts` = lijst onderdeelnamen (standaard alles, voor de variantshader);
 * `plain` = alleen position/normal/color(rgb), zonder bpart/uv (rijdende fietsen, effen instancekleur), `scale` = schaal.
 */
export function bikeFrameGeometry({ parts = null, plain = false, scale = 1 } = {}) {
  const ids = parts ? new Set(parts.map((p) => BIKE_PARTS[p])) : null;
  const geos = bikeParts().filter((p) => !ids || ids.has(p.part)).map((p) => finish(p.geo, p.color, p.paint, p.part));
  const g = mergeGeometries(geos);
  if (scale !== 1) g.scale(scale, scale, scale);
  return plain ? toPlain(g) : g;
}

/** Zonder bpart/uv en met rgb-kleur (lak-delen blijven wit = × instancekleur, vaste delen houden hun kleur). */
function toPlain(g) {
  const n = g.attributes.position.count, c4 = g.attributes.color.array, c3 = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c3[i * 3] = c4[i * 4]; c3[i * 3 + 1] = c4[i * 4 + 1]; c3[i * 3 + 2] = c4[i * 4 + 2]; }
  g.deleteAttribute('bpart'); g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(c3, 3));
  return g;
}

/** Verre fiets (> LOD-afstand): frame als drie balkjes + twee zeskante wielringen; bak, nietje en etagerek grof. */
export function bikeFarGeometry() {
  const P = BIKE_PARTS, list = [];
  const add = (geo, color, paint, part) => list.push(finish(geo, color, paint, part));
  const bikeish = [P.base];
  for (const part of bikeish) {
    add(tubeGeo([0, 0.3, 0], [0, 0.95, 0.17], 0.03, 3), '#ffffff', 1, part);
    add(tubeGeo([0, 0.3, 0], [0, 0.9, -0.46], 0.03, 3), '#ffffff', 1, part);
    add(tubeGeo([0, 0.35, 0.56], [0, 0.3, 0], 0.025, 3), '#ffffff', 1, part);
    add(boxGeo(0.5, 0.04, 0.05, 0, 1.04, -0.4), '#202224', 0, part);
    add(new THREE.TorusGeometry(0.34, 0.03, 3, 6).rotateY(Math.PI / 2).translate(0, 0.35, 0.56), '#111111', 0, part);
  }
  add(new THREE.TorusGeometry(0.34, 0.03, 3, 6).rotateY(Math.PI / 2).translate(0, 0.35, -0.56), '#111111', 0, P.fork);
  add(boxGeo(0.62, 0.42, 0.74, 0, 0.55, -1.0), '#a77a47', 0, P.bak);
  add(boxGeo(0.36, 0.3, 0.44, 0, 0.94, -0.62), '#2d6a3e', 0, P.crate);
  add(boxGeo(0.05, 0.75, 0.84, 0, 0.375, 0), '#9ea4a8', 0, P.hoop);
  add(boxGeo(0.1, 1.9, 1.9, 0, 0.95, 0), '#a9afb2', 0, P.etage);
  return mergeGeometries(list);
}

/**
 * Wiel om de x-as op de oorsprong (straal 1, via de instance-schaal op maat): band, velg, naaf en een spakenschijf met
 * alfa-textuur (uv's), alles met vertexkleur. `textured=false` = geen schijf (rijdende fietsen zonder textuur:
 * dan 12 dunne spaken als geometrie).
 */
export function bikeWheelGeometry({ textured = true, plain = false } = {}) {
  const list = [];
  const add = (geo, color) => list.push(finish(geo, color, 0, 0));
  add(new THREE.TorusGeometry(0.95, 0.075, 5, 20).rotateY(Math.PI / 2), '#141414');   // band (zwart, met lichte wang hieronder)
  add(new THREE.TorusGeometry(0.87, 0.025, 3, 20).rotateY(Math.PI / 2), '#b8bdc0');   // velg
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8).rotateZ(Math.PI / 2), '#9aa0a4'); // naaf
  if (textured) {
    const disc = new THREE.CircleGeometry(0.88, 16).rotateY(Math.PI / 2);
    const uv = disc.attributes.uv; // CircleGeometry-uv's lopen 0..1 over de schijf: spaken-texels
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.98, 0.5 + (uv.getY(i) - 0.5) * 0.98);
    list.push(finish(disc, '#c9cdd0', 0, 0));
  } else {
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI; add(boxGeo(0.008, 1.72, 0.008, 0, 0, 0).rotateX(a), '#aeb3b6'); }
  }
  // band/velg/naaf: uv naar de dekkende hoek-texel van de spakentextuur
  const g = mergeGeometries(list);
  if (textured) {
    const uv = g.attributes.uv, nDisc = list[list.length - 1].attributes.position.count, nOther = uv.count - nDisc;
    for (let i = 0; i < nOther; i++) uv.setXY(i, 0.015, 0.015);
  }
  return plain ? toPlain(g) : g;
}

/** Spakentextuur (RGBA, 128²): 36 spaken in een kruisspatroon, velgrand, dekkende hoek (band/naaf). Zonder DOM. */
export function spokeTextureData(size = 128) {
  const d = new Uint8Array(size * size * 4), c = size / 2, R = c * 0.98;
  const spokes = [];
  for (let k = 0; k < 36; k++) { // kruisspaken: elke spaak vertrekt raaklijnig van de naafflens
    const a = (k / 36) * Math.PI * 2, off = (k % 2 ? 1 : -1) * 0.35;
    spokes.push([a, off]);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5 - c, py = y + 0.5 - c, r = Math.hypot(px, py), i = (y * size + x) * 4;
      let a = 0;
      if (x < 6 && y < 6) a = 255; // dekkende hoek
      else if (r < R && r > c * 0.1) {
        const th = Math.atan2(py, px);
        for (const [s, off] of spokes) {
          const ang = s + off * (1 - r / R) * 0.5; // spaak draait iets naar de naaf toe (kruisingen)
          let dth = Math.abs(((th - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (dth * r < 0.7) { a = 255; break; }
        }
      }
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a;
    }
  }
  return { data: d, size };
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
