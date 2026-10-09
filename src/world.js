import { GROUND, WATER, GREEN, PLAZA, CYCLE, PED, ROAD } from './layers.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flatPolygon, extrudeRing, roofForRing } from './geometry.js';
import {
  getBuildingMaterials, buildingMaterialIndex, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, cobbleTexture,
  getEraMaterials, eraIndex, getRoofMaterials, roofIndex,
} from './materials.js';
import { BUILDINGS_FORMAT } from './lib/bag.js';

/** public/buildings.bin → Int16Array (xyz per vertex in BUILDINGS_FORMAT.scale-eenheden, 9 per driehoek). */
export async function loadBuildings(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new Int16Array(await res.arrayBuffer());
}

/**
 * Plak [start, count]-slices uit `positions` aaneen tot één non-indexed BufferGeometry in meters.
 * `scale` = meters per eenheid (Int16-bron); 1 voor een Float32Array die al in meters is.
 */
function sliceGeometry(positions, ranges, scale = BUILDINGS_FORMAT.scale) {
  let total = 0;
  for (const [, count] of ranges) total += count;
  if (!total) return null;
  const arr = new Float32Array(total);
  let off = 0;
  for (const [start, count] of ranges) {
    for (let i = 0; i < count; i++) arr[off + i] = positions[start + i] * scale;
    off += count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  geo.computeVertexNormals(); // non-indexed: vlakke normaal per driehoek
  return geo;
}

/** Dakdriehoeken uit `ranges`, verdeeld over de dakmaterialen op helling (zie roofIndex). */
function roofGeometries(positions, ranges, count) {
  const all = sliceGeometry(positions, ranges);
  if (!all) return [];
  const pos = all.attributes.position.array, nrm = all.attributes.normal.array;
  const buckets = Array.from({ length: count }, () => ({ arr: new Float32Array(pos.length), n: 0 }));
  for (let t = 0; t < pos.length; t += 9) {
    const b = buckets[roofIndex(nrm[t + 1])];
    b.arr.set(pos.subarray(t, t + 9), b.n);
    b.n += 9;
  }
  return buckets.map((b) => sliceGeometry(b.arr, [[0, b.n]], 1));
}

/**
 * Metrische muur-uv: u = afstand langs de horizontale richting van het vlak (vanaf de wereldoorsprong,
 * dus doorlopend over alle driehoeken van één gevel), v = hoogte. facadeTexture herhaalt per 6 × 3,2 m.
 */
function addWallUv(geo) {
  const pos = geo.attributes.position.array, nrm = geo.attributes.normal.array;
  const uv = new Float32Array((pos.length / 3) * 2);
  for (let t = 0; t < pos.length; t += 9) {
    let dx = nrm[t + 2], dz = -nrm[t]; // horizontaal, loodrecht op de normaal
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) { dx = 1; dz = 0; } else { dx /= len; dz /= len; }
    for (let k = 0; k < 9; k += 3) {
      const i = ((t + k) / 3) * 2;
      uv[i] = pos[t + k] * dx + pos[t + k + 2] * dz;
      uv[i + 1] = pos[t + k + 1];
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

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

// Laaghoogtes staan in layers.js (water onder groen en wegen, zodat bruggen/wegen over grachten tekenen).
const WATER_Y = WATER;

function edgeLines(geometry, color = '#2b1d16', opacity = 0.55) {
  return new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry, 40),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}

function addIf(group, mesh) {
  if (mesh) group.add(mesh);
}

export function buildWorld(city, positions = new Int16Array(0)) {
  const group = new THREE.Group();
  const b = city.bounds;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(b.maxX - b.minX + 400, b.maxZ - b.minZ + 400),
    new THREE.MeshLambertMaterial({ color: GROUND_COLOR, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((b.minX + b.maxX) / 2, GROUND, (b.minZ + b.maxZ) / 2);
  ground.receiveShadow = true;
  group.add(ground);

  addIf(group, merged(city.green.map((g) => uniform(flatPolygon(g.polygon, GREEN))), new THREE.MeshLambertMaterial({ color: GREEN_COLOR })));

  const waterMat = new THREE.MeshLambertMaterial({ color: WATER_COLOR });
  const waterGeos = [];
  for (const w of city.water) {
    if (w.polygon) waterGeos.push(uniform(flatPolygon(w.polygon, WATER_Y)));
    else waterGeos.push(...stripGeometry(w.line, w.width, WATER_Y));
  }
  addIf(group, merged(waterGeos, waterMat));

  const cobble = new THREE.MeshLambertMaterial({ map: cobbleTexture() });
  addIf(group, merged(city.plazas.map((p) => uniform(flatPolygon(p.polygon, PLAZA), true)), cobble));

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const geos = city.roads.filter((r) => r.group === kind).flatMap((r) => stripGeometry(r.points, r.width, kind === 'road' ? ROAD : kind === 'pedestrian' ? PED : CYCLE));
    addIf(group, merged(geos, new THREE.MeshLambertMaterial({ color: ROAD_COLORS[kind] })));
  }

  const buildingMats = getBuildingMaterials();
  const byMat = buildingMats.map(() => []);
  const collisionPolygons = [];
  const pitched = [], caps = [];
  const eraRanges = getEraMaterials().map(() => []), roofRanges = [];
  for (const bld of city.buildings) {
    collisionPolygons.push(bld.footprint);
    if (bld.landmark) continue; // landmarks.js plaatst deze
    if (bld.source === 'bag') {
      eraRanges[eraIndex(bld.bouwjaar)].push([bld.wallStart, bld.wallCount]);
      roofRanges.push([bld.roofStart, bld.roofCount]);
      continue;
    }
    // OSM-gebouw zonder BAG (na taak 15 in de praktijk geen): extrusie + procedureel dak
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

  // 3D BAG: één mesh per bouwperiode (muren, met randlijnen) en per dakmateriaal (pannen/plat op helling).
  getEraMaterials().forEach((mat, i) => {
    const geo = sliceGeometry(positions, eraRanges[i]);
    if (!geo) return;
    const m = new THREE.Mesh(addWallUv(geo), mat);
    m.castShadow = m.receiveShadow = true;
    group.add(m, edgeLines(geo));
  });
  const roofMats = getRoofMaterials();
  roofGeometries(positions, roofRanges, roofMats.length).forEach((geo, i) => {
    if (!geo) return;
    const mat = roofMats[i];
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  });
  for (const w of city.water) if (w.polygon) collisionPolygons.push(w.polygon);

  return { group, collisionPolygons };
}
