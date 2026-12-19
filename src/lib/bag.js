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
 * Staat het pand er echt? 'Pand in gebruik' (ook 'niet ingemeten') en 'Verbouwing pand': die laatste staan gewoon
 * in de stad (Van Heemskerckflat, BAG 0014100010946372, 30 m, ontbrak door dit filter). Niet: 'Bouw gestart',
 * 'Sloopvergunning verleend', 'Pand gesloopt', 'Bouwvergunning verleend'.
 */
export function bagStaat(status) {
  const s = String(status ?? '');
  return s.startsWith('Pand in gebruik') || s === 'Verbouwing pand';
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
 * als er zijn), dan daken. v4: v3-indeling met schaal 0,04 (zuidrand).
 * v5 (Hoogkerk, ~4,4 km west): Int16 in eenheden van 4 cm RELATIEF aan een oorsprong per gebouw
 * `o: [ox, oz]` (hele meters, veelvoud van ORIGIN_STEP; y blijft absoluut). `o` ontbreekt voor gebouwen die
 * absoluut passen (de hele binnenstad: daar is v5 bit-gelijk aan v4). Bereik per gebouw ±1310 m rond `o`,
 * wereldbreed onbeperkt. decodeBuildings() maakt er een Float32Array in meters van (absolute xyz).
 * v6: hetzelfde 4 cm-raster en dezelfde start/count-indeling (gedecodeerd bit-gelijk aan v5), maar gecomprimeerd
 * opgeslagen (~3,2 MB i.p.v. 10,1 MB): per gebouw een tabel met unieke hoekpunten, driehoeken als verwijzingen
 * daarin, alles als varints in losse kolommen (zie encodeBuildingsV6). Zelfbeschrijvend (runs en oorsprong staan
 * in het bestand), dus decoderen hangt niet af van welke gebouwlijst je meegeeft. packBuildings levert in het
 * geheugen nog steeds de v5-Int16-indeling; build-city schrijft die als v6 weg.
 */
export const BUILDINGS_FORMAT = { type: 'int16', scale: 0.04, version: 6 };
const ACCEPTED_VERSIONS = [5, 6]; // v5-bestanden blijven leesbaar (decodeBuildings herkent v6 aan de magic)
const MAX_COORD = 32767 * BUILDINGS_FORMAT.scale; // ±1310 m rond de gebouwoorsprong
export const ORIGIN_STEP = 500;
const ABS_LIMIT = 1250; // past een gebouw binnen ±1250 m van (0, 0), dan geen eigen oorsprong

/**
 * Controleer city.json tegen buildings.bin (aantal Int16-elementen; bij v6 de gedecodeerde lengte).
 * Gooit Error('formaat') of Error('lengte …').
 */
export function validateBuildings(city, length) {
  const f = city.buildingsFormat;
  if (!f || f.type !== BUILDINGS_FORMAT.type || f.scale !== BUILDINGS_FORMAT.scale || !ACCEPTED_VERSIONS.includes(f.version)) {
    throw new Error('formaat');
  }
  let end = 0;
  for (const b of city.buildings) if (b.source === 'bag') end = Math.max(end, b.roofStart + b.roofCount);
  if (end !== length) throw new Error(`lengte ${length} ≠ ${end}`);
}

/**
 * buildings.bin → Float32Array in meters met absolute xyz.
 * v5 (Int16Array): per gebouw (wall/innerWall/roof-runs) x·scale + o[0], y·scale, z·scale + o[1]; elementen die
 * bij geen gebouw horen blijven 0.
 * v6 (herkend aan de magic, als ArrayBuffer, Uint8Array of Int16Array-view van de bestandsbytes): runs en
 * oorsprong komen uit het bestand zelf; `buildings` wordt dan genegeerd. Uitkomst is bit-gelijk aan v5.
 */
