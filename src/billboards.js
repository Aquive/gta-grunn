import * as THREE from 'three';
import { filterAdsBySigns } from './lib/signDedupe.js';
import { frontAt, MAX_FRONT } from './lib/signFront.js';
import { SIGN_OFFSET } from './lib/signPlacement.js';
import { findBlindWalls, hash01, BILLBOARD_FORMAT, wallPanelSize, planBillboards, panelCorners, freeFrameParts, assignBillboardAssets, fallbackBillboardCampaigns } from './lib/billboards.js';
import { createCampaignRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { packAtlas, fitRect } from './lib/adAtlas.js';
import { attachAdsDebug } from './lib/adsDebug.js';
import { surfaceY, liftY } from './lib/surface.js';

const BG = '#202326';
const imageCache = new Map();
function loadImage(path) {
  if (!imageCache.has(path)) {
    imageCache.set(path, new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { console.warn(`reclame: ${path} niet geladen`); ok(null); };
      im.src = path.split('/').map(encodeURIComponent).join('/');
    }));
  }
  return imageCache.get(path);
}

/** Canvas-ontwerp van een placeholder-billboard (`{lines, bg, fg, accent}`) in vak r: vlak, tekst op maat, rand. */
function drawBillboard(g, r, d = {}) {
  const lines = d.lines?.length ? d.lines : ['Groningen'];
  g.fillStyle = d.bg ?? '#7a1f1f'; g.fillRect(r.x, r.y, r.w, r.h);
  g.strokeStyle = d.accent ?? d.fg ?? '#fff'; g.lineWidth = Math.max(2, r.h / 40);
  g.strokeRect(r.x + r.h * 0.05, r.y + r.h * 0.05, r.w - r.h * 0.1, r.h - r.h * 0.1);
  g.fillStyle = d.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rowH = (r.h * 0.7) / Math.max(lines.length, 1.6);
  lines.forEach((text, i) => {
    let size = Math.min(rowH * 0.9, r.h * (lines.length > 1 && i === 0 ? 0.3 : 0.26));
    const font = () => { g.font = `900 ${size}px Georgia, serif`; };
    font();
    while (g.measureText(text).width > r.w * 0.86 && size > 8) { size -= 2; font(); }
    if (i > 0) g.fillStyle = d.accent ?? d.fg ?? '#fff';
    g.fillText(text, r.x + r.w / 2, r.y + r.h * (lines.length > 1 ? 0.36 + i * 0.28 : 0.5));
  });
}

/**
 * Reclamevlakken als surfaces `billboard:<n>` (formaat `billboard`, 16:9) op de gedeelde atlas: gevelbillboards op blinde
 * muren (SIGN_OFFSET vóór de muur, bij een uitsteeksel er net voor; > MAX_FRONT: weglaten) en vrijstaande billboards op
 * masten langs invalswegen. Eén merged mesh voor alle vlakken, één InstancedMesh voor masten/achterplaten.
 */
