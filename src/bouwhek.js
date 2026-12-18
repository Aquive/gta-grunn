import * as THREE from 'three';
import { BOUW_FORMATS, PANEL_W, PANEL_H, planBouwhekken, panelRing, postPoints, assignBouwhekAssets, fallbackBouwhekCampaigns } from './lib/bouwhek.js';
import { panelCorners } from './lib/billboards.js';
import { createCampaignRegistry, placementRegistry } from './lib/campaigns.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { createSiteIndex } from './lib/abriGround.js';
import { cityTerraces } from './lib/terrace.js';
import { drawBanner } from './spandoek.js';
import { drawBillboard } from './billboards.js';
import { getAdAtlas } from './adAtlas.js';
import { surfaceY } from './lib/surface.js';
import { createInstanceFall } from './instanceFall.js';
import { MASS } from './lib/softHit.js';

/** Eén paneel in eenheidsmaat (3,5 × 2,0 m, diepte 0,05): stalen buisframe met gaas van verticale draden (elke ~0,3 m) en 3 dwarsdraden. */
export function panelGeometry() {
  const parts = [];
  const add = (cx, cy, sx, sy, sz = 0.035) => parts.push(new THREE.BoxGeometry(sx, sy, sz).translate(cx, cy, 0));
  const T = 0.04, lo = 0.12; // buisdikte, vrije hoogte onder het gaas (voetblok)
  add(0, PANEL_H - T / 2, PANEL_W, T); add(0, lo + T / 2, PANEL_W, T); // boven- en onderbuis
  add(-PANEL_W / 2 + T / 2, PANEL_H / 2 + lo / 2, T, PANEL_H - lo); add(PANEL_W / 2 - T / 2, PANEL_H / 2 + lo / 2, T, PANEL_H - lo); // stijlen
  const N = 11; // gaas: verticale draden + 3 dwarsdraden
  for (let i = 1; i < N; i++) add(-PANEL_W / 2 + (PANEL_W * i) / N, (PANEL_H + lo) / 2, 0.012, PANEL_H - lo - 2 * T, 0.012);
  for (const f of [0.25, 0.5, 0.75]) add(0, lo + (PANEL_H - lo) * f, PANEL_W - 2 * T, 0.012, 0.012);
  const merged = mergeBoxes(parts);
  for (const p of parts) p.dispose();
  return merged;
}

