import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILDING_MATERIALS, buildingMaterialIndex, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, cobbleTexture } from './materials.js';

function shapeFromRing(ring) {
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}

/** Vlakke polygon op hoogte y; Shape ligt in XY, we draaien naar XZ. */
function flatPolygon(ring, y) {
  const geo = new THREE.ShapeGeometry(shapeFromRing(ring));
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

/** Strook met breedte langs polyline, als losse quads per segment. */
function stripGeometry(points, width, y) {
  const geos = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (-dz / len) * width / 2, nz = (dx / len) * width / 2;
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array([
      ax + nx, y, az + nz,  bx + nx, y, bz + nz,  bx - nx, y, bz - nz,
      ax + nx, y, az + nz,  bx - nx, y, bz - nz,  ax - nx, y, az - nz,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    geo.computeVertexNormals();
    geos.push(geo);
    // rond knooppunt dicht
    const cap = new THREE.CircleGeometry(width / 2, 8);
    cap.rotateX(-Math.PI / 2);
    cap.translate(bx, y, bz);
    geos.push(cap);
  }
  return geos;
}

function extrudeBuilding(footprint, height) {
  const geo = new THREE.ExtrudeGeometry(shapeFromRing(footprint), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function merged(geos, material) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.receiveShadow = true;
  return m;
}

function addIf(group, mesh) {
  if (mesh) group.add(mesh);
}

export function buildWorld(city) {
  const group = new THREE.Group();
  const b = city.bounds;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(b.maxX - b.minX + 400, b.maxZ - b.minZ + 400),
    new THREE.MeshLambertMaterial({ color: GROUND_COLOR }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
  ground.receiveShadow = true;
  group.add(ground);

  addIf(group, merged(city.green.map((g) => flatPolygon(g.polygon, 0.01)), new THREE.MeshLambertMaterial({ color: GREEN_COLOR })));

  const waterMat = new THREE.MeshLambertMaterial({ color: WATER_COLOR, transparent: true, opacity: 0.9 });
  const waterGeos = [];
  for (const w of city.water) {
    if (w.polygon) waterGeos.push(flatPolygon(w.polygon, -0.3));
    else waterGeos.push(...stripGeometry(w.line, w.width, -0.3));
  }
  addIf(group, merged(waterGeos, waterMat));

  const cobble = new THREE.MeshLambertMaterial({ map: cobbleTexture() });
  addIf(group, merged(city.plazas.map((p) => flatPolygon(p.polygon, 0.015)), cobble));

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const geos = city.roads.filter((r) => r.group === kind).flatMap((r) => stripGeometry(r.points, r.width, kind === 'road' ? 0.02 : 0.018));
    addIf(group, merged(geos, new THREE.MeshLambertMaterial({ color: ROAD_COLORS[kind] })));
  }

  const byMat = BUILDING_MATERIALS.map(() => []);
  const collisionPolygons = [];
  for (const bld of city.buildings) {
    collisionPolygons.push(bld.footprint);
    if (bld.landmark) continue; // landmarks.js plaatst deze
    byMat[buildingMaterialIndex(bld.id)].push(extrudeBuilding(bld.footprint, bld.height));
  }
  byMat.forEach((geos, i) => {
    const m = merged(geos, BUILDING_MATERIALS[i]);
    if (m) { m.castShadow = true; group.add(m); }
  });
  for (const w of city.water) if (w.polygon) collisionPolygons.push(w.polygon);

  return { group, collisionPolygons };
}
