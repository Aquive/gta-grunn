import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Stadsbus (low-floor, 12 m; turquoise kleurstelling (oude Arriva-kleuren, voorkeur gebruiker), geen logo) als vijf samengevoegde geometrieën, één per materiaal:
//   body    lak (vertexkleur), plint, dak, airco, banden, spiegels   - Standard
//   glass   zwarte glasband rondom, A-stijl, deuren, stijlen          - Standard
//   livery  zijkanten (diagonale zwaai, band) + frontpaneel      - Standard, canvas-textuur
//   display LED-bestemmingsdisplay + zijnummer (amber op zwart)       - Basic, canvas-textuur
//   lights  achterlichten                                              - Basic (vertexkleur)
// Voorkant = -z, rechterkant (deuren) = +x. Geen lichtkegels/SpotLights. Herbruikbaar voor een bestuurbare bus.

export { BUS_DOORS, BUS_FRONT_DOOR } from './lib/busDims.js';
import { BUS_DOORS } from './lib/busDims.js';

export const BUS = { length: 12, hw: 1.24, hl: 5.98, roof: 2.94, axles: [-3.1, 3.6], doors: BUS_DOORS, wheelR: 0.5, wheelX: 1.13, wheelY: 0.5 };
export const BUS_COLORS = { paint: '#19b3bf', plinth: '#0e8a94', cream: '#f3efcf', glass: '#05080a' };
export const BUS_MATERIAL_KEYS = ['body', 'glass', 'livery', 'display', 'lights'];

const LIVERY = { w: 2048, h: 1024, sideR: [0, 0, 2048, 404], sideL: [0, 404, 2048, 404], front: [0, 808, 760, 208] };
// Eén tegel (1024 x 256) per buslijn; de atlas stapelt de tegels (rij = routenummer), zie createBusMaterials.
export const DISPLAY = { w: 1024, h: 256, front: [0, 0, 832, 128], side: [0, 140, 512, 64] };
const FALLBACK_LABEL = { ref: '', dest: '' };
const SIDE = { z0: -5.9, z1: 5.9, y0: 0.55, y1: 2.9 };
const GLASS = '#0a1a22', RUBBER = '#060707', LIT = ['#ffe6a8', '#fff0c8', '#d8ecff'];

function paint(geo, color, alpha) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.clearGroups();
  const c = new THREE.Color(color), k = alpha === undefined ? 3 : 4;
  const n = g.attributes.position.count, arr = new Float32Array(n * k);
  for (let i = 0; i < n; i++) { arr[i * k] = c.r; arr[i * k + 1] = c.g; arr[i * k + 2] = c.b; if (k === 4) arr[i * k + 3] = alpha; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, k));
  for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(key)) g.deleteAttribute(key);
  return g;
}
const box = (w, h, d, x, y, z, color, alpha) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return paint(g, color, alpha); };
/** Rechtopstaand vlak naar ±x (zijruit-verlichting) of -z/+z. */
const panel = (w, h, x, y, z, color, alpha, ry = Math.PI / 2) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(ry); g.translate(x, y, z); return paint(g, color, alpha); };

/** Afgeronde plattegrond (x,z) geëxtrudeerd van y0 tot y1, met afgeronde boven-/onderrand (bevel b). */
function slab(hw, hl, r, y0, y1, color, b = 0, cz = 0, cx = 0) {
  const w = hw - b, l = hl - b, rr = Math.max(0.02, r - b);
  const s = new THREE.Shape();
  s.moveTo(-w + rr, -l); s.lineTo(w - rr, -l); s.absarc(w - rr, -l + rr, rr, -Math.PI / 2, 0, false);
  s.lineTo(w, l - rr); s.absarc(w - rr, l - rr, rr, 0, Math.PI / 2, false);
  s.lineTo(-w + rr, l); s.absarc(-w + rr, l - rr, rr, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -l + rr); s.absarc(-w + rr, -l + rr, rr, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: b > 0.08 ? 2 : 1, curveSegments: b > 0.08 ? 4 : 2 });
  g.rotateX(-Math.PI / 2); g.translate(cx, y0 + b, cz);
  return paint(g, color);
}

/** Dunne balk tussen twee punten (spiegelarmen, wissers). */
function beam(p0, p1, t, color, t2 = t) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
  const len = a.distanceTo(b), g = new THREE.BoxGeometry(t, t2, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return paint(g, color);
}

