/**
 * Noorderplantsoen: speelgebied-uitbreiding en parkgegevens (puur, geen three). Lokale meters (x oost, z zuid,
 * oorsprong Grote Markt; lib/coords.js). Werkwijze en bronnen: docs/panden/noorderplantsoen.md.
 *
 * Het park ligt op de oude noordelijke vestingwal (Engelse landschapsstijl, 1880–1910) en loopt als een gebogen
 * strook van de Nassaulaan/Reitdiep (zuidwest) over de Kruissingel tot de Kerklaan/Moesstraat (noordoost).
 */
import { terrainProfile } from './plantsoenTerrain.js';
import { pointInPolygon, distToSegment, centroid } from './polygon.js';

/**
 * Buitenrand van het park: OSM way 222442513 (leisure=park, Noorderplantsoen, ODbL), Douglas-Peucker 1,5 m.
 * Ring zonder sluitpunt.
 */
export const PARK_POLY = [[-476, -917], [-486, -918], [-496, -916], [-524, -898], [-550, -872], [-614, -794], [-629, -780],
  [-644, -771], [-788, -753], [-827, -736], [-842, -707], [-842, -701], [-821, -619], [-818, -619], [-816, -612], [-819, -609],
  [-800, -527], [-805, -514], [-855, -472], [-854, -467], [-857, -468], [-855, -462], [-870, -452], [-875, -446], [-896, -409],
  [-908, -363], [-915, -326], [-920, -254], [-918, -215], [-914, -193], [-891, -119], [-875, -80], [-860, -52], [-861, -34],
  [-780, -2], [-767, 1], [-749, -1], [-733, -4], [-715, -14], [-691, -15], [-690, -12], [-652, -19], [-695, -145], [-702, -151],
  [-704, -165], [-702, -168], [-702, -240], [-705, -276], [-712, -324], [-722, -369], [-721, -375], [-723, -375], [-659, -604],
  [-654, -609], [-578, -653], [-579, -658], [-603, -702], [-598, -705], [-593, -704], [-544, -728], [-501, -742], [-478, -746],
  [-382, -752], [-370, -756], [-420, -894], [-422, -893], [-424, -905], [-430, -907], [-443, -904]];

/** Buffer om het park (m): Kruissingel, Plantsoengracht en de gevels aan de overkant vallen erin. */
export const PARK_BUFFER = 40;

/**
 * Strook tussen de binnenstad-rechthoek (noordrand z ≈ −511) en het park: Noorderbinnensingel, Nieuwe Kijk in 't
 * Jatstraat, Hortusbuurt. Zonder deze strook heeft het speelgebied een inham.
 */
export const HORTUS_RECT = { minX: -722, maxX: -330, minZ: -775, maxZ: -505 };

/** Vormen voor lib/playArea.js unionOutline (zie hoogkerk.js playShapes). */
export function plantsoenShapes() {
  return [
    { type: 'poly', points: PARK_POLY, r: PARK_BUFFER, id: 'noorderplantsoen' },
    { type: 'rect', ...HORTUS_RECT, id: 'hortusbuurt' },
  ];
}

/**
 * Glooiend maaiveld voor lib/ramps.js createLiftField: `city.parkTerrain` (gedecodeerd raster uit
 * public/plantsoen-terrain.bin, main.js; ontbreekt bij ?plantsoen=0) → profiel, gememoïseerd op het raster.
 */
const profiles = new WeakMap();
export function parkTerrainFor(city) {
  const t = city?.parkTerrain;
  if (!t) return null;
  let p = profiles.get(t);
  if (!p) { p = terrainProfile(t); profiles.set(t, p); }
  return p;
}

/** ?plantsoen=0 = oud gedrag (geen heuvels, geen parkaankleding); de speelgebied-uitbreiding zelf blijft. */
export function plantsoenEnabled(search = '') {
  return new URLSearchParams(search).get('plantsoen') !== '0';
}

/** Midden van de grote vijver (OSM way 94069924; lage betonrand van 1911, Mulock Houwer). */
export const VIJVER_CENTER = [-738, -482];

