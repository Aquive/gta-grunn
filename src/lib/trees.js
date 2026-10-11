import { pointInPolygon, distToSegment, bboxOf } from './polygon.js';

/** Bomen dichter bij elkaar dan dit (m) tellen als dubbel. */
export const MIN_TREE_SPACING = 2;
/** Een boom telt als "op de rijbaan" als hij meer dan dit (m) binnen de nominale wegrand ligt (OSM-wegbreedte is een schatting). */
export const ROAD_EDGE_MARGIN = 1;
/** Gemeentebomen (src 'gem') hebben een exacte plek; de OSM-wegbreedte niet: pas ruim binnen de rijbaan telt als "op de weg" (analyse: van 216 weggefilterde gemeentebomen stond 203 < 2,5 m binnen de rand, op stoep/gras/parkeerstrook/spiegel). */
export const GEM_ROAD_EDGE_MARGIN = 2.5;
/** Een boom binnen deze afstand (m) van een gevel telt als in het gebouw (OSM-puntnauwkeurigheid). */
export const BUILDING_MARGIN = 0.4;
/** Vrije marge (m) rond uitsluitzones (bushokjes, terrassen). */
export const KEEPOUT_MARGIN = 1;
const CELL = 40;
const NON_DRIVING = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway', 'corridor']);

function makeGrid(items, boxOf) {
  const cells = new Map();
  for (const it of items) {
    const b = boxOf(it);
    for (let cx = Math.floor(b.minX / CELL); cx <= Math.floor(b.maxX / CELL); cx++) {
      for (let cz = Math.floor(b.minZ / CELL); cz <= Math.floor(b.maxZ / CELL); cz++) {
        const k = cx + ',' + cz;
        (cells.get(k) ?? cells.set(k, []).get(k)).push(it);
      }
    }
  }
  return (x, z) => cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? [];
}

const pad = (b, m) => ({ minX: b.minX - m, maxX: b.maxX + m, minZ: b.minZ - m, maxZ: b.maxZ + m });
const nearRing = (x, z, ring, m) => {
  for (let i = 0; i < ring.length - 1; i++) if (distToSegment([x, z], ring[i], ring[i + 1]) < m) return true;
  return false;
};

/**
 * `keepouts`: gesloten ringen (abri's, terrassen) waar een boom minstens KEEPOUT_MARGIN vandaan moet blijven.
 * `roadMargin`: hoeveel meter binnen de nominale wegrand een punt nog mag staan (exacte gemeentepunten: ruimer dan bomen).
 * `minSpacing`: dubbelafstand (m, standaard MIN_TREE_SPACING; 0 = niet op dubbelen controleren).
 * Bomen opschonen: weg met bomen in/tegen gebouwen, in water, midden op de rijbaan en dubbele bomen (< MIN_TREE_SPACING).
 * Bij dubbelen blijft de boom met soortgegevens, anders de eerste. Volgorde van `kept` is de invoervolgorde.
 * @returns {{kept: object[], removed: {building: number, water: number, road: number, duplicate: number}}}
 */
export function filterTrees(trees, { roads = [], buildings = [], water = [], keepouts = [], minSpacing = MIN_TREE_SPACING, roadMargin = ROAD_EDGE_MARGIN } = {}) {
  const removed = { building: 0, water: 0, road: 0, duplicate: 0, keepout: 0 };
  const kGrid = makeGrid(keepouts.filter((r) => r?.length > 3), (r) => pad(bboxOf(r), KEEPOUT_MARGIN));
  const bGrid = makeGrid(buildings.filter((b) => b.footprint?.length > 3), (b) => pad(bboxOf(b.footprint), BUILDING_MARGIN));
  const driving = roads.filter((r) => (r.group ? r.group === 'road' : true) && !NON_DRIVING.has(r.kind) && r.points?.length > 1);
  const rGrid = makeGrid(driving, (r) => pad(bboxOf(r.points), (r.width ?? 6) / 2));
  const wGrid = makeGrid(water.filter((w) => w.polygon || w.line), (w) => pad(bboxOf(w.polygon ?? w.line), (w.width ?? 0) / 2));

  const ok = [];
  for (const t of trees) {
    if (kGrid(t.x, t.z).some((r) => pointInPolygon([t.x, t.z], r) || nearRing(t.x, t.z, r, KEEPOUT_MARGIN))) { removed.keepout++; continue; }
    if (bGrid(t.x, t.z).some((b) => pointInPolygon([t.x, t.z], b.footprint) || nearRing(t.x, t.z, b.footprint, BUILDING_MARGIN))) { removed.building++; continue; }
    if (wGrid(t.x, t.z).some((w) => (w.polygon
      ? pointInPolygon([t.x, t.z], w.polygon)
      : w.line.some((p, i) => i && distToSegment([t.x, t.z], w.line[i - 1], p) < (w.width ?? 0) / 2)))) { removed.water++; continue; }
    if (rGrid(t.x, t.z).some((r) => r.points.some((p, i) => i && distToSegment([t.x, t.z], r.points[i - 1], p) < (r.width ?? 6) / 2 - (t.src === 'gem' ? Math.max(roadMargin, GEM_ROAD_EDGE_MARGIN) : roadMargin)))) { removed.road++; continue; }
    ok.push(t);
  }

  if (!minSpacing) return { kept: ok, removed }; // andere objecten (containers) mogen dicht op elkaar staan

  // Dubbelen: bomen met soortgegevens eerst, dan invoervolgorde; hebben ze een buur < MIN_TREE_SPACING, dan vervalt de latere.
  const order = ok.map((t, i) => i).sort((a, b) => (hasSpecies(ok[b]) - hasSpecies(ok[a])) || a - b);
  const taken = new Map();
  const keep = new Set();
  const cell = (v) => Math.floor(v / minSpacing);
  for (const i of order) {
    const t = ok[i], cx = cell(t.x), cz = cell(t.z);
    let dup = false;
    for (let dx = -1; dx <= 1 && !dup; dx++) for (let dz = -1; dz <= 1 && !dup; dz++) {
      for (const o of taken.get((cx + dx) + ',' + (cz + dz)) ?? []) if (Math.hypot(o.x - t.x, o.z - t.z) < minSpacing) { dup = true; break; }
    }
    if (dup) { removed.duplicate++; continue; }
    keep.add(i);
    const k = cx + ',' + cz;
    (taken.get(k) ?? taken.set(k, []).get(k)).push(t);
  }
  return { kept: ok.filter((t, i) => keep.has(i)), removed };
}

const hasSpecies = (t) => (t.species || t.genus ? 1 : 0);

/** Per boom de afstand tot de dichtstbijzijnde andere boom (Infinity als er geen is binnen 30 m). */
export function nearestSpacing(trees, maxD = 30) {
  const cells = new Map();
  const key = (v) => Math.floor(v / maxD);
  trees.forEach((t, i) => { const k = key(t.x) + ',' + key(t.z); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); });
  return trees.map((t, i) => {
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of cells.get((key(t.x) + dx) + ',' + (key(t.z) + dz)) ?? []) {
        if (j !== i) best = Math.min(best, Math.hypot(trees[j].x - t.x, trees[j].z - t.z));
      }
    }
    return best <= maxD ? best : Infinity;
  });
}
