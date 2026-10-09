import { distToSegment, pointInPolygon, signedArea2 } from './polygon.js';

/** Hoogtebereik (m) waarin graffiti op gevels/schutting hangt: onder de winkelborden (≥ 3,4 m). */
export const GRAFFITI_MIN_Y = 0.3;
export const GRAFFITI_MAX_Y = 2.6;
/** Afstand voor het vlak (m): geometrisch, geen polygonOffset. De gerenderde gevel steekt enkele cm voorbij de footprint-lijn (0,06 m was nog onzichtbaar), dus 0,12 m. */
export const GRAFFITI_LIFT = 0.12;
export const NARROW_KINDS = new Set(['footway', 'pedestrian', 'service', 'alley', 'path', 'steps']);
export const NARROW_MAX_WIDTH = 4;
export const ATLAS_CELLS = 16; // 4 × 4, celverhouding 2:1

/** Deterministische 32-bit hash (FNV-1a) van een string of getal. */
export function hash32(v) {
  const s = String(v);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return h >>> 0;
}
/** Deterministisch getal in [0,1). */
export const unit01 = (v) => hash32(v) / 4294967296;

export function isNarrowRoad(r) {
  return r.group !== 'cycleway' && r.width <= NARROW_MAX_WIDTH && (NARROW_KINDS.has(r.kind) || r.group === 'pedestrian');
}

/** Gridindex van alle wegsegmenten; nearest() geeft het dichtstbijzijnde segment binnen maxD. */
export function createSegmentIndex(roads, cell = 16) {
  const cells = new Map();
  const key = (cx, cz) => `${cx},${cz}`;
  for (const r of roads) {
    for (let i = 0; i + 1 < r.points.length; i++) {
      const seg = { road: r, a: r.points[i], b: r.points[i + 1] };
      const x0 = Math.floor(Math.min(seg.a[0], seg.b[0]) / cell), x1 = Math.floor(Math.max(seg.a[0], seg.b[0]) / cell);
      const z0 = Math.floor(Math.min(seg.a[1], seg.b[1]) / cell), z1 = Math.floor(Math.max(seg.a[1], seg.b[1]) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = key(cx, cz);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(seg);
      }
    }
  }
  return {
    nearest(p, maxD) {
      const reach = Math.ceil(maxD / cell);
      const cx0 = Math.floor(p[0] / cell), cz0 = Math.floor(p[1] / cell);
      let best = null, bestD = maxD;
      for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
        for (const s of cells.get(key(cx, cz)) ?? []) {
          const d = distToSegment(p, s.a, s.b);
          if (d < bestD) { bestD = d; best = s; }
        }
      }
      return best && { seg: best, d: bestD };
    },
  };
}

/**
 * Graffitispots op gevels langs smalle straatjes. Sporadisch: één op `every` (standaard 10) geschikte gevelstukken
 * (deterministisch op gebouw-id + zijde), nooit op monumenten of landmarks.
 * @returns {{x,z,nx,nz,tx,tz,w,h,y0,variant,buildingId}[]} (x,z) = midden op de gevel; (nx,nz) = naar buiten
 */
export function graffitiSpots(city, { every = 10, max = 260, streetDist = 4.5, minEdge = 3.5, positions = null, scale = 0.04 } = {}) {
  const index = createSegmentIndex(city.roads ?? []);
  const out = [];
  for (const b of city.buildings ?? []) {
    if (b.monument || b.landmark || b.use === 'winkel' || b.use === 'horeca') continue; // geen puien
    const fp = b.footprint;
    if (!fp || fp.length < 4) continue;
    const ccw = signedArea2(fp) > 0;
    for (let i = 0; i + 1 < fp.length; i++) {
      const a = fp[i], e = fp[i + 1];
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
      if (len < minEdge) continue;
      const tag = `${b.id}:${i}`;
      if (hash32(`g${tag}`) % every !== 0) continue; // goedkoop filter eerst; eligibility is onafhankelijk van de hash
      const tx = (e[0] - a[0]) / len, tz = (e[1] - a[1]) / len;
      const nx = ccw ? tz : -tz, nz = ccw ? -tx : tx; // naar buiten
      const mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
      if (pointInPolygon([mid[0] + nx * 0.3, mid[1] + nz * 0.3], fp)) continue; // concave binnenhoek
      const hit = index.nearest(mid, streetDist);
      if (!hit || !isNarrowRoad(hit.seg.road)) continue;
      const rdx = hit.seg.b[0] - hit.seg.a[0], rdz = hit.seg.b[1] - hit.seg.a[1];
      const rl = Math.hypot(rdx, rdz) || 1;
      if (Math.abs((rdx * tx + rdz * tz) / rl) < 0.7) continue; // gevel loopt niet langs de straat
      const toRoad = [(hit.seg.a[0] + hit.seg.b[0]) / 2 - mid[0], (hit.seg.a[1] + hit.seg.b[1]) / 2 - mid[1]];
      if (toRoad[0] * nx + toRoad[1] * nz <= 0) continue; // straat ligt aan de andere kant
      const spot = placeOnWall(mid, tx, tz, nx, nz, len, tag, 1.4, 2.6);
      if (positions) snapToWall(spot, b, positions, scale);
      out.push({ ...spot, buildingId: b.id });
      if (out.length >= max) return out;
    }
  }
  return out;
}

