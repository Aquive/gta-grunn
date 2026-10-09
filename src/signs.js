import * as THREE from 'three';
import { placeSign, SIGN_Y, SIGN_OFFSET } from './lib/signPlacement.js';
import { resolveStyle, signSize, signPadding, applyCase, unit, TEXT_FRAC } from './lib/brandStyles.js';
import { dedupeSigns, signRect } from './lib/signDedupe.js';
import { wallSegments, bulgeSegments, createSegmentIndex, liftSign } from './lib/signFront.js';
import { streetSides } from './streetstyles.js';
import { BUILDINGS_FORMAT } from './lib/bag.js';
import { cellFor, createShelfPacker } from './lib/signAtlas.js';

const ATLAS_W = 2048, ATLAS_H = 4096;
export const MAX_SIGNS = 640;
const IRON = '#1b1b1b';
const BLADE_TOP = 4.55; // bovenkant uithangbord (m): onderkant blijft boven de luifels (3,45 m)
const FLAT_BOTTOM = 3.5; // onderkant plat bord: boven pui en luifel
const BLADE_GAP = 0.3; // afstand gevel → bord
const IRON_W = 0.045; // dikte smeedijzeren armpje

function setFont(g, style, px) {
  g.font = `${style.weight} ${px.toFixed(1)}px ${style.fontFamily}`;
  if ('letterSpacing' in g) g.letterSpacing = `${(style.tracking * px).toFixed(2)}px`;
}

/** Tekstbreedte / lettergrootte, inclusief letterspatiëring. */
function measureEm(g, text, style) {
  setFont(g, style, 100);
  let w = g.measureText(text).width;
  if ('letterSpacing' in g) w -= style.tracking * 100; // geen spatie na de laatste letter
  else w += style.tracking * 100 * Math.max(0, [...text].length - 1);
  return w / 100;
}

function shapePath(g, shape, x, y, w, h) {
  g.beginPath();
  if (shape === 'pill') g.roundRect(x, y, w, h, Math.min(h, w) / 2);
  else if (shape === 'oval') g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else g.rect(x, y, w, h);
}

/** Splits in twee regels met zo gelijk mogelijke lengte (op spaties). */
function twoLines(text) {
  const words = text.split(' ');
  let best = null, bestD = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const d = Math.abs(a.length - b.length);
    if (d < bestD) { bestD = d; best = [a, b]; }
  }
  return best;
}

/**
 * Tekent één bord in cel (x0,y0,cw,ch). Getekend wordt in 'meter-ware' eenheden (1 eenheid = hM/ch m in beide richtingen);
 * de cel wordt horizontaal geschaald zodat het bord van wM×hM meter onvervormd op de gevel staat.
 */
