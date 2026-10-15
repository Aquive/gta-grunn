// Verkiezingsbord: vrijstaand bord (3,5 x 2,65 m) met 8 onafhankelijke posterplaatsen (poster_small), elk een andere
// fictieve partij uit public/campaigns.json. Staat er alleen in de ~5 weken voor en 1 week na een stemdag
// (lib/verkiezingsbord.js, speldatum). Posters + kopstrook staan op de gedeelde reclame-atlas (src/adAtlas.js) en gaan
// op in de gedeelde mesh `reclame-posters` (aan/uit per speldatum via de bron, zonder de atlas te herbouwen).
// Draw calls: frame/plaat = 1 InstancedMesh (alleen in de verkiezingsweken zichtbaar, culling per cel), posters +0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { placementRegistry } from './lib/campaigns.js';
import { installCellCull, propCullEnabled } from './cellCull.js';
import { FORMATS } from './lib/adAtlas.js';
import { BORD, BORD_LOCATIONS, BORD_SLOTS, slotRect, toWorld, bordSurfaceId, bordPicks, electionWindow, dateKey } from './lib/verkiezingsbord.js';

const STEEL = '#3b3f44', PLATE = '#1f4e8c';
const MESH_NAME = 'verkiezing-posters';
const LABEL = 'VERKIEZINGEN';
const SLOT_W = FORMATS.poster_small.slot[0];

/** Frame (staal), twee palen en blauwe plaat als één geometrie met vertexkleuren (lokaal, y = 0 op de grond). */
function frameGeometry() {
  const b = BORD, parts = [];
  const box = (w, h, d, x, y, z, color) => {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const cy = b.plateBottom + b.plateH / 2;
  box(b.frameW, b.frameH, b.frameD, 0, cy, 0, STEEL);
  box(b.plateW, b.plateH, b.plateD, 0, cy, b.frameD / 2 + b.plateD / 2 - 0.02, PLATE);
  for (const sx of [-1, 1]) box(b.postW, b.postH, b.postW, sx * b.postX, b.postH / 2, -b.frameD / 2 - b.postW / 2, STEEL);
  return mergeGeometries(parts);
}

function fitText(g, text, x, y, maxW, size, weight = '900') {
  let s = size;
  g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(text).width > maxW && s > 6) g.font = `${weight} ${--s}px "Arial Black", Arial, sans-serif`;
  g.fillText(text, x, y);
}

