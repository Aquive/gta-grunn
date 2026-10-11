// Platteland langs de Hoendiep-corridor: OSM-sloten, hekken, heggen, bomenrijen, struweel en bedrijventerreinen,
// plus heuristieken waar OSM niets heeft (bomenrijen langs hoofdwegen, schrikdraad om weilanden).
// Pure functies: geen THREE. Data-items (city.rural, per tegel):
//   { type: 'ditch', points, width }      sloot/greppel (waterway=ditch|drain)
//   { type: 'fence', points, sub }        sub: 'fence' (OSM-hek), 'wire' (schrikdraad, heuristiek)
//   { type: 'hedge', points }             barrier=hedge
//   { type: 'scrub', polygon }            natural=scrub (struiken worden runtime gestrooid)
//   { type: 'paved', polygon, sub }       bedrijventerrein, erf, parkeerterrein … (grond wordt verhard i.p.v. gras)
import { bboxOf, pointInPolygon, distToSegment, signedArea2 } from './polygon.js';
import { hash2 } from './grassNoise.js';

/** Grassoorten voor de grasshader (index = attribuutwaarde aGrassKind). */
export const GREEN_KINDS = ['lawn', 'meadow', 'forest', 'pitch', 'farmland', 'scrub'];

/** OSM-tags van een groenvlak → soort uit GREEN_KINDS. */
export function greenKindOf(tags = {}) {
  if (tags.leisure === 'pitch' || tags.leisure === 'golf_course') return 'pitch';
  if (tags.landuse === 'forest' || tags.natural === 'wood') return 'forest';
  if (tags.landuse === 'farmland') return 'farmland';
  if (tags.natural === 'scrub' || tags.natural === 'heath') return 'scrub';
  if (tags.landuse === 'meadow' || tags.natural === 'grassland' || tags.leisure === 'common' || tags.leisure === 'nature_reserve') return 'meadow';
  return 'lawn';
}

/** Index in GREEN_KINDS (onbekend/afwezig = lawn = 0). */
export function greenKindIndex(kind) {
  const i = GREEN_KINDS.indexOf(kind);
  return i < 0 ? 0 : i;
}

const PAVED_LANDUSE = new Set(['industrial', 'commercial', 'railway', 'construction', 'brownfield', 'farmyard', 'retail']);
/** Breedte (m) van sloten; drains zijn in Groningen de bredere tochten. */
export const DITCH_WIDTH = { ditch: 2.2, drain: 3.2 };

/** OSM-tags → rural-soort ({type, sub?, width?}) of null. `closed` = gesloten way. */
export function ruralKindOf(tags = {}, closed = false) {
  if (tags.waterway === 'ditch' || tags.waterway === 'drain') return { type: 'ditch', width: DITCH_WIDTH[tags.waterway] };
  if (tags.barrier === 'hedge') return { type: 'hedge' };
  if (tags.barrier === 'fence' || tags.barrier === 'wall' && tags.wall === 'no') return { type: 'fence', sub: 'fence' };
  if (tags.natural === 'tree_row') return { type: 'treerow' };
  if (!closed) return null;
  if (tags.natural === 'scrub') return { type: 'scrub' };
  if (PAVED_LANDUSE.has(tags.landuse)) return { type: 'paved', sub: tags.landuse };
  if (tags.amenity === 'parking' && tags.parking !== 'underground' && tags.parking !== 'multi-storey') return { type: 'paved', sub: 'parking' };
  return null;
}

/**
 * Rural-items uit OSM (mergeTiles-uitvoer). Lijnen als `points`, vlakken als `polygon`.
 * @param {(node) => [number, number]} toXZ
 * @param {(pts: number[][]) => boolean} keep
 */
export function extractRural(data, toXZ, keep = () => true) {
  const out = [];
  for (const w of data.ways) {
    const closed = w.nodeIds.length >= 4 && w.nodeIds[0] === w.nodeIds[w.nodeIds.length - 1];
    const k = ruralKindOf(w.tags, closed);
    if (!k) continue;
    const pts = [];
    for (const id of w.nodeIds) { const n = data.nodes.get(id); if (!n) { pts.length = 0; break; } pts.push(toXZ(n)); }
    if (pts.length < 2 || !keep(pts)) continue;
    const it = { type: k.type };
    if (k.sub) it.sub = k.sub;
    if (k.width) it.width = k.width;
    if (k.type === 'scrub' || k.type === 'paved') it.polygon = pts; else it.points = pts;
    out.push(it);
  }
  return out;
}