function drawSign(g, x0, y0, cw, ch, text, style, wM, hM) {
  const H = ch, L = (wM / hM) * ch;
  g.save();
  g.beginPath(); g.rect(x0, y0, cw, ch); g.clip();
  g.translate(x0, y0);
  g.scale(cw / L, 1);

  const { shape, accent } = style;
  const stripe = accent?.type === 'stripe' && shape !== 'letters' && shape !== 'oval';
  if (style.bg) {
    g.fillStyle = style.bg;
    shapePath(g, shape, 0, 0, L, H); g.fill();
  }
  // grafisch element
  let tx0 = 0;
  const tx1 = L; // tekstgebied
  if (stripe) {
    g.save(); shapePath(g, shape, 0, 0, L, H); g.clip();
    g.fillStyle = accent.color; g.fillRect(0, H * 0.84, L, H * 0.16);
    g.restore();
  } else if (accent?.type === 'frame' && shape !== 'letters') {
    const m = H * 0.09;
    g.strokeStyle = accent.color; g.lineWidth = Math.max(1.2, H * 0.035);
    shapePath(g, shape, m, m, L - 2 * m, H - 2 * m); g.stroke();
  } else if (accent?.type === 'block') {
    const s = H * (shape === 'letters' ? 0.9 : 0.74), m = (H - s) / 2;
    const bx = shape === 'pill' ? H * 0.3 : m;
    g.fillStyle = accent.color;
    g.beginPath(); g.roundRect(bx, m, s, s, s * 0.18); g.fill();
    if (accent.stripe) { g.fillStyle = accent.stripe; g.fillRect(bx + s / 2, m, s / 2, s); }
    if (accent.letter) {
      g.fillStyle = accent.fg ?? style.bg ?? '#ffffff';
      const px = s * (accent.letter.length > 1 ? 0.6 : 0.78);
      g.font = `${style.weight >= 700 ? 700 : 600} ${px.toFixed(1)}px ${style.fontFamily}`;
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const mm = g.measureText(accent.letter);
      const fit = Math.min(1, (s * 0.84) / mm.width);
      g.save(); g.translate(bx + s / 2, m + s / 2 + (mm.actualBoundingBoxAscent - mm.actualBoundingBoxDescent) / 2); g.scale(fit, 1);
      g.fillText(accent.letter, 0, 0); g.restore();
    }
    tx0 = bx + s;
  }

  // tekst
  const pad = (signPadding(style) - (accent?.type === 'block' ? 1.0 : 0)) * H;
  const avail = Math.max(H, tx1 - tx0 - pad);
  let px = H * (TEXT_FRAC[shape] ?? 0.58) * (style.caps === 'upper' ? 1 : 1.08);
  let lines = [text];
  let em = measureEm(g, text, style);
  let squeeze = 1;
  let need = (em * px) / avail; // >1: past niet
  if (need > 1.6 && text.includes(' ') && H >= 40) {
    lines = twoLines(text);
    em = Math.max(...lines.map((l) => measureEm(g, l, style)));
    px = Math.min(H * 0.4, px);
    need = (em * px) / avail;
  }
  if (need > 1) {
    squeeze = Math.max(0.8, 1 / need); // eerst iets smaller zetten, dan kleiner
    if (need * squeeze > 1) px /= need * squeeze;
  }
  setFont(g, style, px);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const cx = (tx0 + tx1) / 2 - (accent?.type === 'block' ? pad * 0.15 : 0);
  const lineH = px * 1.12;
  const metrics = g.measureText(lines.join(''));
  const asc = metrics.actualBoundingBoxAscent, desc = metrics.actualBoundingBoxDescent;
  const block = (lines.length - 1) * lineH;
  let baseY = H / 2 - block / 2 + (asc - desc) / 2 - (stripe ? H * 0.07 : 0);
  const trackShift = 'letterSpacing' in g ? (style.tracking * px) / 2 : 0;
  for (const line of lines) {
    g.save();
    g.translate(cx + trackShift * squeeze, baseY);
    g.scale(squeeze, 1);
    if (!style.bg) {
      g.lineJoin = 'round'; g.strokeStyle = style.fg; g.lineWidth = Math.max(1, px * 0.035); // iets voller i.v.m. alphaTest
      g.strokeText(line, 0, 0);
    }
    g.fillStyle = style.fg;
    g.fillText(line, 0, 0);
    g.restore();
    baseY += lineH;
  }
  if (accent?.type === 'underline' || (accent?.type === 'stripe' && !stripe)) {
    const tw = Math.min(avail, em * px * squeeze);
    const uy = Math.min(H * 0.9, H / 2 + block / 2 + (asc + desc) / 2 + H * 0.04);
    g.fillStyle = accent.color;
    g.fillRect(cx - tw / 2, uy, tw, Math.max(1.5, H * 0.05));
  }
  g.restore();
}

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

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W; canvas.height = ATLAS_H;
  const g = canvas.getContext('2d');
  const packer = createShelfPacker(ATLAS_W, ATLAS_H);
  const uvOf = (x, y, w, h) => [(x + 0.5) / ATLAS_W, 1 - (y + h - 0.5) / ATLAS_H, (x + w - 0.5) / ATLAS_W, 1 - (y + 0.5) / ATLAS_H];

  // smeedijzer: een effen vlak in de atlas, alle hoekpunten op het midden
  const iron = packer.alloc(32, 32);
  g.fillStyle = IRON; g.fillRect(iron.x, iron.y, 32, 32);
  const iu = (iron.x + 16) / ATLAS_W, iv = 1 - (iron.y + 16) / ATLAS_H;
  const ironUV = [iu, iv, iu, iv];

  // fase 1: plaatsing, maat en verticale band per bord; fase 2: dubbele borden op één gevelvlak ontdubbelen
  const cands = [];
  const obstacles = positions ? wallSegments(positions, city.buildings, BUILDINGS_FORMAT.scale) : [];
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
    const s = placeSign(poi, city.buildings, roads);
    if (!s) { stats.skipped++; continue; }
    const style = resolveStyle(poi.name, poi.kind, s.bouwjaar);
    const text = applyCase(poi.name, style.caps);
    const { w: w0, h } = signSize(style, measureEm(g, text, style), s.edgeLen);
    const blade = style.mount === 'blade';
    // zijdelings verschoven uithangbord (deterministisch), binnen de gevel
    const room = Math.max(0, s.edgeLen / 2 - 0.6);
    const alongPref = blade ? (unit(poi.name, 'bladepos') * 2 - 1) * Math.min(room, 2.5) : 0;
    const yc = Math.max(SIGN_Y, FLAT_BOTTOM + h / 2);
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
  const kept = dedupeSigns(cands);
  stats.deduped = cands.length - kept.length;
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
    drawSign(g, at.x, at.y, cell.w, cell.h, text, style, w, h);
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
      const yc = Math.max(SIGN_Y, FLAT_BOTTOM + h / 2);
      B.upright(c.cx + s.tx * off, c.cz + s.tz * off, s.nx, s.nz, w / 2, yc - h / 2, yc + h / 2, uvr);
    }
  }
  if (!stats.placed) return group;
  stats.atlasRows = packer.used;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  geo.setIndex(B.idx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // alphaTest: losse letters en afgeronde vormen hebben een transparante achtergrond
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.frustumCulled = false;
  mesh.name = 'signs';
  group.add(mesh);
  return group;
}
