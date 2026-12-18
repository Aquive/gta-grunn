// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/awningRain.ts en
// web/src/game/canvasRunoff.ts, aangepast voor GTA Grunn.
//
// Druppels die van een dakrand vallen: aan de rand groeit een kraal, die valt onder de zwaartekracht en geeft op de
// stoep een uitdijende spatring (canvasRunoff). Leuven doet dit voor één fruitkraam (Méditerranée) en één wapperend
// doek (Otomat); hier voor alle randen in de buurt van de speler: de voorrand van de bushokjes (abri) en de luifels
// van de marktkramen. Leuvens wind op het doek (streetWind/canvasWind) laten we weg: die groep is nog niet over.
// Kralen en ringen: twee InstancedMeshes (2 draw calls, alleen zichtbaar als je vlakbij een rand staat bij regen).
import * as THREE from 'three';
import { RAIN_UNIFORMS as U } from './rainUniforms.js';
import { AWNING_BEADS, awningDrop } from './lib/rain.js';

export const AWNING_RANGE = 18;
export const AWNING_EDGES = 3; // zoveel randen tegelijk (de dichtstbijzijnde)

/**
 * edges: [{ x, z, face, half, hem, groundY, out }] — midden van de rand (wereld), draaiing (lokale x langs de rand =
 * (cos f, −sin f), lokale z naar buiten = (sin f, cos f)), halve lengte, hoogte van de rand boven de grond.
 * `enabled(edge)` (optioneel) slaat een rand over (bv. dichte marktkramen).
 */
export function createAwningRain(scene, edges, { enabled = null } = {}) {
  const max = AWNING_BEADS * AWNING_EDGES;
  const water = new THREE.MeshBasicMaterial({ color: '#c9e6f4', transparent: true, depthWrite: false });
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), water, max);
  const splash = new THREE.InstancedMesh(
    new THREE.TorusGeometry(1, 0.065, 4, 18).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#adcee5', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    max,
  );
  drops.name = 'luifeldruppels';
  splash.name = 'luifelspatringen';
  const colour = new THREE.Color();
  splash.setColorAt(0, colour);
  splash.instanceColor.setUsage(THREE.DynamicDrawUsage);
  for (const mesh of [drops, splash]) {
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
  }
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const near = [];
  let time = 0;
  return {
    drops, splash,
    get edgeCount() { return edges.length; },
    update(dt, x, z, reduced = false) {
      const rain = U.uShower.value;
      drops.visible = splash.visible = false;
      if (rain <= 0.01) return;
      near.length = 0;
      for (const e of edges) {
        const d = Math.hypot(e.x - x, e.z - z);
        if (d < AWNING_RANGE && (!enabled || enabled(e))) near.push([d, e]);
      }
      if (!near.length) return;
      near.sort((a, b) => a[0] - b[0]);
      if (!reduced) time += dt;
      drops.material.opacity = (0.82 - U.uNight.value * 0.37) * Math.min(1, rain * 3);
      splash.material.opacity = 0.6 * Math.min(1, rain * 2.7);
      let nd = 0, ns = 0;
      for (let k = 0; k < Math.min(AWNING_EDGES, near.length); k++) {
        const e = near[k][1];
        const c = Math.cos(e.face), s = Math.sin(e.face);
        q.setFromAxisAngle(up, e.face);
        for (let i = 0; i < AWNING_BEADS; i++) {
          const d = awningDrop(i + k * 5, time, rain, reduced, e.hem, e.half);
          const lx = d.x, lz = (e.out ?? 0) + d.z;
          p.set(e.x + c * lx + s * lz, e.groundY + d.y, e.z - s * lx + c * lz);
          if (d.size > 0) {
            matrix.compose(p, q, sc.set(d.size, d.length, d.size));
            drops.setMatrixAt(nd++, matrix);
          } else if (d.ripple > 0) {
            const r = 0.024 + 0.129 * d.ripple;
            matrix.makeScale(r, r * 0.43, r).setPosition(p.x, e.groundY + 0.012, p.z);
            splash.setColorAt(ns, colour.setScalar(1 - d.ripple * d.ripple));
            splash.setMatrixAt(ns++, matrix);
          }
        }
      }
      drops.count = nd; splash.count = ns;
      drops.visible = nd > 0; splash.visible = ns > 0;
      if (drops.visible) drops.instanceMatrix.needsUpdate = true;
      if (splash.visible) { splash.instanceMatrix.needsUpdate = true; splash.instanceColor.needsUpdate = true; }
    },
    dispose() {
      for (const mesh of [drops, splash]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
    },
  };
}