/**
 * Oever als grasoever (talud) tot aan het water, ook naast een pad? Ja voor de Plantsoengracht (de oude
 * singelgracht: gras en riet tot aan het water); nee voor de grote vijver (betonrand).
 */
export function parkGrassBank(poly) {
  if (!poly?.length) return false;
  const [x, z] = centroid(poly);
  return Math.hypot(x - VIJVER_CENTER[0], z - VIJVER_CENTER[1]) > 60;
}

/** Waterpeil van de parkvijvers en de Plantsoengracht: m onder het maaiveld (lage betonrand, Commons-foto's). */
export const VIJVER_DROP = 0.45;

/** Is waterpolygoon `poly` een parkwater (≥ 80 % van de hoekpunten in het park)? */
export function isParkWater(poly, park = PARK_POLY) {
  if (!poly?.length) return false;
  let n = 0;
  for (const p of poly) if (pointInPolygon(p, park)) n++;
  return n / poly.length >= 0.8;
}

/**
 * Vijverpeil-metingen langs de rand van een parkwater, om de `step` m: [x, z, VIJVER_DROP, 1] (lib/waterLevel.js).
 */
export function vijverSamples(poly, step = 5, drop = VIJVER_DROP) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let s = 0; s < n; s++) out.push([Math.round((ax + (bx - ax) * s / n) * 10) / 10, Math.round((az + (bz - az) * s / n) * 10) / 10, drop, 1]);
  }
  return out;
}

// --- bomen (build-city): oude bomen in groepen, treurwilgen aan het water, solitairen op de gazons ---

/** Deterministische hash (0..1) van een punt (decimeter) en zout. */
export function hash2(x, z, salt = 0) {
  let h = (Math.imul(Math.round(x * 10), 374761393) + Math.imul(Math.round(z * 10), 668265263) + Math.imul(salt + 7, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Soortmenging in de bosschages (Wikipedia: > 50 soorten; beuk, kastanje, plataan, eik, linde, esdoorn, …). */
export const GROVE_MIX = [['beuk', 0.2], ['kastanje', 0.15], ['plataan', 0.12], ['eik', 0.13], ['linde', 0.1], ['esdoorn', 0.1],
  ['rodebeuk', 0.03], ['es', 0.06], ['iep', 0.05], ['populier', 0.06]];
/** Solitairen op de gazons: de grote, herkenbare parkbomen. */
export const LAWN_MIX = [['plataan', 0.25], ['kastanje', 0.22], ['eik', 0.18], ['beuk', 0.17], ['rodebeuk', 0.12], ['linde', 0.06]];

export function pickMix(mix, r) {
  for (const [name, w] of mix) { r -= w; if (r < 0) return name; }
  return mix[mix.length - 1][0];
}

function segIndex(lines, cell = 16) {
  const grid = new Map(), k = (i, j) => (i + 32768) * 65536 + (j + 32768);
  for (const p of lines) for (let s = 1; s < p.length; s++) {
    const a = p[s - 1], b = p[s];
    for (let i = Math.floor(Math.min(a[0], b[0]) / cell); i <= Math.floor(Math.max(a[0], b[0]) / cell); i++) {
      for (let j = Math.floor(Math.min(a[1], b[1]) / cell); j <= Math.floor(Math.max(a[1], b[1]) / cell); j++) {
        const key = k(i, j); (grid.get(key) ?? grid.set(key, []).get(key)).push([a, b]);
      }
    }
  }
  return (x, z, r) => {
    let d = Infinity;
    for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) {
      for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
        for (const [a, b] of grid.get(k(i, j)) ?? []) { const v = distToSegment([x, z], a, b); if (v < d) d = v; }
      }
    }
    return d;
  };
}

function pointGrid(cell = 8) {
  const grid = new Map(), k = (i, j) => (i + 32768) * 65536 + (j + 32768);
  return {
    add(x, z) { const key = k(Math.floor(x / cell), Math.floor(z / cell)); (grid.get(key) ?? grid.set(key, []).get(key)).push([x, z]); },
    near(x, z, r) {
      for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) {
        for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
          for (const p of grid.get(k(i, j)) ?? []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true;
        }
      }
      return false;
    },
  };
}

