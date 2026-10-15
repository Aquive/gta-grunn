import * as THREE from 'three';
import { SPANDOEK_FORMAT, planSpandoeken, cableSegments, wallRails, assignSpandoekAssets, fallbackSpandoekCampaigns } from './lib/spandoek.js';
import { panelCorners } from './lib/billboards.js';
import { SOCIETIES } from './lib/students.js';
import { createCampaignRegistry, placementRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { createFootprintIndex } from './lib/facadeLayout.js';
import { getAdAtlas } from './adAtlas.js';
import { surfaceY, liftY } from './lib/surface.js';

/** Canvas-ontwerp van een placeholder-spandoek (`{lines, bg, fg, accent}`) in vak r: doek met banen boven/onder, grote tekst + subregel. */
export function drawBanner(g, r, d = {}) {
  const lines = d.lines?.length ? d.lines : ['Groningen'];
  g.fillStyle = d.bg ?? '#1c4e8c'; g.fillRect(r.x, r.y, r.w, r.h);
  const stripe = r.h * 0.07;
  g.fillStyle = d.accent ?? d.fg ?? '#fff';
  g.fillRect(r.x, r.y, r.w, stripe); g.fillRect(r.x, r.y + r.h - stripe, r.w, stripe);
  g.fillStyle = d.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.slice(0, 2).forEach((text, i) => {
    let size = r.h * (lines.length > 1 ? (i ? 0.17 : 0.34) : 0.42);
    const font = () => { g.font = `900 ${size}px Georgia, serif`; };
    font();
    while (g.measureText(text).width > r.w * 0.9 && size > 8) { size -= 2; font(); }
    if (i) g.fillStyle = d.accent ?? d.fg ?? '#fff';
    g.fillText(text, r.x + r.w / 2, r.y + r.h * (lines.length > 1 ? (i ? 0.74 : 0.42) : 0.5));
  });
}

/**
 * Spandoeken (formaat `banner`, 3:1) als surfaces `spandoek:<n>` op de gedeelde brede atlas (`reclame-billboards`, zelfde
 * dubbelzijdige Lambert als de billboards: een doek is breed en wordt niet verlicht, dus niet de staande Standard-atlas).
 * Straatspandoek: twee doeken (voor/achter, zodat de tekst van beide kanten leest) + kabels en ogen; gevelspandoek: één vlak
 * plus roedes. Kabels/roedes gaan als dozen naar `reclame-frames` (0 extra draw calls).
 */
export function buildSpandoeken(city, { ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  const buildings = city.buildings, index = createFootprintIndex(buildings);
  const items = planSpandoeken(buildings, { index, avoid: SOCIETIES });
  if (!items.length) return { group, items, surfaces: createSurfaceRegistry(), count: 0 };

  const surfaces = createSurfaceRegistry();
  const pos = [], uv = [], idx = [], quads = [], parts = [];
  const quad = (it, flip, surfaceId) => {
    const base = pos.length / 3;
    const c = flip ? { ...it, nx: -it.nx, nz: -it.nz } : it;
    for (const [x, y, z, u, v] of panelCorners(c, it.baseY)) { pos.push(x, y, z); uv.push(u, v); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    quads.push({ start: base, surfaceId, n: it.n });
  };
  const box = (a, b, t, color) => { // dun balkje langs a→b
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length();
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize()), new THREE.Vector3(t, t, len));
    parts.push({ m, color });
  };

  for (const it of items) {
    const street = it.kind === 'street';
    it.baseY = street ? surfaceY(it.x, it.z) : liftY(it.x, it.z); // straat: grondhoogte; gevel: gebouwen zijn met liftBuildings verhoogd
    quad(it, false, it.surfaceId);
    if (street) quad(it, true, null);
    surfaces.register({
      id: it.surfaceId, type: street ? 'spandoek_street' : 'spandoek_wall', format: SPANDOEK_FORMAT, fit: 'contain', lit: false,
      width: Math.round(it.w * 100) / 100, height: Math.round(it.h * 100) / 100,
      position: [it.x + it.nx * it.dist, Math.round((it.baseY + it.y0 + it.h / 2) * 100) / 100, it.z + it.nz * it.dist].map((v) => Math.round(v * 100) / 100),
      normal: [it.nx, 0, it.nz],
    });
    if (street) {
      const { segments, eyes } = cableSegments(it, it.baseY);
      for (const [a, b] of segments) box(a, b, 0.04, '#2a2d31');
      for (const e of eyes) box([e[0], e[1] - 0.06, e[2]], [e[0], e[1] + 0.06, e[2]], 0.12, '#5a5f66');
    } else {
      for (const r of wallRails(it, it.baseY)) {
        parts.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(r.cx, r.cy, r.cz), new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r.yaw), new THREE.Vector3(r.sx, r.sy, r.sz)), color: '#2a2d31' });
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.lifted = true; // staat al op surfaceY/liftY; terrain.js mag niet nog eens optillen
  const mesh = new THREE.Mesh(geo, ads.materials.wide);
  mesh.name = 'spandoeken'; // voorlopig; gaat bij ads.build op in `reclame-billboards`
  group.add(mesh);
  ads.addSource({
    name: 'spandoek', format: SPANDOEK_FORMAT, style: 'spandoek', geo, surfaces,
    registry: (json) => placementRegistry(json, 'spandoek'),
    quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId ?? undefined })),
    draw: (g, r, a) => drawBanner(g, r, a.placeholder),
    fallback: () => createCampaignRegistry(fallbackSpandoekCampaigns()),
    scale: { image: 1, placeholder: 1 }, fit: 'contain', lit: 0, rough: 0.9,
    pick(reg, { date, filter, areas }) { // voor- en achterkant krijgen dezelfde campagne; verdeler (lib/adMix.js)
      const picks = assignSpandoekAssets(reg, items, { date, filter, areas });
      return quads.map((q) => picks.get(q.n) ?? null);
    },
  });

  const frames = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.3 }), parts.length);
  const c = new THREE.Color();
  parts.forEach((p, i) => { frames.setMatrixAt(i, p.m); frames.setColorAt(i, c.set(p.color)); });
  ads.addFrames({ name: 'spandoek', geometry: frames.geometry, matrices: parts.map((p) => p.m), colors: parts.map((p) => new THREE.Color(p.color)), rough: 0.7, metal: 0.3 }); // → `reclame-frames`
  frames.frustumCulled = false;
  frames.name = 'spandoek-frames';
  group.add(frames);

  return { group, items, surfaces, count: items.length };
}
