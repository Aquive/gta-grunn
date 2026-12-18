/**
 * Festivalterrein "Zomer in 't Plantsoen" rond de grote vijver van het Noorderplantsoen (puur, geen three).
 * Losjes naar het echte zomerfestival Noorderzon (eind augustus, ~10 dagen, rond de vijver), maar met eigen,
 * fictieve namen en ontwerpen: geen echt logo, geen echte huisstijl, geen echte foodtrucks.
 * Altijd aanwezig (wens gebruiker); `?festival=0` = uit (A/B). Tekenen: src/festival.js. Docs:
 * docs/panden/noorderplantsoen-festival.md.
 *
 * Alles wordt geplaatst op de echte data (vijver, paden, bomen, BGT-perken, panden) met vrije-ruimte-tests, zodat
 * niets in het water, op een pad of in een boomstam staat:
 *  - kramen en foodtrucks op de grasring rond de vijver, met het luik naar het water (het binnenste pad);
 *  - spiegeltent, voorstellingstenten, podium, kassa/info op de gazons in de buurt (grootste eerst);
 *  - groepen lange tafels met banken;
 *  - lichtsnoeren, lampions en vlaggetjes tussen bomen;
 *  - een houten loopbrug over de smalste plek van de vijver.
 */
import { pointInPolygon, distToSegment, centroid, signedArea2 } from './polygon.js';
import { hash2 } from './plantsoen.js';

export const FESTIVAL_NAME = "Zomer in 't Plantsoen";

/** ?festival=0 = festival uit (A/B-vergelijking); standaard aan. */
export function festivalEnabled(search = '') {
  return new URLSearchParams(search).get('festival') !== '0';
}

/** Ongeveer het midden van de grote vijver (OSM way 94069924); kiest de vijver uit de parkwateren. */
export const VIJVER_HINT = [-738, -482];

/** Fictieve kramen/foodtrucks (namen en kleuren verzonnen). kind: truck | kraam | bar. */
export const STALLS = [
  { name: 'Poffertjes van Pien', kind: 'kraam', color: '#d9573b' },
  { name: 'Wokwagen Wim', kind: 'truck', color: '#2f7f8a' },
  { name: 'Taco Tjalk', kind: 'truck', color: '#e0a526' },
  { name: 'Plantsoenbar', kind: 'bar', color: '#2b4a7a' },
  { name: 'De Vette Vork', kind: 'kraam', color: '#6b8f3a' },
  { name: 'Curry Karavaan', kind: 'truck', color: '#b8432f' },
  { name: 'Wafel & Zo', kind: 'kraam', color: '#c98a3c' },
  { name: 'Grillhut Grunn', kind: 'kraam', color: '#5a3a2a' },
  { name: 'Bao Bakkie', kind: 'truck', color: '#e6d9b8' },
  { name: 'Limonadeloket', kind: 'kraam', color: '#e8c33a' },
  { name: 'Falafel Fietje', kind: 'truck', color: '#4f7a4a' },
  { name: 'Vijverbar', kind: 'bar', color: '#7a2f4a' },
  { name: 'Soep van Sjoerd', kind: 'kraam', color: '#8a5a9a' },
  { name: 'Pizza Piazza', kind: 'truck', color: '#c23a2e' },
  { name: 'IJs van de Hoek', kind: 'kraam', color: '#9ad0e0' },
  { name: 'Koffiekar', kind: 'kraam', color: '#3a2a20' },
  { name: 'Noedel Neef', kind: 'truck', color: '#d8742a' },
  { name: 'Kroket Kiosk', kind: 'kraam', color: '#a8783a' },
];

/** Maten (m): halve breedte (langs), halve diepte (dwars), en de vrije marge eromheen. */
export const STALL_SIZE = { truck: [3.0, 1.3], kraam: [1.6, 1.2], bar: [2.6, 1.5] };

/** Grote tenten en bouwsels op de gazons, grootste eerst (r = straal van de voetafdruk). */
export const BIG = [
  { kind: 'spiegeltent', r: 8, name: 'Spiegeltent' },
  { kind: 'tent', r: 6, name: 'Theatertent', color: '#c8463a' },
  { kind: 'podium', r: 5.5, name: 'Podium' },
  { kind: 'tent', r: 4.5, name: 'Circustent', color: '#2f5f9a' },
  { kind: 'kassa', r: 2, name: 'Kassa · Info' },
];