/** Placeholder-poster van een fictieve partij ({title, big, sub, bg, ink, accent, motif}) in vak r. */
export function drawParty(g, r, d) {
  const { x, y, w, h } = r, u = w / 100;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = d.bg ?? '#f4f1e8'; g.fillRect(x, y, w, h);
  g.fillStyle = d.accent ?? '#e8a317'; g.fillRect(x, y, w, 5 * u);
  g.fillStyle = d.ink ?? '#12355b'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  fitText(g, String(d.title ?? '').toUpperCase(), x + 7 * u, y + 15 * u, 86 * u, 9 * u, '700');
  g.fillStyle = d.accent ?? '#e8a317';
  fitText(g, String(d.big ?? ''), x + 6 * u, y + 40 * u, 88 * u, 26 * u);
  // motief: eenvoudige vormen in het midden
  const cx = x + 50 * u, cy = y + 70 * u;
  g.strokeStyle = g.fillStyle = d.ink ?? '#12355b'; g.lineWidth = 2.2 * u; g.lineCap = 'round';
  switch (d.motif) {
    case 'wind': for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + 14 * u, cy - 8 * u + k * 9 * u); g.bezierCurveTo(x + 40 * u, cy - 16 * u + k * 9 * u, x + 55 * u, cy + k * 9 * u, x + 86 * u, cy - 10 * u + k * 9 * u); g.stroke(); } break;
    case 'bricks': for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) g.fillRect(x + (16 + col * 24 + (row % 2) * 8) * u, cy - 14 * u + row * 10 * u, 21 * u, 7 * u); break;
    case 'blocks': g.fillRect(cx - 24 * u, cy + 2 * u, 48 * u, 10 * u); g.fillRect(cx - 16 * u, cy - 8 * u, 32 * u, 10 * u); g.fillRect(cx - 8 * u, cy - 18 * u, 16 * u, 10 * u); break;
    case 'mug': g.strokeRect(cx - 14 * u, cy - 14 * u, 24 * u, 28 * u); g.beginPath(); g.arc(cx + 14 * u, cy, 8 * u, -Math.PI / 2, Math.PI / 2); g.stroke(); g.fillRect(cx - 14 * u, cy - 14 * u, 24 * u, 8 * u); break;
    case 'jar': g.strokeRect(cx - 14 * u, cy - 10 * u, 28 * u, 26 * u); g.fillRect(cx - 16 * u, cy - 16 * u, 32 * u, 6 * u); break;
    case 'slice': g.beginPath(); g.moveTo(cx - 24 * u, cy + 10 * u); g.lineTo(cx + 24 * u, cy + 10 * u); g.lineTo(cx + 14 * u, cy - 12 * u); g.lineTo(cx - 14 * u, cy - 12 * u); g.closePath(); g.fill(); break;
    case 'tower': g.fillRect(cx - 6 * u, cy - 16 * u, 12 * u, 32 * u); g.beginPath(); g.moveTo(cx - 8 * u, cy - 16 * u); g.lineTo(cx, cy - 28 * u); g.lineTo(cx + 8 * u, cy - 16 * u); g.closePath(); g.fill(); break;
    case 'bell': g.beginPath(); g.arc(cx, cy, 16 * u, Math.PI, 0); g.lineTo(cx + 20 * u, cy + 12 * u); g.lineTo(cx - 20 * u, cy + 12 * u); g.closePath(); g.fill(); g.beginPath(); g.arc(cx, cy + 16 * u, 3 * u, 0, Math.PI * 2); g.fill(); break;
    default: g.beginPath(); g.arc(cx, cy, 14 * u, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = d.ink ?? '#12355b';
  fitText(g, String(d.sub ?? ''), x + 7 * u, y + 94 * u, 86 * u, 6 * u, '700');
  g.restore();
}

