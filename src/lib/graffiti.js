import { distToSegment, pointInPolygon, signedArea2, anyPolygonContains } from './polygon.js';
import { wallPlanes, layoutPlane, createFootprintIndex, insideOther } from './facadeLayout.js';
import { decodeFc, styleFromYear } from './facadeClass.js';

/** Hoogtebereik (m) waarin graffiti op gevels/schutting hangt: onder de winkelborden (≥ 3,4 m). */
export const GRAFFITI_MIN_Y = 0.3;
export const GRAFFITI_MAX_Y = 2.6;
/** Afstand voor het vlak (m): geometrisch, geen polygonOffset. De gerenderde gevel steekt enkele cm voorbij de footprint-lijn (0,06 m was nog onzichtbaar), dus 0,12 m. */
export const GRAFFITI_LIFT = 0.12;
export const GRAFFITI_LIFT_WALL = 0.05; // bij echte muurvlakken (snapToWall)
export const LAYER_STEP = 0.012; // per overlappende laag
export const NARROW_KINDS = new Set(['footway', 'pedestrian', 'service', 'alley', 'path', 'steps']);
export const NARROW_MAX_WIDTH = 4;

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

/** Soorten graffiti: eigen cellen in de atlas, eigen schaal (m breed). */
export const KINDS = {
  tag: { count: 8, wMin: 0.6, wMax: 1.0 },
  throw: { count: 8, wMin: 1.6, wMax: 2.8 },
  piece: { count: 6, wMin: 3.4, wMax: 4.6 },
};
export const ASPECT = 1024 / 448; // alle cellen hebben dezelfde breedte/hoogte-verhouding

function tagSize(tag, kind = 'tag', wMax = Infinity) {
  const k = KINDS[kind];
  const w = Math.min(k.wMin + unit01(`w${tag}`) * (k.wMax - k.wMin), wMax);
  return { w, h: w / ASPECT };
}

/**
 * Tags op gevels langs smalle straatjes, uit de echte muurvlakken (buildings.bin): een tag staat op een penant tussen
 * twee raamassen (bay-grens volgens facadeLayout), nooit op de ramen. Sporadisch: één op `every` muurvlakken
 * (deterministisch op pand-id + vlak), nooit op monumenten, landmarks, winkel-/horecapanden of muren tegen een buurpand.
 * Zonder `positions` (tests): de footprint-zijden dienen als muurvlak en de tag staat in het midden.
 * @returns {{kind,variant,x,z,nx,nz,tx,tz,w,h,y0,fade,layer,buildingId}[]} (x,z) = midden op de gevel; (nx,nz) = naar buiten
 */
