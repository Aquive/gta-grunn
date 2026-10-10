import * as THREE from 'three';
import { graffitiSpots, KINDS, FORUM_SITE, fencePanels, fenceCollision, fenceGraffiti, weedPoints, hash32, unit01, ccwRing, FENCE_HEIGHT, FENCE_THICK } from './lib/graffiti.js';

const SITE_Y = 0.13; // boven wegen (0,12) en plein (0,08), onder markeringen (0,14)
const ATLAS_W = 2048, ATLAS_H = 2240;
// pieces: 1024×448 (2 × 3), tags: 512×224 (4 × 2), throw-ups: 512×224 (4 × 2)
const LAYOUT = {
  piece: { cw: 1024, ch: 448, cols: 2, x: 0, y: 0 },
  tag: { cw: 512, ch: 224, cols: 4, x: 0, y: 1344 },
  throw: { cw: 512, ch: 224, cols: 4, x: 0, y: 1792 },
};
const WORDS = ['KLEM', 'ZUKO', 'RIBO', 'TAKO', 'PLUK', 'VEXO', 'DRIM', 'SNUF', 'MOKO', 'BRUUT', 'FLOR', 'KUIP', 'YOKA', 'NEBO', 'SPRIK', 'TRUM', 'LOZE', 'PIMO', 'WRAK', 'DUKO', 'FENZ', 'GROOT'];
const TAG_COLORS = ['#101010', '#e9e9e4', '#c1272d', '#2456d6', '#b9c2cc', '#6d28d9', '#12a150', '#e8458b'];
const THROW_PALETTES = [
  ['#f2c200', '#1a1a1a', '#ffffff'], ['#2bb3a3', '#0e2230', '#f4f1de'], ['#e9e9e4', '#c1272d', '#222222'], ['#ff6a2b', '#241a3a', '#6ad1ff'],
  ['#e8458b', '#2a0f33', '#ffe38a'], ['#4aa3ff', '#0b2a66', '#ffffff'], ['#9be15d', '#143d1a', '#ffffff'], ['#c1272d', '#f4f1de', '#101010'],
];
const PIECE_PALETTES = [
  { fill: ['#ffd23f', '#ff6a2b'], line: '#1a1020', shade: '#6a1b9a', glow: '#ff4d6d' },
  { fill: ['#6ad1ff', '#2456d6'], line: '#0b1633', shade: '#0b2a66', glow: '#b8f2ff' },
  { fill: ['#ff5d8f', '#c1272d'], line: '#240b14', shade: '#4a0f2e', glow: '#ffd1e3' },
  { fill: ['#b6f26b', '#12a150'], line: '#0d2412', shade: '#0d4d2b', glow: '#f5ff9e' },
  { fill: ['#f4f1de', '#9aa4b2'], line: '#101010', shade: '#c1272d', glow: '#ffffff' },
  { fill: ['#c79bff', '#6d28d9'], line: '#160b2e', shade: '#2a1166', glow: '#ffd1ff' },
];
const sprayFont = '"Arial Black","Impact","Helvetica Neue",sans-serif';
const handFont = '"Bradley Hand","Marker Felt","Segoe Script","Brush Script MT","Comic Sans MS",cursive';

/** Seeded RNG voor de atlas (geen Math.random). */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function cellRect(kind, idx) {
  const L = LAYOUT[kind];
  return { x: L.x + (idx % L.cols) * L.cw, y: L.y + Math.floor(idx / L.cols) * L.ch, w: L.cw, h: L.ch };
}

function fitSize(g, text, family, px, maxW, weight = '') {
  g.font = `${weight} ${px}px ${family}`;
  const w = g.measureText(text).width;
  return w > maxW ? (px * maxW) / w : px;
}

