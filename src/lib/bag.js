import { ShapeUtils, Vector2 } from 'three';

const KIND = { GroundSurface: 'ground', WallSurface: 'wall', RoofSurface: 'roof' };
const r2 = (v) => Math.round(v * 100) / 100 + 0; // + 0 maakt -0 tot 0
const r1 = (v) => Math.round(v * 10) / 10 + 0;

function ringArea2D(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] - ring[i][0]) * (ring[j][2] + ring[i][2]);
  return Math.abs(a / 2);
}

/**
 * Eén 3D BAG CityJSONFeature → gebouw in lokale meters.
 * X/Z via `frame.toLocal(rdX, rdY)` (zie rd.js localFrame); zonder toLocal: X = rdX − x, Z = −(rdY − y).
 * Y = NAP-hoogte − b3_h_maaiveld. `transform` is de pagina-transform (vertices zijn ints).
 * @returns {{id, status, bouwjaar, dakType, levels, height, footprint, surfaces}|null}  null zonder LoD 2.2-solid.
 */
export function parseBagFeature(feature, frame, transform) {
  const objects = Object.entries(feature.CityObjects);
  const parentEntry = objects.find(([, o]) => o.type === 'Building');
  if (!parentEntry) return null;
  const [parentKey, parent] = parentEntry;
  const a = parent.attributes ?? {};
  const ground = a.b3_h_maaiveld ?? 0;
  const { scale, translate } = transform;
  const toLocal = frame.toLocal ?? ((x, y) => [x - frame.x, -(y - frame.y)]);
  const cache = new Map();
  const vert = (i) => {
    let p = cache.get(i);
    if (!p) {
      const v = feature.vertices[i];
      const [x, z] = toLocal(v[0] * scale[0] + translate[0], v[1] * scale[1] + translate[1]);
      p = [r2(x), r2(v[2] * scale[2] + translate[2] - ground), r2(z)];
      cache.set(i, p);
    }
    return p;
  };

  const surfaces = [];
  let found = false;
  for (const [, part] of objects) {
    if (part.type !== 'BuildingPart') continue;
    const solid = (part.geometry ?? []).find((g) => String(g.lod) === '2.2' && g.type === 'Solid');
    if (!solid) continue;
    found = true;
    const shell = solid.boundaries[0]; // exterieure schil, naar buiten georiënteerd
    const values = solid.semantics?.values?.[0] ?? [];
    shell.forEach((surface, i) => {
      const sem = solid.semantics?.surfaces?.[values[i]];
      const kind = KIND[sem?.type];
      if (!kind) return;
      const [outer, ...holes] = surface;
      const s = { kind, ring: outer.map(vert), holes: holes.map((h) => h.map(vert)) };
      if (kind === 'wall') s.onEdge = sem.on_footprint_edge !== false;
      surfaces.push(s);
    });
  }
  if (!found) return null;

  const grounds = surfaces.filter((s) => s.kind === 'ground');
  let footprint = [];
  if (grounds.length) {
    const best = grounds.reduce((m, s) => (ringArea2D(s.ring) > ringArea2D(m.ring) ? s : m));
    footprint = best.ring.map(([x, , z]) => [x, z]);
    footprint.push([...footprint[0]]);
  }
  const top = a.b3_h_dak_50p ?? a.b3_h_dak_max;
  const roofTop = Math.max(...surfaces.filter((s) => s.kind === 'roof').flatMap((s) => s.ring.map((p) => p[1])));
  return {
    id: String(a.identificatie ?? parentKey).replace(/^NL\.IMBAG\.Pand\./, ''),
    status: a.status ?? null,
    bouwjaar: a.oorspronkelijkbouwjaar ?? null,
    dakType: a.b3_dak_type ?? null,
    levels: a.b3_bouwlagen ?? null,
    height: top != null ? r2(top - ground) : Number.isFinite(roofTop) ? roofTop : null,
    footprint,
    surfaces,
  };
}

/** Newell-normaal van een 3D-ring (niet genormaliseerd). */
function newell(ring) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0, z0] = ring[i], [x1, y1, z1] = ring[(i + 1) % ring.length];
    nx += (y0 - y1) * (z0 + z1);
    ny += (z0 - z1) * (x0 + x1);
    nz += (x0 - x1) * (y0 + y1);
  }
  return [nx, ny, nz];
}

/**
 * Trianguleer een (vlak) 3D-polygon met gaten. Indexen verwijzen naar [...ring, ...holes.flat()].
 * Projectie op het vlak loodrecht op de grootste normaalcomponent; elke driehoek wordt daarna
 * zo gedraaid dat hij met de Newell-normaal meewijst (dak omhoog, muur naar buiten).
 */
const sameXYZ = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
/** Sluitpunt weg (ShapeUtils zou het anders zelf doen en de gat-indexen verschuiven). */
const open = (r) => (r.length > 1 && sameXYZ(r[0], r[r.length - 1]) ? r.slice(0, -1) : r);
const surfacePoints = (s) => [...open(s.ring), ...(s.holes ?? []).map(open).filter((h) => h.length >= 3).flat()];

