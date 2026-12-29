import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { signedArea2 } from './lib/polygon.js';
import { createRoadIndex } from './lib/nearestRoad.js';
import { streetEdge } from './lib/streetEdge.js';
import { windSway } from './wind.js';
import { awningQuads, specDetailQuads, cornerOf } from './lib/streetRef.js';
import { surfaceY } from './lib/surface.js';
import { buildFacade3dMeshes } from './facade3d.js';
import { buildStijlDress } from './stijlDress.js';

const SHOP_KINDS = new Set(['shop', 'cafe', 'restaurant', 'bar', 'pub', 'fast_food']);
const AWNING_COLORS = ['#9e2f2f', '#285f73', '#d4a62a', '#35654b', '#ded7c8'];

function coloured(geometry, colour) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const c = new THREE.Color(colour);
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** Quads uit awningQuads → dubbelzijdige, niet-geïndexeerde geometrie met vertexkleur (past in de luifel-merge). */
function quadsGeometry(quads) {
  const pos = [], col = [], sway = [], c = new THREE.Color();
  for (const { pos: p, color, sway: w } of quads) {
    c.set(color);
    const v = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    for (const tri of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) for (const i of tri) { pos.push(...v(i)); col.push(c.r, c.g, c.b); sway.push(w ? w[i] : 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1)); // wapper-gewicht (wind.js 'awning'), 0 = vast
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

function projectSide(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  const x = ax + dx * t, z = az + dz * t;
  return { x, z, d: Math.hypot(x - px, z - pz), t, len: Math.sqrt(l2), ux: l2 ? dx / Math.sqrt(l2) : 1, uz: l2 ? dz / Math.sqrt(l2) : 0 };
}

function buildingGrid(buildings, cellSize = 40) {
  const cells = new Map();
  const key = (x, z) => `${x},${z}`;
  buildings.forEach((building) => {
    const xs = building.footprint.map((p) => p[0]), zs = building.footprint.map((p) => p[1]);
    const minX = Math.floor(Math.min(...xs) / cellSize), maxX = Math.floor(Math.max(...xs) / cellSize);
    const minZ = Math.floor(Math.min(...zs) / cellSize), maxZ = Math.floor(Math.max(...zs) / cellSize);
    for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
      const k = key(x, z);
      if (cells.has(k)) cells.get(k).push(building); else cells.set(k, [building]);
    }
  });
  return { cells, cellSize, key };
}

/** Dichtstbijzijnde gevelzijde, gebruikt voor luifels bij echte winkel- en horecapunten. */
export function nearestFacadeSide(index, x, z, maxDistance = 12) {
  const cx = Math.floor(x / index.cellSize), cz = Math.floor(z / index.cellSize);
  const candidates = new Set();
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    for (const b of index.cells.get(index.key(cx + dx, cz + dz)) ?? []) candidates.add(b);
  }
  let best = null;
  for (const building of candidates) {
    const ring = building.footprint;
    const orientation = signedArea2(ring) >= 0 ? 1 : -1;
    for (let i = 0; i + 1 < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
      const p = projectSide(x, z, ax, az, bx, bz);
      if (p.len < 1.4 || p.d > maxDistance || (best && p.d >= best.d)) continue;
      best = { ...p, building, nx: p.uz * orientation, nz: -p.ux * orientation };
    }
  }
  return best;
}

/** Panden die generatordetails (luifels, regenpijpen) krijgen; pand3d = gebakken model (src/panden.js). */
export function detailBuildings(city) {
  return (city.buildings ?? []).filter((b) => !b.landmark && !b.pand3d && b.footprint?.length > 3);
}

/** Maten van de generieke luifel bij een OSM-winkel (m): hoogte van het midden van de plaat, dikte, diepte. */
export const GENERIC_AWNING = { y: 2.75, thick: 0.12, depth: 0.95 };

/**
 * Plan van de generieke luifels: per winkel/horeca-POI het dichtstbijzijnde gevelvak (niet bij spec- of gebakken panden),
 * één per gevelvak. -> [{side (nearestFacadeSide), width, i}]. Gedeeld door de bouw en door de bordvrije zone (signObstacles.js).
 */
export function genericAwningPlan(city, buildings) {
  const index = buildingGrid(buildings), used = new Set(), out = [];
  (city.pois ?? []).filter((poi) => SHOP_KINDS.has(poi.kind) && !poi.pand3d).forEach((poi, i) => {
    const side = nearestFacadeSide(index, poi.x, poi.z);
    if (!side || side.building.sr) return; // straatreferentie: de spec bepaalt de luifel
    const key = `${side.building.id}:${Math.round(side.x)}:${Math.round(side.z)}`;
    if (used.has(key)) return;
    used.add(key);
    out.push({ side, width: Math.min(3.4, Math.max(1.4, side.len * 0.42)), i });
  });
  return out;
}

/**
 * Erker/balkon/portiek/puivorm-quads van één spec-pand, per gevel: [{edge, quads}] (voorgevel, evt. zijgevel van een hoekpand
 * met pui aan beide straten). Gedeeld door de bouw en door de bordvrije zone (signObstacles.js).
 */