/** Kopstrook met opschrift in vak r. */
function drawBand(g, r) {
  g.fillStyle = '#ffffff'; g.fillRect(r.x, r.y, r.w, r.h);
  g.fillStyle = PLATE; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.round(r.h * 0.62)}px "Arial Black", Arial, sans-serif`;
  g.fillText(LABEL, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.94);
}

/**
 * Bouwt borden en posters meteen (onzichtbaar); `useDay(day)` koppelt de speldatum (zichtbaar in de verkiezingsweken,
 * ook na `day.onDayChange`). Met `day` in deps gebeurt dat direct.
 * @param {{scene: THREE.Scene, day?: {date: object, onDayChange(cb): void}, ads?: object}} deps
 */
export function createVerkiezingsbord({ scene, day = null, ads = getAdAtlas() }) {
  const group = new THREE.Group();
  group.name = 'verkiezingsbord';
  group.visible = false;
  scene.add(group);

  const surfaces = createSurfaceRegistry();
  const y0 = BORD_LOCATIONS.map((l) => surfaceY(l.x, l.z));
  for (const l of BORD_LOCATIONS) for (let s = 0; s < BORD_SLOTS; s++) {
    const r = slotRect(s), [wx, wz] = toWorld(l, r.x, r.z);
    surfaces.register({ id: bordSurfaceId(l.n, s), type: 'verkiezing_poster', format: BORD.format, fit: 'contain', lit: false,
      width: r.w, height: r.h, position: [wx, y0[l.n] + r.y, wz].map((v) => Math.round(v * 100) / 100),
      normal: [Math.sin(l.facing), 0, Math.cos(l.facing)].map((v) => Math.round(v * 1000) / 1000) });
  }

  const state = { window: electionWindow(day?.date ?? null), built: true, error: null, cull: null };

  // posters + kopstrook in wereldcoördinaten (hoogte via surfaceY), uv 0/1 per hoek; de atlas zet de echte uv's
  const pos = [], nor = [], uvs = [], idx = [], quads = [];
  const quad = (loc, base, cx, cy, cz, w, h, q) => {
    const [nx, nz] = [Math.sin(loc.facing), Math.cos(loc.facing)], v0 = pos.length / 3;
    for (const [sx, sy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      const [wx, wz] = toWorld(loc, cx + sx * w / 2, cz);
      pos.push(wx, base + cy + sy * h / 2, wz); nor.push(nx, 0, nz); uvs.push(u, v);
    }
    idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    quads.push({ ...q, start: v0 });
  };
  const hd = BORD.header;
  BORD_LOCATIONS.forEach((loc) => {
    for (let s = 0; s < BORD_SLOTS; s++) {
      const r = slotRect(s);
      quad(loc, y0[loc.n], r.x, r.y, r.z, r.w, r.h, { n: loc.n, slot: s, surfaceId: bordSurfaceId(loc.n, s) });
    }
    quad(loc, y0[loc.n], 0, (hd.y0 + hd.y1) / 2, hd.z, hd.w, hd.y1 - hd.y0, { n: loc.n, extra: 'band' });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.userData.lifted = true; // staat al op surfaceY; terrain.js mag niet onderverdelen
  const posters = new THREE.Mesh(geo, ads.materials.portrait);
  posters.name = MESH_NAME; posters.frustumCulled = false; // voorlopig; gaat bij ads.build op in `reclame-posters`

  const source = ads.addSource({
    name: 'verkiezing', format: BORD.format, style: 'party', geo, surfaces,
    registry: (json) => placementRegistry(json, 'verkiezingsbord'),
    quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId, extra: q.extra })),
    draw: (g, r, a) => drawParty(g, r, a.placeholder ?? { title: a.name, big: a.name, sub: '' }),
    scale: { image: 1.5, placeholder: 1.5 }, fit: 'contain', bg: '#e9e9e4', lit: 0, rough: 0.75,
    visible: state.window.active,
    extras: { band: { aspect: hd.w / (hd.y1 - hd.y0), slotW: 3 * Math.round(SLOT_W * 1.5), draw: drawBand } },
    pick(reg, { date, filter }) { // per bord deterministisch (andere partij per plek zolang er genoeg zijn)
      const picks = BORD_LOCATIONS.map((l) => bordPicks(reg, l.n, { date, filter }));
      return quads.map((q) => (q.extra ? null : picks[q.n][q.slot] ?? null));
    },
  });

  const frame = new THREE.InstancedMesh(frameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }), BORD_LOCATIONS.length);
  frame.name = 'verkiezing-frames'; frame.frustumCulled = false; frame.castShadow = true;
  frame.geometry.userData.lifted = frame.userData.lifted = true;
  const m = new THREE.Matrix4(), matrices = [];
  BORD_LOCATIONS.forEach((l) => { frame.setMatrixAt(l.n, m.makeRotationY(l.facing).setPosition(l.x, y0[l.n], l.z)); matrices[l.n] = m.clone(); });
  frame.instanceMatrix.needsUpdate = true;
  group.add(frame, posters);
  // → `reclame-frames` (gedeelde BatchedMesh, culling per exemplaar); zonder multi_draw blijft de InstancedMesh (cel-culling)
  const frames = ads.addFrames({ name: 'verkiezing', geometry: frame.geometry, matrices, rough: 0.55, metal: 0.3, visible: state.window.active });
  if (propCullEnabled()) queueMicrotask(() => { if (!frames.batched && frame.parent) state.cull = installCellCull(scene, { merged: [], roots: [group] }); });

  /** Speldatum → borden en posters wel/niet zichtbaar (posters via de gedeelde atlas, zonder herbouw). */
  function apply(date) {
    state.window = electionWindow(date);
    group.visible = state.window.active;
    source.setVisible(state.window.active);
    frames.setVisible(state.window.active);
  }
  function useDay(d) { apply(d.date); d.onDayChange(apply); dayRef = d; }
  let dayRef = null;
  if (day) useDay(day);

  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === '1') {
    const ads0 = (window.__ads ??= { list: () => [], get: () => null, near: () => [] });
    ads0.verkiezing = { group, state, locations: BORD_LOCATIONS, surfaces, date: () => dateKey(dayRef?.date) };
  }

  return { group, surfaces, state, apply, useDay, source, frames };
}
