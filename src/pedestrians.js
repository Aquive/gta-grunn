import * as THREE from 'three';
import { wrapAngle } from './lib/pose.js';
import { surfaceY } from './lib/surface.js';
import { buildWalkAreas, createPedestrians } from './lib/pedestrians.js';

// Voetgangers: één InstancedMesh (capsule 0,22 × 1,0 m), 8 jaskleuren per id. 1 draw call.
const COLORS = ['#c0392b', '#2c3e50', '#f1c40f', '#27ae60', '#8e44ad', '#ecf0f1', '#d35400', '#16a085'];

export function createPedestrianSystem(city) {
  const sim = createPedestrians(buildWalkAreas(city.roads, city.plazas ?? []), { center: null });
  const geo = new THREE.CapsuleGeometry(0.22, 1.0, 3, 8);
  geo.translate(0, 0.72, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), Math.max(1, sim.peds.length));
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const color = new THREE.Color();
  sim.peds.forEach((p, i) => mesh.setColorAt(i, color.set(COLORS[p.id % COLORS.length])));
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  const mat = new THREE.Matrix4();

  function update(alpha) {
    const show = sim.placed;
    mesh.count = show ? sim.peds.length : 0;
    mesh.visible = show && sim.peds.length > 0;
    for (let i = 0; i < sim.peds.length; i++) {
      const p = sim.peds[i];
      const h = p.prevHeading + wrapAngle(p.heading - p.prevHeading) * alpha;
      mat.makeRotationY(-h);
      const px = p.prevX + (p.x - p.prevX) * alpha, pz = p.prevZ + (p.z - p.prevZ) * alpha;
      mat.setPosition(px, surfaceY(px, pz), pz);
      mesh.setMatrixAt(i, mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(1);
  return { group: mesh, step: sim.step, peds: sim.peds, update };
}