/** Vlak met uv's uit een atlasregio [x,y,w,h] (pixels). rotY draait het vlak (π = naar -z, π/2 = naar +x). */
function quad(w, h, region, atlas, rotY, x, y, z) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv, [rx, ry, rw, rh] = region;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / atlas.w, 1 - (ry + (1 - uv.getY(i)) * rh) / atlas.h);
  g.rotateY(rotY); g.translate(x, y, z);
  const n = g.toNonIndexed();
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
}

/** Wiel (band + velg met bouten en spaak) om de x-as, velgzijde naar +x; draait los van de romp (eigen InstancedMesh, vertexkleur). */
export function createBusWheelGeometry() {
  const { wheelR: R } = BUS, W = 0.3, parts = [];
  const tire = new THREE.CylinderGeometry(R, R, W, 16); tire.rotateZ(Math.PI / 2);
  parts.push(paint(tire, '#141516'));
  const sidewall = new THREE.CylinderGeometry(R * 0.78, R * 0.78, W + 0.012, 12); sidewall.rotateZ(Math.PI / 2);
  parts.push(paint(sidewall, '#26282a'));
  const rim = new THREE.CylinderGeometry(R * 0.56, R * 0.56, W + 0.03, 10); rim.rotateZ(Math.PI / 2);
  parts.push(paint(rim, '#b9bfc3'));
  const hub = new THREE.CylinderGeometry(R * 0.2, R * 0.2, W + 0.05, 8); hub.rotateZ(Math.PI / 2);
  parts.push(paint(hub, '#6d7478'));
  for (let i = 0; i < 6; i++) { // bouten: laten de draaiing zien
    const a = (i / 6) * Math.PI * 2;
    parts.push(box(0.04, 0.05, 0.05, W / 2 + 0.03, Math.sin(a) * R * 0.38, Math.cos(a) * R * 0.38, '#40464a'));
  }
  parts.push(box(0.03, R * 1.0, 0.07, W / 2 + 0.032, 0, 0, '#8d949a'));
  return mergeGeometries(parts);
}

/**
 * Markeert een deurblad: ±1 voorste deur, ±2 middendeur; het teken = schuifrichting langs z (− naar voren).
 * 10 + d = alleen zichtbaar als deur d (0 voor, 1 midden) dicht is (rubber vlak), 20 + d = alleen als hij open is (binnenkant).
 */
const leafOf = (g, v) => { g.userData.leaf = v; return g; };
/** Voegt samen en geeft elk hoekpunt het attribuut `dleaf` (0 = vast, anders zie leafOf). */
function mergeLeaves(list) {
  for (const g of list) {
    const n = g.attributes.position.count;
    g.setAttribute('dleaf', new THREE.BufferAttribute(new Float32Array(n).fill(g.userData.leaf ?? 0), 1));
  }
  return mergeGeometries(list);
}
export const DOOR_SLIDE = 0.58, DOOR_SINK = 0.14;
/**
 * Voegt aan een bus-materiaal het opschuiven van de deurbladen toe: instance-attribuut `aDoor` (vec2: voordeur, middendeur,
 * 0 dicht .. 1 open) en vertex-attribuut `dleaf`. Een blad schuift langs de wand en zakt iets in de romp.
 */
