// Prikbord (Fase C van het reclamesysteem): kurkbord met houten lijst (aan een gevel of vrijstaand op twee palen) vol
// kleine flyers: 8-12 per bord, mengsel van `poster_small` (2:3) en `square` (1:1), scheef (±4°) en overlappend geprikt,
// elk een andere fictieve campagne uit public/campaigns.json (categorie `prikbord`, met geldigheidsperiode: oude flyers
// verdwijnen op de speldatum). Layout, plekken en keuze: lib/prikbord.js.
// Draw calls: de flyers staan op de gedeelde reclame-atlas (poster_small -> `reclame-posters`, square ->
// `reclame-billboards`), bord + lijst + palen in `reclame-frames`: +0 draw calls. Flyers liggen 1-4 cm voor het kurk
// met oplopende offset per flyer (tegen z-fighting; vierkanten, die op het brede materiaal met polygonOffset staan,
// liggen altijd bovenop).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { placementRegistry } from './lib/campaigns.js';
import { installCellCull, propCullEnabled } from './cellCull.js';
import { PRIKBORD, PRIKBORD_SITES, prikbordLayout, prikbordPicks, prikbordSurfaceId, toWorldP } from './lib/prikbord.js';

const WOOD = '#6e4b2a', CORK = '#b98d57';

function boxPart(parts, w, h, d, x, y, z, color) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  parts.push(g);
}

/** Lijst + kurkplaat (+ twee palen bij `post`) als één geometrie met vertexkleuren, lokaal (y = 0 op de grond, z = 0 = muur). */
export function prikbordFrameGeometry(post) {
  const P = PRIKBORD, parts = [], cy = P.bottom + P.frameH / 2, zc = P.frameD / 2;
  boxPart(parts, P.frameW, P.border, P.frameD, 0, P.bottom + P.border / 2, zc, WOOD);
  boxPart(parts, P.frameW, P.border, P.frameD, 0, P.bottom + P.frameH - P.border / 2, zc, WOOD);
  for (const sx of [-1, 1]) boxPart(parts, P.border, P.frameH - 2 * P.border, P.frameD, sx * (P.frameW / 2 - P.border / 2), cy, zc, WOOD);
  boxPart(parts, P.innerW, P.innerH, P.corkD, 0, P.innerY, P.corkD / 2, CORK);
  if (post) for (const sx of [-1, 1]) boxPart(parts, P.postW, P.postH, P.postW, sx * P.postX, P.postH / 2, -P.postW / 2, '#5a3d22');
  return mergeGeometries(parts);
}

function fitText(g, text, x, y, maxW, size, weight = '800') {
  let s = size;
  g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(text).width > maxW && s > 6) g.font = `${weight} ${--s}px "Arial Black", Arial, sans-serif`;
  g.fillText(text, x, y);
}

