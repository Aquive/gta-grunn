// Afslagverboden (pure): OSM-relaties type=restriction → compacte records in city.json → verboden overgangen op de
// wegengraaf (roadGraph.js). Records zijn geometrisch (lokale meters), zodat ze tegelsplitsing en nieuwe way-id's
// overleven:
//   { at: [x,z] via-knoop, from: [x,z] buurpunt op de from-weg, to: [x,z] buurpunt op de to-weg,
//     type: 'no' | 'only', cls?: ['car','taxi','bus'] (ontbreekt = alle drie),
//     via?: { nb: [x,z] eerste punt op de via-weg na `at`, end: [x,z] laatste via-knoop } }  (via-weg i.p.v. via-knoop)
// `from`/`to` zijn de punten van de from/to-weg direct naast de via-knoop; daarmee is de rijrichting eenduidig.

export const CLASSES = ['car', 'taxi', 'bus'];
export const CLASS_BIT = { car: 1, taxi: 2, bus: 4 };
const ALL = 7;

const round1 = (v) => Math.round(v * 10) / 10 + 0;

/** Voor welke klassen een restriction-relatie geldt (restriction / restriction:<voertuig>, minus except). */
export function restrictionClasses(tags) {
  let cls = null, type = null;
  if (tags.restriction) { type = tags.restriction; cls = new Set(CLASSES); }
  else {
    for (const [k, v] of Object.entries(tags)) {
      const m = k.match(/^restriction:(motorcar|motor_vehicle|vehicle|psv|bus|taxi)$/);
      if (!m) continue;
      type = v;
      cls = new Set(m[1] === 'motorcar' ? ['car'] : m[1] === 'psv' ? ['bus', 'taxi'] : m[1] === 'bus' ? ['bus'] : m[1] === 'taxi' ? ['taxi'] : CLASSES);
    }
  }
  if (!type || !/^(no|only)_/.test(type)) return null;
  for (const e of String(tags.except ?? '').split(/[;,]/).map((s) => s.trim())) {
    if (e === 'psv') { cls.delete('bus'); cls.delete('taxi'); }
    if (e === 'bus') cls.delete('bus');
    if (e === 'taxi') cls.delete('taxi');
    if (e === 'motorcar' || e === 'motor_vehicle') cls.delete('car');
  }
  if (!cls.size) return null;
  return { type: type.startsWith('only_') ? 'only' : 'no', cls: [...cls] };
}

/** Buurknoop van `nodeId` op `way`, alleen als de way daar begint of eindigt (anders is de richting dubbelzinnig). */
function endNeighbour(way, nodeId) {
  const ids = way.nodeIds;
  if (ids.length < 2) return null;
  if (ids[0] === nodeId && ids.at(-1) !== nodeId) return ids[1];
  if (ids.at(-1) === nodeId && ids[0] !== nodeId) return ids.at(-2);
  return null;
}

/**
 * @param {{nodes: Map, ways: Array, relations: Array}} data  geparste OSM (osm.js)
 * @param {(n:{lat,lon}) => {x:number,z:number}} project
 * @returns {{list: object[], skipped: number}}
 */
export function extractTurnRestrictions(data, project) {
  const wayById = new Map(data.ways.map((w) => [w.id, w]));
  const xz = (id) => { const n = data.nodes.get(id); if (!n) return null; const p = project(n.lat, n.lon); return [round1(p.x), round1(p.z)]; };
  const list = [];
  let skipped = 0;
  for (const r of data.relations ?? []) {
    if (r.tags.type !== 'restriction') continue;
    const rc = restrictionClasses(r.tags);
    if (!rc) continue;
    const from = r.members.filter((m) => m.role === 'from' && m.type === 'way').map((m) => wayById.get(m.ref));
    const to = r.members.filter((m) => m.role === 'to' && m.type === 'way').map((m) => wayById.get(m.ref));
    const via = r.members.filter((m) => m.role === 'via');
    if (from.length !== 1 || to.length !== 1 || !from[0] || !to[0] || via.length !== 1) { skipped++; continue; }
    const rec = { type: rc.type };
    if (rc.cls.length < CLASSES.length) rec.cls = rc.cls;
    if (via[0].type === 'node') {
      const v = via[0].ref;
      const a = endNeighbour(from[0], v), b = endNeighbour(to[0], v);
      if (!a || !b) { skipped++; continue; }
      Object.assign(rec, { at: xz(v), from: xz(a), to: xz(b) });
    } else {
      const vw = wayById.get(via[0].ref);
      if (!vw) { skipped++; continue; }
      const ends = [vw.nodeIds[0], vw.nodeIds.at(-1)];
      const s = ends.find((id) => from[0].nodeIds[0] === id || from[0].nodeIds.at(-1) === id);
      const e = ends.find((id) => id !== s && (to[0].nodeIds[0] === id || to[0].nodeIds.at(-1) === id));
      if (!s || !e) { skipped++; continue; }
      const a = endNeighbour(from[0], s), b = endNeighbour(to[0], e), nb = endNeighbour(vw, s);
      if (!a || !b || !nb) { skipped++; continue; }
      Object.assign(rec, { at: xz(s), from: xz(a), to: xz(b), via: { nb: xz(nb), end: xz(e) } });
    }
    if ([rec.at, rec.from, rec.to].some((p) => !p)) { skipped++; continue; }
    list.push(rec);
  }
  return { list, skipped };
}