// --- ruimtelijke index ---

function segGrid(segs, cell = 12) {
  const grid = new Map(), key = (i, j) => (i + 32768) * 65536 + (j + 32768);
  for (const s of segs) {
    const [a, b, pad] = s;
    for (let i = Math.floor((Math.min(a[0], b[0]) - pad) / cell); i <= Math.floor((Math.max(a[0], b[0]) + pad) / cell); i++) {
      for (let j = Math.floor((Math.min(a[1], b[1]) - pad) / cell); j <= Math.floor((Math.max(a[1], b[1]) + pad) / cell); j++) {
        const k = key(i, j); (grid.get(k) ?? grid.set(k, []).get(k)).push(s);
      }
    }
  }
  /** Afstand tot de dichtstbijzijnde rand (segmentafstand − pad), gezocht binnen r m; Infinity als er niets is. */
  return (x, z, r = 12) => {
    let d = Infinity;
    for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) {
      for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
        for (const s of grid.get(key(i, j)) ?? []) { const v = distToSegment([x, z], s[0], s[1]) - s[2]; if (v < d) d = v; }
      }
    }
    return d;
  };
}

/**
 * Vrije-ruimte-test voor het park.
 * @param {{water?:number[][][], roads?:{points,width}[], trees?:{x,z}[], buildings?:number[][][], beds?:number[][][], park?:number[][]}} o
 */
export function createSite({ water = [], roads = [], trees = [], buildings = [], beds = [], park = null, points = [], height = null } = {}) {
  const roadSegs = [];
  for (const r of roads) {
    const p = r.points; if (!p || p.length < 2) continue;
    const pad = (r.width ?? 2.5) / 2;
    for (let i = 1; i < p.length; i++) roadSegs.push([p[i - 1], p[i], pad]);
  }
  const ringSegs = (polys) => polys.flatMap((w) => w.map((a, i) => [a, w[(i + 1) % w.length], 0]));
  const pathDist = segGrid(roadSegs);
  const waterDist = segGrid(ringSegs(water), 16);
  const bldDist = segGrid(ringSegs(buildings), 16);
  const bedDist = segGrid(ringSegs(beds), 12);
  const treeDist = segGrid(trees.map((t) => [[t.x, t.z], [t.x, t.z], 0]), 8);
  // vaste bomen (gemeente/OSM); gegenereerde parkbomen (src 'plantsoen', geschat) mogen wijken voor een tent
  const realTreeDist = segGrid(trees.filter((t) => t.src !== 'plantsoen').map((t) => [[t.x, t.z], [t.x, t.z], 0]), 8);
  const pointDist = segGrid(points.map((t) => [[t.x, t.z], [t.x, t.z], 0]), 8); // banken, bakken, lantaarns, …
  const slope = (x, z, r) => { // hoogteverschil (m) over de voetafdruk (glooiend maaiveld)
    if (!height) return 0;
    let lo = Infinity, hi = -Infinity;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [0.7 * r, 0.7 * r], [-0.7 * r, 0.7 * r], [0.7 * r, -0.7 * r], [-0.7 * r, -0.7 * r]]) {
      const h = height(x + dx, z + dz); lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    return hi - lo;
  };
  const extra = []; // geplaatste objecten: [x, z, r]
  const extraDist = (x, z) => { let d = Infinity; for (const [ex, ez, er] of extra) d = Math.min(d, Math.hypot(x - ex, z - ez) - er); return d; };
  const inAny = (polys, x, z) => polys.some((p) => pointInPolygon([x, z], p));
  return {
    pathDist, treeDist: (x, z, r = 12) => treeDist(x, z, r),
    inWater: (x, z) => inAny(water, x, z),
    waterDist: (x, z, r = 16) => (inAny(water, x, z) ? -waterDist(x, z, r) : waterDist(x, z, r)),
    inBuilding: (x, z) => inAny(buildings, x, z),
    inBed: (x, z) => inAny(beds, x, z),
    inPark: (x, z) => !park || pointInPolygon([x, z], park),
    /** Past een cirkel met straal r hier? gaps: minimale afstand tot pad/boom/water/pand/perk/eerder geplaatst. */
    free(x, z, r, { path = 0.5, tree = 1, water: wg = 1, building = 1.5, bed = 0.3, other = 1, point = 0.6, realOnly = false, maxSlope = 0.12 } = {}) {
      const reach = r + 12;
      if (pathDist(x, z, reach) < r + path || (realOnly ? realTreeDist : treeDist)(x, z, reach) < r + tree) return false;
      if (extraDist(x, z) < r + other || pointDist(x, z, reach) < r + point) return false;
      if (waterDist(x, z, reach) < r + wg || bldDist(x, z, reach) < r + building || bedDist(x, z, reach) < r + bed) return false;
      if (!this.inPark(x, z) || this.inWater(x, z) || this.inBuilding(x, z) || this.inBed(x, z)) return false;
      return slope(x, z, r) <= maxSlope * r + 0.15;
    },
    slope,
    occupy(x, z, r) { extra.push([x, z, r]); },
    extra,
  };
}