function wrapLines(g, text, maxW, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (cur && g.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/** Placeholder-flyer ({title, big, sub, bg, ink, accent, tear}) in vak r (2:3 of 1:1; geen echte namen of nummers). */
export function drawFlyer(g, r, d) {
  const { x, y, w, h } = r, u = w / 100, tall = h > w * 1.2, tearH = d.tear ? (tall ? 0.18 : 0.2) * h : 0;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = d.bg ?? '#f4f1e8'; g.fillRect(x, y, w, h);
  g.fillStyle = d.accent ?? '#e8a317'; g.fillRect(x, y, w, h * 0.05);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = d.ink ?? '#222';
  fitText(g, String(d.title ?? '').toUpperCase(), x + w / 2, y + h * 0.17, w * 0.88, 8.5 * u, '700');
  g.fillStyle = d.accent ?? '#e8a317'; g.fillRect(x + w * 0.1, y + h * 0.21, w * 0.8, Math.max(1, h * 0.012));
  g.fillStyle = d.ink ?? '#222';
  fitText(g, String(d.big ?? ''), x + w / 2, y + h * (tall ? 0.45 : 0.5), w * 0.9, 24 * u, '900');
  const body = h - tearH;
  g.font = `600 ${Math.round(7.2 * u)}px Arial, sans-serif`;
  const lines = wrapLines(g, d.sub ?? '', w * 0.84, tall ? 4 : 3);
  const lh = 9 * u, y0 = y + body * (tall ? 0.6 : 0.68);
  lines.forEach((t, i) => g.fillText(t, x + w / 2, y0 + i * lh, w * 0.88));
  if (tearH) { // afscheurstrookjes onderaan (zonder telefoonnummers: alleen streepjes)
    const n = 6, sw = w / n, ty = y + h - tearH;
    g.fillStyle = d.accent ?? '#e8a317'; g.fillRect(x, ty, w, Math.max(1, h * 0.008));
    g.strokeStyle = d.ink ?? '#222'; g.lineWidth = Math.max(1, u * 0.5); g.setLineDash([3 * u, 2 * u]);
    for (let k = 1; k < n; k++) { g.beginPath(); g.moveTo(x + k * sw, ty); g.lineTo(x + k * sw, y + h); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = d.ink ?? '#222';
    for (let k = 0; k < n; k++) { g.save(); g.translate(x + (k + 0.5) * sw, y + h - 2 * u); g.rotate(-Math.PI / 2); g.fillRect(0, -1.2 * u, tearH * 0.62, 2.4 * u); g.restore(); }
  }
  g.fillStyle = '#c8322b'; g.beginPath(); g.arc(x + w / 2, y + h * 0.075, 3.2 * u, 0, Math.PI * 2); g.fill(); // punaise
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x + w / 2 - u, y + h * 0.075 - u, 1.1 * u, 0, Math.PI * 2); g.fill();
  g.restore();
}

/**
 * Bouwt alle borden (lijst/kurk/palen in `reclame-frames`) en flyers (gedeelde atlas) meteen. Hoogte via `surfaceY`
 * (alles staat al op de grond: `lifted`).
 * @param {{scene: THREE.Scene, ads?: object}} deps
 */
export function createPrikbord({ scene, ads = getAdAtlas() }) {
  const P = PRIKBORD, group = new THREE.Group();
  group.name = 'prikbord';
  scene.add(group);

  const surfaces = createSurfaceRegistry();
  const y0 = PRIKBORD_SITES.map((s) => surfaceY(s.x, s.z));
  const layouts = PRIKBORD_SITES.map((s) => prikbordLayout(s.n));
  const byFormat = { poster_small: [], square: [] };

  // flyers in wereldcoördinaten, per formaat een eigen geometrie (portrait- resp. wide-atlas); uv 0/1 per hoek
  const geos = {};
  for (const format of Object.keys(byFormat)) geos[format] = { pos: [], nor: [], uvs: [], idx: [] };
  PRIKBORD_SITES.forEach((site) => layouts[site.n].forEach((f) => {
    const G = geos[f.format], v0 = G.pos.length / 3, nrm = [Math.sin(site.facing), 0, Math.cos(site.facing)];
    const c = Math.cos(f.rot), s = Math.sin(f.rot);
    for (const [sx, sy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      const px = sx * f.w / 2, py = sy * f.h / 2;
      const [wx, wz] = toWorldP(site, f.x + px * c - py * s, P.corkD + f.z);
      G.pos.push(wx, y0[site.n] + f.y + px * s + py * c, wz); G.nor.push(...nrm); G.uvs.push(u, v);
    }
    G.idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    const id = prikbordSurfaceId(site.n, f.slot);
    byFormat[f.format].push({ n: site.n, slot: f.slot, start: v0, surfaceId: id });
    const mid = [0, 1, 2].map((k) => (G.pos[(v0) * 3 + k] + G.pos[(v0 + 2) * 3 + k]) / 2).map((v) => Math.round(v * 100) / 100);
    surfaces.register({ id, type: 'prikbord_flyer', format: f.format, fit: 'cover', lit: false, width: f.w, height: f.h, position: mid, normal: nrm.map((v) => Math.round(v * 1000) / 1000) });
  }));

  const sources = {};
  for (const format of Object.keys(byFormat)) {
    const G = geos[format], quads = byFormat[format];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(G.uvs, 2));
    geo.setIndex(G.idx);
    geo.userData.lifted = true; // staat al op surfaceY; terrain.js mag niet onderverdelen
    const source = ads.addSource({
      name: `prikbord-${format}`, format, style: 'flyer', geo, surfaces,
      registry: (json) => placementRegistry(json, 'prikbord'),
      quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId })),
      draw: (g, r, a) => drawFlyer(g, r, a.placeholder ?? { title: a.name, big: a.name, sub: '' }),
      scale: { image: 1.5, placeholder: 1.5 }, fit: 'cover', bg: '#f4f1e8', lit: 0, rough: 0.85, fade: P.fade,
      pick(reg, { date, filter }) { // per bord deterministisch; geen actieve campagne = geen flyer (vlak uit)
        const picks = PRIKBORD_SITES.map((s) => prikbordPicks(reg, s.n, layouts[s.n], { date, filter }));
        return quads.map((q, i) => {
          const a = picks[q.n][q.slot] ?? null;
          source.setQuadVisible(i, !!a);
          return a;
        });
      },
    });
    sources[format] = source;
  }

  // lijst, kurk en palen: één geometrie per variant (aan de gevel / op palen), matrices per bord
  const frames = [];
  for (const post of [false, true]) {
    const sites = PRIKBORD_SITES.filter((s) => (s.mount === 'post') === post);
    if (!sites.length) continue;
    const geometry = prikbordFrameGeometry(post);
    geometry.userData.lifted = true;
    const matrices = sites.map((s) => new THREE.Matrix4().makeRotationY(s.facing).setPosition(s.x, y0[s.n], s.z));
    const inst = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }), sites.length);
    inst.name = post ? 'prikbord-frames-post' : 'prikbord-frames'; inst.frustumCulled = false; inst.castShadow = true;
    inst.userData.lifted = true;
    matrices.forEach((mt, i) => inst.setMatrixAt(i, mt));
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
    // → `reclame-frames` (BatchedMesh, culling per exemplaar); zonder multi_draw blijft de InstancedMesh (cel-culling)
    frames.push({ inst, handle: ads.addFrames({ name: inst.name, geometry, matrices, rough: 0.8, metal: 0, fade: P.fade }) });
  }
  const state = { cull: null };
  if (propCullEnabled()) queueMicrotask(() => { if (frames.some((f) => !f.handle.batched && f.inst.parent)) state.cull = installCellCull(scene, { merged: [], roots: [group] }); });

  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === '1') {
    const ads0 = (window.__ads ??= { list: () => [], get: () => null, near: () => [] });
    ads0.prikbord = { group, sites: PRIKBORD_SITES, layouts, surfaces, sources, state };
  }
  return { group, surfaces, layouts, sources, frames, state };
}