export function buildWallAds(city, signRects = [], frontIndex = null) {
  const group = new THREE.Group();
  const hasDom = typeof document !== 'undefined';
  // gevelbord wint: muurreclames die een gevelbord overlappen vervallen
  const all = findBlindWalls(city.buildings, city.roads).map((w) => ({ ...w, ...wallPanelSize(w) }));
  const walls = filterAdsBySigns(all, signRects).map((w) => {
    const front = frontIndex ? frontAt(frontIndex, { x: w.x, z: w.z, nx: w.nx, nz: w.nz, half: w.w / 2, y0: w.y0, y1: w.y1 }) : 0;
    return { ...w, dist: SIGN_OFFSET + front, front };
  }).filter((w) => w.front <= MAX_FRONT);
  const items = planBillboards(walls);

  const surfaces = createSurfaceRegistry();
  const pos = [], uv = [], col = [], idx = [], frameParts = [];
  items.forEach((it) => {
    const free = it.kind === 'free';
    const baseY = free ? surfaceY(it.x, it.z) : liftY(it.x, it.z); // gevel: gebouwen zijn met liftBuildings al verhoogd
    const base = pos.length / 3;
    const shade = free ? 1 : 0.82 + 0.18 * hash01(`w${it.id}`); // gevel: vlekkerige verbleking
    for (const [x, y, z] of panelCorners(it, baseY)) { pos.push(x, y, z); uv.push(0, 0); col.push(shade, shade, shade); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    if (free) frameParts.push(...freeFrameParts(it, baseY));
    surfaces.register({
      id: it.surfaceId, type: free ? 'billboard_free' : 'billboard_wall', format: BILLBOARD_FORMAT, fit: 'contain', lit: true,
      width: Math.round(it.w * 100) / 100, height: Math.round(it.h * 100) / 100,
      position: [it.x + it.nx * it.dist, Math.round((baseY + it.y0 + it.h / 2) * 100) / 100, it.z + it.nz * it.dist].map((v) => Math.round(v * 100) / 100),
    });
    it.quad = base;
  });

  // Materiaal: tot de campagnes geladen zijn effen donker; daarna atlas + emissiveMap (main.js: day.registerEmissive → 's nachts verlicht)
  const material = new THREE.MeshLambertMaterial({ color: BG, vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uvAttr = new THREE.Float32BufferAttribute(uv, 2);
  geo.setAttribute('uv', uvAttr);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.lifted = true; // staat al op surfaceY/liftY; terrain.js mag niet nog eens optillen
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'muurreclames'; // draw call: alle billboardvlakken
  if (items.length) group.add(mesh);

  if (frameParts.length) {
    const frames = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.4 }), frameParts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    frameParts.forEach((f, i) => {
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, f.yaw);
      frames.setMatrixAt(i, m.compose(p.set(f.cx, f.cy, f.cz), q, s.set(f.sx, f.sy, f.sz)));
      frames.setColorAt(i, c.set(f.kind === 'mast' ? '#6b7075' : '#3a3e43'));
    });
    frames.frustumCulled = false; // cel-culling (cellCull.js, roots) bepaalt de zichtbaarheid per cel
    frames.name = 'billboard-frames';
    group.add(frames);
  }

  // ---- atlas en campagnekeuze ----
  let campaigns = null;
  const slotOf = new Map();
  function paint(reg, entries) {
    campaigns = reg;
    entries.forEach((e, i) => slotOf.set(e.asset, i));
    const layout = packAtlas([{ format: BILLBOARD_FORMAT, count: entries.length }], { scale: entries.some((e) => e.image) ? 1 : 0.75, maxSize: 4096 });
    const fit = surfaces.size ? surfaces.fitFor(BILLBOARD_FORMAT) : 'contain';
    const cv = document.createElement('canvas');
    cv.width = layout.width; cv.height = layout.height;
    const g = cv.getContext('2d');
    g.fillStyle = BG; g.fillRect(0, 0, cv.width, cv.height);
    entries.forEach((e, i) => {
      const r = layout.rect(BILLBOARD_FORMAT, i);
      if (e.image) {
        g.fillStyle = BG; g.fillRect(r.x, r.y, r.w, r.h);
        const k = fitRect(e.image.naturalWidth, e.image.naturalHeight, r.w, r.h, fit);
        g.drawImage(e.image, k.sx, k.sy, k.sw, k.sh, r.x + k.dx, r.y + k.dy, k.dw, k.dh);
      } else drawBillboard(g, r, e.asset.placeholder);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const old = material.map;
    material.color.set('#ffffff');
    material.map = tex; material.emissiveMap = tex; material.needsUpdate = true;
    old?.dispose();
    const picks = assignBillboardAssets(reg, items, { filter: (a) => slotOf.has(a) });
    for (const it of items) {
      const asset = picks.get(it.n) ?? null;
      surfaces.assign(it.surfaceId, asset);
      const r = layout.uv(BILLBOARD_FORMAT, asset ? slotOf.get(asset) : 0);
      for (const [j, [, , , u, v]] of panelCorners(it, 0).entries()) uvAttr.setXY(it.quad + j, u ? r.u1 : r.u0, v ? r.v1 : r.v0);
    }
    uvAttr.needsUpdate = true;
  }

  if (hasDom && items.length) {
    fetch('campaigns.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then(async (json) => {
      let reg = createCampaignRegistry(json);
      for (const e of reg.errors) console.warn(`reclame: ${e}`);
      if (!reg.assets(BILLBOARD_FORMAT).length) reg = createCampaignRegistry(fallbackBillboardCampaigns());
      const list = reg.assets(BILLBOARD_FORMAT);
      const ims = await Promise.all(list.map((a) => (a.path ? loadImage(a.path) : null)));
      const entries = list.map((asset, i) => ({ asset, image: ims[i] })).filter((e) => e.image || e.asset.placeholder);
      if (entries.length) paint(reg, entries);
    });
    if (new URLSearchParams(location.search).get('debug') === '1') attachAdsDebug(window, surfaces);
  } else if (!hasDom) material.color.set('#7a5aa8');

  return { group, count: walls.length, free: items.length - walls.length, material, surfaces, items, get campaigns() { return campaigns; } };
}
