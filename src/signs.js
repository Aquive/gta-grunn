import * as THREE from 'three';
import { measureEm, drawSignsAtlas } from './lib/signDraw.js';
import { drawInWorker, deferredCanvasTexture } from './atlasClient.js';
import { planSigns, signRect, BLADE_GAP, BAK_MIN } from './signPlan.js';
import { SIGN_OFFSET } from './lib/signPlacement.js';
import { cellFor, createShelfPacker } from './lib/signAtlas.js';

const ATLAS_W = 2048, ATLAS_H = 4096;
export const MAX_SIGNS = 640;
const IRON = '#1b1b1b';
const IRON_W = 0.045; // dikte smeedijzeren armpje

/** Geometrie-buffers met quads; elke quad krijgt een UV-rechthoek [u0,v0,u1,v1]. */
function createBuffers() {
  const pos = [], uv = [], idx = [];
  /** Quad uit 4 hoeken (LO, RO, RB, LB), voorkant tegen de klok in; double = ook de achterkant. */
  function quad(p, uvr, double = false) {
    const base = pos.length / 3;
    for (const v of p) pos.push(v[0], v[1], v[2]);
    const [u0, v0, u1, v1] = uvr;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    if (double) idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  /** Rechtopstaande quad met middelpunt (cx,cz), voorkant naar richting (fx,fz). */
  function upright(cx, cz, fx, fz, hw, y0, y1, uvr) {
    const rx = fz, rz = -fx; // rechts, gezien door wie naar de voorkant kijkt
    quad([
      [cx - rx * hw, y0, cz - rz * hw], [cx + rx * hw, y0, cz + rz * hw],
      [cx + rx * hw, y1, cz + rz * hw], [cx - rx * hw, y1, cz - rz * hw],
    ], uvr);
  }
  /** Staaf van a naar b als twee gekruiste, dubbelzijdige linten van breedte w. */
  function bar(a, b, w, uvr) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d) || 1;
    let s = [-d[2], 0, d[0]];
    const sl = Math.hypot(s[0], s[2]);
    s = sl < 1e-6 ? [w / 2, 0, 0] : [(s[0] / sl) * w / 2, 0, (s[2] / sl) * w / 2];
    const v = [d[1] * s[2], d[2] * s[0] - d[0] * s[2], -d[1] * s[0]].map((c) => c / len);
    for (const o of [s, v]) {
      quad([
        [a[0] - o[0], a[1] - o[1], a[2] - o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]],
        [b[0] + o[0], b[1] + o[1], b[2] + o[2]], [a[0] + o[0], a[1] + o[1], a[2] + o[2]],
      ], uvr, true);
    }
  }
  return { pos, uv, idx, quad, upright, bar };
}

/**
 * Gevelborden voor city.pois: één atlas (2048×4096, celmaat volgt de bordmaat) en één gemergede mesh (1 draw call).
 * Stijl per merk (huiskleuren, lettertype, vorm) of deterministisch per naam; ~15 % van horeca en oude panden
 * krijgt een dubbelzijdig uithangbord aan een smeedijzeren armpje.
 * @returns {THREE.Group & {userData: {placed: number, skipped: number, capped: number, blades: number, brands: number}}}
 */
