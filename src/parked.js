import * as THREE from 'three';
import { carGeometries, carColor, trafficCarKind } from './traffic.js';
import { PASSENGER_CAR_KINDS } from './car-mesh.js';
import { parkedCars, parkedColorId } from './lib/parking.js';
import { createGrid, queryGrid } from './lib/collision.js';
import { rectIntersectsPolygon } from './lib/polygon.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paintedPlateGeometry } from './taxi-mesh.js';
import { footprintY } from './lib/surface.js';

// Geparkeerde auto's langs wegen met parking-tags: 3 InstancedMeshes (lak, details, wielen) uit dezelfde geometrie als het
// verkeer. Elke auto is een botsingsrechthoek 4,2 × 1,8 (statisch, dus in de gewone grid).

export function buildParkedCars(city, collisionPolygons, carMeshFactory) {
  const grid = createGrid(collisionPolygons, 50);
  const cars = parkedCars(city.roads, {
    blocked: (ring) => queryGrid(grid, ring).some((poly) => rectIntersectsPolygon(ring.slice(0, 4), poly)),
  });
  const group = new THREE.Group();
  group.name = 'geparkeerd';
  if (!cars.length) return { group, collisionPolygons: [], count: 0 };

  const vc = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const mats = [vc({ metalness: 0.3, roughness: 0.45 }), vc({ metalness: 0.4, roughness: 0.35 }), vc({ roughness: 0.9 })];
  const m4 = new THREE.Matrix4(), color = new THREE.Color();
  for (const kind of PASSENGER_CAR_KINDS) {
    const list = cars.filter((c) => trafficCarKind(c.id) === kind);
    if (!list.length) continue;
    const cg = carGeometries(carMeshFactory, kind);
    cg.detail.computeBoundingBox();
    // gele kentekens op het bumpervlak van deze carrosserie, in de detail-mesh (geen extra draw call)
    cg.detail = mergeGeometries([cg.detail, paintedPlateGeometry('#f2c318', cg.detail.boundingBox.max.z + 0.005)]) ?? cg.detail;
    [cg.body, cg.detail, cg.wheels].forEach((geo, k) => {
      const mesh = new THREE.InstancedMesh(geo, mats[k], list.length);
      list.forEach((c, i) => {
        m4.makeRotationY(-c.heading);
        m4.setPosition(c.x, footprintY(c.x, c.z, c.heading, 1.3, 0.8), c.z);
        mesh.setMatrixAt(i, m4);
        if (k === 0) mesh.setColorAt(i, color.set(carColor(parkedColorId(c.id))));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false;
      group.add(mesh);
    });
  }
  return { group, collisionPolygons: cars.map((c) => c.ring), count: cars.length };
}