/**
 * Verschuif het vlak naar het werkelijke gevelvlak uit buildings.bin: de gerenderde muur wijkt enkele cm van de
 * footprint-lijn af (en soms naar buiten). Zoekt de verticale wanddriehoeken van het pand die evenwijdig aan de zijde
 * liggen en het vlak (tangentieel en op halve hoogte) bedekken; het vlak komt `lift` m voor de buitenste daarvan.
 * Zonder gevonden muur blijft de standaard GRAFFITI_LIFT staan.
 */
export function snapToWall(spot, b, positions, scale = 0.04, lift = 0.05) {
  if (b.wallStart == null || !b.wallCount) return spot;
  const base = GRAFFITI_LIFT; // spot.x/z liggen al `base` voor de footprint-lijn
  const px = spot.x - spot.nx * base, pz = spot.z - spot.nz * base; // punt op de footprint-lijn
  const ym = spot.y0 + spot.h / 2, half = spot.w / 2;
  let best = null;
  for (let i = b.wallStart; i + 8 < b.wallStart + b.wallCount; i += 9) {
    const v = [0, 1, 2].map((k) => [positions[i + k * 3] * scale, positions[i + k * 3 + 1] * scale, positions[i + k * 3 + 2] * scale]);
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    const nl = Math.hypot(cx, cy, cz);
    if (nl < 1e-6 || Math.abs(cy / nl) > 0.1) continue; // niet verticaal
    const dot = (cx * spot.nx + cz * spot.nz) / nl;
    if (dot < 0.95) continue; // niet evenwijdig of naar binnen gericht
    const ys = v.map((q) => q[1]);
    if (Math.min(...ys) > ym || Math.max(...ys) < ym) continue;
    const al = v.map((q) => (q[0] - px) * spot.tx + (q[2] - pz) * spot.tz);
    if (Math.max(...al) < -half || Math.min(...al) > half) continue;
    const off = (v[0][0] - px) * spot.nx + (v[0][2] - pz) * spot.nz;
    if (off < -0.3 || off > 0.6) continue;
    if (best === null || off > best) best = off;
  }
  if (best !== null) {
    const d = Math.max(0, best) + lift - base; // verschuiving t.o.v. de huidige plek
    spot.x += spot.nx * d; spot.z += spot.nz * d;
  }
  return spot;
}

/** Plaats een 2:1-vlak op een wand: breedte/hoogte/zijdelingse verschuiving deterministisch, binnen 0,3–2,6 m. */
export function placeOnWall(mid, tx, tz, nx, nz, len, tag, wMin, wMax, margin = 0.8) {
  const w = Math.min(wMin + unit01(`w${tag}`) * (wMax - wMin), len - margin);
  const h = w / 2;
  const room = Math.max(0, len / 2 - w / 2 - Math.min(0.3, margin / 2));
  const off = (unit01(`o${tag}`) * 2 - 1) * room;
  const y0 = GRAFFITI_MIN_Y + unit01(`y${tag}`) * Math.max(0, GRAFFITI_MAX_Y - h - GRAFFITI_MIN_Y);
  return {
    x: mid[0] + tx * off + nx * GRAFFITI_LIFT, z: mid[1] + tz * off + nz * GRAFFITI_LIFT,
    nx, nz, tx, tz, w, h, y0, variant: hash32(`v${tag}`) % ATLAS_CELLS,
  };
}

/* ---------- braakliggend terrein naast het Forum ---------- */

/**
 * Perceel tussen het Forum (zuid), de Sint Jansstraat (noord) en de Schoolstraat (oost).
 * Bron: OpenStreetMap way 1268354458 (landuse=construction, version 1, 2024-04-02), geprojecteerd met coords.project().
 * Nodes 11780291200, …199, …198, …197, …196: lat/lon 53.2195035/6.5705875, 53.2192737/6.5707202,
 * 53.2190582/6.5696932, 53.2193796/6.5695605, 53.2194434/6.5699825 (cache .cache/osm/tile-3.osm).
 */