function mergeBoxes(geos) {
  const pos = [], nor = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    for (const i of g.index.array) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

/**
 * Bouwhekken (Fase C): 6 fictieve bouwplaatsen, omringd door standaard mobiele hekken (3,5 × 2,0 m) met voetblokken; 2-3 doeken per
 * hek (banner 3:1 over twee panelen, billboard 16:9 op één paneel) op de gedeelde brede atlas (`reclame-billboards`), tiewraps als
 * donkere blokjes. Gaas = gemerged paneel met dunne draden (geen alpha-texture: 0 extra draw calls); panelen, voetblokken en
 * tiewraps zijn drie `reclame-frames`-bronnen. Botsing: `collisionPolygons` (rechthoek per paneel).
 */
export function buildBouwhek(city, { ads = getAdAtlas(), site = null } = {}) {
  const group = new THREE.Group();
  const idx = site ?? createSiteIndex(city);
  let terraces = [];
  try { const t = cityTerraces(city); terraces = [...(t.sets ?? []), ...(t.bistros ?? [])]; } catch { /* zonder terrassen */ }
  const plan = planBouwhekken({ site: idx, terraces });
  if (!plan.sites.length) return { group, plan, surfaces: createSurfaceRegistry(), collisionPolygons: [], count: 0 };

  const up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const panelM = [], blockM = [], tieM = [], collisionPolygons = [];
  for (const s of plan.sites) {
    for (const p of s.panels) {
      p.y = surfaceY(p.x, p.z);
      panelM.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(up, p.yaw), new THREE.Vector3(p.w / PANEL_W, 1, 1)));
      collisionPolygons.push(panelRing(p));
    }
    for (const q of postPoints(s.panels)) { // voetblok op elke paneelgrens
      const y = surfaceY(q.x, q.z);
      blockM.push(new THREE.Matrix4().compose(new THREE.Vector3(q.x, y + 0.1, q.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(q.nx, q.nz)), one));
    }
  }

  const bySrc = { banner: [], billboard: [] }, regOf = { banner: createSurfaceRegistry(), billboard: createSurfaceRegistry() };
  for (const c of plan.cloths) {
    const s = plan.sites[c.site], ps = c.panels.map((i) => s.panels[i]);
    c.baseY = ps.reduce((a, p) => a + p.y, 0) / ps.length;
    bySrc[c.format].push(c);
    regOf[c.format].register({
      id: c.surfaceId, type: 'bouwhek_doek', format: c.format, fit: 'contain', lit: false,
      width: Math.round(c.w * 100) / 100, height: Math.round(c.h * 100) / 100,
      position: [c.x + c.nx * c.dist, c.baseY + c.y0 + c.h / 2, c.z + c.nz * c.dist].map((v) => Math.round(v * 100) / 100),
      normal: [c.nx, 0, c.nz],
    });
    for (const f of [-1, 1]) for (const g of [0, 1]) { // tiewraps: onder/boven aan beide uiteinden + midden onder/boven
      const t = (f * c.w) / 2 - f * 0.15, y = c.baseY + c.y0 + (g ? c.h - 0.12 : 0.12);
      tieM.push(new THREE.Matrix4().compose(new THREE.Vector3(c.x + c.tx * t + c.nx * (c.dist + 0.012), y, c.z + c.tz * t + c.nz * (c.dist + 0.012)), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(c.nx, c.nz)), one));
    }
  }

  const srcOf = {};
  for (const fmt of BOUW_FORMATS) {
    const list = bySrc[fmt];
    if (!list.length) continue;
    const p3 = [], uv2 = [], ix2 = [], qs = [];
    for (const c of list) {
      const base = p3.length / 3;
      for (const [x, y, z, u, v] of panelCorners({ ...c }, c.baseY)) { p3.push(x, y, z); uv2.push(u, v); }
      ix2.push(base, base + 1, base + 2, base, base + 2, base + 3);
      qs.push({ start: base, surfaceId: c.surfaceId });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p3, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv2, 2));
    geo.setIndex(ix2);
    geo.computeVertexNormals();
    geo.userData.lifted = true; // staat al op surfaceY
    const mesh = new THREE.Mesh(geo, ads.materials.wide);
    mesh.name = `bouwhek-doeken-${fmt}`; // gaat bij ads.build op in `reclame-billboards`
    group.add(mesh);
    srcOf[fmt] = ads.addSource({
      name: `bouwhek-${fmt}`, format: fmt, style: 'bouwhek', geo, surfaces: regOf[fmt], quads: qs,
      draw: (g, r, a) => (fmt === 'banner' ? drawBanner : drawBillboard)(g, r, a.placeholder),
      registry: (json) => placementRegistry(json, 'bouwhek'),
      fallback: () => createCampaignRegistry(fallbackBouwhekCampaigns()),
      scale: { image: 1, placeholder: 1 }, fit: 'contain', lit: 0, rough: 0.9,
      pick(reg, { date, filter }) {
        const picks = assignBouwhekAssets(reg, list, { date, filter });
        return list.map((c) => picks.get(c.surfaceId) ?? null);
      },
    });
  }

  const panelGeo = panelGeometry(), blockGeo = new THREE.BoxGeometry(0.7, 0.2, 0.4), tieGeo = new THREE.BoxGeometry(0.05, 0.05, 0.02);
  const sets = [
    ['bouwhek-panelen', panelGeo, panelM, '#8d949b', 0.5, 0.7],
    ['bouwhek-voetblokken', blockGeo, blockM, '#9a9a96', 0.9, 0.0],
    ['bouwhek-tiewraps', tieGeo, tieM, '#15171a', 0.8, 0.0],
  ];
  const handles = [], ims = [];
  for (const [name, geometry, matrices, color, rough, metal] of sets) {
    const col = new THREE.Color(color);
    handles.push(ads.addFrames({ name, geometry, matrices, colors: matrices.map(() => col), rough, metal })); // → `reclame-frames`
    const im = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal }), matrices.length);
    matrices.forEach((m, i) => im.setMatrixAt(i, m));
    im.frustumCulled = false; im.name = name; im.userData.lifted = true;
    group.add(im);
    ims.push(im);
  }

  // Omrijden (lib/softHit.js): een paneel valt om; het doek dat eraan hangt (met zijn tiewraps) verdwijnt tot de reset.
  const siteOff = []; { let k = 0; for (const s of plan.sites) { siteOff.push(k); k += s.panels.length; } }
  const clothsOf = panelM.map(() => []); // paneel → [[format, index in bySrc, tie-start]]
  { let tie = 0; const idxIn = { banner: 0, billboard: 0 };
    for (const c of plan.cloths) { const at = idxIn[c.format]++; for (const i of c.panels) clothsOf[siteOff[c.site] + i].push([c.format, at, tie]); tie += 4; } }
  const down = new Uint8Array(panelM.length), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), tieOrig = tieM.map((m) => m.clone()); // tieM zelf is de matrixlijst van het frame (wordt overschreven)
  const showCloth = ([fmt, at, tie], on) => {
    srcOf[fmt]?.setQuadVisible(at, on);
    for (let k = tie; k < tie + 4; k++) { const m = on ? tieOrig[k] : ZERO; handles[2].setMatrixAt(k, m); ims[2].setMatrixAt(k, m); }
    ims[2].instanceMatrix.needsUpdate = true;
  };
  const fall = createInstanceFall({
    parts: panelM.map((_, i) => [[handles[0], i], [ims[0], i]]), polys: collisionPolygons, mass: MASS.bouwhek,
    onFall: (i, fell) => {
      if (down[i] === (fell ? 1 : 0)) return;
      down[i] = fell ? 1 : 0;
      for (const c of clothsOf[i]) showCloth(c, !clothsOf.some((l, j) => down[j] && l.some((d) => d[0] === c[0] && d[1] === c[1])));
    },
  });

  return { group, plan, surfaces: regOf, collisionPolygons, fall, count: plan.cloths.length };
}