export function decodeBuildings(data, buildings, scale = BUILDINGS_FORMAT.scale) {
  const bytes = asBytes(data);
  if (isBuildingsV6(bytes)) return expandV6(bytes, scale, true);
  const int16 = data instanceof Int16Array ? data : new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength >> 1);
  const out = new Float32Array(int16.length);
  const run = (start, count, ox, oz) => {
    for (let i = start, end = start + count; i < end; i += 3) {
      out[i] = int16[i] * scale + ox; out[i + 1] = int16[i + 1] * scale; out[i + 2] = int16[i + 2] * scale + oz;
    }
  };
  for (const b of buildings) {
    if (b.source !== 'bag') continue;
    const [ox, oz] = b.o ?? [0, 0];
    run(b.wallStart, b.wallCount, ox, oz);
    if (b.innerWallCount) run(b.innerWallStart, b.innerWallCount, ox, oz);
    run(b.roofStart, b.roofCount, ox, oz);
  }
  return out;
}

// ---- v6: gecomprimeerde opslag -------------------------------------------------------------------------------
// Kop (8 × uint32, little-endian): magic 'GBB6', lengte (Int16-elementen na uitpakken), aantal gebouwen, en de
// bytelengtes van vijf kolommen: meta, refs, dx, dy, dz. Daarna de kolommen achter elkaar; bestand op even lengte
// (zodat oude lezers er een Int16Array-view op kunnen leggen).
// meta per gebouw (varints): gat t.o.v. vorig run-einde, #hoekpunten buitenmuur, binnenmuur, dak, ox/500, oz/500 (zigzag).
// refs per hoekpunt van elke driehoek: 0 = nieuw hoekpunt (volgt in dx/dy/dz als zigzag-delta t.o.v. het vorige
// nieuwe hoekpunt, over gebouwen heen), anders k = verwijzing naar het k-de laatst toegevoegde hoekpunt van dit gebouw.
const V6_MAGIC = 0x36424247; // 'GBB6'
const V6_HEADER = 32;

function asBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}

/** Is dit een v6-bestand (ArrayBuffer, Uint8Array of Int16Array-view)? */
export function isBuildingsV6(data) {
  const b = asBytes(data);
  return b.byteLength >= V6_HEADER && (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) === V6_MAGIC;
}

/** Aantal Int16-elementen na uitpakken (v5: gewoon de lengte). */
export function buildingsLength(data) {
  const b = asBytes(data);
  if (!isBuildingsV6(b)) return b.byteLength >> 1;
  return new DataView(b.buffer, b.byteOffset, V6_HEADER).getUint32(4, true);
}

/**
 * v5-Int16 (packBuildings) + gebouwmeta → v6-bytes. Verliesvrij: expandV6 geeft exact dezelfde Int16-waarden.
 * Volgorde van de gebouwen = op wallStart; runs moeten elkaar niet overlappen.
 */