/**
 * Extra parkbomen (props `{kind:'tree', x, z, genus, height, src:'plantsoen'}`):
 *  - bosschages (OSM landuse=forest in het park): jitter-raster `grove` m, soorten GROVE_MIX, 13–23 m hoog;
 *  - treurwilgen langs de parkwateren (om de ~24 m, 3,5 m van de rand, op het gras);
 *  - solitairen op de gazons (raster `lawn` m, ~35 % gehouden, ≥ 13 m van elke boom).
 * Nooit binnen `pathGap` m van een pad/weg, in water of in een pand, en niet bij een bestaande boom.
 * @param {{forests:number[][][], lawns:number[][][], waters:number[][][], paths:number[][][], buildings:number[][][], existing:{x,z}[], park?:number[][]}} o
 */
export function parkTrees({ forests = [], lawns = [], waters = [], paths = [], buildings = [], existing = [], park = PARK_POLY, grove = 8.5, lawn = 24, pathGap = 2.6 }) {
  const pathDist = segIndex(paths);
  const trees = pointGrid();
  for (const t of existing) trees.add(t.x, t.z);
  const blocked = (x, z) => !pointInPolygon([x, z], park) || pathDist(x, z, pathGap + 1) < pathGap
    || waters.some((w) => pointInPolygon([x, z], w)) || buildings.some((b) => pointInPolygon([x, z], b));
  const out = [];
  const put = (x, z, genus, height) => { trees.add(x, z); out.push({ kind: 'tree', x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, genus, height: Math.round(height * 10) / 10, src: 'plantsoen' }); };
  const fill = (polys, cell, keep, gap, mix, h0, h1, salt) => {
    for (const poly of polys) {
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
      for (const [x, z] of poly) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
      for (let gx = Math.floor(a / cell) * cell; gx <= c; gx += cell) for (let gz = Math.floor(b / cell) * cell; gz <= d; gz += cell) {
        if (hash2(gx, gz, salt) > keep) continue;
        const x = gx + cell * (0.15 + 0.7 * hash2(gx, gz, salt + 1)), z = gz + cell * (0.15 + 0.7 * hash2(gx, gz, salt + 2));
        if (!pointInPolygon([x, z], poly) || blocked(x, z) || trees.near(x, z, gap)) continue;
        put(x, z, pickMix(mix, hash2(x, z, salt + 3)), h0 + (h1 - h0) * hash2(x, z, salt + 4));
      }
    }
  };
  fill(forests, grove, 0.9, 5.5, GROVE_MIX, 13, 23, 11);
  // treurwilgen langs het water: punt op de rand, 3,5 m landinwaarts (de kant die niet in het water ligt)
  for (const w of waters) {
    let acc = 24 * hash2(w[0][0], w[0][1], 21);
    for (let i = 0; i < w.length; i++) {
      const p = w[i], q = w[(i + 1) % w.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.01) continue;
      const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L;
      for (; acc < L; acc += 24) {
        const mx = p[0] + tx * acc, mz = p[1] + tz * acc;
        for (const s of [1, -1]) {
          const x = mx - tz * 3.5 * s, z = mz + tx * 3.5 * s;
          if (pointInPolygon([x, z], w)) continue;
          if (!blocked(x, z) && !trees.near(x, z, 7)) put(x, z, 'treurwilg', 9 + 3 * hash2(x, z, 22));
          break;
        }
      }
      acc -= L;
    }
  }
  fill(lawns, lawn, 0.35, 13, LAWN_MIX, 16, 24, 31);
  return out;
}

// --- aankleding (src/plantsoen.js): struiken, rozen en vaste planten uit de BGT, riet langs het water, watervogels ---

/** BGT-klassen in het park → beplanting. struikrozen = de rozentuin bij de Kruissingel (BGT 'heesters/struikrozen'). */
export function plantingOf(item) {
  if (item.surf === 'struikrozen') return 'rozen';
  if (item.cls === 'plantsoen' && item.surf === 'planten') return 'bloemen';
  if (item.cls === 'heesters') return 'struiken';
  if (item.cls === 'bos') return 'onderhout';
  return null;
}

