import { XMLParser } from 'fast-xml-parser';
import { project, ORIGIN, BBOX } from './coords.js';
import { classifyWay, buildingHeight } from './classify.js';
import { isClosed, pointInPolygon, centroid } from './polygon.js';

const asArray = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const round1 = (v) => Math.round(v * 10) / 10 + 0; // + 0 maakt -0 tot 0

export function parseOsmXml(xml) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const doc = parser.parse(xml);
  const osm = doc.osm ?? {};
  const nodes = new Map();
  for (const n of asArray(osm.node)) {
    const node = { lat: parseFloat(n.lat), lon: parseFloat(n.lon) };
    const name = asArray(n.tag).find((t) => t.k === 'name');
    if (name) node.name = String(name.v); // POI-naam, o.a. voor landmarks die alleen als punt bestaan
    nodes.set(String(n.id), node);
  }
  const ways = asArray(osm.way).map((w) => {
    const tags = {};
    for (const t of asArray(w.tag)) tags[t.k] = String(t.v);
    return { id: String(w.id), nodeIds: asArray(w.nd).map((nd) => String(nd.ref)), tags };
  });
  return { nodes, ways };
}

/** Voeg meerdere geparste tegels samen; dubbele ids winnen de laatste. */
export function mergeTiles(tiles) {
  const nodes = new Map();
  const ways = new Map();
  for (const t of tiles) {
    for (const [id, n] of t.nodes) nodes.set(id, n);
    for (const w of t.ways) ways.set(w.id, w);
  }
  return { nodes, ways: [...ways.values()] };
}

function toPoints(way, nodes, stats) {
  const pts = [];
  let missing = false;
  for (const id of way.nodeIds) {
    const n = nodes.get(id);
    if (!n) { missing = true; continue; }
    const { x, z } = project(n.lat, n.lon);
    pts.push([round1(x), round1(z)]);
  }
  if (missing) stats.skippedMissingNodes++;
  return { pts, missing };
}

/**
 * @param {{nodes: Map, ways: Array}} data
 * @param {Record<string,string>} landmarkNames  OSM name → landmark-id
 */
export function buildCity(data, landmarkNames = {}) {
  const { nodes, ways } = data;
  const stats = { skippedOpen: 0, skippedMissingNodes: 0, skippedShort: 0 };
  const city = { origin: null, bounds: null, roads: [], buildings: [], water: [], green: [], plazas: [], spawn: null, stats };
  let seq = 1;

  for (const way of ways) {
    const cls = classifyWay(way.tags);
    if (!cls) continue;
    const { pts, missing } = toPoints(way, nodes, stats);
    const id = seq++;
    const name = way.tags.name ?? null;

    if (cls.kind === 'road' || cls.kind === 'pedestrian' || cls.kind === 'cycleway') {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      city.roads.push({ id, kind: way.tags.highway, group: cls.kind, width: cls.width, name, points: pts });
      continue;
    }
    if (cls.kind === 'water' && cls.width) {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      city.water.push({ id, line: pts, width: cls.width });
      continue;
    }
    if (missing || !isClosed(pts)) { stats.skippedOpen++; continue; }
    if (cls.kind === 'building') {
      const landmark = name && landmarkNames[name] ? landmarkNames[name] : null;
      city.buildings.push({ id, name, height: buildingHeight(way.tags, Number(way.id)), landmark, footprint: pts });
    } else if (cls.kind === 'water') {
      city.water.push({ id, polygon: pts });
    } else if (cls.kind === 'green') {
      city.green.push({ id, polygon: pts });
    } else if (cls.kind === 'plaza') {
      city.plazas.push({ id, name, polygon: pts });
    }
  }

  // Landmarks die in OSM alleen als genoemd punt bestaan: markeer het gebouw eromheen.
  for (const n of nodes.values()) {
    const id = n.name && landmarkNames[n.name];
    if (!id || city.buildings.some((b) => b.landmark === id)) continue;
    const { x, z } = project(n.lat, n.lon);
    const host = city.buildings.find((b) => !b.landmark && pointInPolygon([x, z], b.footprint));
    if (host) { host.landmark = id; host.name = host.name ?? n.name; }
  }

  const sw = project(BBOX.minLat, BBOX.minLon);
  const ne = project(BBOX.maxLat, BBOX.maxLon);
  city.origin = { lat: ORIGIN.lat, lon: ORIGIN.lon };
  city.bounds = { minX: round1(sw.x), maxX: round1(ne.x), minZ: round1(ne.z), maxZ: round1(sw.z) };
  city.spawn = findSpawn(city);
  return city;
}

/** BAG-panden waarvan het footprint-zwaartepunt in een (handgemaakte) landmark valt, vervallen. */
export function outsideLandmarks(bagBuildings, landmarks) {
  const kept = bagBuildings.filter((b) => {
    const c = centroid(b.footprint);
    return !landmarks.some((l) => pointInPolygon(c, l.footprint));
  });
  return { kept, dropped: bagBuildings.length - kept.length };
}

/** OSM-gebouwen blijven alleen voor landmarks; de rest komt uit 3D BAG. Spawn opnieuw bepalen. */
export function withBagBuildings(city, bagMeta) {
  city.buildings = [...city.buildings.filter((b) => b.landmark), ...bagMeta];
  city.spawn = findSpawn(city);
  return city;
}

function blocked(city, x, z) {
  for (const b of city.buildings) if (pointInPolygon([x, z], b.footprint)) return true;
  for (const w of city.water) if (w.polygon && pointInPolygon([x, z], w.polygon)) return true;
  return false;
}

function corridorFree(city, x, z, heading) {
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const rx = Math.cos(heading), rz = Math.sin(heading);
  for (let t = -5; t <= 45; t += 2) {
    for (const side of [-1.2, 1.2]) {
      if (blocked(city, x + fx * t + rx * side, z + fz * t + rz * side)) return false;
    }
  }
  return true;
}

/** Spawn op het midden van een autoweg-segment met vrije corridor (45 m vooruit), het dichtst bij (0, 30). */
export function findSpawn(city) {
  const start = { x: 0, z: 30 };
  let best = null, bestD = Infinity;
  for (const r of city.roads) {
    if (r.group !== 'road') continue;
    for (let i = 0; i + 1 < r.points.length; i++) {
      const [x0, z0] = r.points[i], [x1, z1] = r.points[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      if (dx === 0 && dz === 0) continue;
      const x = round1((x0 + x1) / 2), z = round1((z0 + z1) / 2);
      const d = Math.hypot(x - start.x, z - start.z);
      if (d >= bestD) continue;
      const h = Math.atan2(dx, -dz);
      for (const heading of [h, h + Math.PI]) {
        if (corridorFree(city, x, z, heading)) {
          best = { x, z, heading: Math.round(heading * 1000) / 1000 };
          bestD = d;
          break;
        }
      }
    }
  }
  if (best) return best;
  for (let r = 0; r < 200; r += 5) {
    for (let a = 0; a < 360; a += 30) {
      const x = round1(start.x + r * Math.cos((a * Math.PI) / 180));
      const z = round1(start.z + r * Math.sin((a * Math.PI) / 180));
      if (!blocked(city, x, z)) return { x, z, heading: 0 };
    }
  }
  return { x: start.x, z: start.z, heading: 0 };
}