// --- vijver: lus, as, smalste plek ---

/** Kies de vijver: het parkwater met het zwaartepunt het dichtst bij `hint`. */
export function findVijver(waters, hint = VIJVER_HINT) {
  let best = null, bd = Infinity;
  for (const w of waters) {
    if (!w?.length) continue;
    const [cx, cz] = centroid(w), d = Math.hypot(cx - hint[0], cz - hint[1]);
    if (d < bd) { bd = d; best = w; }
  }
  return bd < 80 ? best : null;
}

/** Punten om de `step` m langs de omtrek van ring `poly` met de buitennormaal: [{x, z, nx, nz, s}]. */
export function perimeterSamples(poly, step = 1) {
  const ring = poly[0][0] === poly.at(-1)[0] && poly[0][1] === poly.at(-1)[1] ? poly.slice(0, -1) : poly;
  const closed = [...ring, ring[0]];
  const ccw = signedArea2(closed) > 0; // x-z, > 0 = tegen de klok in
  const out = [];
  let s = 0, carry = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    // buitennormaal: rechts van de looprichting bij tegen-de-klok-in (x oost, z zuid)
    const nx = ccw ? tz : -tz, nz = ccw ? -tx : tx;
    for (let t = carry; t < L; t += step) out.push({ x: a[0] + tx * t, z: a[1] + tz * t, nx, nz, s: s + t });
    carry = (carry - L) % step; if (carry < 0) carry += step;
    s += L;
  }
  return out;
}

/** Hoofdas van een polygoon (PCA): {cx, cz, ux, uz (lange as), vx, vz, min, max (projectie op u)}. */
export function principalAxis(poly) {
  const [cx, cz] = centroid(poly);
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of poly) { const dx = x - cx, dz = z - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(ang), uz = Math.sin(ang);
  let min = Infinity, max = -Infinity;
  for (const [x, z] of poly) { const t = (x - cx) * ux + (z - cz) * uz; min = Math.min(min, t); max = Math.max(max, t); }
  return { cx, cz, ux, uz, vx: -uz, vz: ux, min, max };
}

/** Snijpunten van de lijn p + t·d met de ring (t-waarden, gesorteerd). */
function lineHits(poly, px, pz, dx, dz) {
  const ts = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - px) * ez - (a[1] - pz) * ex) / den, u = ((a[0] - px) * dz - (a[1] - pz) * dx) / den;
    if (u >= 0 && u < 1) ts.push(t);
  }
  return ts.sort((m, n) => m - n);
}

/**
 * Houten loopbrug dwars over de smalste plek van de vijver (tussen 30 en 70 % van de lange as), met `land` m
 * aanloop op beide oevers. → {a:[x,z], b:[x,z], width, span}
 */
export function bridgeAcross(poly, { from = 0.3, to = 0.7, land = 1.6, width = 2.4 } = {}) {
  const ax = principalAxis(poly);
  let best = null;
  for (let f = from; f <= to + 1e-9; f += 0.01) {
    const t = ax.min + (ax.max - ax.min) * f, px = ax.cx + ax.ux * t, pz = ax.cz + ax.uz * t;
    const hits = lineHits(poly, px, pz, ax.vx, ax.vz);
    if (hits.length !== 2) continue; // alleen een enkele, rechte oversteek
    const span = hits[1] - hits[0];
    if (!best || span < best.span) best = { px, pz, t0: hits[0], t1: hits[1], span };
  }
  if (!best) return null;
  const { px, pz, t0, t1 } = best;
  return {
    a: [px + ax.vx * (t0 - land), pz + ax.vz * (t0 - land)], b: [px + ax.vx * (t1 + land), pz + ax.vz * (t1 + land)],
    width, span: best.span,
  };
}

