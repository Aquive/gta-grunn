import * as THREE from 'three';
import { graffitiSpots, FORUM_SITE, fencePanels, fenceCollision, fenceGraffiti, weedPoints, hash32, unit01, ccwRing, FENCE_HEIGHT, FENCE_THICK } from './lib/graffiti.js';

const CELL_W = 512, CELL_H = 256, COLS = 4, ROWS = 4;
const SITE_Y = 0.13; // boven wegen (0,12) en plein (0,08), onder markeringen (0,14)
const WORDS = ['ZEKO', 'KLEM', 'RIBO', 'TAKO', 'PLUK', 'VEXO', 'DRIM', 'SNUF', 'MOKO', 'BRUUT', 'FLOR', 'KUIP'];
const PALETTES = [
  { fill: '#f2c200', line: '#1a1a1a', accent: '#e0245e' },
  { fill: '#2bb3a3', line: '#10202a', accent: '#f4f1de' },
  { fill: '#e8e8e8', line: '#c1272d', accent: '#222222' },
  { fill: '#ff6a2b', line: '#241a3a', accent: '#6ad1ff' },
];
const sprayFont = ['"Arial Black"', 'Impact', 'sans-serif'].join(',');

/** Seeded RNG voor de atlas (geen Math.random). */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function drawStar(g, cx, cy, r, points = 5) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
}

/** Fit tekst in cel: schaal font zodat breedte ≤ maxW. */
function fitFont(g, text, family, px, maxW, weight = '') {
  g.font = `${weight} ${px}px ${family}`;
  const w = g.measureText(text).width;
  if (w > maxW) g.font = `${weight} ${(px * maxW) / w}px ${family}`;
}

function drips(g, r, x0, x1, y, color) {
  g.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const x = x0 + r() * (x1 - x0), len = 14 + r() * 40;
    g.fillRect(x, y, 4, len);
    g.beginPath(); g.arc(x + 2, y + len, 3.5, 0, Math.PI * 2); g.fill();
  }
}