/** Punten om de `spacing` m langs een polylijn (vanaf `start` m), met richting; zijdelings `offset` m (links +). */
export function pointsAlong(points, spacing, { offset = 0, start = spacing / 2 } = {}) {
  const out = [];
  let carry = start;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const ux = dx / len, uz = dz / len;
    let s = carry;
    for (; s <= len; s += spacing) out.push({ x: ax + ux * s - uz * offset, z: az + uz * s + ux * offset, dx: ux, dz: uz });
    carry = s - len;
  }
  return out;
}

/** Simpel rooster-index op segmenten (voor afstandsvragen tegen wegen/gebouwranden). */
export function segmentIndex(lines, cell = 25) {
  const cells = new Map();
  const key = (cx, cz) => cx * 100003 + cz;
  for (const { points, pad = 0, ref } of lines) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const seg = { a, b, pad, ref };
      for (let cx = Math.floor((Math.min(a[0], b[0]) - pad) / cell); cx <= Math.floor((Math.max(a[0], b[0]) + pad) / cell); cx++) {
        for (let cz = Math.floor((Math.min(a[1], b[1]) - pad) / cell); cz <= Math.floor((Math.max(a[1], b[1]) + pad) / cell); cz++) {
          const k = key(cx, cz);
          (cells.get(k) ?? cells.set(k, []).get(k)).push(seg);
        }
      }
    }
  }
  /** Kleinste (afstand − pad) tot een segment binnen `r` m (anders Infinity); `skip(ref)` slaat segmenten over. */
  return function near(x, z, r, skip = null) {
    let best = Infinity;
    for (let cx = Math.floor((x - r) / cell); cx <= Math.floor((x + r) / cell); cx++) {
      for (let cz = Math.floor((z - r) / cell); cz <= Math.floor((z + r) / cell); cz++) {
        for (const s of cells.get(key(cx, cz)) ?? []) {
          if (skip && skip(s.ref)) continue;
          const d = distToSegment([x, z], s.a, s.b) - s.pad;
          if (d < best) best = d;
        }
      }
    }
    return best;
  };
}

const MAIN_ROADS = new Set(['primary', 'secondary', 'tertiary', 'unclassified', 'trunk']);

/**
 * Bomenrijen langs hoofdwegen buiten de bebouwing (heuristiek; OSM heeft in de corridor nauwelijks bomen).
 * Om de `spacing` m aan beide kanten op `setback` m buiten de wegrand; niet bij kruisingen (andere weg < `clear` m),
 * niet tegen gebouwen, niet in water/verhard terrein; in blokken van ~60 m valt deterministisch een deel weg (gaten).
 * @param {object} o  { roads, buildings, water, paved (polygonen), existing (bomen), accept(x,z) }
 * @returns {{kind:'tree', x, z, genus}[]}
 */
