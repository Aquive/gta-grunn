import * as THREE from 'three';
import { ATLAS_W, ATLAS_H, rng, cellRect, drawGraffitiAtlas } from './graffitiAtlas.js';
import { createFallGroup, createVertexTilt } from './lib/breakable.js';
import { MASS } from './lib/softHit.js';
import { graffitiSpots, FORUM_SITE, fencePanels, fenceCollision, fenceGraffiti, weedPoints, hash32, unit01, ccwRing, FENCE_HEIGHT, FENCE_THICK } from './lib/graffiti.js';

const SITE_Y = 0.13; // boven wegen (0,12) en plein (0,08), onder markeringen (0,14)

/**
 * Graffiti-atlas als textuur. Met `bitmap` (uit startGraffitiAtlas, al in een worker getekend) hoeft de hoofdthread
 * niets te rasteren (~0,2–0,5 s minder laadtijd): de bitmap gaat zonder kopie in een canvas ('bitmaprenderer'), dat
 * net als vroeger als CanvasTexture (flipY, niet voorvermenigvuldigd) wordt geüpload. Zonder bitmap tekenen we hier.
 */
function graffitiAtlas(bitmap = null) {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W; canvas.height = ATLAS_H;
  const br = bitmap ? canvas.getContext('bitmaprenderer') : null;
  if (br) br.transferFromImageBitmap(bitmap);
  else drawGraffitiAtlas(canvas.getContext('2d'));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.userData = { canvas };
  return tex;
}

/** Wachttijd op de graffiti-worker (ms) voordat de hoofdthread het atlas zelf tekent. */
export const GRAFFITI_WORKER_TIMEOUT_MS = 3000;

/**
 * Start het tekenen van de graffiti-atlas in een worker (OffscreenCanvas), direct bij het begin van het laden.
 * Geeft een Promise<ImageBitmap|null>; null (geen OffscreenCanvas/worker of een fout) = buildGraffiti tekent zelf.
 */
export function startGraffitiAtlas(timeoutMs = GRAFFITI_WORKER_TIMEOUT_MS) {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let worker;
    try { worker = new Worker(new URL('./graffitiWorker.js', import.meta.url), { type: 'module' }); }
    catch { resolve(null); return; }
    // het laden wacht hierop (main.js): antwoordt de worker nooit, dan na de time-out zelf tekenen
    let timer = null;
    const done = (v) => { clearTimeout(timer); resolve(v); worker.terminate(); };
    timer = setTimeout(() => { console.warn('graffiti-worker antwoordt niet; atlas op de hoofdthread'); done(null); }, timeoutMs);
    worker.onmessage = (e) => done(e.data?.bitmap ?? null);
    worker.onerror = () => done(null);
    worker.postMessage({});
  });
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
 * `atlasBitmap`: de atlas uit startGraffitiAtlas (worker); zonder wordt hij hier getekend.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: object}}
 */
export function buildGraffiti(city, positions = null, atlasBitmap = null) {
  const group = new THREE.Group();
  group.name = 'graffiti';
  const collisionPolygons = [];
  const walls = graffitiSpots(city, { positions, scale: 1 });
  const buildings = city.buildings.filter((b) => !b.landmark && !b.pand3d);
  const panels = fencePanels(FORUM_SITE.polygon, { buildings, roads: city.roads });
  const onFence = fenceGraffiti(panels);
  const all = [...walls, ...onFence.sort((a, b) => a.layer - b.layer)]; // lagen op volgorde: bovenste laatst getekend

  const decals = new THREE.Mesh(
    decalGeometry(all),
    new THREE.MeshLambertMaterial({ map: graffitiAtlas(atlasBitmap), vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.02 }),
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
  const fall = panels.length ? fenceFall(panels, collisionPolygons, fence, decals, walls.length, onFence) : null;
  return { group, collisionPolygons, fall, counts: { walls: walls.length, fence: onFence.length, panels: panels.length } };
}

/**
 * Omrijden (lib/softHit.js): een schuttingpaneel klapt om (naar de kant waar de auto heen rijdt), met de graffiti waarvan
 * het midden op dat paneel ligt. Hoekpunten in de samengevoegde meshes kantelen om de voet van het paneel (createVertexTilt).
 */
function fenceFall(panels, polys, fence, decals, decalStart, onFence) {
  const FENCE_VERTS = 32; // per paneel: 3 vlakken + paal (5 vlakken) à 4 hoekpunten (fenceGeometry)
  const fPos = fence.geometry.attributes.position, dPos = decals.geometry.attributes.position;
  const fTilt = createVertexTilt(fPos.array), dTilt = createVertexTilt(dPos.array);
  const decalsOf = panels.map(() => []);
  onFence.forEach((g, k) => { // dichtstbijzijnde paneel (afstand tot het voetsegment)
    let best = -1, bd = Infinity;
    panels.forEach((p, i) => {
      const ex = p.bx - p.ax, ez = p.bz - p.az, l2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((g.x - p.ax) * ex + (g.z - p.az) * ez) / l2));
      const d = Math.hypot(p.ax + ex * t - g.x, p.az + ez * t - g.z);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) decalsOf[best].push(decalStart + k);
  });
  const ready = new Uint8Array(panels.length);
  const ok = () => fPos.count === panels.length * FENCE_VERTS && dPos.count === (decalStart + onFence.length) * 4; // niet onderverdeeld (terrain.js)
  const prep = (i) => {
    if (ready[i] || !ok()) return;
    ready[i] = 1;
    const p = panels[i], mx = (p.ax + p.bx) / 2, mz = (p.az + p.bz) / 2;
    let y = Infinity;
    for (let k = i * FENCE_VERTS; k < (i + 1) * FENCE_VERTS; k++) y = Math.min(y, fPos.getY(k));
    fTilt.add(i, i * FENCE_VERTS, FENCE_VERTS, [mx, y, mz]);
    decalsOf[i].forEach((d, j) => dTilt.add(i * 1000 + j, d * 4, 4, [mx, y, mz]));
  };
  return createFallGroup(panels.length, {
    polys, mass: MASS.hek,
    place: (i, angle = 0, dir = null) => {
      prep(i);
      if (!ready[i]) return;
      if (angle) {
        const p = panels[i], s = dir.x * p.nx + dir.z * p.nz >= 0 ? 1 : -1, d = { x: p.nx * s, z: p.nz * s }; // dwars op het paneel
        fTilt.apply(i, angle, d); decalsOf[i].forEach((_, j) => dTilt.apply(i * 1000 + j, angle, d));
      } else { fTilt.restore(i); decalsOf[i].forEach((_, j) => dTilt.restore(i * 1000 + j)); }
    },
    touch: () => { fPos.needsUpdate = true; dPos.needsUpdate = true; fence.geometry.computeBoundingSphere(); },
  });
}
