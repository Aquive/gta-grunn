// Winkelraamposter: poster (~0,5 × 0,75 m) in de etalageruit van winkels en horeca, Fase C van het reclamesysteem
// (docs/gta-grunn-reclame-en-uitingen-systeem.md). Alleen postervlakken → `reclame-posters` (gedeelde atlasdienst,
// src/adAtlas.js): 0 extra draw calls, geen eigen constructie. De ruit is een gevel-textuur, dus de poster hangt 6 cm voor het
// gevelvlak (RAAM_OFFSET; deuren zitten op 4 cm) en is niet verlicht. Plaatsing en keuze: lib/raamposter.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getAdAtlas } from './adAtlas.js';
import { createSurfaceRegistry } from './lib/surfaces.js';
import { surfaceY } from './lib/surface.js';
import {
  RAAM_FORMAT, RAAM_W, RAAM_H, RAAM_Y, raamSurfaceId, raamSurfaceDesc, raamRegistry, assignRaamPosters, raamTint, planRaamposters,
} from './lib/raamposter.js';
import { drawPlaceholder } from './abri.js';

export const RAAM_FADE = 60; // m: klein object, voorbij dit weg (vertex-shader)

/**
 * Bouw alle raamposters. `group` hangt aan `props.group` (cel-culling); de postervlakken gaan op in `reclame-posters`.
 * @param {{city: object, plan?: object[], groundAt?: Function, ads?: object}} opts
 */
export function buildRaamposters({ city, plan = planRaamposters(city), groundAt = surfaceY, ads = getAdAtlas() } = {}) {
  const group = new THREE.Group();
  group.name = 'raamposters';
  const surfaces = createSurfaceRegistry();
  const geos = [], quads = [];
  let vtx = 0;
  plan.forEach((s, n) => {
    s.posters.forEach((p, k) => {
      const y = groundAt(p.x, p.z) + RAAM_Y;
      const geo = new THREE.PlaneGeometry(RAAM_W, RAAM_H);
      geo.rotateY(Math.atan2(s.nx, s.nz)).translate(p.x, y, p.z);
      const pos = [p.x, y, p.z].map((v) => Math.round(v * 100) / 100);
      surfaces.register({ ...raamSurfaceDesc(n, k, pos), normal: [Math.round(s.nx * 1000) / 1000, 0, Math.round(s.nz * 1000) / 1000] });
      quads.push({ n, k, start: vtx, use: s.use, surfaceId: raamSurfaceId(n, k) });
      vtx += geo.attributes.position.count;
      geos.push(geo);
    });
  });

  const mesh = new THREE.Mesh(geos.length ? mergeGeometries(geos) : new THREE.BufferGeometry(), ads.materials.portrait);
  mesh.name = 'raamposters-mesh';
  mesh.frustumCulled = false;
  mesh.geometry.userData.lifted = true; // per-vertexoffsets (quads.start) en staat al op surfaceY
  if (geos.length) {
    group.add(mesh);
    ads.addSource({
      name: 'raamposter', format: RAAM_FORMAT, style: 'winkel', // één atlasraster met de stoepborden
      geo: mesh.geometry, surfaces,
      quads: quads.map((q) => ({ start: q.start, surfaceId: q.surfaceId })),
      draw: (g, r, a) => drawPlaceholder(g, r, a.placeholder),
      registry: (json) => raamRegistry(json),
      // klein vlak (0,5 m): halve slot (≈ 190 px), zo past de winkel-eigen set zonder dat de atlas groeit
      scale: { image: 0.5, placeholder: 0.5 }, fit: surfaces.fitFor(RAAM_FORMAT), lit: 0, rough: 0.35, fade: RAAM_FADE,
      pick(reg, { date, filter, areas }) { // quads staan in plan-volgorde (n, k), net als assignRaamPosters
        return assignRaamPosters(reg, plan, { date, filter, areas });
      },
      tint: (i, asset) => raamTint(plan[quads[i].n], asset), // papierkleur van de zaak
    });
  }
  return { group, surfaces, plan, get count() { return quads.length; } };
}