/** Druppels onder letters: smalle streep met druppelkop. */
function drips(g, r, xs, y, color, maxLen, n) {
  g.save();
  g.shadowBlur = 0;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = xs[0] + r() * (xs[1] - xs[0]), len = maxLen * (0.25 + r() * 0.75), w = 2.5 + r() * 2.5;
    g.fillRect(x - w / 2, y, w, len);
    g.beginPath(); g.arc(x, y + len, w * 0.95, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/** Onregelmatige dekking: de muur schemert door op losse plekken, plus fijne ruis in de rand. */
function worn(g, r, cell, amount) {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < amount; i++) {
    g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.55})`;
    const rr = r() < 0.9 ? 0.6 + r() * 1.8 : 3 + r() * 7;
    g.beginPath(); g.arc(cell.x + r() * cell.w, cell.y + r() * cell.h, rr, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 5; i++) { // krasjes/afbladdering
    g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.3})`;
    g.fillRect(cell.x + r() * cell.w, cell.y + r() * cell.h, 8 + r() * 30, 1 + r() * 2);
  }
  g.restore();
}

/** Zachte overspray achter een tekenactie: eerst brede wazige halo, dan scherp. */
function sprayed(g, color, halo, draw) {
  g.save();
  g.shadowColor = color; g.shadowBlur = halo * 2.2; g.globalAlpha = 0.35; draw(); g.restore();
  g.save();
  g.shadowColor = color; g.shadowBlur = halo * 0.6; draw(); g.restore();
}

function drawTag(g, cell, idx) {
  const r = rng(hash32(`tag${idx}`));
  const color = TAG_COLORS[idx % TAG_COLORS.length];
  const word = WORDS[Math.floor(r() * WORDS.length)].slice(0, 4);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.48);
  g.rotate(-0.16 - r() * 0.1);
  g.transform(1, 0, -0.28, 1, 0, 0); // schuin
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, handFont, 200, cell.w * 0.9, 'italic bold');
  g.font = `italic bold ${px}px ${handFont}`;
  sprayed(g, color, 7, () => {
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(7, px * 0.13);
    g.strokeText(word, 0, 0); g.fillText(word, 0, 0);
  });
  // snelle onderstreping met uitloop, en een tweede dunne streep
  sprayed(g, color, 5, () => {
    g.strokeStyle = color; g.lineWidth = 6;
    g.beginPath(); g.moveTo(-cell.w * 0.34, px * 0.38); g.bezierCurveTo(-cell.w * 0.1, px * 0.52, cell.w * 0.15, px * 0.28, cell.w * 0.38, px * 0.4); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(-cell.w * 0.2, px * 0.5); g.lineTo(cell.w * 0.2, px * 0.44); g.stroke();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  drips(g, r, [cell.x + cell.w * 0.3, cell.x + cell.w * 0.65], cell.y + cell.h * 0.68, color, cell.h * 0.28, 1 + Math.floor(r() * 2));
  g.restore();
  worn(g, r, cell, 140);
}

function drawThrow(g, cell, idx) {
  const r = rng(hash32(`throw${idx}`));
  const [fill, line, hi] = THROW_PALETTES[idx % THROW_PALETTES.length];
  const word = WORDS[Math.floor(r() * WORDS.length)].slice(0, 4);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.46);
  g.rotate(-0.03 - r() * 0.04);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, sprayFont, 210, cell.w * 0.86, 'bold');
  g.font = `bold ${px}px ${sprayFont}`;
  // bubbelletters: brede outline (contrast), vulkleur, glans
  sprayed(g, line, 8, () => { g.strokeStyle = line; g.lineWidth = px * 0.2; g.strokeText(word, 0, 0); });
  sprayed(g, fill, 6, () => { g.strokeStyle = fill; g.lineWidth = px * 0.07; g.strokeText(word, 0, 0); g.fillStyle = fill; g.fillText(word, 0, 0); });
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = hi; g.globalAlpha = 0.5; g.fillRect(-cell.w / 2, -px * 0.45, cell.w, px * 0.1);
  g.restore();
  g.save(); g.strokeStyle = hi; g.globalAlpha = 0.55; g.lineWidth = 3; g.shadowBlur = 0;
  g.translate(-px * 0.03, -px * 0.05); g.strokeText(word, 0, 0); g.restore();
  drips(g, r, [-cell.w * 0.35, cell.w * 0.35].map((v) => cell.x + cell.w / 2 + v), cell.y + cell.h * 0.46 + px * 0.42, line, cell.h * 0.3, 2 + Math.floor(r() * 2));
  g.restore();
  worn(g, r, cell, 220);
}

