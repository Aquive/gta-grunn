import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BALLAST, STEEL, layerMaterial } from './layers.js';
import { extrudeRing } from './geometry.js';

const BALLAST_Y = BALLAST, STEEL_Y = STEEL;
const BALLAST_W = 3, GAUGE = 1.435, STEEL_W = 0.12, PLATFORM_H = 0.8;

/** Vlakke strook langs een polyline, verschoven over `offset` m dwars op de rijrichting; één quad per segment. */
function strip(points, width, y, offset = 0) {
  const v = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ux = -dz / len, uz = dx / len;
    const lo = offset - width / 2, hi = offset + width / 2;
    const p = (x, z, o) => [x + ux * o, y, z + uz * o];
    v.push(...p(ax, az, hi), ...p(bx, bz, hi), ...p(bx, bz, lo), ...p(ax, az, hi), ...p(bx, bz, lo), ...p(ax, az, lo));
  }
  if (!v.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return geo;
}

function mesh(geos, material) {
  geos = geos.filter(Boolean);
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.receiveShadow = true;
  return m;
}

/**
 * Spoor en perrons (city.railways): ballaststrook 3 m (#6b6b66) op laag BALLAST met twee stalen staven (STEEL),
 * perrons lichtgrijs 0,8 m hoog (met botsing). Drie draw calls in totaal.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][]}}
 */
export function buildRailways(city) {
  const group = new THREE.Group();
  const rails = (city.railways ?? []).filter((r) => r.kind === 'rail');
  const platforms = (city.railways ?? []).filter((r) => r.kind === 'platform');
  const ballast = mesh(rails.map((r) => strip(r.points, BALLAST_W, BALLAST_Y)), layerMaterial(new THREE.MeshLambertMaterial({ color: '#6b6b66' }), 'BALLAST'));
  const steel = mesh(rails.flatMap((r) => [-1, 1].map((s) => strip(r.points, STEEL_W, STEEL_Y, (s * GAUGE) / 2))),
    layerMaterial(new THREE.MeshLambertMaterial({ color: '#3a3836' }), 'STEEL'));
  const plat = mesh(platforms.map((p) => {
    const g = extrudeRing(p.polygon, PLATFORM_H);
    g.deleteAttribute('uv');
    return g.index ? g.toNonIndexed() : g;
  }), new THREE.MeshLambertMaterial({ color: '#c9c9c4' }));
  for (const m of [ballast, steel, plat]) if (m) { m.userData.liftRail = true; group.add(m); } // terrain.js: railLift (spoorviaducten)
  if (plat) plat.castShadow = true;
  return { group, collisionPolygons: platforms.map((p) => p.polygon) };
}
