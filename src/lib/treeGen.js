/**
 * Procedurele boomskeletten per soort (pure logica, geen three.js): seeded random, recursieve takgenerator binnen een
 * kroonomhullende per soort, bladclusters (cards) rond de takuiteinden, variant- en LOD-keuze.
 * Eenheden: meters, boom staat op (0, 0, 0) met de stam langs +y. src/treeModels.js maakt er geometrie van.
 */
import { TREE_TYPES, posHash } from './treeTypes.js';

/** Aantal voorgebakken varianten per soort. */
export const TREE_VARIANTS = 3;
/** Tot deze afstand (m) het vertakte model, daarbuiten de vereenvoudigde kroon; hysterese tegen knipperen. */
export const LOD_NEAR = 120;
export const LOD_HYST = 8;

/**
 * Vollere kronen (`?bomen=2`, naar Volta's groeiwijze: takmassa's × klonten × kaarten, https://github.com/jcllobet/volta
 * docs/GREEN.md, MIT, Copyright (c) 2026 jcllobet). Zelfde skelet als normaal (eigen PRNG, de gewone stroom blijft gelijk):
 * extra kaarten per klont, klonten binnen in de kroon en een donker, ondoorzichtig hart (src/treeModels.js) zodat er
 * geen lucht door het midden van de kroon schijnt. extra = kaarten per klont erbij; spread = klontstraal × kaartmaat;
 * fill = klonten binnenin per m³ kroon; fillMax = hoogstens zoveel; heart = hartstraal als deel van de kroon.
 */
export const TREE_FULL = { extra: 1, spread: 0.85, size: 1.08, fill: 0.05, fillMax: 18, heart: 0.6 };

