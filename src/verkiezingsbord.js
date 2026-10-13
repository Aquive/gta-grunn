// Verkiezingsbord: vrijstaand bord (3,5 x 2,65 m) met 8 onafhankelijke posterplaatsen (poster_small), elk een andere
// fictieve partij uit public/campaigns.json. Staat er alleen in de ~5 weken voor en 1 week na een stemdag
// (lib/verkiezingsbord.js, speldatum). Alles lui: pas bij de eerste actieve datum wordt campagne/atlas/mesh gebouwd.
// Draw calls: frame/plaat = 1 InstancedMesh, alle posters + kopstrook = 1 samengevoegde mesh op één atlas (+2 totaal).
// Culling per cel via installCellCull (cellCull.js): posters als 'verkiezing-posters' (BatchedMesh per cel), frames per cel.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceY } from './lib/surface.js';
import { packAtlas, fitRect } from './lib/adAtlas.js';
import { createCampaignRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { installCellCull, propCullEnabled } from './cellCull.js';
import { BORD, BORD_LOCATIONS, BORD_SLOTS, slotRect, toWorld, bordSurfaceId, bordPicks, electionWindow, dateKey } from './lib/verkiezingsbord.js';

const STEEL = '#3b3f44', PLATE = '#1f4e8c';
const MESH_NAME = 'verkiezing-posters';
const LABEL = 'VERKIEZINGEN';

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

/** Laad een afbeelding (null bij een fout). */
const loadImage = (path) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => { console.warn(`verkiezingsbord: ${path} niet geladen`); ok(null); };
  im.src = path.split('/').map(encodeURIComponent).join('/');
});

function fitText(g, text, x, y, maxW, size, weight = '900') {
  let s = size;
  g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(text).width > maxW && s > 6) g.font = `${weight} ${--s}px "Arial Black", Arial, sans-serif`;
  g.fillText(text, x, y);
}