export function specKitGroups(building, roadIndex) {
  const sr = building.sr;
  if (!sr || !(sr.erker || sr.balkon || sr.portiek || sr.puivorm || sr.puibekleding || sr.toren)) return [];
  const e = building.srEdge ?? streetEdge(building.footprint, roadIndex);
  if (!e) return [];
  const ground = surfaceY(e.mid[0] + e.n[0] * 0.8, e.mid[1] + e.n[1] * 0.8);
  const opts = { ground: Number.isFinite(ground) ? ground : 0, height: building.height, id: String(building.id), cornerT: cornerOf(e, building.srSide) };
  const out = [{ edge: e, quads: specDetailQuads(e, sr, opts) }];
  // hoekpand met pui aan beide straten: puibekleding ook op de zijgevel
  const zij = sr.hoek === 'beide' && building.srSide ? building.srSide : null;
  if (zij) {
    const gz = surfaceY(zij.mid[0] + zij.n[0] * 0.8, zij.mid[1] + zij.n[1] * 0.8);
    out.push({ edge: zij, quads: specDetailQuads(zij, sr, { ...opts, ground: Number.isFinite(gz) ? gz : opts.ground, side: true }) });
  }
  return out;
}

export function buildBuildingDetails(city) {
  const group = new THREE.Group();
  group.name = 'building-details';
  const buildings = detailBuildings(city);

  // Eén regenpijp per circa zeven panden; samengevoegd tot één draw call.
  const pipes = [];
  for (const building of buildings) {
    if ((Number(building.id) || 0) % 7 !== 0 || (building.height ?? 0) < 4) continue;
    const ring = building.footprint;
    const cx = ring.slice(0, -1).reduce((n, p) => n + p[0], 0) / (ring.length - 1);
    const cz = ring.slice(0, -1).reduce((n, p) => n + p[1], 0) / (ring.length - 1);
    const corner = ring[Math.abs(Number(building.id) || 0) % (ring.length - 1)];
    let ox = corner[0] - cx, oz = corner[1] - cz;
    const length = Math.hypot(ox, oz) || 1; ox /= length; oz /= length;
    const height = Math.min(10, building.height ?? 8);
    const pipe = new THREE.CylinderGeometry(0.045, 0.055, height, 6);
    pipe.translate(corner[0] + ox * 0.08, height / 2, corner[1] + oz * 0.08);
    pipes.push(pipe);
  }
  if (pipes.length) {
    const mesh = new THREE.Mesh(mergeGeometries(pipes), new THREE.MeshStandardMaterial({ color: '#596066', roughness: 0.55, metalness: 0.35 }));
    mesh.castShadow = true;
    group.add(mesh);
  }

  // Luifels bij echte OSM-winkels en horeca; gededupliceerd per gevelvak (plan: genericAwningPlan, ook voor de bordvrije zone).
  const awnings = [];
  for (const { side, width, i } of genericAwningPlan(city, buildings)) {
    const geometry = new THREE.BoxGeometry(width, GENERIC_AWNING.thick, GENERIC_AWNING.depth);
    const matrix = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(side.ux, 0, side.uz),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(side.nx, 0, side.nz),
    );
    matrix.setPosition(side.x + side.nx * GENERIC_AWNING.depth / 2, GENERIC_AWNING.y, side.z + side.nz * GENERIC_AWNING.depth / 2);
    awnings.push(coloured(geometry, AWNING_COLORS[i % AWNING_COLORS.length]).applyMatrix4(matrix));
  }
  // Straatreferentie (lib/streetRef.js): zonnescherm/luifel uit de spec langs de straatgevel, kleur uit het beeld
  const roadIndex = createRoadIndex(city.roads ?? []);
  for (const building of buildings) {
    const l = building.sr?.luifel;
    if (!l) continue;
    const e = building.srEdge ?? streetEdge(building.footprint, roadIndex);
    if (!e) continue;
    const quads = awningQuads(e, l);
    if (quads.length) awnings.push(quadsGeometry(quads));
  }
  // Erkers, balkons, portieken en puivormen uit de spec: zelfde vertexkleur-merge als de luifels (+0 draw calls)
  let kit = 0;
  for (const building of buildings) {
    const quads = specKitGroups(building, roadIndex).flatMap((g) => g.quads);
    if (quads.length) { awnings.push(quadsGeometry(quads)); kit++; }
  }
  if (awnings.length) {
    for (const g of awnings) if (!g.attributes.aSway) g.setAttribute('aSway', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const mesh = new THREE.Mesh(mergeGeometries(awnings), windSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.05 }), 'awning')); // zonneschermen wapperen (wind.js)
    mesh.castShadow = true;
    group.add(mesh);
  }

  // 3D-gevels van de spec-panden (facade3d.js): reliëf + glas, per cel gebatcht door cellCull (+2 draw calls)
  const g3 = buildFacade3dMeshes(city);
  for (const m of g3.meshes) group.add(m);
  group.userData.gevel3d = g3.stats;
  globalThis.__gevel3d = g3.stats;

  // gevelstijlen (?stijl=1): lichte dress dichtbij (src/stijlDress.js), één gestreamde InstancedMesh (+1 draw call)
  const sd = buildStijlDress(city);
  if (sd.mesh) group.add(sd.mesh);
  if (sd.stats.fronts) { globalThis.__stijl = { ...(globalThis.__stijl ?? {}), dress: sd.stats }; group.userData.stijlDress = sd.stats; }

  group.userData.counts = { pipes: pipes.length, awnings: awnings.length };
  group.userData.kit = kit; // panden met erker/balkon/portiek/puivorm uit de straatreferentie;
  return group;
}