function drawPiece(g, cell, idx) {
  const r = rng(hash32(`piece${idx}`));
  const pal = PIECE_PALETTES[idx % PIECE_PALETTES.length];
  const word = WORDS[(idx * 5 + 3) % WORDS.length].slice(0, 5);
  g.save();
  g.beginPath(); g.rect(cell.x, cell.y, cell.w, cell.h); g.clip();
  // wazige achtergrondvlek (burner-achtergrond)
  g.save(); g.globalAlpha = 0.5; g.shadowColor = pal.glow; g.shadowBlur = 40;
  g.fillStyle = pal.glow; g.beginPath(); g.ellipse(cell.x + cell.w / 2, cell.y + cell.h * 0.5, cell.w * 0.4, cell.h * 0.3, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.translate(cell.x + cell.w / 2, cell.y + cell.h * 0.46);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  const px = fitSize(g, word, sprayFont, 340, cell.w * 0.88, 'bold');
  const letters = [...word];
  const adv = (ch) => { g.font = `bold ${px}px ${sprayFont}`; return g.measureText(ch).width * 0.97; };
  const total = letters.reduce((s, ch) => s + adv(ch), 0);
  let x = -total / 2;
  const lay = letters.map((ch) => { const w = adv(ch); const o = { ch, x: x + w / 2, dy: (r() - 0.5) * px * 0.14, rot: (r() - 0.5) * 0.2, sc: 0.92 + r() * 0.2 }; x += w; return o; });
  g.transform(1, 0, -0.22, 1, 0, 0); // wildstyle-helling
  const each = (fn) => lay.forEach((o) => { g.save(); g.translate(o.x, o.dy); g.rotate(o.rot); g.scale(1, o.sc); g.font = `bold ${px}px ${sprayFont}`; fn(o.ch); g.restore(); });
  // 3D-schaduw: diagonaal gestapeld
  g.save(); g.shadowBlur = 0;
  for (let k = 22; k >= 1; k--) { g.save(); g.translate(k * 1.5, k * 1.3); each((ch) => { g.fillStyle = pal.shade; g.strokeStyle = pal.shade; g.lineWidth = px * 0.12; g.strokeText(ch, 0, 0); g.fillText(ch, 0, 0); }); g.restore(); }
  g.restore();
  // outline, vulling met verloop, highlights
  sprayed(g, pal.line, 7, () => each((ch) => { g.strokeStyle = pal.line; g.lineWidth = px * 0.17; g.strokeText(ch, 0, 0); }));
  const grad = g.createLinearGradient(0, -px * 0.5, 0, px * 0.5);
  grad.addColorStop(0, pal.fill[0]); grad.addColorStop(1, pal.fill[1]);
  sprayed(g, pal.fill[1], 5, () => each((ch) => { g.fillStyle = grad; g.fillText(ch, 0, 0); }));
  g.save(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4;
  each((ch) => { g.translate(-px * 0.035, -px * 0.04); g.strokeText(ch, 0, 0); });
  g.restore();
  g.save(); g.shadowBlur = 0; g.strokeStyle = pal.line; g.lineWidth = 3; // dunne binnenlijn
  each((ch) => { g.translate(px * 0.025, px * 0.03); g.globalAlpha = 0.5; g.strokeText(ch, 0, 0); });
  g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const cx = cell.x + cell.w / 2;
  drips(g, r, [cx - total * 0.4, cx + total * 0.4], cell.y + cell.h * 0.46 + px * 0.42, pal.fill[1], cell.h * 0.2, 3 + Math.floor(r() * 3));
  g.restore();
  worn(g, r, cell, 520);
}

function graffitiAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W; canvas.height = ATLAS_H;
  const g = canvas.getContext('2d');
  for (let i = 0; i < KINDS.piece.count; i++) drawPiece(g, cellRect('piece', i), i);
  for (let i = 0; i < KINDS.tag.count; i++) drawTag(g, cellRect('tag', i), i);
  for (let i = 0; i < KINDS.throw.count; i++) drawThrow(g, cellRect('throw', i), i);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData = { canvas };
  return tex;
}

function plankTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const r = rng(77);
  const n = 8, pw = 256 / n;
  for (let i = 0; i < n; i++) {
    const l = 52 + r() * 12;
    g.fillStyle = `hsl(${28 + r() * 6},${28 + r() * 10}%,${l}%)`;
    g.fillRect(i * pw, 0, pw, 256);
    for (let k = 0; k < 14; k++) { // nerf
      g.fillStyle = `rgba(60,40,20,${0.05 + r() * 0.08})`;
      g.fillRect(i * pw + r() * pw, r() * 256, 1 + r() * 2, 30 + r() * 120);
    }
    g.fillStyle = 'rgba(30,20,10,0.55)'; g.fillRect(i * pw, 0, 2, 256); // naad
    for (const y of [26, 232]) { g.fillStyle = 'rgba(40,40,40,0.8)'; g.beginPath(); g.arc(i * pw + pw / 2, y, 2.4, 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = 'rgba(55,40,25,0.45)'; g.fillRect(0, 56, 256, 10); g.fillRect(0, 190, 256, 10); // dwarslatten
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function gravelTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const r = rng(131);
  g.fillStyle = '#8c8372'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + Math.floor(r() * 90);
    g.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2.5);
  }
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(70,95,50,${0.12 + r() * 0.12})`; g.beginPath(); g.arc(r() * 256, r() * 256, 6 + r() * 14, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/** Quad-buffers voor graffitivlakken. LB, RB, RT, LT; rechts = (nz,-nx) gezien vanuit de voorkant. Kleur = (1,1,1,fade). */
function decalGeometry(spots) {
  const pos = [], uv = [], idx = [], col = [];
  for (const s of spots) {
    const rx = s.nz, rz = -s.nx, hw = s.w / 2;
    const base = pos.length / 3;
    pos.push(
      s.x - rx * hw, s.y0, s.z - rz * hw, s.x + rx * hw, s.y0, s.z + rz * hw,
      s.x + rx * hw, s.y0 + s.h, s.z + rz * hw, s.x - rx * hw, s.y0 + s.h, s.z - rz * hw,
    );
    const c = cellRect(s.kind, s.variant), e = 0.5;
    const u0 = (c.x + e) / ATLAS_W, u1 = (c.x + c.w - e) / ATLAS_W;
    const v1 = 1 - (c.y + e) / ATLAS_H, v0 = 1 - (c.y + c.h - e) / ATLAS_H;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let i = 0; i < 4; i++) col.push(1, 1, 1, s.fade ?? 1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  return geo;
}

/** Houten bouwschutting: voor- en achterkant per paneel, bovenrand en palen. u = meters/1,2; v = hoogte/2,2. */
function fenceGeometry(panels) {
  const pos = [], uv = [], idx = [];
  const quad = (p, u0, u1, v1) => {
    const b = pos.length / 3;
    for (const q of p) pos.push(...q);
    uv.push(u0, 0, u1, 0, u1, v1, u0, v1);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const H = FENCE_HEIGHT, T = FENCE_THICK / 2;
  for (const p of panels) {
    const o = [p.nx * T, p.nz * T];
    const u1 = p.len / 1.2;
    // buitenkant (normaal = n): LB→RB→RT→LT met rechts = (nz,-nx) = t tegengesteld? voorkant kijkt naar n; links→rechts = -t
    quad([[p.bx + o[0], 0, p.bz + o[1]], [p.ax + o[0], 0, p.az + o[1]], [p.ax + o[0], H, p.az + o[1]], [p.bx + o[0], H, p.bz + o[1]]], 0, u1, 1);
    quad([[p.ax - o[0], 0, p.az - o[1]], [p.bx - o[0], 0, p.bz - o[1]], [p.bx - o[0], H, p.bz - o[1]], [p.ax - o[0], H, p.az - o[1]]], 0, u1, 1);
    // bovenrand
    quad([[p.ax - o[0], H, p.az - o[1]], [p.bx - o[0], H, p.bz - o[1]], [p.bx + o[0], H, p.bz + o[1]], [p.ax + o[0], H, p.az + o[1]]], 0, u1, 0.03);
    // paal aan het begin van het paneel: 0,1 m breed, 0,1 dik, iets hoger en naar buiten
    const w = 0.08, d = 0.07, ph = H + 0.12;
    const px = p.ax, pz = p.az;
    const P = (a, b, y) => [px + p.tx * a + p.nx * b, y, pz + p.tz * a + p.nz * b];
    quad([P(w, d, 0), P(-w, d, 0), P(-w, d, ph), P(w, d, ph)], 0, 0.15, 1); // buiten
    quad([P(-w, -d, 0), P(w, -d, 0), P(w, -d, ph), P(-w, -d, ph)], 0, 0.15, 1); // binnen
    quad([P(w, -d, 0), P(w, d, 0), P(w, d, ph), P(w, -d, ph)], 0, 0.15, 1);
    quad([P(-w, d, 0), P(-w, -d, 0), P(-w, -d, ph), P(-w, d, ph)], 0, 0.15, 1);
    quad([P(-w, -d, ph), P(w, -d, ph), P(w, d, ph), P(-w, d, ph)], 0, 0.15, 0.05);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function groundGeometry(polygon) {
  const ring = ccwRing(polygon).slice(0, -1);
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
  const pos = [], uv = [];
  for (const [x, z] of ring) { pos.push(x, SITE_Y, z); uv.push(x / 4, z / 4); }
  const idx = [];
  for (const t of tris) { // omhoog gericht, ongeacht de winding
    const [a, b, c] = t;
    const cross = (ring[b][0] - ring[a][0]) * (ring[c][1] - ring[a][1]) - (ring[b][1] - ring[a][1]) * (ring[c][0] - ring[a][0]);
    idx.push(a, cross > 0 ? c : b, cross > 0 ? b : c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function weedGeometry(points) {
  const pos = [], col = [], idx = [];
  const greens = ['#5a7a35', '#6f8a3c', '#8a8a45', '#4d6d30'];
  for (const p of points) {
    const c = new THREE.Color(greens[hash32(`wc${p.seed}`) % greens.length]);
    const h = 0.12 + 0.28 * p.s, w = 0.1 * p.s;
    for (let k = 0; k < 5; k++) { // waaier van blaadjes
      const a = (k * Math.PI) / 5 + unit01(`wa${p.seed}`) * 3;
      const dx = Math.cos(a) * w, dz = Math.sin(a) * w;
      const b = pos.length / 3;
      pos.push(p.x - dx, SITE_Y, p.z - dz, p.x + dx, SITE_Y, p.z + dz, p.x + dx * 0.2, SITE_Y + h, p.z + dz * 0.2);
      for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b);
      idx.push(b, b + 1, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Graffiti op gevels langs smalle straatjes (sporadisch) en de afgezette bouwplaats naast het Forum.
 * Eén graffiti-atlas en één mesh voor alle vlakken (gevels + schutting) = 1 draw call; plus schutting, grond en onkruid.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: object}}
 */
export function buildGraffiti(city, positions = null) {
  const group = new THREE.Group();
  group.name = 'graffiti';
  const collisionPolygons = [];
  const walls = graffitiSpots(city, { positions, scale: 1 });
  const buildings = city.buildings.filter((b) => !b.landmark);
  const panels = fencePanels(FORUM_SITE.polygon, { buildings, roads: city.roads });
  const onFence = fenceGraffiti(panels);
  const all = [...walls, ...onFence.sort((a, b) => a.layer - b.layer)]; // lagen op volgorde: bovenste laatst getekend

  const decals = new THREE.Mesh(
    decalGeometry(all),
    new THREE.MeshLambertMaterial({ map: graffitiAtlas(), vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.02 }),
  );
  decals.name = 'graffiti-vlakken';
  decals.frustumCulled = false;
  group.add(decals);

  const fence = new THREE.Mesh(fenceGeometry(panels), new THREE.MeshLambertMaterial({ map: plankTexture(), side: THREE.DoubleSide }));
  fence.name = 'bouwschutting';
  fence.castShadow = true;
  fence.frustumCulled = false;
  group.add(fence);

  const ground = new THREE.Mesh(groundGeometry(FORUM_SITE.polygon), new THREE.MeshLambertMaterial({ map: gravelTexture() }));
  ground.name = 'braakliggend-terrein';
  ground.receiveShadow = true;
  group.add(ground);

  const weeds = new THREE.Mesh(weedGeometry(weedPoints(FORUM_SITE.polygon)), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  weeds.name = 'onkruid';
  weeds.frustumCulled = false;
  group.add(weeds);

  collisionPolygons.push(...fenceCollision(panels));
  return { group, collisionPolygons, counts: { walls: walls.length, fence: onFence.length, panels: panels.length } };
}