/** Placeholder-poster van een fictieve partij ({title, big, sub, bg, ink, accent, motif}) in vak r. */
function drawParty(g, r, d) {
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

/**
 * @param {{scene: THREE.Scene, day: {date: object, onDayChange(cb): void}}} deps
 */
export function createVerkiezingsbord({ scene, day }) {
  const group = new THREE.Group();
  group.name = 'verkiezingsbord';
  group.visible = false;
  scene.add(group);

  const surfaces = createSurfaceRegistry();
  const y0 = BORD_LOCATIONS.map((l) => surfaceY(l.x, l.z));
  for (const l of BORD_LOCATIONS) for (let s = 0; s < BORD_SLOTS; s++) {
    const r = slotRect(s), [wx, wz] = toWorld(l, r.x, r.z);
    surfaces.register({ id: bordSurfaceId(l.n, s), type: 'verkiezing_poster', format: BORD.format, fit: 'contain', lit: false,
      width: r.w, height: r.h, position: [wx, y0[l.n] + r.y, wz].map((v) => Math.round(v * 100) / 100) });
  }

  const state = { window: electionWindow(day.date), built: false, building: false, error: null, cull: null };

  async function build(date) {
    state.building = true;
    try {
      const json = await fetch('campaigns.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
      const registry = createCampaignRegistry(json);
      const picks = BORD_LOCATIONS.map((l) => bordPicks(registry, l.n, { date }));
      const assets = [...new Set(picks.flat())]; // alleen de gebruikte partijen in de atlas
      if (!assets.length) { state.error = 'geen poster_small-campagnes'; return; }
      const images = await Promise.all(assets.map((a) => (a.path ? loadImage(a.path) : null)));
      const slotOf = new Map(assets.map((a, i) => [a, i]));

      // atlas: raster poster_small + onderaan een kopstrook voor het opschrift
      const layout = packAtlas([{ format: BORD.format, count: assets.length }], { scale: 1.5, maxSize: 2048 });
      const bandH = Math.max(8, Math.round(layout.width / (BORD.header.w / (BORD.header.y1 - BORD.header.y0))));
      const total = layout.height + bandH;
      const canvas = document.createElement('canvas');
      canvas.width = layout.width; canvas.height = total;
      const g = canvas.getContext('2d');
      g.fillStyle = '#e9e9e4'; g.fillRect(0, 0, canvas.width, total);
      assets.forEach((a, i) => {
        const r = layout.rect(BORD.format, i);
        if (images[i]) { const k = fitRect(images[i].naturalWidth, images[i].naturalHeight, r.w, r.h, 'contain'); g.drawImage(images[i], k.sx, k.sy, k.sw, k.sh, r.x + k.dx, r.y + k.dy, k.dw, k.dh); }
        else drawParty(g, r, a.placeholder ?? { title: a.name, big: a.name, sub: '' });
      });
      g.fillStyle = '#ffffff'; g.fillRect(0, layout.height, canvas.width, bandH);
      g.fillStyle = PLATE; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${Math.round(bandH * 0.62)}px "Arial Black", Arial, sans-serif`;
      g.fillText(LABEL, canvas.width / 2, layout.height + bandH / 2, canvas.width * 0.94);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

      // posters + kopstrook, in wereldcoördinaten (hoogte via surfaceY), één geometrie
      const pos = [], nor = [], uvs = [], idx = [];
      const quad = (loc, base, cx, cy, cz, w, h, uv) => {
        const [nx, nz] = [Math.sin(loc.facing), Math.cos(loc.facing)], v0 = pos.length / 3;
        for (const [sx, sy, u, v] of [[-1, -1, uv.u0, uv.v0], [1, -1, uv.u1, uv.v0], [1, 1, uv.u1, uv.v1], [-1, 1, uv.u0, uv.v1]]) {
          const [wx, wz] = toWorld(loc, cx + sx * w / 2, cz);
          pos.push(wx, base + cy + sy * h / 2, wz); nor.push(nx, 0, nz); uvs.push(u, v);
        }
        idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
      };
      const vOf = (v) => (v * layout.height + bandH) / total;
      BORD_LOCATIONS.forEach((loc) => {
        for (let s = 0; s < BORD_SLOTS; s++) {
          const a = picks[loc.n][s], r = slotRect(s), q = layout.uv(BORD.format, slotOf.get(a));
          quad(loc, y0[loc.n], r.x, r.y, r.z, r.w, r.h, { u0: q.u0, u1: q.u1, v0: vOf(q.v0), v1: vOf(q.v1) });
          surfaces.assign(bordSurfaceId(loc.n, s), a);
        }
        const hd = BORD.header;
        quad(loc, y0[loc.n], 0, (hd.y0 + hd.y1) / 2, hd.z, hd.w, hd.y1 - hd.y0, { u0: 0, u1: 1, v0: 0, v1: bandH / total });
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.userData.lifted = true; // staat al op surfaceY; terrain.js mag niet onderverdelen
      const posters = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0 }));
      posters.name = MESH_NAME; posters.frustumCulled = false;

      const frame = new THREE.InstancedMesh(frameGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }), BORD_LOCATIONS.length);
      frame.name = 'verkiezing-frames'; frame.frustumCulled = false; frame.castShadow = true;
      frame.geometry.userData.lifted = frame.userData.lifted = true;
      const m = new THREE.Matrix4();
      BORD_LOCATIONS.forEach((l) => frame.setMatrixAt(l.n, m.makeRotationY(l.facing).setPosition(l.x, y0[l.n], l.z)));
      frame.instanceMatrix.needsUpdate = true;

      group.add(frame, posters);
      if (propCullEnabled()) state.cull = installCellCull(scene, { merged: [MESH_NAME], roots: [group] }); // per cel cullen (batcht posters, sorteert frames)
      state.built = true;
    } catch (e) {
      state.error = String(e?.message ?? e);
      console.warn('verkiezingsbord:', e);
    } finally {
      state.building = false;
    }
  }

  /** Speldatum → wel/niet zichtbaar; bouwt bij de eerste actieve datum. */
  function apply(date) {
    state.window = electionWindow(date);
    if (state.window.active && !state.built && !state.building && typeof document !== 'undefined') build(date).then(() => { group.visible = state.window.active && state.built; });
    group.visible = state.window.active && state.built;
  }
  apply(day.date);
  day.onDayChange(apply);

  if (new URLSearchParams(location.search).get('debug') === '1') {
    const ads = (window.__ads ??= { surfaces, list: () => [], get: () => null, near: () => [] });
    const { list, get, near } = ads;
    ads.list = () => [...list(), ...surfaces.debugList()];
    ads.get = (id) => get(id) ?? surfaces.debugList().find((s) => s.id === id) ?? null;
    ads.near = (x, z, r = 30) => { const all = surfaces.debugList(); return [...near(x, z, r), ...surfaces.near(x, z, r).map((s) => all.find((d) => d.id === s.id))]; };
    ads.verkiezing = { group, state, locations: BORD_LOCATIONS, surfaces, date: () => dateKey(day.date) };
  }

  return { group, surfaces, state, apply };
}
