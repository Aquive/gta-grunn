import * as THREE from 'three';
import { placeSign, placeSignOnEdge, SIGN_Y, SIGN_OFFSET } from './lib/signPlacement.js';
import { resolveStyle, signSize, applyCase, unit } from './lib/brandStyles.js';
import { measureEm, drawSignsAtlas } from './lib/signDraw.js';
import { drawInWorker, deferredCanvasTexture } from './atlasClient.js';
import { dedupeSigns, signRect } from './lib/signDedupe.js';
import { wallSegments, bulgeSegments, createSegmentIndex, liftSign } from './lib/signFront.js';
import { streetSides } from './streetstyles.js';
import { cellFor, createShelfPacker } from './lib/signAtlas.js';
import { signStyleWithSpec, posFraction } from './lib/streetRef.js';

const ATLAS_W = 2048, ATLAS_H = 4096;
export const MAX_SIGNS = 640;
const IRON = '#1b1b1b';
const BLADE_TOP = 4.55; // bovenkant uithangbord (m): onderkant blijft boven de luifels (3,45 m)
const FLAT_BOTTOM = 3.5; // onderkant plat bord: boven pui en luifel
const BLADE_GAP = 0.3; // afstand gevel → bord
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
export function buildSigns(city, positions = null) {
  const group = new THREE.Group();
  group.name = 'signs';
  const pois = city.pois ?? [];
  const roads = (city.roads ?? []).filter((r) => r.group === 'road' || r.group === 'pedestrian');
  const stats = { placed: 0, skipped: 0, capped: 0, blades: 0, brands: 0, blocked: 0, lifted: 0, shifted: 0 };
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

  // fase 1: plaatsing, maat en verticale band per bord; fase 2: dubbele borden op één gevelvlak ontdubbelen
  const cands = [];
  const obstacles = positions ? wallSegments(positions, city.buildings, 1) : [];
  for (const b of city.buildings) { // Waagstraat-erkers (streetstyles.js): halve cilinders r 1,6 + banden r 1,75
    if (b.landmark) continue;
    for (const side of streetSides(b.footprint, city.roads, 'Waagstraat', { maxDist: 8, minLen: 5 })) {
      const h = Math.max(4, b.height ?? 9), n = Math.max(1, Math.round(side.len / 8));
      const ux = (side.bx - side.ax) / side.len, uz = (side.bz - side.az) / side.len;
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * side.len;
        obstacles.push(...bulgeSegments(side.ax + ux * t, side.az + uz * t, side.nx, side.nz, 1.75, 0.5, h - 0.5));
      }
    }
  }
  const frontIndex = createSegmentIndex(obstacles);
  for (const [i, poi] of pois.entries()) {
    if (poi.pand3d) continue; // gebakken pand (src/panden.js): letters zitten in het model
    const s = poi.srEdge ? placeSignOnEdge(poi, poi.srEdge) : placeSign(poi, city.buildings, roads); // spec: straat- of zijgevel
    if (!s) { stats.skipped++; continue; }
    const style = signStyleWithSpec(resolveStyle(poi.name, poi.kind, s.bouwjaar), poi.sr); // straatreferentie: kleuren/vorm uit het beeld
    const text = applyCase(poi.name, style.caps);
    const { w: w0, h } = signSize(style, measureEm(g, text, style), s.edgeLen);
    const blade = style.mount === 'blade';
    // zijdelings verschoven uithangbord (deterministisch), binnen de gevel
    const room = Math.max(0, s.edgeLen / 2 - 0.6);
    // spec-positie (links/midden/rechts gezien vanaf de straat) gaat voor; een tweede spec-bord zonder positie: uithangbord aan de rand
    const specPos = poi.sr?.pos ?? (poi.srExtra && blade ? 'links' : null);
    const alongPref = specPos != null && poi.srEdge ? (posFraction(specPos, poi.srEdge) - 0.5) * s.edgeLen
      : blade ? (unit(poi.name, 'bladepos') * 2 - 1) * Math.min(room, 2.5) : 0;
    // tweede plat spec-bord van een pand (gevelletters boven de puinaam): een rij hoger
    const yc = Math.max(SIGN_Y, FLAT_BOTTOM + h / 2) + (poi.srExtra && !blade ? h + 0.25 : 0);
    const y1 = blade ? BLADE_TOP : yc + h / 2, y0 = blade ? BLADE_TOP - h : yc - h / 2;
    // vóór het voorste muurvlak (erker, vooruitspringend buurpand): schuif langs de gevel of zet het bord naar voren
    const fit = liftSign(frontIndex, { x: s.mx, z: s.mz, nx: s.nx, nz: s.nz, tx: s.tx, tz: s.tz }, { w: w0, y0, y1, edgeLen: s.edgeLen, alongPref, blade });
    if (!fit) { stats.blocked++; continue; }
    const dist = (blade ? 0.05 : SIGN_OFFSET) + fit.lift; // uithangbord: muurplaat tegen de gevel
    const w = fit.w; // evt. versmald naast een uitsteeksel
    const cx = s.mx + s.nx * dist, cz = s.mz + s.nz * dist;
    if (fit.lift > 0) stats.lifted++;
    if (fit.along !== alongPref) stats.shifted++;
    cands.push({ ...s, cx, cz, id: i, poi, style, text, w, h, blade, along: fit.along, y0, y1, brand: !!style.brand });
  }
  // extra spec-borden van één pand (gevelletters + uithangbord, zijgevel) mogen naast elkaar: buiten de ontdubbeling
  const extra = cands.filter((c) => c.poi.srExtra || c.poi.srDup);
  const kept = [...dedupeSigns(cands.filter((c) => !(c.poi.srExtra || c.poi.srDup))), ...extra];
  stats.deduped = cands.length - kept.length;
  stats.specExtra = extra.length;
  group.userData.rects = kept.map(signRect);
  group.userData.frontIndex = frontIndex; // voor muurreclames (billboards.js)
  stats.liftHist = { '0': 0, '<=0.1': 0, '<=0.2': 0 };
  for (const c of kept) { const l = (c.cx - c.mx) * c.nx + (c.cz - c.mz) * c.nz - (c.blade ? 0.05 : SIGN_OFFSET); stats.liftHist[l < 0.005 ? '0' : l <= 0.105 ? '<=0.1' : '<=0.2']++; }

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
      const y1 = BLADE_TOP;
      const y0 = y1 - h;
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
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.frustumCulled = false;
  mesh.name = 'signs';
  group.add(mesh);
  return group;
}