export function buildSigns(city, positions = null, { extraWalls = null } = {}) {
  const group = new THREE.Group();
  group.name = 'signs';
  const stats = { placed: 0, capped: 0, blades: 0, brands: 0 };
  group.userData = stats;

  // meten op een klein canvas (zelfde fontmetrics); het atlas zelf wordt in een worker getekend (atlasWorker.js), terugval: hoofdthread
  const g = document.createElement('canvas').getContext('2d');
  const items = []; // tekenopdrachten voor het atlas: {x, y, cw, ch, text, style, wM, hM}
  const packer = createShelfPacker(ATLAS_W, ATLAS_H);
  const uvOf = (x, y, w, h) => [(x + 0.5) / ATLAS_W, 1 - (y + h - 0.5) / ATLAS_H, (x + w - 0.5) / ATLAS_W, 1 - (y + 0.5) / ATLAS_H];

  // smeedijzer: een effen vlak in de atlas, alle hoekpunten op het midden
  const iron = packer.alloc(32, 32);
    const iu = (iron.x + 16) / ATLAS_W, iv = 1 - (iron.y + 16) / ATLAS_H;
  const ironUV = [iu, iv, iu, iv];

  // fase 1+2: plaatsing, maat, verticale band, bordvrije zone en ontdubbeling (signPlan.js)
  const { kept, frontIndex, stats: plan } = planSigns(city, positions, { measure: (text, style) => measureEm(g, text, style), extraWalls, clear: new URLSearchParams(globalThis.location?.search ?? '').get('bordzone') !== '0' });
  Object.assign(stats, plan);
  group.userData.rects = kept.map(signRect);
  group.userData.frontIndex = frontIndex; // voor muurreclames (billboards.js)

  const B = createBuffers();
  for (const c of kept) {
    if (stats.placed >= MAX_SIGNS) { stats.capped++; continue; }
    const { style, text, w, h, along: off } = c;
    const s = c;
    const cell = cellFor(w, h);
    const at = packer.alloc(cell.w, cell.h);
    if (!at) { stats.capped++; continue; }
    items.push({ x: at.x, y: at.y, cw: cell.w, ch: cell.h, text, style, wM: w, hM: h });
    const uvr = uvOf(at.x, at.y, cell.w, cell.h);
    stats.placed++;
    if (style.brand) stats.brands++;

    if (c.blade) {
      stats.blades++;
      const ax = c.cx + s.tx * off, az = c.cz + s.tz * off;
      const y1 = c.y1; // uit planSigns: boven de luifels (BLADE_TOP of hoger)
      const y0 = c.y0;
      const mid = BLADE_GAP + w / 2, t = 0.018;
      const bx = ax + s.nx * mid, bz = az + s.nz * mid;
      B.upright(bx + s.tx * t, bz + s.tz * t, s.tx, s.tz, w / 2, y0, y1, uvr);
      B.upright(bx - s.tx * t, bz - s.tz * t, -s.tx, -s.tz, w / 2, y0, y1, uvr);
      // armpje: ligger, schoor, twee ophangstangetjes en een muurplaat
      const at3 = (d, y) => [ax + s.nx * d, y, az + s.nz * d];
      const reach = BLADE_GAP + w + 0.1, yb = y1 + 0.09;
      B.bar(at3(0, yb), at3(reach, yb), IRON_W, ironUV);
      B.bar(at3(0, y1 - Math.min(0.55, h * 0.7)), at3(BLADE_GAP + w * 0.55, yb), IRON_W * 0.8, ironUV);
      for (const d of [BLADE_GAP + 0.08, BLADE_GAP + w - 0.08]) B.bar(at3(d, yb), at3(d, y1 - 0.01), 0.02, ironUV);
      B.upright(ax + s.nx * 0.01, az + s.nz * 0.01, s.nx, s.nz, 0.06, y1 - Math.min(0.65, h * 0.8), yb + 0.08, ironUV);
    } else {
      const yc = (c.y0 + c.y1) / 2;
      B.upright(c.cx + s.tx * off, c.cz + s.tz * off, s.nx, s.nz, w / 2, yc - h / 2, yc + h / 2, uvr);
      if (c.lift > BAK_MIN) { // bord vóór een lijst/erker/portiek: zichtbare bordbak (zwart ijzer) van de gevel tot het bord
        const dist = SIGN_OFFSET + c.lift, y0 = yc - h / 2, y1 = yc + h / 2;
        const P = (u, d, y) => [c.mx + s.tx * (off + u) + s.nx * d, y, c.mz + s.tz * (off + u) + s.nz * d];
        const d0 = 0.02, d1 = dist - 0.01, hw = w / 2 - 0.02;
        B.quad([P(-hw, d0, y1), P(hw, d0, y1), P(hw, d1, y1), P(-hw, d1, y1)], ironUV, true); // boven
        B.quad([P(-hw, d0, y0), P(hw, d0, y0), P(hw, d1, y0), P(-hw, d1, y0)], ironUV, true); // onder
        B.quad([P(-hw, d0, y0), P(-hw, d1, y0), P(-hw, d1, y1), P(-hw, d0, y1)], ironUV, true); // links
        B.quad([P(hw, d0, y0), P(hw, d1, y0), P(hw, d1, y1), P(hw, d0, y1)], ironUV, true); // rechts
      }
    }
  }
  if (!stats.placed) return group;
  stats.atlasRows = packer.used;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  geo.setIndex(B.idx);
  const job = { width: ATLAS_W, height: ATLAS_H, iron: { x: iron.x, y: iron.y, size: 32, color: IRON }, items };
  const { texture: tex, fill } = deferredCanvasTexture(ATLAS_W, ATLAS_H);
  drawInWorker('signs', job).then((bitmap) => {
    if (bitmap) fill(bitmap);
    else { // geen worker: op de hoofdthread tekenen
      const c = document.createElement('canvas'); c.width = ATLAS_W; c.height = ATLAS_H;
      drawSignsAtlas(c.getContext('2d'), job);
      fill(c);
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // alphaTest: losse letters en afgeronde vormen hebben een transparante achtergrond
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: true, alphaTest: 0.5, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.frustumCulled = false;
  mesh.name = 'signs';
  group.add(mesh);
  return group;
}