export function graffitiSpots(city, { every = 8, max = 260, streetDist = 4.5, minLen = 2.2, positions = null, scale = 0.04 } = {}) {
  const roadIdx = createSegmentIndex(city.roads ?? []);
  const fpIdx = positions ? createFootprintIndex(city.buildings ?? []) : null;
  const out = [];
  // controleert of een wand (midden, normaal, richting) langs een smal straatje ligt
  const alongLane = (mid, nx, nz, tx, tz) => {
    const hit = roadIdx.nearest(mid, streetDist);
    if (!hit || !isNarrowRoad(hit.seg.road)) return false;
    const rdx = hit.seg.b[0] - hit.seg.a[0], rdz = hit.seg.b[1] - hit.seg.a[1];
    const rl = Math.hypot(rdx, rdz) || 1;
    if (Math.abs((rdx * tx + rdz * tz) / rl) < 0.7) return false; // wand loopt niet langs de straat
    const toRoad = [(hit.seg.a[0] + hit.seg.b[0]) / 2 - mid[0], (hit.seg.a[1] + hit.seg.b[1]) / 2 - mid[1]];
    return toRoad[0] * nx + toRoad[1] * nz > 0; // straat aan de buitenkant
  };
  const push = (spot, b) => { out.push({ ...spot, buildingId: b.id }); return out.length >= max; };
  for (const b of city.buildings ?? []) {
    if (b.monument || b.landmark || b.use === 'winkel' || b.use === 'horeca') continue; // geen puien
    const fp = b.footprint;
    if (!fp || fp.length < 4) continue;
    let walls; // {mid,nx,nz,tx,tz,len,u0,bayW,nBays,id}[]
    if (positions && b.wallStart != null && b.wallCount) {
      const t = new Float32Array(b.wallCount);
      for (let k = 0; k < t.length; k++) t[k] = positions[b.wallStart + k] * scale;
      const style = decodeFc(b.fc)?.facade_style ?? styleFromYear(b.bouwjaar, b.id);
      walls = wallPlanes(t).planes.map((p, i) => {
        const lay = layoutPlane(p, { style, gType: 0, id: b.id });
        return { id: i, mid: p.mid, nx: p.nx, nz: p.nz, tx: p.dx, tz: p.dz, len: p.len, nBays: lay.nBays, bayW: lay.bayW, eave: p.eave, c: [p.nx * p.d + p.dx * (p.u0 + p.len / 2), p.nz * p.d + p.dz * (p.u0 + p.len / 2)], u0: p.u0, d: p.d };
      });
    } else {
      const ccw = signedArea2(fp) > 0;
      walls = [];
      for (let i = 0; i + 1 < fp.length; i++) {
        const a = fp[i], e = fp[i + 1];
        const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
        const tx = (e[0] - a[0]) / (len || 1), tz = (e[1] - a[1]) / (len || 1);
        const mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
        walls.push({ id: i, mid, c: mid, nx: ccw ? tz : -tz, nz: ccw ? -tx : tx, tx, tz, len, nBays: 0, bayW: len, eave: 9 });
      }
    }
    for (const wl of walls) {
      if (wl.len < minLen || wl.eave < 2.8) continue;
      const tag = `${b.id}:${wl.id}`;
      if (hash32(`g${tag}`) % every !== 0) continue; // goedkoop filter eerst; eligibility is onafhankelijk van de hash
      if (!positions && pointInPolygon([wl.mid[0] + wl.nx * 0.3, wl.mid[1] + wl.nz * 0.3], fp)) continue; // concave binnenhoek
      if (!alongLane(wl.mid, wl.nx, wl.nz, wl.tx, wl.tz)) continue;
      if (fpIdx && insideOther(fpIdx, b, [wl.mid[0] + wl.nx * 0.6, wl.mid[1] + wl.nz * 0.6])) continue; // muur tegen buurpand
      const n = 1 + (unit01(`n${tag}`) < 0.3 ? 1 : 0); // soms een tweede, overlappende tag
      for (let q = 0; q < n; q++) {
        const qt = `${tag}:${q}`;
        const { w: w0 } = tagSize(qt);
        // positie langs de wand: op een pijler tussen twee raamassen; zonder indeling het midden
        let u;
        const w = wl.nBays ? Math.min(w0, 0.3 * wl.bayW) : w0;
        if (wl.nBays) {
          const k = Math.floor(unit01(`k${tag}`) * (wl.nBays + 1)); // bay-grenzen 0..nBays
          u = wl.u0 + Math.min(Math.max(k * wl.bayW, w / 2 + 0.1), wl.len - w / 2 - 0.1);
          u += (q ? 0.18 : 0) * (unit01(`j${qt}`) * 2 - 1);
        } else u = null;
        const cx = u === null ? wl.c[0] : wl.nx * wl.d + wl.tx * u, cz = u === null ? wl.c[1] : wl.nz * wl.d + wl.tz * u;
        const h = w / ASPECT;
        const y0 = 0.9 + unit01(`y${qt}`) * Math.max(0, 1.9 - h - 0.9);
        const lift = GRAFFITI_LIFT_WALL + q * LAYER_STEP;
        const spot = {
          kind: 'tag', variant: hash32(`v${qt}`) % KINDS.tag.count, x: cx + wl.nx * lift, z: cz + wl.nz * lift,
          nx: wl.nx, nz: wl.nz, tx: wl.tx, tz: wl.tz, w, h, y0, fade: unit01(`f${qt}`) < 0.3 ? 0.7 : 1, layer: q,
        };
        if (positions) snapToWall(spot, b, positions, scale, lift, lift);
        if (push(spot, b)) return out;
      }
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
export function snapToWall(spot, b, positions, scale = 0.04, lift = 0.05, base = GRAFFITI_LIFT) {
  if (b.wallStart == null || !b.wallCount) return spot;
  // spot.x/z liggen al `base` m voor de referentielijn (footprint of muurvlak)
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
    nx, nz, tx, tz, w, h, y0, kind: 'throw', variant: hash32(`v${tag}`) % KINDS.throw.count, fade: 0.9, layer: 0,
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
  const inBuilding = anyPolygonContains(buildings.map((bl) => bl.footprint));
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
      if (inBuilding(mid[0], mid[1])) continue;
      const hit = index.nearest(mid, 6);
      if (hit && hit.d < hit.seg.road.width / 2 - 0.2) continue;
      out.push({ ax: a[0] + tx * s0, az: a[1] + tz * s0, bx: a[0] + tx * s1, bz: a[1] + tz * s1, nx, nz, tx, tz, len: step, edge: i, k, s0, s1, edgeLen: L, ex: a[0], ez: a[1] });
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

/**
 * Graffiti op de schutting: per rechte schuttingzijde een doorlopende reeks van grote pieces (3,4–4,6 m, over meerdere
 * panelen), throw-ups (1,6–2,8 m) en tags (0,5–1 m), met open plekken ertussen; soms een tag over een piece heen
 * (hogere laag). Een stuk wordt alleen geplaatst waar alle panelen eronder bestaan.
 */
export function fenceGraffiti(panels, { siteId = FORUM_SITE.id } = {}) {
  const byEdge = new Map();
  for (const p of panels) { if (!byEdge.has(p.edge)) byEdge.set(p.edge, []); byEdge.get(p.edge).push(p); }
  const out = [];
  const T = FENCE_THICK / 2;
  for (const [e, list] of byEdge) {
    const p0 = list[0], L = p0.edgeLen;
    const has = (s) => list.some((p) => s >= p.s0 - 1e-6 && s <= p.s1 + 1e-6);
    const covered = (a, b) => { for (let s = a; s <= b + 1e-6; s += 0.4) if (!has(s)) return false; return has(b); };
    const place = (kind, w, sMid, y0, variant, layer, fade, tag) => {
      const h = w / ASPECT;
      const x = p0.ex + p0.tx * sMid + p0.nx * (T + GRAFFITI_LIFT_WALL + 0.02 + layer * LAYER_STEP);
      const z = p0.ez + p0.tz * sMid + p0.nz * (T + GRAFFITI_LIFT_WALL + 0.02 + layer * LAYER_STEP);
      out.push({ kind, variant, x, z, nx: p0.nx, nz: p0.nz, tx: p0.tx, tz: p0.tz, w, h, y0: Math.min(y0, FENCE_HEIGHT - h - 0.04), fade, layer, tag });
    };
    let s = 0.2 + unit01(`${siteId}:${e}:start`) * 1.2, i = 0;
    while (s < L - 0.6) {
      const tag = `${siteId}:${e}:${i++}`;
      const r = unit01(`k${tag}`);
      const kind = r < 0.2 ? 'gap' : r < 0.45 ? 'tag' : r < 0.7 ? 'throw' : 'piece';
      if (kind === 'gap') { s += 0.8 + unit01(`g${tag}`) * 2.2; continue; }
      const k = KINDS[kind];
      const w = Math.min(k.wMin + unit01(`w${tag}`) * (k.wMax - k.wMin), L - s - 0.2);
      if (w < k.wMin * 0.8) break;
      const variant = hash32(`v${tag}`) % k.count;
      const fade = unit01(`f${tag}`) < 0.3 ? 0.5 : 1;
      const y0 = kind === 'piece' ? 0.12 + unit01(`y${tag}`) * 0.1 : kind === 'throw' ? 0.2 + unit01(`y${tag}`) * 0.3 : 0.5 + unit01(`y${tag}`) * 1.0;
      if (covered(s, s + w)) {
        place(kind, w, s + w / 2, y0, variant, 0, fade, tag);
        if (kind !== 'tag' && unit01(`o${tag}`) < 0.5) { // tag over het stuk heen
          const tw = KINDS.tag.wMin + unit01(`ow${tag}`) * 0.4;
          place('tag', tw, s + w * (0.2 + unit01(`op${tag}`) * 0.6), 0.9 + unit01(`oy${tag}`) * 0.5, hash32(`ov${tag}`) % KINDS.tag.count, 1, 0.95, `${tag}:o`);
        }
      }
      s += w + 0.1 + unit01(`a${tag}`) * 0.9;
    }
  }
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