/** Eén cel: stijl = idx % 4 (tag, throw-up, piece, stencil), kleurstelling = floor(idx / 4). */
function drawCell(g, idx) {
  const col = idx % COLS, row = Math.floor(idx / COLS);
  const x0 = col * CELL_W, y0 = row * CELL_H;
  const style = col, pal = PALETTES[row];
  const r = rng(hash32(`atlas${idx}`));
  const word = WORDS[Math.floor(r() * WORDS.length)];
  g.save();
  g.beginPath(); g.rect(x0, y0, CELL_W, CELL_H); g.clip();
  g.translate(x0 + CELL_W / 2, y0 + CELL_H / 2);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  if (style === 0) { // tag: snelle markerhandtekening
    g.rotate(-0.12 + r() * 0.08);
    fitFont(g, word, '"Brush Script MT","Snell Roundhand",cursive', 210, CELL_W * 0.92, 'italic bold');
    g.strokeStyle = pal.line; g.lineWidth = 16; g.strokeText(word, 0, 0);
    g.fillStyle = pal.fill; g.fillText(word, 0, 0);
    g.strokeStyle = pal.accent; g.lineWidth = 7;
    g.beginPath(); g.moveTo(-CELL_W * 0.36, 62); g.bezierCurveTo(-100, 92, 100, 38, CELL_W * 0.36, 70); g.stroke();
    drawStar(g, CELL_W * 0.36, -60, 20, 4); g.fillStyle = pal.accent; g.fill();
  } else if (style === 1) { // throw-up: dikke bubbelletters
    g.rotate(-0.04);
    const t = word.slice(0, 4);
    fitFont(g, t, sprayFont, 250, CELL_W * 0.94, 'bold');
    g.strokeStyle = pal.line; g.lineWidth = 34; g.strokeText(t, 0, 0);
    g.strokeStyle = pal.fill; g.lineWidth = 14; g.strokeText(t, 0, 0);
    g.fillStyle = pal.fill; g.fillText(t, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(-CELL_W / 2, -CELL_H / 2, CELL_W, 40);
    g.globalCompositeOperation = 'source-over';
    drips(g, r, -CELL_W * 0.32, CELL_W * 0.32, 52, pal.line);
  } else if (style === 2) { // piece: blokletters met schaduwdiepte en verloop
    fitFont(g, word, sprayFont, 230, CELL_W * 0.9, 'bold');
    g.fillStyle = pal.accent;
    for (let i = 14; i > 0; i--) g.fillText(word, i * 1.6, i * 1.6);
    g.strokeStyle = pal.line; g.lineWidth = 12; g.strokeText(word, 0, 0);
    const grad = g.createLinearGradient(0, -70, 0, 70);
    grad.addColorStop(0, pal.fill); grad.addColorStop(1, pal.accent);
    g.fillStyle = grad; g.fillText(word, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; g.strokeText(word, -3, -3);
  } else { // stencil: symbool zonder tekst
    const shape = Math.floor(r() * 3);
    g.fillStyle = pal.line;
    g.strokeStyle = pal.fill; g.lineWidth = 12;
    if (shape === 0) { drawStar(g, 0, 0, 118, 5); g.stroke(); g.fillStyle = pal.fill; g.fill(); }
    else if (shape === 1) { // kroon
      g.beginPath(); g.moveTo(-130, 80); g.lineTo(-130, -40); g.lineTo(-65, 12); g.lineTo(0, -90); g.lineTo(65, 12); g.lineTo(130, -40); g.lineTo(130, 80); g.closePath();
      g.stroke(); g.fillStyle = pal.fill; g.fill();
      g.fillStyle = pal.line; g.fillRect(-130, 50, 260, 14);
    } else { // pijl + cirkel
      g.beginPath(); g.arc(0, 0, 115, 0, Math.PI * 2); g.stroke(); g.fillStyle = pal.fill; g.fill();
      g.fillStyle = pal.line; g.beginPath(); g.moveTo(-70, -18); g.lineTo(14, -18); g.lineTo(14, -58); g.lineTo(80, 0); g.lineTo(14, 58); g.lineTo(14, 18); g.lineTo(-70, 18); g.closePath(); g.fill();
    }
  }
  g.restore();
}

function graffitiAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = CELL_W * COLS; canvas.height = CELL_H * ROWS;
  const g = canvas.getContext('2d');
  for (let i = 0; i < COLS * ROWS; i++) drawCell(g, i);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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

/** Quad-buffers voor graffitivlakken. LB, RB, RT, LT; rechts = (nz,-nx) gezien vanuit de voorkant (zoals signs.js). */
function decalGeometry(spots) {
  const pos = [], uv = [], idx = [];
  for (const s of spots) {
    const rx = s.nz, rz = -s.nx, hw = s.w / 2;
    const base = pos.length / 3;
    pos.push(
      s.x - rx * hw, s.y0, s.z - rz * hw, s.x + rx * hw, s.y0, s.z + rz * hw,
      s.x + rx * hw, s.y0 + s.h, s.z + rz * hw, s.x - rx * hw, s.y0 + s.h, s.z - rz * hw,
    );
    const col = s.variant % COLS, row = Math.floor(s.variant / COLS);
    const e = 0.5;
    const u0 = (col * CELL_W + e) / (CELL_W * COLS), u1 = ((col + 1) * CELL_W - e) / (CELL_W * COLS);
    const v1 = 1 - (row * CELL_H + e) / (CELL_H * ROWS), v0 = 1 - ((row + 1) * CELL_H - e) / (CELL_H * ROWS);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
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
  const walls = graffitiSpots(city, { positions });
  const buildings = city.buildings.filter((b) => !b.landmark);
  const panels = fencePanels(FORUM_SITE.polygon, { buildings, roads: city.roads });
  const onFence = fenceGraffiti(panels);
  const all = [...walls, ...onFence];

  const decals = new THREE.Mesh(
    decalGeometry(all),
    new THREE.MeshLambertMaterial({ map: graffitiAtlas(), alphaTest: 0.5 }),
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
