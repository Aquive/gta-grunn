import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Stadsbus (low-floor, 12 m; Groninger stadsbussen rijden voor Qbuzz: generieke rode kleurstelling, geen logo) als vijf samengevoegde geometrieën, één per materiaal:
//   body    lak (vertexkleur), plint, dak, airco, banden, spiegels   - Standard
//   glass   zwarte glasband rondom, A-stijl, deuren, stijlen          - Standard
//   livery  zijkanten (diagonale zwaai, band) + frontpaneel      - Standard, canvas-textuur
//   display LED-bestemmingsdisplay + zijnummer (amber op zwart)       - Basic, canvas-textuur
//   lights  achterlichten                                              - Basic (vertexkleur)
// Voorkant = -z, rechterkant (deuren) = +x. Geen lichtkegels/SpotLights. Herbruikbaar voor een bestuurbare bus.

export const BUS = { length: 12, hw: 1.24, hl: 5.98, roof: 2.94, axles: [-3.1, 3.6], doors: [-4.7, -0.9] };
export const BUS_COLORS = { paint: '#50af46', plinth: '#2f7a2a', cream: '#f4f1e6', glass: '#05080a' };
export const BUS_MATERIAL_KEYS = ['body', 'glass', 'livery', 'display', 'lights'];

const LIVERY = { w: 2048, h: 1024, sideR: [0, 0, 2048, 404], sideL: [0, 404, 2048, 404], front: [0, 808, 760, 208] };
// Eén tegel (1024 x 256) per buslijn; de atlas stapelt de tegels (rij = routenummer), zie createBusMaterials.
export const DISPLAY = { w: 1024, h: 256, front: [0, 0, 832, 128], side: [0, 140, 512, 64] };
const FALLBACK_LABEL = { ref: '', dest: '' };
const SIDE = { z0: -5.9, z1: 5.9, y0: 0.55, y1: 2.9 };

function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.clearGroups();
  const c = new THREE.Color(color);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
const box = (w, h, d, x, y, z, color) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return paint(g, color); };
const cyl = (r, len, x, y, z, color) => { const g = new THREE.CylinderGeometry(r, r, len, 16); g.rotateZ(Math.PI / 2); g.translate(x, y, z); return paint(g, color); };

/** Afgeronde plattegrond (x,z) geëxtrudeerd van y0 tot y1. */
function slab(hw, hl, r, y0, y1, color) {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hl); s.lineTo(hw - r, -hl); s.absarc(hw - r, -hl + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hl - r); s.absarc(hw - r, hl - r, r, 0, Math.PI / 2, false);
  s.lineTo(-hw + r, hl); s.absarc(-hw + r, hl - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-hw, -hl + r); s.absarc(-hw + r, -hl + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 5 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  return paint(g, color);
}

/** Dunne balk tussen twee punten (spiegelarmen). */
function beam(p0, p1, t, color) {
  const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1);
  const len = a.distanceTo(b), g = new THREE.BoxGeometry(t, t, len);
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

export function createBusGeometries() {
  const { hw, hl, roof, axles, doors } = BUS;
  const { paint: P, plinth, glass: G } = BUS_COLORS;
  const body = [
    slab(hw + 0.006, hl + 0.006, 0.3, 0.28, 0.5, plinth),   // donkerdere plint rondom
    slab(hw, hl, 0.3, 0.5, roof, P),                          // Qbuzz-groene romp + dak
    box(1.9, 0.14, 4.4, 0, 0.22, 0, '#16181a'),               // onderstel
    box(1.3, 0.16, 2.6, 0, roof + 0.08, 1.2, '#d9dedf'),      // airco-unit
    box(0.5, 0.05, 0.7, 0, roof + 0.025, -2.4, '#d9dedf'),    // dakluik
  ];
  const glass = [
    slab(hw + 0.012, hl + 0.012, 0.3, 1.2, 2.5, G),           // zwarte glasband rondom
    box(1.9, 2.05, 0.02, 0, 1.825, -hl - 0.01, G),            // voorruit + display-band, A-stijl zwart
    box(1.3, 1.0, 0.02, 0, 1.95, hl + 0.002, '#0b1013'),     // achterruit
  ];
  const lights = [];
  const sy = hw + 0.012;
  for (const s of [-1, 1]) {
    for (let z = -3.4; z < 5.6; z += 1.1) {                    // dunne zwarte stijlen
      if (s > 0 && doors.some((c) => Math.abs(z - c) < 0.8)) continue;
      glass.push(box(0.02, 1.3, 0.06, s * (sy + 0.01), 1.85, z, '#101416'));
    }
    lights.push(box(0.16, 1.0, 0.03, s * 0.86, 1.3, hl + 0.008, '#e01414'));
    lights.push(box(0.16, 0.12, 0.03, s * 0.86, 0.62, hl + 0.008, '#ff9a1a'));
    for (const az of axles) {                                   // wielen met wielkasten
      body.push(cyl(0.6, 0.012, s * (hw + 0.008), 0.6, az, '#0b0c0d'));
      body.push(cyl(0.5, 0.32, s * 1.13, 0.5, az, '#17181a'));
      body.push(cyl(0.3, 0.012, s * 1.287, 0.5, az, '#b8bec2'));
    }
    // spiegels: zwarte arm schuin naar voren, kop erachter
    body.push(beam([s * 1.2, 2.45, -5.6], [s * 1.3, 2.3, -5.98], 0.045, '#0a0b0c'));
    body.push(box(0.06, 0.3, 0.13, s * 1.3, 2.1, -5.93, '#0a0b0c'));
  }
  for (const c of doors) {                                      // dubbele deuren rechts
    glass.push(box(0.01, 2.1, 1.3, sy + 0.004, 1.45, c, '#050607'));
    for (const o of [-0.29, 0.29]) glass.push(box(0.005, 1.95, 0.56, sy + 0.0105, 1.45, c + o, '#1c2a30'));
  }
  const [fx, fy, fw, fh] = LIVERY.front;
  const sideW = SIDE.z1 - SIDE.z0, sideH = SIDE.y1 - SIDE.y0, sideY = (SIDE.y0 + SIDE.y1) / 2;
  const livery = [
    quad(sideW, sideH, LIVERY.sideR, LIVERY, Math.PI / 2, sy + 0.016, sideY, 0),
    quad(sideW, sideH, LIVERY.sideL, LIVERY, -Math.PI / 2, -(sy + 0.016), sideY, 0),
    quad(1.9, 0.52, [fx, fy, fw, fh], LIVERY, Math.PI, 0, 0.54, -hl - 0.012),
  ];
  const display = [
    quad(1.7, 0.26, DISPLAY.front, DISPLAY, Math.PI, 0, 2.68, -hl - 0.022),
    quad(0.96, 0.12, DISPLAY.side, DISPLAY, Math.PI / 2, sy + 0.018, 2.3, -3.2),
    quad(0.96, 0.12, DISPLAY.side, DISPLAY, -Math.PI / 2, -(sy + 0.018), 2.3, -3.2),
  ];
  return {
    body: mergeGeometries(body), glass: mergeGeometries(glass), livery: mergeGeometries(livery),
    display: mergeGeometries(display), lights: mergeGeometries(lights),
  };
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
    body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.3 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.6 }),
    livery: new THREE.MeshStandardMaterial({ map: texture(drawLivery()), transparent: true, depthWrite: false, roughness: 0.4, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    display: displayMat,
    lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
}