export function roadsideTrees({ roads = [], buildings = [], water = [], paved = [], existing = [], accept = () => true }, { spacing = 11, setback = 3.2, clear = 10, gapShare = 0.3 } = {}) {
  const main = roads.filter((r) => r.group === 'road' && MAIN_ROADS.has(r.kind) && r.points?.length > 1);
  const roadIdx = segmentIndex(roads.filter((r) => r.points?.length > 1).map((r) => ({ points: r.points, pad: (r.width ?? 6) / 2, ref: r })));
  const bldIdx = segmentIndex(buildings.filter((b) => b.footprint?.length > 3).map((b) => ({ points: b.footprint, ref: b })));
  const waterIdx = segmentIndex(water.map((w) => ({ points: w.polygon ?? w.line, pad: (w.width ?? 0) / 2, ref: w })).filter((w) => w.points?.length > 1));
  const inside = (list) => {
    const boxes = list.map((p) => ({ p, b: bboxOf(p) }));
    return (x, z) => boxes.some(({ p, b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon([x, z], p));
  };
  const inWater = inside(water.filter((w) => w.polygon).map((w) => w.polygon));
  const inPaved = inside(paved);
  const inBuilding = inside(buildings.filter((b) => b.footprint?.length > 3).map((b) => b.footprint));
  const taken = new Map();
  const ck = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
  const occupied = (x, z, r) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const t of taken.get(ck(x + i * 4, z + j * 4)) ?? []) if (Math.hypot(t.x - x, t.z - z) < r) return true;
    }
    return false;
  };
  const mark = (t) => { const k = ck(t.x, t.z); (taken.get(k) ?? taken.set(k, []).get(k)).push(t); };
  existing.forEach(mark);
  const GENERA = ['Fraxinus', 'Quercus', 'Tilia', 'Ulmus', 'Acer'];
  const out = [];
  for (const r of main) {
    const hw = (r.width ?? 8) / 2;
    const rowGenus = GENERA[Math.floor(hash2(Math.round(r.points[0][0]), Math.round(r.points[0][1]), 5) * GENERA.length)];
    for (const side of [1, -1]) {
      for (const p of pointsAlong(r.points, spacing, { offset: side * (hw + setback) })) {
        const x = Math.round(p.x * 10) / 10, z = Math.round(p.z * 10) / 10;
        if (hash2(Math.floor(x / 60), Math.floor(z / 60), side + 11) < gapShare) continue; // gaten in de rij
        if (!accept(x, z)) continue;
        if (roadIdx(x, z, clear + 8, (ref) => ref === r) < clear - 6 || roadIdx(x, z, 8) < 1.5) continue; // kruising/andere weg
        if (bldIdx(x, z, 6) < 5 || inBuilding(x, z)) continue;
        if (waterIdx(x, z, 3) < 1.2 || inWater(x, z) || inPaved(x, z)) continue;
        if (occupied(x, z, spacing * 0.6)) continue;
        const t = { kind: 'tree', x, z, genus: rowGenus, gen: 'rij' };
        mark(t); out.push(t);
      }
    }
  }
  return out;
}

/** Bomen langs OSM-bomenrijen (natural=tree_row) om de `spacing` m. */
export function treeRowTrees(rows, spacing = 8) {
  const out = [];
  for (const row of rows) {
    for (const p of pointsAlong(row.points, spacing, { start: 1 })) out.push({ kind: 'tree', x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10, gen: 'osm-rij' });
  }
  return out;
}

/**
 * Schrikdraad om weilanden (heuristiek): randen van groenvlakken van soort meadow/farmland (of gras groter dan
 * `minArea` m² buiten de bebouwing), behalve waar de rand over een weg/pad loopt of bij een gebouw. Gesplitst in
 * aaneengesloten stukken.
 * @returns {{type:'fence', sub:'wire', points}[]}
 */
export function pastureFences(green, { roads = [], buildings = [], accept = () => true, minArea = 4000, step = 4 } = {}) {
  const roadIdx = segmentIndex(roads.filter((r) => r.points?.length > 1).map((r) => ({ points: r.points, pad: (r.width ?? 4) / 2 })));
  const bldIdx = segmentIndex(buildings.filter((b) => b.footprint?.length > 3).map((b) => ({ points: b.footprint })));
  const out = [];
  for (const g of green) {
    const area = Math.abs(signedArea2(g.polygon)) / 2;
    const pasture = g.kind === 'meadow' || g.kind === 'farmland' || ((g.kind ?? 'lawn') === 'lawn' && area >= minArea);
    if (!pasture || area < 600) continue;
    let run = [];
    const flush = () => { if (run.length >= 2) out.push({ type: 'fence', sub: 'wire', points: run }); run = []; };
    const ring = g.polygon;
    for (let i = 1; i < ring.length; i++) {
      const [ax, az] = ring[i - 1], [bx, bz] = ring[i];
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / step));
      for (let k = (i === 1 ? 0 : 1); k <= n; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
        const ok = accept(x, z) && roadIdx(x, z, 6) > 1.2 && bldIdx(x, z, 6) > 3;
        if (ok) run.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); else flush();
      }
    }
    flush();
  }
  return out;
}

/**
 * Hek-onderdelen als kaders voor één instanced kubus: palen om de `postGap` m en draden/planken ertussen.
 * fence: houten paal 1,2 m + twee planken; wire: dunne paal 1,0 m + twee witte linten (schrikdraad);
 * hedge: blokjes haag van 1,3 m hoog, 0,9 m breed.
 * @returns {{x,y,z,sx,sy,sz,rot,color}[]}  midden, afmetingen (lokale x = dwars, z = langs), rotatie om y, kleurnaam
 */