export function busDoorShader(mat, key) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float dleaf;\nattribute vec2 aDoor;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 if (dleaf > 9.5) { float grp = floor(dleaf * 0.1 + 0.001); float oo = dleaf - grp * 10.0 < 0.5 ? aDoor.x : aDoor.y; if (grp < 1.5 ? oo > 0.02 : oo <= 0.02) transformed = vec3(0.0); }
 else if (dleaf != 0.0) { float o = abs(dleaf) < 1.5 ? aDoor.x : aDoor.y; transformed.z += sign(dleaf) * ${DOOR_SLIDE.toFixed(2)} * o; transformed.x -= ${DOOR_SINK.toFixed(2)} * o; }`);
  };
  const k = mat.customProgramCacheKey?.bind(mat);
  mat.customProgramCacheKey = () => `${k ? k() : key}-busdoor`;
  return mat;
}

/** Stijlposities langs de zijwand (z) en het raamvlak [y0,y1] bij een z: de zwaai van de livery wordt hier uitgespaard. */
const WINDOW_PZ = [-5.5, -4.1, -3.15, -2.25, -1.55, -0.25, 0.65, 1.55, 2.45, 3.35, 4.25, 5.15, 5.55];
const windowY = (zc) => (zc > 1.9 ? [1.5, 2.5] : [1.16, 2.5]);

export function createBusGeometries() {
  const { hw, hl, roof, axles, doors } = BUS;
  const { paint: P, plinth } = BUS_COLORS;
  const sy = hw + 0.012;
  const body = [
    slab(hw + 0.006, hl + 0.006, 0.34, 0.3, 0.62, plinth, 0.05),            // donkerdere plint/rok rondom
    slab(hw, hl, 0.34, 0.5, roof, P, 0.12),                                  // romp + dakrand (afgerond)
    box(1.9, 0.14, 4.4, 0, 0.24, 0, '#16181a'),                              // onderstel
    slab(hw - 0.28, 2.4, 0.3, roof - 0.02, roof + 0.2, '#cfd6d8', 0.06, 3.2), // achterdak-verhoging (motor/batterij achter)
    slab(0.5, 1.15, 0.12, roof + 0.0, roof + 0.2, '#d9dedf', 0.05, 0.4, 0),   // airco-unit
    slab(0.46, 0.9, 0.12, roof + 0.0, roof + 0.14, '#cdd3d5', 0.04, -1.5, 0), // elektrisch pakket / luchtinlaat
    box(0.5, 0.04, 0.7, 0, roof + 0.02, -3.6, '#d9dedf'),                    // dakluik
    box(1.9, 0.5, 0.05, 0, 0.46, hl - 0.02, '#1a1c1e'),                      // motorluik/bumper achter
    box(2.2, 0.16, 0.12, 0, 0.36, -hl - 0.03, '#0d0f10'),                    // voorbumper
  ];
  const glass = [];
  // Voorruit: doorlopend tot laag, in zwart rubber, licht schuin (bovenkant naar achter)
  const ws = new THREE.BoxGeometry(2.16, 1.62, 0.04); ws.rotateX(0.07); ws.translate(0, 1.72, -hl - 0.005);
  glass.push(paint(ws, GLASS));
  glass.push(box(2.3, 1.76, 0.03, 0, 1.72, -hl + 0.02, RUBBER));
  glass.push(box(1.84, 0.34, 0.03, 0, 2.7, -hl - 0.005, RUBBER));         // bak van het bestemmingsbord
  glass.push(box(1.7, 1.0, 0.02, 0, 2.0, hl + 0.004, GLASS));             // achterruit
  glass.push(box(1.84, 1.14, 0.02, 0, 2.0, hl + 0.0, RUBBER));
  // wissers (twee armen + bladen onderaan de ruit)
  for (const px of [-0.35, 0.55]) glass.push(beam([px, 0.98, -hl - 0.03], [px + 0.52, 1.5, -hl - 0.03], 0.018, '#111214', 0.014));
  const lights = [];
  const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  // zijkanten: ruiten tussen stijlen (rechts met uitsparing voor de deuren), rubber boven/onder, lichte ruiten voor 's nachts
  const pz = WINDOW_PZ;
  const doorSpan = doors.map((c) => [c - 0.72, c + 0.72]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < pz.length - 1; i++) {
      const z0 = pz[i], z1 = pz[i + 1], zc = (z0 + z1) / 2, wd = z1 - z0 - 0.09;
      if (wd < 0.2) continue;
      if (s > 0 && doorSpan.some(([a, b]) => zc > a && zc < b)) continue;
      const [y0, y1] = windowY(zc);                                        // achter: verhoogde vloer, hogere vensterbank
      glass.push(box(0.012, y1 - y0, wd, s * 1.251, (y0 + y1) / 2, zc, GLASS));
      lights.push(panel(wd - 0.04, y1 - y0 - 0.06, s * 1.2585, (y0 + y1) / 2, zc, LIT[i % LIT.length], 0, s * Math.PI / 2));
    }
    for (let i = 0; i < pz.length; i++) {                                   // stijlen in lakkleur
      const z = pz[i];
      if (s > 0 && doorSpan.some(([a, b]) => z > a - 0.02 && z < b + 0.02)) continue;
      body.push(box(0.04, 1.4, 0.09, s * 1.262, 1.83, z, P));
    }
    glass.push(box(0.03, 0.06, 11.0, s * 1.258, 1.13, -0.1, RUBBER));      // rubber onder
    glass.push(box(0.03, 0.07, 11.0, s * 1.258, 2.535, -0.1, RUBBER));     // rubber boven
    lights.push(box(0.15, 1.05, 0.03, s * 1.0, 1.45, hl + 0.02, '#e01414', 1));       // achterlichtunit
    lights.push(box(0.15, 0.12, 0.03, s * 1.0, 0.88, hl + 0.02, '#ff9a1a', 1));
    lights.push(box(0.15, 0.1, 0.03, s * 1.0, 0.68, hl + 0.02, '#f2f2f2', 1));         // achteruitrijlicht
    lights.push(box(0.1, 0.16, 0.03, s * 1.14, 0.95, -hl - 0.026, '#ff9a1a', 1));      // knipperlicht voor
    lights.push(box(0.1, 0.1, 0.02, s * 1.19, 1.05, hl - 0.02, '#ff9a1a', 1));
    for (const az of axles) {                                               // wielkast: donkere boog + rubber randje
      body.push(archDisc(s * (hw + 0.008), az, s));
    }
    // oormspiegels: arm schuin naar buiten/voren, kop op een steun
    body.push(beam([s * 1.2, 2.3, -5.8], [s * 1.31, 2.34, -5.9], 0.05, '#0a0b0c'));
    body.push(box(0.045, 0.34, 0.14, s * 1.315, 2.12, -5.93, '#0a0b0c'));
    body.push(box(0.012, 0.3, 0.1, s * 1.343, 2.12, -5.93, '#3b4a52'));
  }
  // dubbele deuren rechts: rubber kozijn, twee glasbladen boven een lakpaneel, middennaad
  doors.forEach((c, di) => {
    glass.push(leafOf(box(0.025, 2.0, 1.36, sy + 0.02, 1.5, c, RUBBER), 10 + di)); // dichte deur: zwart kozijnvlak
    for (const o of [-0.325, 0.325]) {
      const leaf = Math.sign(o) * (di + 1); // deurbladen schuiven open (vertex-shader, zie busDoorShader)
      glass.push(leafOf(box(0.012, 1.3, 0.6, sy + 0.036, 1.78, c + o, '#14262e'), leaf));
      body.push(leafOf(box(0.03, 0.48, 0.6, sy + 0.036, 0.75, c + o, P), leaf));
      lights.push(leafOf(panel(0.56, 1.24, sy + 0.043, 1.78, c + o, '#ffe9b8', 0), leaf));
    }
    glass.push(leafOf(box(0.016, 1.98, 0.03, sy + 0.04, 1.5, c, '#000000'), 10 + di));
    glass.push(box(0.03, 0.05, 0.4, sy + 0.04, 2.58, c, '#c7ccce'));       // deurvoorziening / lampje boven de deur
    // open deur: lichte binnenkant (achterwand, instaptrede, vloerrand, stang, handrail) en kozijn van rubber
    const open = 20 + di;
    body.push(leafOf(box(0.025, 1.96, 1.34, sy + 0.02, 1.5, c, '#5f6c72'), open));
    body.push(leafOf(box(0.12, 0.05, 1.3, sy + 0.035, 0.53, c, '#7d8387'), open));
    body.push(leafOf(box(0.02, 0.014, 1.3, sy + 0.085, 0.558, c, '#d9b800'), open));
    body.push(leafOf(box(0.04, 1.9, 0.04, sy + 0.068, 1.5, c - 0.55, '#d6b000'), open));
    body.push(leafOf(box(0.03, 0.03, 1.2, sy + 0.065, 2.3, c, '#c9ced0'), open));
    for (const o of [-0.67, 0.67]) glass.push(leafOf(box(0.03, 2.0, 0.05, sy + 0.04, 1.5, c + o, RUBBER), open));
    glass.push(leafOf(box(0.03, 0.08, 1.4, sy + 0.04, 2.5, c, RUBBER), open));
    lights.push(leafOf(panel(1.2, 1.5, sy + 0.034, 1.5, c, '#ffe9b8', 0), open)); // 's nachts verlichte binnenkant
  });
  const [fx, fy, fw, fh] = LIVERY.front;
  const sideW = SIDE.z1 - SIDE.z0, sideH = SIDE.y1 - SIDE.y0, sideY = (SIDE.y0 + SIDE.y1) / 2;
  const livery = [
    quad(sideW, sideH, LIVERY.sideR, LIVERY, Math.PI / 2, sy + 0.016, sideY, 0),
    quad(sideW, sideH, LIVERY.sideL, LIVERY, -Math.PI / 2, -(sy + 0.016), sideY, 0),
    quad(1.9, 0.52, [fx, fy, fw, fh], LIVERY, Math.PI, 0, 0.54, -hl - 0.012),
  ];
  const display = [
    quad(1.7, 0.26, DISPLAY.front, DISPLAY, Math.PI, 0, 2.7, -hl - 0.026),
    quad(0.96, 0.12, DISPLAY.side, DISPLAY, Math.PI / 2, sy + 0.05, 2.63, -3.2),
    quad(0.96, 0.12, DISPLAY.side, DISPLAY, -Math.PI / 2, -(sy + 0.05), 2.63, -3.2),
  ];
  return {
    body: mergeLeaves(body), glass: mergeLeaves(glass), livery: mergeGeometries(livery),
    display: mergeGeometries(display), lights: mergeLeaves(lights),
  };
}

/** Donkere wielkastboog (halve schijf boven de as) tegen de zijwand. */
function archDisc(x, z, s) {
  const g = new THREE.CircleGeometry(0.58, 14, 0, Math.PI * 2);
  g.rotateY(s * Math.PI / 2); g.translate(x + s * 0.002, 0.58, z);
  return paint(g, '#080909');
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texture(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

function drawLivery() {
  const c = canvas(LIVERY.w, LIVERY.h), ctx = c.getContext('2d');
  const sideH = SIDE.y1 - SIDE.y0, sideW = SIDE.z1 - SIDE.z0;
  for (const [region, frontOnRight] of [[LIVERY.sideR, true], [LIVERY.sideL, false]]) {
    const [rx, ry, rw, rh] = region;
    const X = (z) => rx + rw * (frontOnRight ? 1 - (z - SIDE.z0) / sideW : (z - SIDE.z0) / sideW);
    const Y = (y) => ry + ((SIDE.y1 - y) / sideH) * rh;
    ctx.fillStyle = BUS_COLORS.cream; // diagonale zwaai van de daklijn schuin naar achteren
    ctx.beginPath();
    [[-3.7, 2.9], [-2.7, 2.9], [-1.6, 0.55], [-2.2, 0.55]].forEach(([z, y], i) => (i ? ctx.lineTo(X(z), Y(y)) : ctx.moveTo(X(z), Y(y))));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = BUS_COLORS.cream; // lage witte band onderaan (generiek, geen woordmerk)
    ctx.fillRect(rx, Y(0.78), rw, Y(0.55) - Y(0.78));
    ctx.globalCompositeOperation = 'destination-out'; // de zwaai alleen op de lak: ruiten uitsparen
    for (let i = 0; i < WINDOW_PZ.length - 1; i++) {
      const z0 = WINDOW_PZ[i], z1 = WINDOW_PZ[i + 1], [wy0, wy1] = windowY((z0 + z1) / 2);
      if (z1 - z0 < 0.29) continue;
      const xa = X(z0 + 0.045), xb = X(z1 - 0.045);
      ctx.fillRect(Math.min(xa, xb), Y(wy1), Math.abs(xb - xa), Y(wy0) - Y(wy1));
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const [fx, fy, fw, fh] = LIVERY.front;
  for (const x of [70, fw - 70]) { // lampclusters laag in de hoeken
    ctx.fillStyle = '#0b0c0d'; ctx.beginPath(); ctx.arc(fx + x, fy + 100, 54, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f6f6'; ctx.beginPath(); ctx.arc(fx + x, fy + 100, 34, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5c400'; ctx.fillRect(fx + fw / 2 - 104, fy + 142, 208, 50);
  ctx.fillStyle = '#111'; ctx.font = 'bold 36px Arial, Helvetica, sans-serif';
  ctx.fillText('BX-123-A', fx + fw / 2, fy + 168);
  return c;
}

/** LED-tegel voor één lijn: voorbord (bestemming + lijnnummer) en zijbord (nummer + bestemming), amber op zwart. */
function drawDisplayTile(ctx, y0, { ref, dest }) {
  const AMBER = '#ffb21a';
  const fit = (text, x, y, maxW, px, align) => {
    ctx.font = `bold ${px}px "Courier New", monospace`; ctx.textAlign = align;
    ctx.fillText(text, x, y, maxW);
  };
  const [fx, fy, fw, fh] = DISPLAY.front;
  ctx.fillStyle = '#000'; ctx.fillRect(fx, y0 + fy, fw, fh);
  ctx.fillStyle = AMBER; ctx.textBaseline = 'middle';
  fit(dest, fx + 24, y0 + fy + fh / 2 + 4, fw - 48 - (ref ? 190 : 0), 74, 'left');
  if (ref) fit(ref, fx + fw - 24, y0 + fy + fh / 2 + 6, 170, 118, 'right');
  const [sx, sy, sw, sh] = DISPLAY.side;
  ctx.fillStyle = '#000'; ctx.fillRect(sx, y0 + sy, sw, sh);
  ctx.fillStyle = AMBER;
  if (ref) fit(ref, sx + 16, y0 + sy + sh / 2 + 3, 130, 54, 'left');
  fit(dest, sx + (ref ? 150 : 16), y0 + sy + sh / 2 + 3, sw - (ref ? 166 : 32), 44, 'left');
  // ledraster: fijne donkere lijntjes over beide borden
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  for (const [x, y, w, h] of [[fx, fy, fw, fh], [sx, sy, sw, sh]]) {
    for (let i = 0; i < w; i += 5) ctx.fillRect(x + i, y0 + y, 1.4, h);
    for (let j = 0; j < h; j += 5) ctx.fillRect(x, y0 + y + j, w, 1.4);
  }
}

/** Atlas met één tegel per label (rij = index in `labels`); canvas = rijen x 256 hoog. */
function drawDisplay(labels) {
  const c = canvas(DISPLAY.w, DISPLAY.h * labels.length), ctx = c.getContext('2d');
  labels.forEach((l, i) => drawDisplayTile(ctx, i * DISPLAY.h, l));
  return c;
}

/**
 * Materialen bij createBusGeometries() (alleen in de browser: canvas-teksturen).
 * `labels` = [{ref, dest}] per buslijn (OSM-route, gekoppeld aan GTFS in lib/gtfsMatch.js): het display-materiaal kiest
 * per instance de tegel via het instanced attribuut `cell` (traffic.js zet het = routenummer), dus één draw call.
 */
export function createBusMaterials(labels = []) {
  const tiles = labels.length ? labels.map((l) => ({ ...FALLBACK_LABEL, ...l })) : [FALLBACK_LABEL];
  const displayMat = new THREE.MeshBasicMaterial({ map: texture(drawDisplay(tiles)), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const prev = displayMat.onBeforeCompile;
  displayMat.onBeforeCompile = (sh, r) => {
    prev?.call(displayMat, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv.y = (vMapUv.y + ${tiles.length - 1}.0 - cell) / ${tiles.length}.0;\n#endif`);
  };
  displayMat.customProgramCacheKey = () => `bus-display-atlas-${tiles.length}`;
  return {
    body: busDoorShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.3 }), 'bus-body'),
    glass: busDoorShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.55 }), 'bus-glass'),
    livery: new THREE.MeshStandardMaterial({ map: texture(drawLivery()), transparent: true, depthWrite: false, roughness: 0.4, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    display: displayMat,
    lights: busDoorShader(busLightsMaterial(), 'bus-lights'),
  };
}

/** Lichtunits: alpha 1 = altijd (achter-/knipperlichten), alpha 0 = alleen 's nachts (binnenverlichting ramen); `material.userData.night.value` 0..1. */
export function busLightsMaterial() {
  const night = { value: 0 };
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.userData.night = night;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = night;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_COLOR_ALPHA\n if (vColor.a < 0.5) { if (uNight < 0.02) discard; diffuseColor.rgb *= uNight; }\n#endif');
  };
  m.customProgramCacheKey = () => 'bus-lights-night-v1';
  return m;
}