export function encodeBuildingsV6(int16, buildings) {
  const list = buildings.filter((b) => b.source === 'bag').sort((a, b) => a.wallStart - b.wallStart);
  const cols = [[], [], [], [], []]; // meta, refs, dx, dy, dz
  const [meta, refs, dx, dy, dz] = cols;
  const uv = (arr, v) => { while (v >= 128) { arr.push((v & 127) | 128); v = Math.floor(v / 128); } arr.push(v); };
  const zz = (v) => (v < 0 ? -v * 2 - 1 : v * 2);
  let end = 0, px = 0, py = 0, pz = 0;
  for (const b of list) {
    const runs = [[b.wallStart, b.wallCount], [b.innerWallStart ?? b.wallStart + b.wallCount, b.innerWallCount ?? 0], [b.roofStart, b.roofCount]];
    if (b.wallStart < end) throw new Error(`gebouw ${b.id}: runs overlappen`);
    for (let r = 0; r < 2; r++) if (runs[r][0] + runs[r][1] !== runs[r + 1][0]) throw new Error(`gebouw ${b.id}: runs niet aaneengesloten`);
    const [ox, oz] = b.o ?? [0, 0];
    if (ox % ORIGIN_STEP || oz % ORIGIN_STEP) throw new Error(`gebouw ${b.id}: oorsprong geen veelvoud van ${ORIGIN_STEP}`);
    uv(meta, b.wallStart - end);
    for (const [, c] of runs) uv(meta, c / 3);
    uv(meta, zz(ox / ORIGIN_STEP)); uv(meta, zz(oz / ORIGIN_STEP));
    const seen = new Map();
    let n = 0;
    for (const [s, c] of runs) {
      for (let i = s; i < s + c; i += 3) {
        const x = int16[i], y = int16[i + 1], z = int16[i + 2];
        const key = ((x + 32768) * 65536 + (y + 32768)) * 65536 + (z + 32768);
        const idx = seen.get(key);
        if (idx !== undefined) { uv(refs, n - idx); continue; }
        seen.set(key, n++);
        uv(refs, 0); uv(dx, zz(x - px)); uv(dy, zz(y - py)); uv(dz, zz(z - pz));
        px = x; py = y; pz = z;
      }
    }
    end = b.roofStart + b.roofCount;
  }
  const body = cols.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array((V6_HEADER + body + 1) & ~1);
  const dv = new DataView(out.buffer);
  [V6_MAGIC, end, list.length, ...cols.map((c) => c.length)].forEach((v, i) => dv.setUint32(i * 4, v, true));
  let off = V6_HEADER;
  for (const c of cols) { out.set(c, off); off += c.length; }
  return out;
}

/**
 * v6-bytes → Float32Array in meters (`meters` = true, met scale en oorsprong) of de oorspronkelijke Int16Array
 * (relatief aan de oorsprong, zoals packBuildings). Gooit Error('v6 …') bij een beschadigd bestand.
 */
export function expandV6(bytes, scale = BUILDINGS_FORMAT.scale, meters = true) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, V6_HEADER);
  const total = dv.getUint32(4, true), count = dv.getUint32(8, true);
  const lens = [0, 1, 2, 3, 4].map((i) => dv.getUint32(12 + i * 4, true));
  const starts = [V6_HEADER];
  for (let i = 0; i < 4; i++) starts.push(starts[i] + lens[i]);
  if (starts[4] + lens[4] > bytes.byteLength) throw new Error('v6 afgekapt');
  const b = bytes;
  // varint-lezers met eigen cursor per kolom (inline voor snelheid)
  let pm = starts[0], pr = starts[1], px = starts[2], py = starts[3], pz = starts[4];
  const readMeta = () => { let v = 0, m = 1, c; do { c = b[pm++]; v += (c & 127) * m; m *= 128; } while (c & 128); return v; };
  const unzz = (v) => (v & 1 ? -(v + 1) / 2 : v / 2);
  const out = meters ? new Float32Array(total) : new Int16Array(total);
  let vx = new Int32Array(1024), vy = new Int32Array(1024), vz = new Int32Array(1024);
  let x = 0, y = 0, z = 0, pos = 0;
  for (let k = 0; k < count; k++) {
    pos += readMeta();
    const verts = readMeta() + readMeta() + readMeta();
    const ox = unzz(readMeta()) * ORIGIN_STEP, oz = unzz(readMeta()) * ORIGIN_STEP;
    if (pos + verts * 3 > total) throw new Error('v6 lengte');
    if (vx.length < verts) { const n = verts * 2; vx = new Int32Array(n); vy = new Int32Array(n); vz = new Int32Array(n); }
    let n = 0;
    for (let v = 0; v < verts; v++) {
      let r = b[pr++];
      if (r & 128) { let m = 128, c; r &= 127; do { c = b[pr++]; r += (c & 127) * m; m *= 128; } while (c & 128); }
      let idx;
      if (r === 0) {
        let c = b[px++], d = c & 127, m = 128; while (c & 128) { c = b[px++]; d += (c & 127) * m; m *= 128; } x += d & 1 ? -(d + 1) / 2 : d / 2;
        c = b[py++]; d = c & 127; m = 128; while (c & 128) { c = b[py++]; d += (c & 127) * m; m *= 128; } y += d & 1 ? -(d + 1) / 2 : d / 2;
        c = b[pz++]; d = c & 127; m = 128; while (c & 128) { c = b[pz++]; d += (c & 127) * m; m *= 128; } z += d & 1 ? -(d + 1) / 2 : d / 2;
        idx = n++; vx[idx] = x; vy[idx] = y; vz[idx] = z;
      } else {
        idx = n - r;
        if (idx < 0) throw new Error('v6 verwijzing');
      }
      if (meters) { out[pos] = vx[idx] * scale + ox; out[pos + 1] = vy[idx] * scale; out[pos + 2] = vz[idx] * scale + oz; }
      else { out[pos] = vx[idx]; out[pos + 1] = vy[idx]; out[pos + 2] = vz[idx]; }
      pos += 3;
    }
  }
  if (pm !== starts[1] || pr !== starts[2] || px !== starts[3] || py !== starts[4] || pz !== starts[4] + lens[4]) throw new Error('v6 kolommen');
  return out;
}

