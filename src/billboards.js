import * as THREE from 'three';
import { filterAdsBySigns } from './lib/signDedupe.js';
import { frontAt, MAX_FRONT } from './lib/signFront.js';
import { SIGN_OFFSET } from './lib/signPlacement.js';
import { findBlindWalls, hash01, BILLBOARD_FORMAT, wallPanelSize, planBillboards, panelCorners, freeFrameParts, assignBillboardAssets, fallbackBillboardCampaigns, thinWalls } from './lib/billboards.js';
import { createCampaignRegistry, placementRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { getAdAtlas } from './adAtlas.js';
import { surfaceY, liftY } from './lib/surface.js';

/** Canvas-ontwerp van een placeholder-billboard (`{lines, bg, fg, accent}`) in vak r: vlak, tekst op maat, rand. */
export function drawBillboard(g, r, d = {}) {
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
export function buildWallAds(city, signRects = [], frontIndex = null, { ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  // gevelbord wint: muurreclames die een gevelbord overlappen vervallen
  const all = findBlindWalls(city.buildings, city.roads).map((w) => ({ ...w, ...wallPanelSize(w) }));
  const walls = thinWalls(filterAdsBySigns(all, signRects).map((w) => {
    const front = frontIndex ? frontAt(frontIndex, { x: w.x, z: w.z, nx: w.nx, nz: w.nz, half: w.w / 2, y0: w.y0, y1: w.y1 }) : 0;
    return { ...w, dist: SIGN_OFFSET + front, front };
  }).filter((w) => w.front <= MAX_FRONT)); // ruwweg de helft: de grootste blinde muren, niet te dicht bij elkaar
  const items = planBillboards(walls);

  const surfaces = createSurfaceRegistry();
  const pos = [], uv = [], col = [], idx = [], frameParts = [];
  items.forEach((it) => {
    const free = it.kind === 'free';
    const baseY = free ? surfaceY(it.x, it.z) : liftY(it.x, it.z); // gevel: gebouwen zijn met liftBuildings al verhoogd
    const base = pos.length / 3;
    const shade = free ? 1 : 0.82 + 0.18 * hash01(`w${it.id}`); // gevel: vlekkerige verbleking
    for (const [x, y, z, u, v] of panelCorners(it, baseY)) { pos.push(x, y, z); uv.push(u, v); col.push(shade, shade, shade); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    if (free) frameParts.push(...freeFrameParts(it, baseY));
    surfaces.register({
      id: it.surfaceId, type: free ? 'billboard_free' : 'billboard_wall', format: BILLBOARD_FORMAT, fit: 'contain', lit: true,
      width: Math.round(it.w * 100) / 100, height: Math.round(it.h * 100) / 100,
      position: [it.x + it.nx * it.dist, Math.round((baseY + it.y0 + it.h / 2) * 100) / 100, it.z + it.nz * it.dist].map((v) => Math.round(v * 100) / 100),
      normal: [it.nx, 0, it.nz],
    });
    it.quad = base;
  });

  // Materiaal: gedeelde brede reclame-atlas (src/adAtlas.js); tot de campagnes geladen zijn effen donker, 's nachts verlicht
  const material = ads.materials.wide;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.lifted = true; // staat al op surfaceY/liftY; terrain.js mag niet nog eens optillen
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'muurreclames'; // voorlopig; gaat bij ads.build op in de gedeelde mesh `reclame-billboards`
  if (items.length) {
    group.add(mesh);
    ads.addSource({
      name: 'billboard', format: BILLBOARD_FORMAT, style: 'billboard', geo, surfaces,
      registry: (json) => placementRegistry(json, 'billboard'),
      quads: items.map((it) => ({ start: it.quad, surfaceId: it.surfaceId })),
      draw: (g, r, a) => drawBillboard(g, r, a.placeholder),
      fallback: () => createCampaignRegistry(fallbackBillboardCampaigns()), // geen billboard-assets: de oude muurteksten
      scale: { image: 1, placeholder: 0.75 }, fit: surfaces.size ? surfaces.fitFor(BILLBOARD_FORMAT) : 'contain', lit: 1,
      pick(reg, { date, filter, areas }) {
        const picks = assignBillboardAssets(reg, items, { date, filter, areas });
        return items.map((it) => picks.get(it.n) ?? null);
      },
    });
  }

  if (frameParts.length) {
    const frames = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.4 }), frameParts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const matrices = [], colors = [];
    frameParts.forEach((f, i) => {
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, f.yaw);
      frames.setMatrixAt(i, m.compose(p.set(f.cx, f.cy, f.cz), q, s.set(f.sx, f.sy, f.sz)));
      frames.setColorAt(i, c.set(f.kind === 'mast' ? '#6b7075' : '#3a3e43'));
      matrices.push(m.clone()); colors.push(c.clone());
    });
    ads.addFrames({ name: 'billboard', geometry: frames.geometry, matrices, colors, rough: 0.6, metal: 0.4 }); // → `reclame-frames`
    frames.frustumCulled = false; // cel-culling (cellCull.js, roots) bepaalt de zichtbaarheid per cel
    frames.name = 'billboard-frames';
    group.add(frames);
  }

  return { group, count: walls.length, free: items.length - walls.length, material, surfaces, items };
}