// --- plaatsing ---

/**
 * Kramen en foodtrucks op de grasring rond de vijver. Per omtrekpunt (om de 1 m) zoekt hij de eerste afstand
 * (6–24 m van de rand) waar de kraam vrij staat; daarna gulzig met ≥ `spacing` m ertussen. Luik naar het water.
 * → [{x, z, rot, ...STALLS[i]}] (rot: lokale +z = luikkant, wereldhoek om y).
 */
export function placeStalls(site, vijver, { spacing = 7.5, max = STALLS.length, d0 = 6, d1 = 24 } = {}) {
  const out = [];
  const samples = perimeterSamples(vijver, 1);
  const start = Math.floor(hash2(vijver[0][0], vijver[0][1], 3) * samples.length);
  for (let k = 0; k < samples.length && out.length < max; k++) {
    const p = samples[(start + k) % samples.length];
    const spec = STALLS[out.length % STALLS.length];
    const [hw, hd] = STALL_SIZE[spec.kind], r = Math.hypot(hw, hd);
    for (let d = d0; d <= d1; d += 0.5) {
      const x = p.x + p.nx * d, z = p.z + p.nz * d;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < spacing)) continue;
      if (!site.free(x, z, r, { path: 0.3, tree: 0.6, water: 2, building: 2, bed: 0.3, other: 0.5 })) continue;
      out.push({ ...spec, x: round(x), z: round(z), rot: Math.atan2(-p.nx, -p.nz), r });
      site.occupy(x, z, r);
      break;
    }
  }
  return out;
}

const round = (v) => Math.round(v * 100) / 100;

/**
 * Overige kramen op de gazons rond (cx, cz), dichtst bij het midden eerst, met het luik naar het dichtstbijzijnde
 * pad (gradiënt van de padafstand). → zelfde vorm als placeStalls.
 */