export function triangulateSurface(surface) {
  const ring = surface.ring && open(surface.ring);
  if (!ring || ring.length < 3) return [];
  const n = newell(ring);
  const ax = n.map(Math.abs);
  if (ax[0] + ax[1] + ax[2] < 1e-9) return [];
  const drop = ax[0] >= ax[1] && ax[0] >= ax[2] ? 0 : ax[1] >= ax[2] ? 1 : 2;
  const [i0, i1] = [[1, 2], [2, 0], [0, 1]][drop];
  const to2 = (p) => new Vector2(p[i0], p[i1]);
  const holes = (surface.holes ?? []).map(open).filter((h) => h.length >= 3);
  const pts = surfacePoints(surface);
  const faces = ShapeUtils.triangulateShape(ring.map(to2), holes.map((h) => h.map(to2)));
  const out = [];
  for (const f of faces) {
    const [a, b, c] = f.map((i) => pts[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const dot = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    out.push(dot < 0 ? [f[0], f[2], f[1]] : [f[0], f[1], f[2]]);
  }
  return out;
}

/** Haal punten weg die < tol van de lijn tussen hun buren liggen (gesloten ring in, gesloten ring uit). */
function simplifyRing(closed, tol = 0.2) {
  const pts = closed.slice(0, -1);
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length && pts.length > 3; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], p = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const d = len < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1])
        : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
      if (d < tol) { pts.splice(i, 1); i--; changed = true; }
    }
  }
  return [...pts, pts[0]];
}

/**
 * Formaat van public/buildings.bin; staat ook in city.json.buildingsFormat en wordt bij laden gecontroleerd.
 * v3: per gebouw buitenmuren (on_footprint_edge), dan binnenmuren (`innerWallStart/innerWallCount`, alleen
 * als er zijn), dan daken. v4: v3-indeling met schaal 0,04 (zuidrand); oudere versies worden geweigerd.
 */
export const BUILDINGS_FORMAT = { type: 'int16', scale: 0.04, version: 4 }; // 4 cm: ±1310 m dekt de zuidrand (station, z ≈ 1065 m)
const ACCEPTED_VERSIONS = [4]; // v4 = v3-indeling met schaal 0,04; v2/v3 (schaal 0,025) zijn niet meer leesbaar
const MAX_COORD = 32767 * BUILDINGS_FORMAT.scale; // ±1310 m

/**
 * Controleer city.json tegen buildings.bin (aantal Int16-elementen). Gooit Error('formaat') of Error('lengte …').
 */
export function validateBuildings(city, length) {
  const f = city.buildingsFormat;
  if (!f || f.type !== BUILDINGS_FORMAT.type || f.scale !== BUILDINGS_FORMAT.scale || !ACCEPTED_VERSIONS.includes(f.version)) {
    throw new Error('formaat');
  }
  const bag = city.buildings.filter((b) => b.source === 'bag');
  const last = bag[bag.length - 1];
  const end = last ? last.roofStart + last.roofCount : 0;
  if (end !== length) throw new Error(`lengte ${length} ≠ ${end}`);
}

/**
 * Pak gebouwen in één Int16Array: xyz per vertex in eenheden van 4 cm (BUILDINGS_FORMAT), 9 waarden
 * per driehoek; per gebouw eerst buitenmuren, dan binnenmuren (on_footprint_edge: false), dan daken.
 * start/count in Int16-elementen; innerWallStart/innerWallCount alleen in meta als er binnenmuren zijn.
 * @param {{dropInnerWalls?: boolean}} opts  binnenmuren (on_footprint_edge: false) weglaten.
 * @returns {{bin: ArrayBuffer, meta: object[], stats: {triangles, degenerate, innerWallsDropped}}}
 */
export function packBuildings(buildings, opts = {}) {
  const chunks = [];
  let length = 0;
  const stats = { triangles: 0, degenerate: 0, innerWallsDropped: 0 };
  const meta = [];
  const q = (v, id) => {
    if (Math.abs(v) > MAX_COORD) throw new Error(`gebouw ${id}: coördinaat ${v} buiten ±${MAX_COORD.toFixed(0)} m (Int16)`);
    return Math.round(v / BUILDINGS_FORMAT.scale);
  };
  const emit = (surfaces, id) => {
    const start = length;
    for (const s of surfaces) {
      const tris = triangulateSurface(s);
      if (!tris.length) { stats.degenerate++; continue; }
      const pts = surfacePoints(s);
      const arr = new Int16Array(tris.length * 9);
      let k = 0;
      for (const t of tris) for (const i of t) for (let c = 0; c < 3; c++) arr[k++] = q(pts[i][c], id);
      chunks.push(arr);
      length += arr.length;
      stats.triangles += tris.length;
    }
    return [start, length - start];
  };
  for (const b of buildings) {
    const walls = b.surfaces.filter((s) => s.kind === 'wall');
    const inner = walls.filter((s) => s.onEdge === false);
    if (opts.dropInnerWalls) stats.innerWallsDropped += inner.length;
    const [wallStart, wallCount] = emit(walls.filter((s) => s.onEdge !== false), b.id);
    const [innerWallStart, innerWallCount] = opts.dropInnerWalls ? [0, 0] : emit(inner, b.id);
    const [roofStart, roofCount] = emit(b.surfaces.filter((s) => s.kind === 'roof'), b.id);
    meta.push({
      // footprint vereenvoudigd en op 0,1 m (zoals OSM): alleen voor botsing, houdt city.json < 2 MB
      id: b.id, bouwjaar: b.bouwjaar, dakType: b.dakType, levels: b.levels, height: b.height,
      footprint: simplifyRing(b.footprint).map(([x, z]) => [r1(x), r1(z)]),
      wallStart, wallCount, ...(innerWallCount ? { innerWallStart, innerWallCount } : {}),
      roofStart, roofCount, name: null, landmark: null, source: 'bag',
    });
  }
  const all = new Int16Array(length);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.length; }
  return { bin: all.buffer, meta, stats };
}
