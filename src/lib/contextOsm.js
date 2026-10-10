import { ROAD_WIDTHS } from './classify.js';
import { greenKindOf } from './countryside.js';

/**
 * OSM → vlakken voor de contextring (zie FLAT_KINDS in contextBin.js). Alleen echte OSM-geometrie:
 * wegen/paden/spoor als strook met vaste breedte per type, water/groen/pleinen/parkeerterreinen als polygoon
 * (ways en buitenringen van multipolygon-relaties).
 */
const EXTRA_ROADS = { trunk: 12, primary_link: 6, secondary_link: 6, tertiary_link: 6, trunk_link: 6 };
const GREEN = {
  leisure: ['park', 'garden', 'pitch', 'playground', 'common', 'nature_reserve'],
  landuse: ['grass', 'meadow', 'forest', 'recreation_ground', 'village_green', 'cemetery', 'allotments', 'flowerbed'],
  natural: ['wood', 'scrub', 'grassland', 'heath'],
};

/** Soort (+ breedte voor lijnen) van een OSM-object, of null. */
/** OSM-brug: bridge=* (behalve no) of layer ≥ 1. */
export function isBridge(tags) {
  return (tags.bridge != null && tags.bridge !== 'no') || Number(tags.layer) >= 1;
}

/** Brugdek-soort voor een lijnvormige weg/pad/spoor op een brug: 'bridge-road' | 'bridge-path' | 'bridge-rail'. */
const BRIDGE_KIND = { road: 'bridge-road', pedestrian: 'bridge-path', cycleway: 'bridge-path', rail: 'bridge-rail' };

export function flatKindOf(tags, closed) {
  const k = baseKindOf(tags, closed);
  if (k?.width && BRIDGE_KIND[k.kind] && isBridge(tags)) return { kind: BRIDGE_KIND[k.kind], width: k.width };
  return k;
}

function baseKindOf(tags, closed) {
  const hw = tags.highway;
  if (hw) {
    if (closed && (tags.area === 'yes') && (hw === 'pedestrian' || hw === 'footway')) return { kind: 'plaza' };
    if (hw in ROAD_WIDTHS) return { kind: 'road', width: ROAD_WIDTHS[hw] };
    if (hw in EXTRA_ROADS) return { kind: 'road', width: EXTRA_ROADS[hw] };
    if (hw === 'pedestrian' || hw === 'footway') return { kind: 'pedestrian', width: 3 };
    if (hw === 'cycleway') return { kind: 'cycleway', width: 2 };
    return null;
  }
  if (tags.railway === 'rail' && !tags.service) return { kind: 'rail', width: 3 };
  if (tags.waterway === 'canal' || tags.waterway === 'river') return { kind: 'water', width: 10 };
  if (!closed) return null;
  if (tags.building) return null;
  if (tags.natural === 'water' || tags.waterway === 'riverbank' || tags.landuse === 'basin' || tags.landuse === 'reservoir') return { kind: 'water' };
  if (tags.place === 'square') return { kind: 'plaza' };
  if (tags.amenity === 'parking' && tags.parking !== 'underground' && tags.parking !== 'multi-storey') return { kind: 'paved' };
  for (const [k, vs] of Object.entries(GREEN)) if (vs.includes(tags[k])) return { kind: 'green' };
  return null;
}

/** Groenvlakken krijgen `sub` = grassoort (countryside.greenKindOf) voor de grasshader. */
function withSub(f, tags) {
  if (f.kind === 'green') f.sub = greenKindOf(tags);
  return f;
}

/** Ways (lijsten node-ids) aaneenrijgen tot gesloten ringen; open restanten vallen weg. */
export function joinRings(wayNodeLists) {
  const pending = wayNodeLists.filter((w) => w.length >= 2).map((w) => w.slice());
  const rings = [];
  while (pending.length) {
    let cur = pending.shift();
    let grew = true;
    while (cur[0] !== cur[cur.length - 1] && grew) {
      grew = false;
      for (let i = 0; i < pending.length; i++) {
        const w = pending[i], end = cur[cur.length - 1];
        if (w[0] === end) cur = cur.concat(w.slice(1));
        else if (w[w.length - 1] === end) cur = cur.concat(w.slice(0, -1).reverse());
        else continue;
        pending.splice(i, 1); grew = true; break;
      }
    }
    if (cur.length >= 4 && cur[0] === cur[cur.length - 1]) rings.push(cur);
  }
  return rings;
}

/**
 * @param {{nodes: Map, ways: Array, relations?: Array}} data  mergeTiles-uitvoer
 * @param {(node) => [number, number]} toXZ
 * @param {(pts: number[][]) => boolean} keep  bv. "ligt (deels) in de ring"
 * @returns {{kind, width, points}[]}
 */
export function ringFlats(data, toXZ, keep = () => true) {
  const out = [];
  const pts = (ids) => {
    const r = [];
    for (const id of ids) { const n = data.nodes.get(id); if (!n) return null; r.push(toXZ(n)); }
    return r;
  };
  for (const w of data.ways) {
    const closed = w.nodeIds.length >= 4 && w.nodeIds[0] === w.nodeIds[w.nodeIds.length - 1];
    const k = flatKindOf(w.tags, closed);
    if (!k) continue;
    const p = pts(w.nodeIds);
    if (!p || p.length < 2 || !keep(p)) continue;
    out.push(withSub({ kind: k.kind, width: k.width ?? 0, points: p }, w.tags));
  }
  const wayById = new Map(data.ways.map((w) => [w.id, w]));
  for (const r of data.relations ?? []) {
    if (r.tags.type !== 'multipolygon') continue;
    const k = flatKindOf(r.tags, true);
    if (!k || k.width) continue;
    const outer = r.members.filter((m) => m.type === 'way' && (m.role === 'outer' || m.role === '')).map((m) => wayById.get(m.ref)?.nodeIds);
    if (outer.some((x) => !x)) continue; // onvolledig (lid buiten de tegels)
    for (const ring of joinRings(outer)) {
      const p = pts(ring);
      if (p && keep(p)) out.push(withSub({ kind: k.kind, width: 0, points: p }, r.tags));
    }
  }
  return out;
}