export function placeLawnStalls(site, cx, cz, specs, { radius = 90, step = 2, spacing = 7 } = {}) {
  const cand = [];
  for (let x = cx - radius; x <= cx + radius; x += step) for (let z = cz - radius; z <= cz + radius; z += step) {
    const d = Math.hypot(x - cx, z - cz);
    if (d <= radius) cand.push([x, z, d]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const spec of specs) {
    const [hw, hd] = STALL_SIZE[spec.kind], r = Math.hypot(hw, hd);
    const hit = cand.find(([x, z]) => site.pathDist(x, z) < r + 2.5 && !out.some((o) => Math.hypot(o.x - x, o.z - z) < spacing)
      && site.free(x, z, r, { path: 0.4, tree: 0.6, water: 2, building: 2, bed: 0.3, other: 0.8 }));
    if (!hit) continue;
    const [x, z] = hit, e = 0.5;
    const gx = site.pathDist(x + e, z) - site.pathDist(x - e, z), gz = site.pathDist(x, z + e) - site.pathDist(x, z - e);
    out.push({ ...spec, x: round(x), z: round(z), rot: round(Math.atan2(-gx, -gz)), r });
    site.occupy(x, z, r);
  }
  return out;
}

/**
 * Grote bouwsels op de gazons rond (cx, cz): rasterzoektocht (2 m), dichtst bij het midden eerst; bomen houden
 * `canopy` m extra afstand (kronen boven het tentdak). → [{...BIG[i], x, z, rot}]
 */
export function placeBig(site, cx, cz, { radius = 150, items = BIG, canopy = 3, step = 2 } = {}) {
  const cand = [];
  for (let x = cx - radius; x <= cx + radius; x += step) for (let z = cz - radius; z <= cz + radius; z += step) {
    const d = Math.hypot(x - cx, z - cz);
    if (d <= radius) cand.push([x, z, d]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const it of items) {
    const tree = it.kind === 'kassa' ? 1 : canopy + (it.kind === 'podium' ? 0 : 1);
    const hit = cand.find(([x, z]) => site.free(x, z, it.r, { path: it.kind === 'kassa' ? 0.4 : 1, tree, water: 3, building: 3, bed: 0.5, other: 3, realOnly: it.kind !== 'kassa', maxSlope: 0.08 }));
    if (!hit) continue;
    const [x, z] = hit;
    // ingang/voorkant naar het midden (de vijver)
    const rot = Math.atan2(cx - x, cz - z);
    out.push({ ...it, x, z, rot: round(rot) });
    site.occupy(x, z, it.r);
  }
  return out;
}

/**
 * Groepen lange tafels (3 tafels van 6 m met banken, ~6,6 × 7 m) dichtbij de kramen. → [{x, z, rot, n}]
 */
export function placeTables(site, cx, cz, { radius = 95, max = 8, step = 2 } = {}) {
  const r = 3.6, cand = [];
  for (let x = cx - radius; x <= cx + radius; x += step) for (let z = cz - radius; z <= cz + radius; z += step) {
    const d = Math.hypot(x - cx, z - cz);
    if (d <= radius) cand.push([x, z, d]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const out = [];
  for (const [x, z] of cand) {
    if (out.length >= max) break;
    if (!site.free(x, z, r, { path: 0.4, tree: 0.8, water: 2, building: 2, bed: 0.3, other: 1.5 })) continue;
    out.push({ x, z, rot: round(Math.atan2(cx - x, cz - z)), n: 2 + (hash2(x, z, 8) < 0.5 ? 1 : 0) });
    site.occupy(x, z, r);
  }
  return out;
}

/**
 * Snoeren tussen bomen bij het festival: paren 7–18 m uit elkaar, elk boom hooguit 2 snoeren, niet over het
 * water heen (midden niet in het water), dichtst bij het midden eerst. kind wisselt: lampjes, lampions, vlaggetjes.
 * → [{a:[x,z], b:[x,z], kind, h}]
 */
export function stringLines(site, trees, cx, cz, { radius = 75, max = 34, min = 7, maxLen = 18 } = {}) {
  const near = trees.filter((t) => Math.hypot(t.x - cx, t.z - cz) < radius);
  const pairs = [];
  for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
    const a = near[i], b = near[j], L = Math.hypot(a.x - b.x, a.z - b.z);
    if (L < min || L > maxLen) continue;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    if (site.inWater(mx, mz) || site.inWater(a.x, a.z) || site.inWater(b.x, b.z)) continue;
    pairs.push([i, j, Math.hypot(mx - cx, mz - cz) + L * 0.3]);
  }
  pairs.sort((p, q) => p[2] - q[2]);
  const used = new Map(), out = [], kinds = ['lampjes', 'lampions', 'vlaggetjes', 'lampjes', 'lampions'];
  const crosses = (a, b) => out.some((o) => segX(a, b, o.a, o.b));
  for (const [i, j] of pairs) {
    if (out.length >= max) break;
    if ((used.get(i) ?? 0) >= 2 || (used.get(j) ?? 0) >= 2) continue;
    const a = [near[i].x, near[i].z], b = [near[j].x, near[j].z];
    if (crosses(a, b)) continue;
    used.set(i, (used.get(i) ?? 0) + 1); used.set(j, (used.get(j) ?? 0) + 1);
    out.push({ a, b, kind: kinds[out.length % kinds.length], h: round(3.6 + 0.8 * hash2(a[0] + b[0], a[1] + b[1], 5)) });
  }
  return out;
}

function segX(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  if ((a[0] === c[0] && a[1] === c[1]) || (a[0] === d[0] && a[1] === d[1]) || (b[0] === c[0] && b[1] === c[1]) || (b[0] === d[0] && b[1] === d[1])) return false;
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}

/** Doorhang van een snoer: hoogte op fractie t (0..1) bij doorhang `sag` m. */
export const sagAt = (t, h0, h1, sag) => h0 + (h1 - h0) * t - 4 * sag * t * (1 - t);

/**
 * Prullenbakken: naast elke tweede kraam (opzij, 2 m) en bij elke tafelgroep. → [{x, z}]
 */
export function placeBins(site, stalls, tables) {
  const out = [];
  stalls.forEach((s, i) => {
    if (i % 2) return;
    const side = STALL_SIZE[s.kind][0] + 1.2, rx = Math.cos(s.rot), rz = -Math.sin(s.rot);
    const x = s.x + rx * side, z = s.z + rz * side;
    if (!site.inWater(x, z) && site.pathDist(x, z) > 0.2) out.push({ x: round(x), z: round(z) });
  });
  for (const t of tables) {
    const x = t.x + Math.sin(t.rot) * 4.6, z = t.z + Math.cos(t.rot) * 4.6;
    if (!site.inWater(x, z) && site.pathDist(x, z) > 0.2 && site.treeDist(x, z) > 0.6) out.push({ x: round(x), z: round(z) });
  }
  return out;
}

/**
 * Het hele festivalplan. city-achtig object: water (polygonen, alleen parkwater), roads, trees ({x,z}),
 * buildings (footprints), beds (BGT-perken in het park). Deterministisch.
 */
export function planFestival({ water = [], roads = [], trees = [], buildings = [], beds = [], park = null, points = [], height = null, hint = VIJVER_HINT } = {}) {
  const vijver = findVijver(water, hint);
  if (!vijver) return null;
  const site = createSite({ water, roads, trees, buildings, beds, park, points, height });
  const [cx, cz] = centroid(vijver);
  const bridge = bridgeAcross(vijver);
  if (bridge) { // de aanlopen op de oevers vrijhouden
    site.occupy(bridge.a[0], bridge.a[1], 2); site.occupy(bridge.b[0], bridge.b[1], 2);
  }
  const big = placeBig(site, cx, cz);
  // gegenereerde parkbomen (geschat) onder/naast een tent wijken; vaste bomen staan al buiten de kroonmarge
  const gone = new Set(trees.filter((t) => t.src === 'plantsoen' && big.some((b) => Math.hypot(t.x - b.x, t.z - b.z) < b.r + 3.5)));
  const kept = gone.size ? trees.filter((t) => !gone.has(t)) : trees;
  const ring = placeStalls(site, vijver);
  const stalls = ring.concat(placeLawnStalls(site, cx, cz, STALLS.slice(ring.length)));
  const tables = placeTables(site, cx, cz);
  const bins = placeBins(site, stalls, tables);
  const strings = stringLines(site, kept, cx, cz);
  return { vijver, center: [cx, cz], bridge, big, stalls, tables, bins, strings, removedTrees: [...gone], site };
}

/** Parkwater, paden, bomen, panden, BGT-perken en kleine props van de stad rond de vijver → planFestival. */
export function festivalInputs(city, { park = null, isParkWater = () => false, plantingOf = () => null, height = null, radius = 260 } = {}) {
  const near = (x, z) => Math.hypot(x - VIJVER_HINT[0], z - VIJVER_HINT[1]) < radius;
  const water = (city.water ?? []).filter((w) => w.polygon && (w.park || isParkWater(w.polygon))).map((w) => w.polygon);
  const roads = (city.roads ?? []).filter((r) => r.points?.some((p) => near(p[0], p[1])));
  const props = (city.props ?? []).filter((p) => near(p.x, p.z));
  const trees = props.filter((p) => p.kind === 'tree');
  const points = props.filter((p) => p.kind !== 'tree');
  const buildings = (city.buildings ?? []).filter((b) => b.footprint?.some((p) => near(p[0], p[1]))).map((b) => b.footprint);
  const beds = (city.ground ?? []).filter((it) => plantingOf(it) && plantingOf(it) !== 'onderhout' && it.rings?.[0]?.some((p) => near(p[0], p[1]))).map((it) => it.rings[0]);
  return { water, roads, trees, buildings, beds, park, points, height };
}

/**
 * Toegangsbogen met de festivalnaam over het dichtstbijzijnde pad bij de kassa en bij de spiegeltent (≤ 18 m).
 * → [{x, z, rot, w}] (lokale x dwars over het pad)
 */
export function archesFor(plan, roads, { reach = 18 } = {}) {
  const out = [];
  for (const kind of ['kassa', 'spiegeltent']) {
    const b = plan?.big?.find((i) => i.kind === kind);
    if (!b) continue;
    let best = null;
    for (const r of roads) {
      if (!r.points || r.points.length < 2 || !['footway', 'cycleway', 'path', 'pedestrian'].includes(r.kind)) continue;
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], c = r.points[i], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz;
        if (L2 < 4) continue;
        const t = Math.max(0.2, Math.min(0.8, ((b.x - a[0]) * dx + (b.z - a[1]) * dz) / L2));
        const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(x - b.x, z - b.z);
        if (d < reach && (!best || d < best.d)) best = { d, x, z, rot: Math.atan2(dx, dz), w: (r.width ?? 2.5) + 1.4 };
      }
    }
    if (best && !out.some((o) => Math.hypot(o.x - best.x, o.z - best.z) < 10)) out.push({ x: round(best.x), z: round(best.z), rot: round(best.rot), w: round(best.w) });
  }
  return out;
}
