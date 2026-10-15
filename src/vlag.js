import * as THREE from 'three';
import { VLAG_FORMAT, planVlaggen, flagCloth, poleParts, assignVlagAssets, fallbackVlagCampaigns, SEGMENTS } from './lib/vlag.js';
import { createCampaignRegistry, placementRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { createFootprintIndex } from './lib/facadeLayout.js';
import { getAdAtlas } from './adAtlas.js';
import { surfaceY, liftY } from './lib/surface.js';

/** Canvas-ontwerp van een placeholder-vlag (`{lines, bg, fg, accent}`) in vak r (2:3): banen boven/onder, tekst gestapeld in het midden. */
export function drawFlag(g, r, d = {}) {
  const lines = d.lines?.length ? d.lines : ['Grunn'];
  g.fillStyle = d.bg ?? '#1c4e8c'; g.fillRect(r.x, r.y, r.w, r.h);
  const stripe = r.h * 0.06;
  g.fillStyle = d.accent ?? d.fg ?? '#fff';
  g.fillRect(r.x, r.y + r.h * 0.05, r.w, stripe); g.fillRect(r.x, r.y + r.h * 0.95 - stripe, r.w, stripe);
  g.fillStyle = d.fg ?? '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rows = lines.slice(0, 3);
  rows.forEach((text, i) => {
    let size = r.h * (i ? 0.075 : 0.14);
    const font = () => { g.font = `900 ${size}px Georgia, serif`; };
    font();
    while (g.measureText(text).width > r.w * 0.86 && size > 8) { size -= 2; font(); }
    g.fillStyle = i ? (d.accent ?? d.fg ?? '#fff') : (d.fg ?? '#fff');
    g.fillText(text, r.x + r.w / 2, r.y + r.h * (0.5 + (i - (rows.length - 1) / 2) * 0.17));
  });
}

/**
 * Vlaggen (formaat `flag`, 2:3) als surfaces `vlag:<n>` op de gedeelde staande atlas (`reclame-posters`): mastvlaggen op pleinen
 * (vlag 1,0 × 1,5 m bovenin een mast van 6 m) en gevelvlaggen (0,6 × 0,9 m aan een uitstekende stok bij winkels/horeca).
 * Elke vlag = twee doeken (voor/achter, enkelzijdig materiaal) van `SEGMENTS` stukken met wapper-gewichten; de animatie draait in de
 * vertex-shader van de atlas (0 draw calls extra). Masten/stokken gaan als cilinders naar `reclame-frames`.
 */
export function buildVlaggen(city, { ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  const index = createFootprintIndex(city.buildings);
  const items = planVlaggen(city, { index });
  const surfaces = createSurfaceRegistry();
  if (!items.length) return { group, items, surfaces, count: 0 };

  const pos = [], uv = [], idx = [], quads = [], parts = [];
  const Y = new THREE.Vector3(0, 1, 0);
  for (const it of items) {
    // masten staan op het maaiveld (surfaceY); gevelstokken op de met liftBuildings verhoogde gevel (liftY)
    it.baseY = it.kind === 'mast' ? surfaceY(it.x, it.z) : liftY(it.x, it.z);
    for (const side of ['front', 'back']) {
      const c = flagCloth(it, it.baseY, { segments: SEGMENTS, side });
      const base = pos.length / 3;
      for (const p of c.pos) pos.push(...p);
      for (const t of c.uv) uv.push(...t);
      for (const i of c.index) idx.push(base + i);
      quads.push({ start: base, nv: c.nv, wave: c.wave, waveAmp: it.amp, surfaceId: side === 'front' ? it.surfaceId : undefined, n: it.n });
    }
    surfaces.register({
      id: it.surfaceId, type: it.kind === 'mast' ? 'flag_mast' : 'flag_wall', format: VLAG_FORMAT, fit: 'contain', lit: false,
      width: it.w, height: it.h,
      position: [it.ox + it.dx * it.w / 2, it.baseY + it.y0 + it.h / 2, it.oz + it.dz * it.w / 2].map((v) => Math.round(v * 100) / 100),
      normal: [-it.dz, 0, it.dx],
    });
    for (const p of poleParts(it, it.baseY)) {
      const d = new THREE.Vector3(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]), len = d.length();
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3((p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2),
        new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new THREE.Vector3(p.t, len, p.t));
      parts.push({ m, color: p.color });
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.userData.lifted = true; // staat al op surfaceY/liftY; terrain.js mag niet nog eens optillen
  const mesh = new THREE.Mesh(geo, ads.materials.portrait);
  mesh.name = 'vlaggen'; // voorlopig; gaat bij ads.build op in `reclame-posters`
  group.add(mesh);
  ads.addSource({
    name: 'vlag', format: VLAG_FORMAT, style: 'vlag', geo, surfaces, wave: 1, fade: 160,
    registry: (json) => placementRegistry(json, 'vlag'),
    quads: quads.map((q) => ({ start: q.start, nv: q.nv, wave: q.wave, waveAmp: q.waveAmp, surfaceId: q.surfaceId })),
    draw: (g, r, a) => drawFlag(g, r, a.placeholder),
    fallback: () => createCampaignRegistry(fallbackVlagCampaigns()),
    scale: { image: 1, placeholder: 1 }, fit: 'contain', lit: 0, rough: 0.85,
    pick(reg, { date, filter }) { // voor- en achterkant krijgen dezelfde campagne
      const picks = assignVlagAssets(reg, items, { date, filter });
      return quads.map((q) => picks.get(q.n) ?? null);
    },
  });

  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  ads.addFrames({ name: 'vlag', geometry: cyl, matrices: parts.map((p) => p.m), colors: parts.map((p) => new THREE.Color(p.color)), rough: 0.45, metal: 0.55 }); // → `reclame-frames`
  return { group, items, surfaces, count: items.length };
}