export const FORUM_SITE = {
  id: 'forum-braak',
  osmWay: 1268354458,
  polygon: [[272.1, -11.5], [281, 14], [212.6, 38], [203.8, 2.3], [231.9, -4.8], [272.1, -11.5]],
};
export const FENCE_HEIGHT = 2.2;
export const FENCE_THICK = 0.06;

/** Houd een gesloten ring tegen de klok in (x-z-formule) zodat de rechternormaal (tz,-tx) naar buiten wijst. */
export function ccwRing(ring) { return signedArea2(ring) > 0 ? ring : [...ring].reverse(); }

/**
 * Hekpanelen langs de rand van een perceel. Een paneel wordt weggelaten als het midden in een gebouw staat
 * of op de rijbaan van een weg (een openstaande doorgang).
 * @returns {{ax,az,bx,bz,nx,nz,tx,tz,len}[]} voorkant (nx,nz) wijst naar buiten
 */
export function fencePanels(polygon, { buildings = [], roads = [], panel = 2.4 } = {}) {
  const ring = ccwRing(polygon);
  const index = createSegmentIndex(roads);
  const out = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], e = ring[i + 1];
    const L = Math.hypot(e[0] - a[0], e[1] - a[1]);
    if (L < 0.5) continue;
    const tx = (e[0] - a[0]) / L, tz = (e[1] - a[1]) / L;
    const nx = tz, nz = -tx;
    const n = Math.max(1, Math.round(L / panel)), step = L / n;
    for (let k = 0; k < n; k++) {
      const s0 = k * step, s1 = (k + 1) * step, sm = (s0 + s1) / 2;
      const mid = [a[0] + tx * sm, a[1] + tz * sm];
      if (buildings.some((bl) => pointInPolygon(mid, bl.footprint))) continue;
      const hit = index.nearest(mid, 6);
      if (hit && hit.d < hit.seg.road.width / 2 - 0.2) continue;
      out.push({ ax: a[0] + tx * s0, az: a[1] + tz * s0, bx: a[0] + tx * s1, bz: a[1] + tz * s1, nx, nz, tx, tz, len: step });
    }
  }
  return out;
}

/** Botsingsringen (gesloten rechthoeken, 0,3 m dik) voor de hekpanelen; aangrenzende panelen op één lijn worden samengevoegd per rand. */
export function fenceCollision(panels, thick = 0.3) {
  const h = thick / 2;
  return panels.map((p) => {
    const ox = p.nx * h, oz = p.nz * h;
    return [[p.ax + ox, p.az + oz], [p.bx + ox, p.bz + oz], [p.bx - ox, p.bz - oz], [p.ax - ox, p.az - oz], [p.ax + ox, p.az + oz]];
  });
}

/** Graffiti op de schutting: ~1 op 2 panelen, grotere stukken (tot paneelbreedte), op de buitenkant. */
export function fenceGraffiti(panels, { siteId = FORUM_SITE.id, every = 2 } = {}) {
  const out = [];
  panels.forEach((p, i) => {
    const tag = `${siteId}:${i}`;
    if (hash32(`f${tag}`) % every !== 0) return;
    const mid = [(p.ax + p.bx) / 2, (p.az + p.bz) / 2];
    const spot = placeOnWall(mid, p.tx, p.tz, p.nx, p.nz, p.len, tag, 1.9, Math.min(2.3, p.len - 0.05), 0.1);
    // vlak voor de buitenkant van het hek (plankdikte/2 + lift)
    spot.x += p.nx * FENCE_THICK / 2; spot.z += p.nz * FENCE_THICK / 2;
    spot.y0 = Math.min(spot.y0, FENCE_HEIGHT - spot.h - 0.05);
    out.push(spot);
  });
  return out;
}

/** Deterministische onkruidpollen binnen het perceel (≥ `inset` m van de rand). */
export function weedPoints(polygon, { count = 70, inset = 1.2 } = {}) {
  const xs = polygon.map((p) => p[0]), zs = polygon.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const pts = [];
  for (let i = 0; pts.length < count && i < count * 20; i++) {
    const p = [minX + unit01(`wx${i}`) * (maxX - minX), minZ + unit01(`wz${i}`) * (maxZ - minZ)];
    if (!pointInPolygon(p, polygon)) continue;
    let d = Infinity;
    for (let j = 0; j + 1 < polygon.length; j++) d = Math.min(d, distToSegment(p, polygon[j], polygon[j + 1]));
    if (d >= inset) pts.push({ x: p[0], z: p[1], s: 0.6 + unit01(`ws${i}`) * 0.9, seed: i });
  }
  return pts;
}