const near = (p, q, tol = 0.6) => p && q && Math.abs(p[0] - q[0]) <= tol && Math.abs(p[1] - q[1]) <= tol;

/**
 * Zet records om naar verboden overgangen op de graaf. `nodeAt(p)` geeft de knoop-index op punt p (of -1).
 * Elke kant heeft `nb: [buurpunt bij from-knoop, buurpunt bij to-knoop]` op de middenlijn (roadGraph.js).
 * @returns {{ban: Map<number, Map<number, number>>, triple: Map<number, {from:number,to:number,mask:number}[]>, resolved: number, unresolved: object[]}}
 *   ban: kant → (volgende kant → klassenmasker dat níet mag); triple: via-kant → verboden (vorige, volgende) paren.
 */
export function resolveTurns(graph, list, nodeAt) {
  const { edges, out } = graph;
  const inn = graph.nodes.map(() => []);
  edges.forEach((e, i) => inn[e.to].push(i));
  const ban = new Map(), triple = new Map();
  const addBan = (a, b, mask) => {
    let m = ban.get(a);
    if (!m) ban.set(a, (m = new Map()));
    m.set(b, (m.get(b) ?? 0) | mask);
  };
  let resolved = 0;
  const unresolved = [];
  for (const r of list) {
    const mask = r.cls ? r.cls.reduce((m, c) => m | CLASS_BIT[c], 0) : ALL;
    const v = nodeAt(r.at);
    if (v < 0) { unresolved.push(r); continue; }
    const froms = inn[v].filter((i) => edges[i].kind === 'road' && near(edges[i].nb[1], r.from));
    if (!froms.length) { unresolved.push(r); continue; }
    if (!r.via) {
      const tos = out[v].filter((i) => edges[i].kind === 'road' && near(edges[i].nb[0], r.to));
      if (!tos.length) { unresolved.push(r); continue; }
      for (const f of froms) {
        for (const o of out[v]) {
          if (edges[o].kind !== 'road') continue;
          const isTo = tos.includes(o);
          if (r.type === 'no' ? isTo : !isTo) addBan(f, o, mask);
        }
      }
      resolved++;
      continue;
    }
    const w = nodeAt(r.via.end);
    const vias = out[v].filter((i) => edges[i].kind === 'road' && edges[i].to === w && near(edges[i].nb[0], r.via.nb));
    const tos = w < 0 ? [] : out[w].filter((i) => edges[i].kind === 'road' && near(edges[i].nb[0], r.to));
    if (!vias.length || !tos.length) { unresolved.push(r); continue; }
    for (const ve of vias) {
      const list3 = triple.get(ve) ?? [];
      for (const f of froms) {
        for (const o of out[w]) {
          if (edges[o].kind !== 'road') continue;
          const isTo = tos.includes(o);
          if (r.type === 'no' ? isTo : !isTo) list3.push({ from: f, to: o, mask });
        }
      }
      triple.set(ve, list3);
    }
    resolved++;
  }
  return { ban, triple, resolved, unresolved };
}

/** Mag klasse `cls` van kant a naar kant b (en, met `prev`, na prev → a)? Zonder afslagdata altijd ja. */
export function turnAllowed(graph, cls, a, b, prev = -1) {
  const t = graph.turns;
  if (!t) return true;
  const bit = CLASS_BIT[cls] ?? 0;
  const m = t.ban.get(a);
  if (m && (m.get(b) ?? 0) & bit) return false;
  if (prev >= 0) {
    const l = t.triple.get(a);
    if (l) for (const x of l) if (x.from === prev && x.to === b && x.mask & bit) return false;
  }
  return true;
}
