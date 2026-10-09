import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flatPolygon, extrudeRing, roofForRing } from './geometry.js';
import { getBuildingMaterials, buildingMaterialIndex, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, cobbleTexture } from './materials.js';

/** mergeGeometries eist gelijke indexering en attributen: alles non-indexed; uv alleen behouden als de hele set uv heeft. */
function uniform(geo, keepUv = false) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!keepUv) g.deleteAttribute('uv');
  return g;
}

/** Strook met breedte langs polyline, als losse quads per segment. */
function stripGeometry(points, width, y) {
  const cap = (cx, cz) => {
    const c = new THREE.CircleGeometry(width / 2, 8);
    c.rotateX(-Math.PI / 2);
    c.translate(cx, y, cz);
    return uniform(c);
  };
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
    geos.push(uniform(geo));
    geos.push(cap(bx, bz)); // rond knooppunt dicht
  }
  if (points.length > 1) geos.push(cap(points[0][0], points[0][1]));
  return geos;
}

function merged(geos, material) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.receiveShadow = true;
  return m;
}

// Net boven de grond, onder groen (0.01) en wegen (0.02), zodat bruggen/wegen over grachten tekenen.
const WATER_Y = 0.005;

function edgeLines(geometry, color = '#2b1d16', opacity = 0.55) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 40),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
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

  addIf(group, merged(city.green.map((g) => uniform(flatPolygon(g.polygon, 0.01))), new THREE.MeshLambertMaterial({ color: GREEN_COLOR })));

  const waterMat = new THREE.MeshLambertMaterial({ color: WATER_COLOR });
  const waterGeos = [];
  for (const w of city.water) {
    if (w.polygon) waterGeos.push(uniform(flatPolygon(w.polygon, WATER_Y)));
    else waterGeos.push(...stripGeometry(w.line, w.width, WATER_Y));
  }
  addIf(group, merged(waterGeos, waterMat));

  const cobble = new THREE.MeshLambertMaterial({ map: cobbleTexture() });
  addIf(group, merged(city.plazas.map((p) => uniform(flatPolygon(p.polygon, 0.015), true)), cobble));

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const geos = city.roads.filter((r) => r.group === kind).flatMap((r) => stripGeometry(r.points, r.width, kind === 'road' ? 0.02 : 0.018));
    addIf(group, merged(geos, new THREE.MeshLambertMaterial({ color: ROAD_COLORS[kind] })));
  }

  const buildingMats = getBuildingMaterials();
  const byMat = buildingMats.map(() => []);
  const collisionPolygons = [];
  const pitched = [], caps = [];
  for (const bld of city.buildings) {
    collisionPolygons.push(bld.footprint);
    if (bld.landmark) continue; // landmarks.js plaatst deze
    byMat[buildingMaterialIndex(bld.id)].push(uniform(extrudeRing(bld.footprint, bld.height), true));
    const roof = roofForRing(bld.footprint, bld.height);
    if (roof?.geo) pitched.push(uniform(roof.geo, true));
    else if (roof?.flat) caps.push(uniform(flatPolygon(bld.footprint, bld.height + 0.05), true));
  }
  byMat.forEach((geos, i) => {
    const m = merged(geos, buildingMats[i]);
    if (m) { m.castShadow = true; group.add(m); group.add(edgeLines(m.geometry)); }
  });
  // Daken apart gemerged: prisma's (ExtrudeGeometry) en platte kappen (ShapeGeometry) hebben beide uv, maar nooit in één merge.
  const roofMesh = merged(pitched, new THREE.MeshLambertMaterial({ color: '#8c3f2c' }));
  if (roofMesh) { roofMesh.castShadow = true; group.add(roofMesh); group.add(edgeLines(roofMesh.geometry)); }
  addIf(group, merged(caps, new THREE.MeshLambertMaterial({ color: '#6e5a4e' })));
  for (const w of city.water) if (w.polygon) collisionPolygons.push(w.polygon);

  return { group, collisionPolygons };
}