export function barrierParts(items) {
  const parts = [];
  for (const it of items) {
    const kind = it.type === 'hedge' ? 'hedge' : it.sub === 'wire' ? 'wire' : 'fence';
    const pts = it.points;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const rot = Math.atan2(dx, dz);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (kind === 'hedge') {
        const h = 1.2 + 0.3 * hash2(Math.round(mx), Math.round(mz), 3);
        parts.push({ x: mx, y: h / 2, z: mz, sx: 0.9, sy: h, sz: len + 0.5, rot, color: 'hedge' });
        continue;
      }
      const gap = kind === 'wire' ? 4 : 2.5, n = Math.max(1, Math.round(len / gap));
      for (let k = (i === 1 ? 0 : 1); k <= n; k++) {
        const x = ax + dx * k / n, z = az + dz * k / n;
        const h = kind === 'wire' ? 1.0 : 1.2;
        parts.push({ x, y: h / 2, z, sx: kind === 'wire' ? 0.07 : 0.1, sy: h, sz: kind === 'wire' ? 0.07 : 0.1, rot, color: kind === 'wire' ? 'post' : 'wood' });
      }
      for (const y of kind === 'wire' ? [0.55, 0.9] : [0.45, 0.95]) {
        parts.push({ x: mx, y, z: mz, sx: kind === 'wire' ? 0.012 : 0.03, sy: kind === 'wire' ? 0.02 : 0.12, sz: len, rot, color: kind === 'wire' ? 'tape' : 'wood' });
      }
    }
  }
  return parts;
}

/**
 * Struiken in struweelvlakken (jitter-rooster van `cell` m, ~`fill` bezet) en losse struiken langs sloten.
 * @returns {{x, z, s}[]}  s = straal (m)
 */
export function shrubScatter(polygons, { cell = 3.2, fill = 0.55, max = 6000 } = {}) {
  const out = [];
  for (const poly of polygons) {
    const b = bboxOf(poly);
    for (let gx = Math.floor(b.minX / cell); gx <= Math.ceil(b.maxX / cell); gx++) {
      for (let gz = Math.floor(b.minZ / cell); gz <= Math.ceil(b.maxZ / cell); gz++) {
        if (hash2(gx, gz, 21) > fill) continue;
        const x = (gx + hash2(gx, gz, 22)) * cell, z = (gz + hash2(gx, gz, 23)) * cell;
        if (!pointInPolygon([x, z], poly)) continue;
        out.push({ x, z, s: 0.7 + 0.9 * hash2(gx, gz, 24) });
        if (out.length >= max) return out;
      }
    }
    // rand: struiken die half over de rechte vlakrand hangen, zodat het vlak geen scherpe blokrand heeft
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 1e-3) continue;
      const nx = -(bz - az) / len, nz = (bx - ax) / len;
      for (let d = 1.2 + 1.5 * hash2(i, Math.round(ax), 25); d < len; d += 2.4 + 1.8 * hash2(i, Math.round(d * 5), 26)) {
        const off = (hash2(Math.round(ax + d), Math.round(az), 27) - 0.5) * 1.8; // ±0,9 m rond de rand
        const x = ax + ((bx - ax) / len) * d + nx * off, z = az + ((bz - az) / len) * d + nz * off;
        out.push({ x, z, s: 0.6 + 0.8 * hash2(Math.round(x * 3), Math.round(z * 3), 28) });
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}

/**
 * Lint langs een polylijn als losse driehoeken (xyz, 6 vertices per segment), tussen zijdelingse offsets `from` en
 * `to` (m, links +). Segmenten lopen `overlap` m door zodat er in bochten geen kier valt.
 * @returns {number[]}
 */
export function ribbon(points, from, to, y, overlap = 0) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax0, az0] = points[i - 1], [bx0, bz0] = points[i];
    const dx = bx0 - ax0, dz = bz0 - az0, len = Math.hypot(dx, dz);
    if (len < 1e-3) continue;
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
    const ax = ax0 - ux * overlap, az = az0 - uz * overlap, bx = bx0 + ux * overlap, bz = bz0 + uz * overlap;
    const p = (x, z, o) => [x + nx * o, y, z + nz * o];
    const a1 = p(ax, az, from), a2 = p(ax, az, to), b1 = p(bx, bz, from), b2 = p(bx, bz, to);
    // tegen de klok in van boven gezien (normaal omhoog)
    const tri = from < to ? [a1, b2, b1, a1, a2, b2] : [a1, b1, b2, a1, b2, a2];
    for (const v of tri) out.push(...v);
  }
  return out;
}
