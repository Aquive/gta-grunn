import { isClosed, pointInPolygon, distToSegment, signedArea2 } from './polygon.js';
import { orientedBox } from '../geometry.js';

const r1 = (v) => Math.round(v * 10) / 10 + 0;

/** Langste aaneengesloten deel van een polyline binnen de bounds (uitgebreid met marge). */
function clipLongest(pts, b, m) {
  const inside = ([x, z]) => x >= b.minX - m && x <= b.maxX + m && z >= b.minZ - m && z <= b.maxZ + m;
  let best = [], cur = [];
  for (const p of pts) {
    if (inside(p)) cur.push(p);
    else { if (cur.length > best.length) best = cur; cur = []; }
  }
  return cur.length > best.length ? cur : best;
}

/**
 * Spoor en perrons uit OSM: railway=rail (geen tunnel) als lijn {kind:'rail', points, track?} (track = railway:track_ref),
 * gesloten railway=platform als {kind:'platform', polygon, ref?}. Punten buiten bounds + marge vallen weg.
 * @param {(node) => [number, number]} toXZ
 */
export function extractRailways(data, toXZ, bounds, margin = 40) {
  const out = [];
  for (const w of data.ways) {
    const kind = w.tags.railway;
    if (kind !== 'rail' && kind !== 'platform') continue;
    if (w.tags.tunnel && w.tags.tunnel !== 'no') continue;
    const nodes = w.nodeIds.map((id) => data.nodes.get(id));
    if (nodes.some((n) => !n)) continue;
    const pts = nodes.map((n) => toXZ(n).map(r1));
    if (kind === 'rail') {
      const c = clipLongest(pts, bounds, margin);
      const track = w.tags['railway:track_ref']; // spoornummer langs het perron (lib/trainTrack.js)
      if (c.length >= 2) out.push(track ? { kind, points: c, track } : { kind, points: c });
    } else if (isClosed(pts) && clipLongest(pts, bounds, margin).length === pts.length) {
      const ref = w.tags.ref ?? w.tags.local_ref;
      out.push(ref ? { kind, polygon: pts, ref } : { kind, polygon: pts });
    }
  }
  return out;
}

/**
 * Stationsplein-fietsenstalling: `n` rekken (props kind 'bikes') in een blok van `perRow` per rij vóór een
 * lange gevel van het station, eerst aan de noordkant (-z, naar de binnenstad), plus het plein-polygoon eromheen
 * (blok + 3 m). Het blok mijdt gebouwen, water en autowegen (`roads` met width; alleen group 'road').
 * Deterministisch. @returns {{racks: object[], plaza: number[][] | null}}
 */
export function stationBikeRacks(station, { buildings = [], roads = [], water = [] } = {}, { n = 20, perRow = 5, dx = 3, dz = 4, capacity = 20 } = {}) {
  const none = { racks: [], plaza: null };
  const ob = station && orientedBox(station, { longest: true });
  if (!ob) return none;
  const along = [Math.cos(ob.theta), Math.sin(ob.theta)];
  const carRoads = roads.filter((r) => r.group === 'road');
  const blocked = ([x, z]) => buildings.some((b) => pointInPolygon([x, z], b)) || pointInPolygon([x, z], station)
    || water.some((w) => pointInPolygon([x, z], w))
    || carRoads.some((r) => r.points.some((p, i) => i > 0 && distToSegment([x, z], r.points[i - 1], p) < r.width / 2 + 1));
  const rot = Math.round(Math.atan2(along[0], along[1]) * 1000) / 1000; // lokale +z van het rek langs de gevel
  const rows = Math.ceil(n / perRow);
  const north = along[0] < 0 ? 1 : -1; // teken waarvoor out = (-along.z, along.x)·sign naar -z wijst
  for (const sign of [north, -north]) {
    const out = [-along[1] * sign, along[0] * sign];
    const at = (u, v) => [ob.cx + along[0] * u + out[0] * v, ob.cz + along[1] * u + out[1] * v];
    for (let off = ob.width / 2 + 4; off < ob.width / 2 + 60; off += 2) {
      for (let k = 0; k <= 2 * Math.floor(ob.length / 12); k++) {
        const shift = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 6;
        const u0 = shift - ((perRow - 1) / 2) * dx - 3, u1 = shift + ((perRow - 1) / 2) * dx + 3;
        const v0 = off - 3, v1 = off + (rows - 1) * dz + 3;
        const samples = [];
        for (let u = u0; u <= u1 + 1e-9; u += (u1 - u0) / 6) for (let v = v0; v <= v1 + 1e-9; v += (v1 - v0) / 4) samples.push(at(u, v));
        if (samples.some(blocked)) continue;
        const racks = [];
        for (let i = 0; i < n; i++) {
          const [x, z] = at(shift + ((i % perRow) - (perRow - 1) / 2) * dx, off + Math.floor(i / perRow) * dz);
          racks.push({ kind: 'bikes', x: r1(x), z: r1(z), rot, capacity, name: 'Fietsenstalling Stationsplein' });
        }
        const plaza = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), at(u0, v0)].map(([x, z]) => [r1(x), r1(z)]);
        return { racks, plaza };
      }
    }
  }
  return none;
}

/**
 * Randen van `ring` die naar de dichtstbijzijnde van `roads` (polylines) kijken: buitennormaal wijst naar
 * de weg en de rand ligt binnen `slack` m van de dichtstbijzijnde rand. Voor een glaspui "aan de straatkant".
 */
export function facingEdges(ring, roads, { slack = 12, minLen = 2 } = {}) {
  const ccw = signedArea2(ring) > 0;
  const dist = (p) => {
    let d = Infinity;
    for (const pts of roads) for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distToSegment(p, pts[i], pts[i + 1]));
    return d;
  };
  const cand = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < minLen) continue;
    const t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const nrm = ccw ? [t[1], -t[0]] : [-t[1], t[0]];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const d = dist(mid), probe = dist([mid[0] + nrm[0] * 3, mid[1] + nrm[1] * 3]);
    if (probe < d) cand.push({ a, b, d });
  }
  if (!cand.length) return [];
  const best = Math.min(...cand.map((c) => c.d));
  return cand.filter((c) => c.d <= best + slack).map((c) => [c.a, c.b]);
}