/** Oorsprong voor een gebouw: [0, 0] als alle punten absoluut passen, anders het afgeronde midden van de bbox. */
export function buildingOrigin(points) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const p of points) {
    const x = p[0], z = p.length > 2 ? p[2] : p[1];
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  if (!points.length || (Math.max(-minX, maxX) <= ABS_LIMIT && Math.max(-minZ, maxZ) <= ABS_LIMIT)) return [0, 0];
  const r = (v) => Math.round(v / ORIGIN_STEP) * ORIGIN_STEP;
  return [r((minX + maxX) / 2), r((minZ + maxZ) / 2)];
}

/**
 * Pak gebouwen in één Int16Array: xyz per vertex in eenheden van 4 cm (BUILDINGS_FORMAT), relatief aan de
 * gebouwoorsprong (meta.o, alleen als ≠ [0, 0]), 9 waarden per driehoek; per gebouw eerst buitenmuren, dan
 * binnenmuren (on_footprint_edge: false), dan daken.
 * start/count in Int16-elementen; innerWallStart/innerWallCount alleen in meta als er binnenmuren zijn.
 * @param {{dropInnerWalls?: boolean}} opts  binnenmuren (on_footprint_edge: false) weglaten.
 * @returns {{bin: ArrayBuffer, meta: object[], stats: {triangles, degenerate, innerWallsDropped}}}
 */
export function packBuildings(buildings, opts = {}) {
  const chunks = [];
  let length = 0;
  const stats = { triangles: 0, degenerate: 0, innerWallsDropped: 0 };
  const meta = [];
  let o = [0, 0];
  const q = (v, id) => {
    if (Math.abs(v) > MAX_COORD) throw new Error(`gebouw ${id}: coördinaat ${v} buiten ±${MAX_COORD.toFixed(0)} m rond de oorsprong (Int16)`);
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
      for (const t of tris) for (const i of t) for (let c = 0; c < 3; c++) arr[k++] = q(pts[i][c] - (c === 0 ? o[0] : c === 2 ? o[1] : 0), id);
      chunks.push(arr);
      length += arr.length;
      stats.triangles += tris.length;
    }
    return [start, length - start];
  };
  for (const b of buildings) {
    o = buildingOrigin(b.surfaces.flatMap((s) => surfacePoints(s)));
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
      roofStart, roofCount, name: null, landmark: null, source: 'bag', ...(o[0] || o[1] ? { o } : {}),
    });
  }
  const all = new Int16Array(length);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.length; }
  return { bin: all.buffer, meta, stats };
}