/** Mulberry32: snelle deterministische PRNG → functie die [0, 1) teruggeeft. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stabiele 32-bit seed uit soortnaam + variantnummer. */
export function treeSeed(type, variant) {
  let h = 2166136261;
  for (const ch of `${type}#${variant}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Soortkarakter. profile: kroonvorm (u = 0 kroonbasis … 1 top → straal als fractie van crownR).
 * leader: stam loopt door tot in de top (linde, berk) i.p.v. te splitsen. limbs: aantal gesteltakken; limbAngle: hoek
 * met de stam (rad); up/droop: tropisme naar boven/onder per niveau; curve: kromming; kink: grilligheid (plataan);
 * kids: zijtakken per tak per niveau; leafCell: atlasvak (0 rond/hartvormig, 1 klein, 2 hangende twijgen, 3 groot gelobd);
 * leafSize: halve cardmaat (m); leafDensity: cards per cluster; lobes: hoekafhankelijke grilligheid van de omhullende.
 */
export const TREE_FORMS = {
  linde: { profile: 'ovoid', leader: true, limbs: 7, limbAngle: 1.0, up: [0, 0.25, 0.15, 0.1], droop: 0, curve: 0.18, kink: 0, kids: [0, 3, 3], leafCell: 0, leafSize: 0.85, leafDensity: 2, lobes: 0.08, limbSpan: [0.05, 0.8] },
  iep: { profile: 'vase', leader: false, limbs: 4, limbAngle: 0.5, up: [0, 0.35, 0.2, 0.1], droop: 0.05, curve: 0.16, kink: 0.05, kids: [0, 4, 3], leafCell: 1, leafSize: 0.85, leafDensity: 3, lobes: 0.1, limbSpan: [0.9, 1] },
  plataan: { profile: 'broad', leader: false, limbs: 5, limbAngle: 0.8, up: [0, 0.18, 0.1, 0.05], droop: 0, curve: 0.3, kink: 0.35, kids: [0, 4, 3], leafCell: 3, leafSize: 0.95, leafDensity: 2, lobes: 0.22, limbSpan: [0.75, 1] },
  kastanje: { profile: 'dome', leader: false, limbs: 6, limbAngle: 0.85, up: [0, 0.2, 0.1, 0], droop: 0.05, curve: 0.2, kink: 0.08, kids: [0, 4, 3], leafCell: 3, leafSize: 1.1, leafDensity: 2, lobes: 0.06, limbSpan: [0.8, 1] },
  esdoorn: { profile: 'round', leader: false, limbs: 5, limbAngle: 0.75, up: [0, 0.25, 0.12, 0.05], droop: 0, curve: 0.2, kink: 0.06, kids: [0, 4, 3], leafCell: 0, leafSize: 0.8, leafDensity: 2, lobes: 0.1, limbSpan: [0.8, 1] },
  es: { profile: 'ovoid', leader: true, limbs: 6, limbAngle: 0.7, up: [0, 0.3, 0.15, 0.08], droop: 0, curve: 0.2, kink: 0.1, kids: [0, 4, 3], leafCell: 1, leafSize: 0.8, leafDensity: 2, lobes: 0.12, limbSpan: [0.2, 0.9] },
  eik: { profile: 'dome', leader: false, limbs: 6, limbAngle: 1.0, up: [0, 0.1, 0.05, 0], droop: 0.02, curve: 0.35, kink: 0.4, kids: [0, 4, 3], leafCell: 3, leafSize: 0.85, leafDensity: 2, lobes: 0.2, limbSpan: [0.6, 1] },
  populier: { profile: 'slim', leader: true, limbs: 9, limbAngle: 0.55, up: [0, 0.3, 0.2, 0.1], droop: 0, curve: 0.1, kink: 0.02, kids: [0, 3, 2], leafCell: 0, leafSize: 0.7, leafDensity: 2, lobes: 0.06, limbSpan: [0.1, 0.9] },
  wilg: { profile: 'round', leader: false, limbs: 5, limbAngle: 0.9, up: [0, 0.15, 0.05, 0], droop: 0.12, curve: 0.3, kink: 0.2, kids: [0, 4, 3], leafCell: 2, leafSize: 0.75, leafDensity: 3, lobes: 0.15, limbSpan: [0.7, 1], hanging: true },
  els: { profile: 'ovoid', leader: true, limbs: 7, limbAngle: 0.8, up: [0, 0.25, 0.12, 0.05], droop: 0, curve: 0.18, kink: 0.04, kids: [0, 4, 3], leafCell: 0, leafSize: 0.7, leafDensity: 2, lobes: 0.1, limbSpan: [0.2, 0.9] },
  fruit: { profile: 'round', leader: false, limbs: 5, limbAngle: 0.8, up: [0, 0.2, 0.1, 0], droop: 0.05, curve: 0.25, kink: 0.15, kids: [0, 4, 3], leafCell: 1, leafSize: 0.6, leafDensity: 2, lobes: 0.1, limbSpan: [0.6, 1] },
  berk: { profile: 'slim', leader: true, limbs: 9, limbAngle: 1.05, up: [0, 0.12, 0, 0], droop: 0.35, curve: 0.22, kink: 0.04, kids: [0, 3, 2], leafCell: 1, leafSize: 0.55, leafDensity: 2, lobes: 0.1, limbSpan: [0.1, 0.85], hanging: true },
  treurwilg: { profile: 'weeping', leader: false, limbs: 6, limbAngle: 1.0, up: [0, 0.2, 0, -0.1], droop: 0.25, curve: 0.3, kink: 0.12, kids: [0, 3, 3], leafCell: 2, leafSize: 1.05, leafDensity: 2, lobes: 0.1, limbSpan: [0.75, 1], hanging: true },
  beuk: { profile: 'dome', leader: false, limbs: 7, limbAngle: 0.9, up: [0, 0.15, 0.08, 0], droop: 0.08, curve: 0.25, kink: 0.15, kids: [0, 4, 3], leafCell: 0, leafSize: 0.95, leafDensity: 2, lobes: 0.14, limbSpan: [0.55, 1] },
  rodebeuk: { profile: 'dome', leader: false, limbs: 7, limbAngle: 0.9, up: [0, 0.15, 0.08, 0], droop: 0.08, curve: 0.25, kink: 0.15, kids: [0, 4, 3], leafCell: 0, leafSize: 0.95, leafDensity: 2, lobes: 0.14, limbSpan: [0.55, 1] },
};

/** Kroonprofiel: straal (fractie van crownR) op relatieve kroonhoogte u ∈ [0, 1]; 0 buiten. */
export function crownProfile(profile, u) {
  if (u < 0 || u > 1) return 0;
  const ell = (c, below, above) => Math.sqrt(Math.max(0, 1 - ((u - c) / (u < c ? below : above)) ** 2));
  switch (profile) {
    case 'ovoid': return ell(0.42, 0.62, 0.58);
    case 'vase': return u < 0.72 ? 0.32 + 0.68 * Math.sin((u / 0.72) * Math.PI / 2) : ell(0.72, 1, 0.28);
    case 'broad': return ell(0.42, 0.7, 0.58);
    case 'dome': return ell(0.36, 0.55, 0.64);
    case 'round': return ell(0.5, 0.65, 0.5);
    case 'slim': return ell(0.3, 0.45, 0.7) * (1 - 0.25 * u);
    case 'weeping': return u < 0.55 ? 0.55 + 0.45 * Math.sin((u / 0.55) * Math.PI / 2) : ell(0.55, 1, 0.45); // treurwilg: breed tot laag
    default: return ell(0.5, 0.5, 0.5);
  }
}

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Een loodrechte eenheidsvector op d. */
function perp(d) {
  const p = Math.abs(d[1]) < 0.9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0]);
  return norm(p);
}
/** Draai v om eenheidsas k over hoek a (Rodrigues). */
function rotate(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return [v[0] * c + kv[0] * s + k[0] * kd, v[1] * c + kv[1] * s + k[1] * kd, v[2] * c + kv[2] * s + k[2] * kd];
}

/**
 * Vertakt boomskelet. Deterministisch voor (type, seed).
 * @returns {{type: string, height: number, crownR: number, trunkTop: number,
 *   branches: {points: number[][], radii: number[], depth: number}[],
 *   leaves: {c: number[], a: number[], b: number[], n: number[], cell: number, shade: number}[],
 *   crown: {cy: number, ry: number, r: number}}}
 */
export function generateTree(type, seed = 1, { full = false } = {}) {
  const ty = TREE_TYPES[type], form = TREE_FORMS[type];
  if (!ty || !form) throw new Error(`onbekende boomsoort ${type}`);
  const rnd = mulberry32(seed);
  const rx = mulberry32(seed ^ 0x5bd1e995); // alleen voor ?bomen=2: de gewone stroom (skelet) blijft gelijk
  const rxr = (a, b) => a + (b - a) * rx();
  const rr = (a, b) => a + (b - a) * rnd();
  const H = (ty.height[0] + ty.height[1]) / 2;
  const R = ty.crownR;
  const trunkTop = H * ty.trunkFrac;
  const crownBase = trunkTop * 0.92;
  const lobePhase = rr(0, Math.PI * 2), lobeN = 2 + Math.floor(rnd() * 3);
  /** Straal van de omhullende op hoogte y in richting az. */
  const envR = (y, az) => R * crownProfile(form.profile, (y - crownBase) / (H - crownBase)) * (1 + form.lobes * Math.sin(az * lobeN + lobePhase));
  const inside = (p) => Math.hypot(p[0], p[2]) <= envR(p[1], Math.atan2(p[2], p[0])) + 0.05;
  /** Afstand langs d tot de rand van de omhullende (m). */
  const distToEnv = (p, d) => {
    let entered = false;
    for (let t = 0; t < 2 * H; t += 0.15) {
      const q = add(p, d, t);
      if (inside(q)) entered = true;
      else if (entered || q[1] > H || q[1] < 0) return Math.max(t, 0.3);
    }
    return 0.3;
  };

  const branches = [], leaves = [];
  const maxDepth = 3;
  const leanAz = rr(0, Math.PI * 2), lean = rr(0, 0.05);

  /** Groei één tak als polylijn; tropisme, kromming en sturing terug de kroon in. */
  function grow(p0, d0, L, r0, r1, depth) {
    const nSeg = [5, 4, 3, 2][depth];
    const pts = [p0], radii = [r0];
    let p = p0, d = d0;
    const step = L / nSeg;
    for (let i = 1; i <= nSeg; i++) {
      const wob = [rr(-1, 1), rr(-1, 1), rr(-1, 1)];
      d = add(d, wob, form.curve * (depth ? 1 : 0.3));
      if (depth && form.kink && rnd() < form.kink) d = add(d, [rr(-1, 1), rr(-0.3, 0.6), rr(-1, 1)], 0.6); // grillige knik
      d = add(d, [0, 1, 0], form.up[depth]);
      if (form.droop && depth >= 2) d = add(d, [0, -1, 0], form.droop * (i / nSeg));
      const q = add(p, d, step);
      if (depth > 0 && !inside(q)) { // terug naar binnen sturen
        d = add(d, norm([-q[0], 0, -q[2]]), 0.35);
        if (q[1] > H) d = add(d, [0, -1, 0], 0.4);
        if (q[1] < crownBase) d = add(d, [0, 1, 0], 0.4);
      }
      d = norm(d);
      p = add(p, d, step);
      pts.push(p);
      const t = i / nSeg;
      radii.push(r0 + (r1 - r0) * Math.pow(t, depth ? 0.8 : 1.4));
    }
    const b = { points: pts, radii, depth };
    branches.push(b);
    return b;
  }

  /** Punt, richting en straal op fractie t langs een tak. */
  function sample(b, t) {
    const n = b.points.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), k = f - i;
    const a = b.points[i], c = b.points[i + 1];
    return { p: add(a, [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k), d: norm([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), r: b.radii[i] + (b.radii[i + 1] - b.radii[i]) * k };
  }

  /** ?bomen=2: extra kaarten rond klont p, wat verder uitgespreid en iets groter (eigen PRNG). */
  function fullCards(p, dir, out, size, count, shade) {
    for (let k = 0; k < count; k++) {
      const s = size * TREE_FULL.size * rxr(0.85, 1.15);
      const nrm = norm(add(add(out, [rxr(-1, 1), rxr(-0.5, 1), rxr(-1, 1)], 0.9), dir, 0.3));
      const a = perp(nrm), b = cross(nrm, a);
      const spin = rxr(0, Math.PI * 2), cs = Math.cos(spin), sn = Math.sin(spin);
      const ax = add(a.map((v) => v * cs), b, sn), bx = add(b.map((v) => v * cs), a, -sn);
      const c = add(p, [rxr(-1, 1), rxr(-0.6, 0.8), rxr(-1, 1)], s * TREE_FULL.spread);
      leaves.push({ c, a: ax.map((v) => v * s), b: bx.map((v) => v * s), n: norm(add(out, nrm, 0.35)), cell: form.leafCell, shade: shade * rxr(0.9, 1) });
    }
  }

  /** Bladcluster rond punt p: cards met naar buiten gerichte schaduwnormaal. */
  function cluster(p, dir, size, count) {
    const out = norm(add([p[0], (p[1] - (crownBase + H) / 2) * 0.6, p[2]], [0, 0.25, 0]));
    const radial = Math.hypot(p[0], p[2]) / (envR(p[1], Math.atan2(p[2], p[0])) || 1);
    const shade = 0.68 + 0.32 * Math.min(1, radial) * (0.8 + 0.2 * (p[1] - crownBase) / (H - crownBase));
    for (let k = 0; k < count; k++) {
      const s = size * rr(0.8, 1.2);
      // card-vlak: willekeurig, licht naar buiten/boven gekanteld
      let nrm = norm(add(add(out, [rr(-1, 1), rr(-0.6, 1), rr(-1, 1)], 0.9), dir, 0.3));
      const a = perp(nrm), b = cross(nrm, a);
      const spin = rr(0, Math.PI * 2), cs = Math.cos(spin), sn = Math.sin(spin);
      const ax = add(a.map((v) => v * cs), b, sn), bx = add(b.map((v) => v * cs), a, -sn);
      const c = add(p, [rr(-0.25, 0.25), rr(-0.15, 0.25), rr(-0.25, 0.25)], s * 0.6);
      leaves.push({ c, a: ax.map((v) => v * s), b: bx.map((v) => v * s), n: norm(add(out, nrm, 0.35)), cell: form.leafCell, shade });
    }
    if (full) fullCards(p, dir, out, size, TREE_FULL.extra, shade);
    if (form.hanging) { // berk: hangende twijgen, verticale cards met de bovenrand aan de tak
      const hs = rr(0.55, 0.85), az = rr(0, Math.PI * 2);
      const a = [Math.cos(az) * 0.32, 0, Math.sin(az) * 0.32];
      leaves.push({ c: add(p, [0, -hs, 0]), a, b: [0, hs, 0], n: out, cell: 2, shade });
    }
  }

  // Stam (niveau 0): leidende stam tot in de top, of tot het splitspunt.
  const trunkLen = form.leader ? H * 0.93 : trunkTop * 1.04;
  const r0 = ty.trunkR;
  const trunk = grow([0, 0, 0], norm([Math.cos(leanAz) * lean, 1, Math.sin(leanAz) * lean]), trunkLen, r0, form.leader ? r0 * 0.12 : r0 * 0.7, 0);
  trunk.radii[0] *= 1.25; // wortelaanzet

  const golden = 2.39996;
  let az = rr(0, Math.PI * 2);
  const nLimb = form.limbs + Math.floor(rr(-1, 1.99));
  for (let i = 0; i < nLimb; i++) {
    const [s0, s1] = form.limbSpan;
    const tLimb = form.leader
      ? (trunkTop / trunkLen) + (s1 - (trunkTop / trunkLen)) * ((i + rr(0, 0.6)) / nLimb)
      : rr(s0, s1);
    const at = sample(trunk, Math.min(0.98, tLimb));
    az += golden + rr(-0.3, 0.3);
    const side = [Math.cos(az), 0, Math.sin(az)];
    const ang = form.limbAngle * rr(0.8, 1.2) * (form.leader ? 1 - 0.35 * (at.p[1] - trunkTop) / (H - trunkTop) : 1);
    const d = norm(add(rotate(at.d, norm(cross(at.d, side)), ang), [0, 0, 0]));
    const L = Math.max(0.8, Math.min(distToEnv(at.p, d) * rr(0.85, 1.0), H * 0.75));
    const rl = Math.min(at.r * 0.95, r0 * (form.leader ? rr(0.28, 0.4) : rr(0.5, 0.65)));
    const limb = grow(at.p, d, L, rl, rl * 0.3, 1);
    spawn(limb, 1, L);
  }
  if (form.leader) cluster(trunk.points[trunk.points.length - 1], [0, 1, 0], form.leafSize, form.leafDensity + 1);

  /** Zijtakken op niveau depth+1, recursief; bladclusters op de eindtakken. */
  function spawn(parent, depth, parentLen) {
    const nKids = depth < maxDepth ? form.kids[depth] + (rnd() < 0.5 ? 1 : 0) : 0;
    if (!nKids) {
      const end = sample(parent, 1);
      cluster(end.p, end.d, form.leafSize, form.leafDensity);
      if (parentLen > 1.2) { const mid = sample(parent, 0.55); cluster(mid.p, mid.d, form.leafSize * 0.85, 1); }
      return;
    }
    let kaz = rr(0, Math.PI * 2);
    for (let k = 0; k < nKids; k++) {
      const t = k === nKids - 1 ? 1 : 0.35 + 0.6 * (k + rr(0, 0.8)) / nKids;
      const at = sample(parent, Math.min(1, t));
      kaz += golden;
      const ax = rotate(perp(at.d), at.d, kaz);
      const d = t >= 1 ? norm(add(at.d, [rr(-0.3, 0.3), rr(-0.1, 0.3), rr(-0.3, 0.3)])) : rotate(at.d, ax, rr(0.5, 0.95));
      const L = Math.max(0.35, Math.min(parentLen * rr(0.45, 0.7), distToEnv(at.p, d) * rr(0.8, 1.1) + 0.3));
      const rk = Math.max(0.012, at.r * rr(0.55, 0.75));
      const b = grow(at.p, d, L, rk, Math.max(0.006, rk * 0.3), depth + 1);
      spawn(b, depth + 1, L);
    }
  }

  // ?bomen=2: klonten binnen in de kroon (tussen de takuiteinden), donkerder naar binnen
  if (full && form.profile !== 'weeping' && leaves.length) {
    // punt tussen de kroonas en een bestaande klont: blijft binnen de gewone bladwolk (zelfde omvang als de impostor)
    let y0 = Infinity, y1 = -Infinity;
    for (const l of leaves) { y0 = Math.min(y0, l.c[1]); y1 = Math.max(y1, l.c[1]); }
    const cy = (y0 + y1) / 2, base = leaves.length;
    const n = Math.min(TREE_FULL.fillMax, Math.round(TREE_FULL.fill * Math.PI * R * R * (H - crownBase)));
    for (let i = 0; i < n; i++) {
      const l = leaves[Math.floor(rx() * base)], f = rxr(0.4, 0.8);
      const p = [l.c[0] * f, cy + (l.c[1] - cy) * f, l.c[2] * f];
      const out = norm([p[0], (p[1] - cy) * 0.6 + 0.25, p[2]]);
      fullCards(p, out, out, form.leafSize, 2, 0.6 + 0.25 * f);
    }
  }

  // Kroonmaat voor de LOD-kroon: ellipsoïde rond de bladmassa.
  let minY = Infinity, maxY = -Infinity, rMax = 0, sumR = 0;
  for (const l of leaves) {
    minY = Math.min(minY, l.c[1]); maxY = Math.max(maxY, l.c[1]);
    const r = Math.hypot(l.c[0], l.c[2]); rMax = Math.max(rMax, r); sumR += r;
  }
  const r = leaves.length ? Math.min(rMax, (sumR / leaves.length) * 1.7) + form.leafSize * 0.6 : R;
  const crown = { cy: (minY + maxY) / 2, ry: (maxY - minY) / 2 + form.leafSize * 0.6, r };
  return { type, height: H, crownR: R, trunkTop, branches, leaves, crown };
}

/** Welke voorgebakken variant een boom krijgt (deterministisch op positie). */
export function treeModelVariant(tree, n = TREE_VARIANTS) {
  return Math.min(n - 1, Math.floor(posHash(tree.x, tree.z, 9) * n));
}

/** LOD-keuze met hysterese: 0 = vertakt model, 1 = vereenvoudigde kroon. */
export function treeLod(dist, prev = 0, near = LOD_NEAR, hyst = LOD_HYST) {
  if (prev === 0) return dist > near + hyst ? 1 : 0;
  return dist < near - hyst ? 0 : 1;
}

/** Wind-uitwijking (m) op hoogte y boven de grond; zelfde formule als de vertex-shader in src/treeModels.js. */
export function windOffset(y, time, px = 0, pz = 0, strength = 1) {
  const ph = px * 0.07 + pz * 0.05;
  const h = Math.max(0, y - 1.2);
  const k = 0.0035 * h * h * strength;
  return [k * (Math.sin(time * 1.1 + ph) * 0.6 + Math.sin(time * 2.3 + ph * 1.7) * 0.25), k * 0.5 * Math.cos(time * 0.9 + ph * 1.3)];
}

/** `?bomen=` lezen: '2' = vollere kronen (TREE_FULL), al het andere de gewone bomen. */
export function parseBomenParam(v) {
  return String(v ?? '').trim() === '2' ? 2 : 1;
}

/**
 * Ondoorzichtig, donker bladhart voor ?bomen=2: ellipsoïde (k × kroonmaat) als ring × segment-vlakjes, elk met de hele
 * uv-uitsnede (`win` = [u0, v0, u1, v1]) zodat het bladpatroon per vlakje herhaalt. Pure arrays; src/treeModels.js maakt er
 * geometrie van. Geeft { pos, nor, uv, index } (Float32Array/Uint16Array).
 */
export function heartMesh(crown, k = TREE_FULL.heart, win = [0.35, 0.35, 0.65, 0.65], seg = 8, rings = 5) {
  const pos = [], nor = [], uv = [], index = [];
  const P = (i, j) => {
    const th = Math.PI * i / rings, ph = 2 * Math.PI * j / seg;
    const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
    return [[nx * crown.r * k, crown.cy + ny * crown.ry * k, nz * crown.r * k], [nx, ny, nz]];
  };
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const b = pos.length / 3;
    const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    const uvq = [[win[0], win[3]], [win[0], win[1]], [win[2], win[1]], [win[2], win[3]]];
    q.forEach(([p, n], m) => { pos.push(...p); nor.push(...n); uv.push(...uvq[m]); });
    index.push(b, b + 2, b + 1, b, b + 3, b + 2); // naar buiten gericht (CCW van buiten)
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), index: new Uint16Array(index) };
}