/** Instellingen per beplanting: rasterstap (m), aandeel dat blijft, grootte [min, max] (m). */
export const PLANTING = {
  rozen: { cell: 0.95, keep: 0.92, size: [0.55, 0.8] },
  bloemen: { cell: 0.9, keep: 0.8, size: [0.45, 0.7] },
  struiken: { cell: 2.3, keep: 0.85, size: [1.1, 2.0] },
  onderhout: { cell: 4.5, keep: 0.45, size: [0.9, 1.6] },
};

/** Jitter-raster binnen een BGT-vlak (rings[0] = buitenrand, overige = gaten). → [[x, z, r01], ...] */
export function scatterInRings(rings, cell, keep, salt = 0) {
  const outer = rings[0];
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of outer) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
  const out = [];
  for (let gx = Math.floor(a / cell) * cell; gx <= c; gx += cell) for (let gz = Math.floor(b / cell) * cell; gz <= d; gz += cell) {
    if (hash2(gx, gz, salt) > keep) continue;
    const x = gx + cell * hash2(gx, gz, salt + 1), z = gz + cell * hash2(gx, gz, salt + 2);
    if (!pointInPolygon([x, z], outer)) continue;
    let hole = false;
    for (let i = 1; i < rings.length && !hole; i++) hole = pointInPolygon([x, z], rings[i]);
    if (!hole) out.push([x, z, hash2(x, z, salt + 3)]);
  }
  return out;
}

/** Rozenkleuren (struikrozen: rood, roze, wit, zalm) en bloemkleuren voor de vaste planten rond de vijver. */
export const ROSE_COLORS = ['#c8263a', '#e05a7a', '#f2eee8', '#f08a6c', '#b01e44', '#f4b6c8'];
export const FLOWER_COLORS = ['#7d5bb5', '#e8c33a', '#f2eee8', '#d9568a', '#5a7fd0', '#e8823a'];

/**
 * Rietpollen langs de rand van parkwater: per randstuk van ~6 m een kans `share` op een rietkraag; daarin om de
 * `spacing` m een pol, 0,3–1,0 m het water in. → [[x, z, r01], ...]
 */
export function reedAlong(waters, { share = 0.42, spacing = 0.8, salt = 41 } = {}) {
  const out = [];
  for (const w of waters) {
    for (let i = 0; i < w.length; i++) {
      const p = w[i], q = w[(i + 1) % w.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < 0.5) continue;
      const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L;
      for (let s0 = 0; s0 < L; s0 += 6) {
        if (hash2(p[0] + tx * s0, p[1] + tz * s0, salt) > share) continue;
        for (let s = s0; s < Math.min(L, s0 + 6); s += spacing) {
          const mx = p[0] + tx * s, mz = p[1] + tz * s, r = hash2(mx, mz, salt + 1), dIn = 0.3 + 0.7 * r;
          for (const sg of [1, -1]) {
            const x = mx - tz * dIn * sg, z = mz + tx * dIn * sg;
            if (pointInPolygon([x, z], w)) { out.push([x, z, hash2(x, z, salt + 2)]); break; }
          }
        }
      }
    }
  }
  return out;
}

/**
 * Watervogel: rustig dobberen en zwemmen binnen een waterpolygoon. Staat {x, z, h (koers, rad), v} → volgende
 * stand na dt s. Bij de oever (punt `ahead` m vooruit buiten het water) draait hij weg. Deterministisch met `rnd`.
 */
export function swimStep(b, poly, dt, rnd, { speed = 0.35, ahead = 1.5 } = {}) {
  let h = b.h + (rnd() - 0.5) * 0.6 * dt;
  const ax = b.x + Math.sin(h) * ahead, az = b.z - Math.cos(h) * ahead;
  if (!pointInPolygon([ax, az], poly)) h += 1.6 * dt + 0.4;
  const v = b.v + ((rnd() < 0.01 ? (rnd() < 0.5 ? 0 : speed) : b.v) - b.v) * Math.min(1, dt);
  const nx = b.x + Math.sin(h) * v * dt, nz = b.z - Math.cos(h) * v * dt;
  return pointInPolygon([nx, nz], poly) ? { x: nx, z: nz, h, v } : { x: b.x, z: b.z, h: h + 0.5, v };
}
