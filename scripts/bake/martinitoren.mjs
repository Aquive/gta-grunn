// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Martinitoren (1469–1482, koperen bekroning 1627) en Martinikerk, Groningen. Bakken: node scripts/bake/martinitoren.mjs
// → public/models/martinitoren.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/martinitoren.md.
//
// Landmark-footprints 5103 (toren) en 5104 (kerk), OSM; geen BAG-schil. Eén knoop `martini` voor toren én kerk.
// Plaatsing: anker = midden van de westgevel van de toren (Grote Markt / Martinikerkhof), model-x = zuid langs die
// gevel, z = naar het westen. Alles wordt getekend in een *planframe* (u, y, v): u = oost langs de kerkas (0 = midden
// van de toren), v = zuid (loodrecht op de as), y omhoog vanaf de stoep bij de westgevel. Hoogtes uit AHN4 (DSM 0,5 m,
// tegel 935_2328) en Commons-foto's; zie de doc.
import { createKit, steppedProfile, rectProfile } from './kit.mjs';
import { bagPand, save } from './pandData.mjs';
import { bearingFromNormal } from '../../src/lib/panden.js';

export const TOREN_ID = '5103', KERK_ID = '5104';
const k = createKit();

// ───────── kleuren (Commons 54607578 / 120737402 zon, 117975842 luchtfoto; zie doc) ─────────
const C = {
  // ronde 2: donkerder en grijzer (foto's: verweerde Bentheimer, grijsbruin met bijna zwarte blokken)
  // ronde 3 (−20 %) was tegen de oude shader gekozen; herkleur 2026-12-24: steen ×1,6, baksteen ×1,4 lineair lichter (hex = kleur overdag)
  stone: '867d6e', stoneLight: '9b907f', stoneDark: '5e5850', stoneDeep: '48433d', stoneT1: 'aba08e',
  ashlar: ['827869', '746c5e', '8e8372', '59554c', '998e7a', '6a6358', '857b6a', '504b43'],
  louvre: '6e685f', void: '1d1c1a', copper: '5c8878', copperDark: '44695b', copperLight: '73a08e', paint: 'd9d5c9',
  gold: 'c9a043', clock: '1b1c1e', iron: '2a2b2d', dial: 'e9e4d6',
  brick: '915d4c', brickDark: '804f40', brickChoir: '8e5b49', plaster: 'e5e0d4', slate: '6d737a', lead: '5a5f64',
  glass: '35424a', sill: 'b5ad9c',
};

// ───────── planframe uit de torenfootprint ─────────
const fpT = bagPand(TOREN_ID).footprint;
const near = (fp, p) => fp.reduce((b, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b));
const NW = near(fpT, [103.5, -3.2]), NE = near(fpT, [118.4, -8.4]), SE = near(fpT, [124.3, 7.3]), SW = near(fpT, [108.9, 12.8]);
const len = Math.hypot(NE[0] - NW[0], NE[1] - NW[1]);
const U = [(NE[0] - NW[0]) / len, (NE[1] - NW[1]) / len]; // oost langs de kerkas
const V = [-U[1], U[0]]; // zuid
const CEN = [(NW[0] + NE[0] + SE[0] + SW[0]) / 4, (NW[1] + NE[1] + SE[1] + SW[1]) / 4];
const toPlan = (p) => { const d = [p[0] - CEN[0], p[1] - CEN[1]]; return [d[0] * U[0] + d[1] * U[1], d[0] * V[0] + d[1] * V[1]]; };
const uW = (toPlan(NW)[0] + toPlan(SW)[0]) / 2; // westgevel (plint) ≈ −8,05
const anker = [CEN[0] + U[0] * uW, CEN[1] + U[1] * uW];
const gevelPl = { anker: anker.map((a) => Math.round(a * 1000) / 1000), richting: bearingFromNormal([-U[0], -U[1]]), breedte: Math.round(Math.hypot(SW[0] - NW[0], SW[1] - NW[1]) * 1000) / 1000 };

// ───────── hulpfuncties ─────────
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

/** Spitsboog-contour: breedte w, onderkant yb, aanzet ys; `f` = straal / breedte (0,5 = rondboog, 1 = gelijkzijdig). */
function lancet(xc, yb, w, ys, { f = 0.8, n = 6 } = {}) {
  const h = w / 2, r = Math.max(h, f * w), pts = [[xc - h, yb], [xc + h, yb], [xc + h, ys]];
  const aTop = Math.acos((r - h) / r);
  for (let i = 1; i <= n; i++) { const a = (aTop * i) / n; pts.push([xc + h - r + r * Math.cos(a), ys + r * Math.sin(a)]); }
  for (let i = n - 1; i >= 1; i--) { const a = (aTop * i) / n; pts.push([xc - h + r - r * Math.cos(a), ys + r * Math.sin(a)]); }
  pts.push([xc - h, ys]);
  return dedupe(pts);
}
const apexOf = (w, ys, f = 0.8) => { const h = w / 2, r = Math.max(h, f * w); return ys + r * Math.sin(Math.acos((r - h) / r)); };
function dedupe(pts) { return pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); }

/** Polygoon (xy) knippen op y ∈ [y0, y1] (Sutherland–Hodgman, twee halfvlakken). */
function clipY(poly, y0, y1) {
  const clip = (pts, keep, cut) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ia = keep(a), ib = keep(b);
      if (ia) out.push(a);
      if (ia !== ib) { const t = (cut - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, cut]); }
    }
    return out;
  };
  return clip(clip(poly, (p) => p[1] >= y0, y0), (p) => p[1] <= y1, y1);
}

/**
 * Gemêleerde natuursteen (Bentheimer, verweerd: lichte en bijna zwarte blokken door elkaar): de contour in lagen van
 * `course` m, rechthoekige lagen in blokken van 1–2 m, elk een eigen tint uit C.ashlar. Alleen het voorvlak (z).
 */
function ashlar(poly, z, { course = 0.7, block = [1.0, 2.0] } = {}) {
  const ys = poly.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let y = y0; y < y1 - 1e-6; y += course) {
    const band = clipY(poly, y, Math.min(y + course, y1));
    if (band.length < 3) continue;
    const xs = band.map((p) => p[0]), bx0 = Math.min(...xs), bx1 = Math.max(...xs);
    const isRect = band.length === 4 && band.every((p) => Math.abs(p[0] - bx0) < 1e-6 || Math.abs(p[0] - bx1) < 1e-6);
    if (!isRect) { k.slab(band, z - 0.01, z, pick(C.ashlar), { sides: false }); continue; }
    let prev = bx0, first = Math.round((y - y0) / course) % 2 === 1;
    while (prev < bx1 - 1e-6) {
      let nx = prev + (block[0] + rnd() * (block[1] - block[0])) * (first ? 0.5 : 1);
      first = false;
      if (bx1 - nx < 0.4) nx = bx1;
      k.slab(rect(prev, y, nx, Math.min(y + course, y1)), z - 0.01, z, pick(C.ashlar), { sides: false });
      prev = nx;
    }
  }
}

/** Werk in een gevelvlak: oorsprong op plan-punt (u, v) op de grond, lokale z = buitennormaal (nu, nv), x = rechts. */
function face(u, v, nu, nv, fn) { return k.at({ x: u, z: v, yaw: Math.atan2(nu, nv) }, fn); }
/** Vlak met gegeven punten (plan of lokaal), omgekeerd als de normaal niet naar `hint` wijst. */
function quad(pts, colour, hint) {
  const n = newell(pts);
  k.add(n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? [...pts].reverse() : pts, [pts.map((_, i) => i)], colour);
}
function newell(pts) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return [x, y, z];
}
/** Regelmatig prisma (n zijden, apothema a) met platte normalen; `phase` 0 = vlak naar +u. */
function prism(n, a, y0, y1, colour, { top = true, bottom = false, topColour = colour, cx = 0, cz = 0, phase = 0 } = {}) {
  const R = a / Math.cos(Math.PI / n), P = (i, y) => { const t = phase + Math.PI / n + (2 * Math.PI * i) / n; return [cx + R * Math.cos(t), y, cz + R * Math.sin(t)]; };
  for (let i = 0; i < n; i++) {
    const t = phase + Math.PI / n + (2 * Math.PI * (i + 0.5)) / n;
    quad([P(i, y0), P(i + 1, y0), P(i + 1, y1), P(i, y1)], colour, [Math.cos(t), 0, Math.sin(t)]);
  }
  if (top) quad(Array.from({ length: n }, (_, i) => P(i, y1)), topColour, [0, 1, 0]);
  if (bottom) quad(Array.from({ length: n }, (_, i) => P(i, y0)), colour, [0, -1, 0]);
}
/** Piramide/spits (n zijden) op (x, y, z) met straal r en hoogte h. */
function spire(x, y, z, r, h, colour, { n = 4, phase = Math.PI / 4 } = {}) {
  const P = (i) => { const t = phase + (2 * Math.PI * i) / n; return [x + r * Math.cos(t), y, z + r * Math.sin(t)]; };
  for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1), m = [(a[0] + b[0]) / 2 - x, 0.3, (a[2] + b[2]) / 2 - z]; quad([a, b, [x, y + h, z]], colour, m); }
}
/** Pinakel: vierkante schacht (s), kraagje en spits; totale hoogte h. Lokaal of plan, afhankelijk van de context. */
function pinnacle(x, y, z, s, h, colour = C.stoneLight) {
  const hs = h * 0.42;
  k.mat('natuursteen').block(x - s / 2, y, z - s / 2, x + s / 2, y + hs, z + s / 2, colour);
  k.block(x - s * 0.62, y + hs, z - s * 0.62, x + s * 0.62, y + hs + s * 0.25, z + s * 0.62, C.stone);
  spire(x, y + hs + s * 0.25, z, s * 0.62 * Math.SQRT2, h - hs - s * 0.25, colour, { n: 4, phase: Math.PI / 4 });
  // hogels (crockets) als kleine uitsteeksels halverwege de spits
  const yc = y + hs + s * 0.25 + (h - hs) * 0.35;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.block(x + dx * s * 0.3 - 0.06, yc, z + dz * s * 0.3 - 0.06, x + dx * s * 0.55 + 0.06, yc + 0.18, z + dz * s * 0.55 + 0.06, colour);
}
/** Doorbroken balustrade in een gevelvlak: x0..x1, onderkant y, hoogte h; vierpassen als achthoekige gaten. */
function balustrade(x0, x1, y, h, z0, z1, colour, { pitch = 0.95 } = {}) {
  const holes = [], n = Math.max(1, Math.floor((x1 - x0 - 0.3) / pitch));
  const step = (x1 - x0) / n, r = Math.min(step, h) * 0.32;
  for (let i = 0; i < n; i++) {
    const cx = x0 + step * (i + 0.5), cy = y + h * 0.48;
    holes.push(Array.from({ length: 8 }, (_, j) => [cx + r * Math.cos((Math.PI * j) / 4 + Math.PI / 8), cy + r * Math.sin((Math.PI * j) / 4 + Math.PI / 8)]));
  }
  k.slab(rect(x0, y, x1, y + h), z0, z1, colour, { holes, back: true });
  k.block(x0, y + h, z0 - 0.05, x1, y + h + 0.14, z1 + 0.05, C.stone); // dekplaat
}

// ═════════════════════════════ TOREN ═════════════════════════════
// Geledingen (AHN-DSM: dakranden op 40, 57 en 70 m; Commons 23552293 frontaal: geleding 1 tot 15,1 m).
// Halve breedtes hu (langs u, west/oostgevel breedte = 2·hv) en hv.
const T = [
  { y0: 0, y1: 15.1, hu: 7.35, hv: 7.65 }, // portaalgeleding
  { y0: 15.1, y1: 40.0, hu: 7.35, hv: 7.65 }, // hoge spitsboognissen, galmgaten
  { y0: 40.0, y1: 57.0, hu: 6.5, hv: 6.7 }, // spitsboognissen, galmgaten, zonnewijzer (zuid)
  { y0: 57.0, y1: 70.0, hu: 5.45, hv: 5.55 }, // uurwerkgeleding
];
const SIDES = [ // buitennormaal, afstand, gevelbreedte (lokale x), naam
  { n: [-1, 0], d: (t) => t.hu, w: (t) => 2 * t.hv, name: 'west' },
  { n: [0, 1], d: (t) => t.hv, w: (t) => 2 * t.hu, name: 'zuid' },
  { n: [1, 0], d: (t) => t.hu, w: (t) => 2 * t.hv, name: 'oost' },
  { n: [0, -1], d: (t) => t.hv, w: (t) => 2 * t.hu, name: 'noord' },
];
const inFace = (t, s, fn) => face(s.n[0] * s.d(t), s.n[1] * s.d(t), s.n[0], s.n[1], () => fn(s.w(t)));

/**
 * Gemêleerd muurvlak met gaten: in lagen gesneden, elk stuk tussen twee gaten volgt de gatcontour exact en krijgt een
 * eigen tint (de verweerde Bentheimer is overal vlekkerig, niet alleen in de nissen). Dagkanten apart (reveal).
 */
function mottledWall(x0, x1, y0, y1, holes, { course = 0.8, block = [1.0, 2.2] } = {}) {
  const breaks = new Set([y0, y1]);
  for (const h of holes) { const ys = h.map((p) => p[1]); breaks.add(Math.min(...ys)); breaks.add(Math.max(...ys)); }
  const stops = [...breaks].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b), cuts = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const n = Math.max(1, Math.round((stops[i + 1] - stops[i]) / course));
    for (let j = 0; j < n; j++) cuts.push([stops[i] + ((stops[i + 1] - stops[i]) * j) / n, stops[i] + ((stops[i + 1] - stops[i]) * (j + 1)) / n]);
  }
  for (const [ya, yb] of cuts) {
    const hs = [];
    for (const h of holes) {
      const c = clipY(h, ya, yb);
      if (c.length < 3) continue;
      const xs = c.map((p) => p[0]), xc = (Math.min(...xs) + Math.max(...xs)) / 2;
      const top = Math.max(...c.map((p) => p[1])), bot = Math.min(...c.map((p) => p[1]));
      if (top - bot < 1e-4) continue;
      const chain = (sg) => { const q = c.filter((p) => (p[0] - xc) * sg >= -1e-9).sort((a, b) => a[1] - b[1] || (a[0] - b[0]) * sg); if (q[q.length - 1][1] < yb - 1e-6) q.push([xc, yb]); return q; };
      hs.push({ xc, L: chain(-1), R: chain(1) });
    }
    hs.sort((a, b) => a.xc - b.xc);
    let leftEdge = [[x0, ya], [x0, yb]];
    const emit = (poly) => {
      const xs = poly.map((p) => p[0]), w = Math.max(...xs) - Math.min(...xs);
      const isRect = poly.length === 4 && w > block[1] * 1.3;
      if (!isRect) { k.slab(poly, -0.01, 0, pick(C.ashlar), { sides: false }); return; }
      const a = Math.min(...xs), b = Math.max(...xs);
      let prev = a, first = Math.round((ya - y0) / course) % 2 === 1;
      while (prev < b - 1e-6) { let nx = prev + (block[0] + rnd() * (block[1] - block[0])) * (first ? 0.5 : 1); first = false; if (b - nx < 0.4) nx = b; k.slab(rect(prev, ya, nx, yb), -0.01, 0, pick(C.ashlar), { sides: false }); prev = nx; }
    };
    for (const h of hs) {
      // stuk van de vorige rand tot de linkerketen van dit gat: vorige rand omhoog, deze keten omlaag
      emit(dedupe([...leftEdge, ...[...h.L].reverse()]));
      leftEdge = h.R;
    }
    emit(dedupe([...leftEdge, [x1, yb], [x1, ya]]));
  }
}
/** Dagkanten van een gat (zijvlakken naar binnen gericht), z0..z1; de onderkant (vlakke dorpel) naar boven. */
function reveal(poly, z0, z1, colour) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
    if (l < 1e-6) continue;
    const c = [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    quad([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], colour, [c[0] - mid[0], c[1] - mid[1], 0]);
  }
}

/** Muurvlak van een geleding met spitsboognissen (holes) en gemêleerde nisachterwand. */
function tierWall(W, y0, y1, niches, { depth = 0.55, colour = C.stone, inset = 0.65 } = {}) {
  k.mat('natuursteen');
  const holes = niches.map((n) => lancet(n.x, n.yb, n.w, n.ys, { f: n.f ?? 0.75 }));
  mottledWall(-W / 2 + inset, W / 2 - inset, y0, y1, holes);
  for (const h of holes) reveal(h, -0.7, 0, C.stoneDark);
  void colour;
  for (const n of niches) {
    if (n.open) continue;
    ashlar(lancet(n.x, n.yb, n.w, n.ys, { f: n.f ?? 0.75 }), -depth, { course: n.course ?? 0.8 });
  }
}

/** Profiel rond een nis: band iets uit het muurvlak (archivolt). */
function nicheRim(n, band = 0.22) {
  const outer = lancet(n.x, n.yb, n.w + 2 * band, n.ys, { f: ((n.f ?? 0.75) * n.w + band) / (n.w + 2 * band) });
  k.mat('natuursteen').slab(outer, 0, 0.12, C.stoneLight, { holes: [lancet(n.x, n.yb, n.w, n.ys, { f: n.f ?? 0.75 })], sides: true });
}

/** Tracering in een nis: middenstijl, tussendorpels, twee kopjes. */
function tracery(n, z, { transoms = 2, colour = C.stoneLight } = {}) {
  k.mat('natuursteen');
  const top = n.ys + 0.15;
  k.block(n.x - 0.09, n.yb, z, n.x + 0.09, top, z + 0.16, colour);
  for (let i = 1; i <= transoms; i++) { const y = n.yb + ((n.ys - n.yb) * i) / (transoms + 1); k.block(n.x - n.w / 2, y - 0.08, z, n.x + n.w / 2, y + 0.08, z + 0.14, colour); }
  for (const s of [-1, 1]) { // kleine spitsboogkopjes onder de aanzet
    const xc = n.x + (s * n.w) / 4, w = n.w / 2 - 0.2;
    k.slab(lancet(xc, n.ys - 0.9, w + 0.24, n.ys - 0.3, { f: 0.7, n: 4 }), z, z + 0.12, colour, { holes: [lancet(xc, n.ys - 0.9, w, n.ys - 0.3, { f: 0.7, n: 4 })], sides: false });
  }
}

/** Galmgat: donkere opening met brede galmborden (geen dunne lamellen: die flikkeren van ver). */
function louvre(x, yb, yt, w, z) {
  k.mat('natuursteen').block(x - w / 2, yb, z + 0.04, x + w / 2, yt, z + 0.05, C.void);
  k.mat('schrijnwerk');
  for (let y = yb + 0.3; y < yt - 0.4; y += 1.15) k.add([[x - w / 2, y, z + 0.07], [x + w / 2, y, z + 0.07], [x + w / 2, y + 0.55, z + 0.42], [x - w / 2, y + 0.55, z + 0.42]], [[0, 1, 2, 3]], C.louvre);
  k.mat('natuursteen');
  for (let y = yb + 2.8; y < yt - 1; y += 3.2) k.block(x - w / 2, y - 0.12, z + 0.05, x + w / 2, y + 0.12, z + 0.45, C.stoneLight); // tussendorpels
  k.block(x - w / 2 - 0.15, yb - 0.15, z + 0.05, x + w / 2 + 0.15, yb, z + 0.5, C.stoneLight);
}

/** Kroonlijst + friesband + balustrade rond een geledingtop (in planframe). */
function tierTop(t, { balH = 1.05, over = 0.55, frieze = true } = {}) {
  k.mat('natuursteen');
  // friesband met boogjes (gelaagd profiel) per zijde, kroonlijst als blok rondom (= vloer van de omloop)
  if (frieze) for (const s of SIDES) inFace(t, s, (W) => {
    k.ledge(-W / 2 - 0.35, W / 2 + 0.35, t.y1 - 1.3, steppedProfile([[0.18, 0.25], [0.3, 0.35], [0.42, 0.2]]), C.stoneLight, { ends: false });
    // spitsboogjesfries onder de kroonlijst
    const m = Math.floor(W / 0.95), st = W / m;
    for (let i = 0; i < m; i++) k.slab(lancet(-W / 2 + st * (i + 0.5), t.y1 - 0.5 - 0.62, st - 0.18, t.y1 - 0.85, { f: 0.7, n: 3 }), 0.47, 0.5, C.stoneDark, { sides: false });
  });
  k.block(-t.hu - over, t.y1 - 0.55, -t.hv - over, t.hu + over, t.y1, t.hv + over, C.stone);
  k.block(-t.hu - over + 0.05, t.y1 - 0.56, -t.hv - over + 0.05, t.hu + over - 0.05, t.y1 - 0.55, t.hv + over - 0.05, C.stoneDark); // onderkant
  if (balH > 0) for (const s of SIDES) inFace(t, s, (W) => balustrade(-W / 2 - over + 0.25, W / 2 + over - 0.25, t.y1, balH, over - 0.3, over - 0.05, C.stoneLight));
  // waterspuwers op de hoeken
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const x = su * (t.hu + over), z = sv * (t.hv + over);
    k.at({ x, y: t.y1 - 0.9, z, yaw: Math.atan2(su, sv) }, () => { k.block(-0.18, 0, -0.6, 0.18, 0.32, 0.9, C.stoneDark); k.block(-0.22, 0.1, 0.75, 0.22, 0.45, 1.1, C.stoneDark); });
  }
}

/** Hoekpijlers van een geleding (diagonaal versterkt) met pinakels erboven. */
function cornerPiers(t, s = 1.4, out = 0.3, y0 = t.y0, top = 4.5) {
  k.mat('natuursteen');
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const x = su * (t.hu + out - s / 2), z = sv * (t.hv + out - s / 2);
    k.block(x - s / 2, y0, z - s / 2, x + s / 2, t.y1 - 0.55, z + s / 2, C.stone);
    // versnijdingen (waterslagen) halverwege
    for (const yy of [y0 + (t.y1 - y0) * 0.35, y0 + (t.y1 - y0) * 0.7]) k.block(x - s / 2 - 0.08, yy, z - s / 2 - 0.08, x + s / 2 + 0.08, yy + 0.3, z + s / 2 + 0.08, C.stoneLight);
    if (top) pinnacle(su * (t.hu + 0.55 - 0.45), t.y1, sv * (t.hv + 0.55 - 0.45), 0.8, top);
  }
}

k.node('martini');
k.at({ x: 0, z: uW, yaw: Math.PI / 2 }, () => {
  // ── plint (footprint 16,0 × 16,8 m) en voetgeleding ──
  const pu = -uW, pv = Math.hypot(SW[0] - NW[0], SW[1] - NW[1]) / 2;
  const t0 = T[0];
  const door = lancet(0, -0.2, 2.2, 3.4, { f: 0.55 }); // doorgang west → oost, 2,2 × 4,6 m
  for (const s of SIDES) inFace(t0, s, (W) => {
    const ew = s.name === 'west' || s.name === 'oost', west = s.name === 'west';
    const ext = ew ? pu - t0.hu : pv - t0.hv, W2 = ew ? pv : pu;
    k.mat('natuursteen');
    const pieces = (x0, x1, y0, y1) => { // rechthoek, op de westgevel in tweeën gesneden door de doorgang
      if (!west) return [rect(x0, y0, x1, y1)];
      const cut = clipY(door, y0, y1);
      const side = (sg) => cut.filter((p) => p[0] * sg >= -1e-6).sort((a, b) => a[1] - b[1]);
      return [[[x0, y0], ...side(-1).map((p) => [Math.min(p[0], -0.01), p[1]]), [x0, y1]].reverse(), [[x1, y0], [x1, y1], ...side(1).map((p) => [Math.max(p[0], 0.01), p[1]]).reverse()].reverse()];
    };
    for (const o of pieces(-W2, W2, -1, 1.35)) k.slab(o, -0.7, ext, C.stoneDark);
    for (const [a, b] of west ? [[-W2, -1.1], [1.1, W2]] : [[-W2, W2]]) k.ledge(a, b, 1.35, [[ext - 0.3, 0], [ext, 0], [ext - 0.3, 0.28]], C.stoneDark, { ends: false });
    for (const o of pieces(-W / 2 - 0.45, W / 2 + 0.45, 1.35, 3.9)) k.slab(o, -0.7, 0.45, C.stoneT1);
    for (const [a, b] of west ? [[-W / 2 - 0.45, -1.1], [1.1, W / 2 + 0.45]] : [[-W / 2 - 0.45, W / 2 + 0.45]]) k.ledge(a, b, 3.9, [[0, 0], [0.45, 0], [0.45, 0.06], [0, 0.42]], C.stoneLight, { ends: false });
    if (west) { k.slab(door, -3.5, Math.max(ext, 0.45), C.stoneDark, { sides: true }); k.slab(door, -3.5, -3.49, C.void, { sides: false }); }
  });
  k.block(-t0.hu, 3.8, -t0.hv, t0.hu, 3.9, t0.hv, C.stoneDark); // vloer (dicht van boven)

  // ── geleding 1: portaal (west), blinde nissen, boogjesfries, kroonlijst met waterspuwers ──
  for (const s of SIDES) inFace(t0, s, (W) => {
    const west = s.name === 'west', oost = s.name === 'oost';
    if (oost) { k.mat('natuursteen').slab(rect(-W / 2 + 0.65, 3.9, W / 2 - 0.65, t0.y1), -0.7, 0, C.stoneT1); return; }
    const niches = west
      ? [{ x: -3.9, yb: 4.6, w: 2.0, ys: 11.2, f: 0.8 }, { x: 3.9, yb: 4.6, w: 2.0, ys: 11.2, f: 0.8 }]
      : [{ x: -3.6, yb: 4.6, w: 2.4, ys: 10.6, f: 0.8 }, { x: 0, yb: 4.6, w: 2.4, ys: 10.6, f: 0.8 }, { x: 3.6, yb: 4.6, w: 2.4, ys: 10.6, f: 0.8 }];
    const holes = niches.map((n) => lancet(n.x, n.yb, n.w, n.ys, { f: n.f }));
    const frieze = [];
    const m = 15, st = (W - 1.3) / m;
    for (let i = 0; i < m; i++) frieze.push(lancet(-W / 2 + 0.65 + st * (i + 0.5), 12.4, st - 0.16, 13.9, { f: 0.7, n: 3 }));
    if (west) holes.push(lancet(0, 3.9, 5.2, 10.6, { f: 0.6 }));
    const fr = west ? frieze.filter((h) => Math.abs(h[0][0] + (h[1][0] - h[0][0]) / 2) > 3.4) : frieze;
    k.mat('natuursteen').slab(rect(-W / 2 + 0.65, 3.9, W / 2 - 0.65, t0.y1), -0.7, 0, C.stoneT1, { holes: [...holes, ...fr] });
    for (const h of fr) k.slab(h, -0.7, -0.16, C.stoneDark, { sides: false });
    for (const n of niches) {
      k.slab(lancet(n.x, n.yb, n.w, n.ys, { f: n.f }), -0.7, -0.45, C.stoneT1, { sides: false });
      k.block(n.x - 0.07, n.yb, -0.45, n.x + 0.07, n.ys + 0.6, -0.3, C.stoneLight); // middenstijl
      // visblaas-tracering in de kop als twee kleine boogjes
      for (const sx of [-1, 1]) k.slab(lancet(n.x + sx * n.w / 4, n.ys - 0.2, n.w / 2 - 0.05, n.ys + 0.3, { f: 0.7, n: 3 }), -0.45, -0.33, C.stoneLight, { holes: [lancet(n.x + sx * n.w / 4, n.ys - 0.2, n.w / 2 - 0.3, n.ys + 0.3, { f: 0.7, n: 3 })], sides: false });
      // kielboog (accolade) met hogels boven de nis
      const ap = apexOf(n.w, n.ys, n.f);
      k.ledgeAlong(n.x - n.w / 2 - 0.3, n.ys, n.x, ap + 1.0, rectProfile(0.18, 0.2), C.stoneLight);
      k.ledgeAlong(n.x, ap + 1.0, n.x + n.w / 2 + 0.3, n.ys, rectProfile(0.18, 0.2), C.stoneLight);
      pinnacle(n.x, ap + 0.95, 0.1, 0.22, 0.9);
    }
    if (west) {
      // portaal: diepe spitsboog (5,2 m, top 13,8 m) met drie lancetvensters, beelden, deur 2,2 × 4,4 m
      const P = { x: 0, w: 5.2, ys: 10.6, f: 0.6 }, ap = apexOf(P.w, P.ys, P.f);
      for (let i = 0; i < 3; i++) { // getrapte dagkanten (archivolten)
        const w = P.w - i * 0.5, z = -0.25 - i * 0.28;
        k.slab(lancet(0, 3.9, w, P.ys, { f: (P.f * P.w - i * 0.25) / w }), z - 0.28, z, i % 2 ? C.stoneLight : C.stoneT1, { holes: [lancet(0, 3.9, w - 0.5, P.ys, { f: (P.f * P.w - i * 0.25 - 0.25) / (w - 0.5) })], sides: true });
      }
      k.slab(lancet(0, 3.9, 3.7, P.ys, { f: (P.f * P.w - 0.75) / 3.7 }), -1.4, -1.1, C.stoneT1, { holes: [0, 1, 2].map((i) => lancet((i - 1) * 0.78, 6.0, 0.52, 10.2, { f: 0.7, n: 4 })), sides: false });
      for (let i = 0; i < 3; i++) k.block((i - 1) * 0.78 - 0.26, 6.0, -1.45, (i - 1) * 0.78 + 0.26, 10.5, -1.4, C.void);
      for (const [x, y] of [[-0.9, 10.3], [0, 10.9], [0.9, 10.3]]) { // beelden (Bernlef, Sint-Maarten, Agricola; 1940)
        k.block(x - 0.25, y - 0.15, -1.1, x + 0.25, y, -0.8, C.stoneLight);
        k.block(x - 0.17, y, -1.05, x + 0.17, y + 1.35, -0.85, C.stoneLight);
        k.block(x - 0.11, y + 1.35, -1.02, x + 0.11, y + 1.6, -0.88, C.stoneLight);
      }
      k.block(-1.9, 3.9, -1.4, 1.9, 4.9, -1.1, C.stoneT1); // borstwering boven de doorgang
      // kielboog met hogels en kruisbloem boven het portaal (tot 14,6 m)
      k.ledgeAlong(-3.1, P.ys - 0.3, 0, ap + 0.8, rectProfile(0.22, 0.24), C.stoneLight);
      k.ledgeAlong(0, ap + 0.8, 3.1, P.ys - 0.3, rectProfile(0.22, 0.24), C.stoneLight);
      for (let i = 1; i <= 4; i++) for (const sx of [-1, 1]) { const tt = i / 5, x = sx * 3.1 * (1 - tt), y = P.ys - 0.3 + (ap + 0.8 - P.ys + 0.3) * tt; k.block(x - 0.12, y + 0.15, 0.05, x + 0.12, y + 0.45, 0.3, C.stoneLight); }
      pinnacle(0, ap + 0.75, 0.12, 0.3, 1.1);
      for (const sx of [-1, 1]) pinnacle(sx * 3.15, 8.0, 0.12, 0.35, 4.2);
    }
  });
  cornerPiers(T[0], 1.3, 0.3, 3.9, 0);
  tierTop(T[0], { balH: 0, over: 0.3, frieze: false });

  // ── geleding 2 (15,1–40 m): drie hoge nissen per zijde, middelste met galmgaten ──
  const t1 = T[1];
  for (const s of SIDES) inFace(t1, s, (W) => {
    const hw = W / 2, side = (hw - 1.5 - 2.5 - 0.5) / 2 + 2.5 + 0.5; // tussen pilaster (±2,5) en hoekpijler
    const sw = hw - 1.5 - 3.0 - 0.35;
    const niches = [{ x: -side - 0.05, yb: 17.6, w: sw, ys: 35.2 }, { x: 0, yb: 17.6, w: 3.6, ys: 35.0 }, { x: side + 0.05, yb: 17.6, w: sw, ys: 35.2 }];
    tierWall(W, t1.y0, t1.y1 - 0.55, niches);
    for (const n of niches) nicheRim(n);
    for (const [i, n] of niches.entries()) {
      if (i === 1 && s.name !== 'oost') { louvre(0, 20.0, 33.8, 1.3, -0.55); k.mat('natuursteen').block(-1.8, 17.6, -0.55, -0.65, 34.2, -0.45, C.stoneLight); k.block(0.65, 17.6, -0.55, 1.8, 34.2, -0.45, C.stoneLight); }
      else tracery(n, -0.55, { transoms: 3 });
    }
    // ontlastingsbogen onder de nissen (15,4–17,4 m)
    for (const x of [-side, side]) k.mat('natuursteen').arch(x, 15.6, sw + 0.4, 1.5, 0.28, 0, 0.1, C.stoneLight);
    // pilasters op ±2,5 m met pinakels boven de balustrade
    for (const x of [-2.5, 2.5]) {
      k.block(x - 0.45, t1.y0, 0, x + 0.45, t1.y1 - 0.55, 0.32, C.stone);
      for (const yy of [22, 29.5, 36]) k.block(x - 0.55, yy, 0, x + 0.55, yy + 0.3, 0.42, C.stoneLight);
      pinnacle(x, t1.y1 + 0.1, 0.25, 0.55, 3.6);
    }
  });
  cornerPiers(t1, 1.6, 0.35, t1.y0, 5.2);
  tierTop(t1);

  // ── geleding 3 (40–57 m) ──
  const t2 = T[2];
  for (const s of SIDES) inFace(t2, s, (W) => {
    const hw = W / 2, sw = hw - 1.3 - 2.7 - 0.3;
    const niches = [{ x: -(2.75 + sw / 2), yb: 41.4, w: sw, ys: 53.0 }, { x: 0, yb: 41.4, w: 3.4, ys: 52.8 }, { x: 2.75 + sw / 2, yb: 41.4, w: sw, ys: 53.0 }];
    tierWall(W, t2.y0, t2.y1 - 0.55, niches);
    for (const n of niches) nicheRim(n, 0.2);
    for (const [i, n] of niches.entries()) {
      if (i === 1) louvre(0, 43.0, 52.4, 1.25, -0.55);
      else tracery(n, -0.55, { transoms: 2 });
    }
    for (const x of [-2.25, 2.25]) { k.mat('natuursteen').block(x - 0.4, t2.y0, 0, x + 0.4, t2.y1 - 0.55, 0.3, C.stone); pinnacle(x, t2.y1 + 0.1, 0.2, 0.5, 3.2); }
    if (s.name === 'zuid') { // zonnewijzer ANNO DOMINI 1586 (Commons 120737402): wit vlak met gouden wijzer
      const x = 2.75 + sw / 2;
      k.mat('schrijnwerk').block(x - 0.95, 42.2, -0.5, x + 0.95, 45.0, -0.4, C.dial);
      k.mat('ijzer').add([[x, 44.6, -0.39], [x + 0.05, 42.9, -0.39], [x + 0.05, 44.6, 0.4]], [[0, 1, 2]], C.gold);
      k.add([[x, 44.6, -0.39], [x + 0.05, 44.6, 0.4], [x + 0.05, 42.9, -0.39]], [[0, 1, 2]], C.gold);
    }
  });
  cornerPiers(t2, 1.3, 0.3, t2.y0, 0);
  tierTop(t2);
  // hoektorentjes op 57 m (Commons 120737402): schacht 1,3 m tot 60,5 m, spits tot ~64 m
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const x = su * (t2.hu + 0.05), z = sv * (t2.hv + 0.05);
    k.mat('natuursteen').block(x - 0.65, 57, z - 0.65, x + 0.65, 60.4, z + 0.65, C.stone);
    k.block(x - 0.8, 60.4, z - 0.8, x + 0.8, 60.75, z + 0.8, C.stoneLight);
    spire(x, 60.75, z, 0.95, 3.4, C.stoneLight, { n: 4, phase: Math.PI / 4 });
    k.rod([x, 64.1, z], [x, 64.6, z], 0.08, C.stoneLight, { n: 4 });
    for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pinnacle(x + dx * 0.75, 57, z + dz * 0.75, 0.25, 2.2);
  }

  // ── geleding 4 (57–70 m): uurwerk ──
  const t3 = T[3];
  for (const s of SIDES) inFace(t3, s, (W) => {
    const hw = W / 2, sw = 1.9;
    const niches = [{ x: -3.25, yb: 58.4, w: sw, ys: 66.0 }, { x: 0, yb: 58.4, w: 2.5, ys: 65.8, open: true }, { x: 3.25, yb: 58.4, w: sw, ys: 66.0 }];
    tierWall(W, t3.y0, t3.y1 - 0.55, niches, { inset: 0.55 });
    for (const n of niches) nicheRim(n, 0.2);
    tracery(niches[0], -0.55, { transoms: 2 }); tracery(niches[2], -0.55, { transoms: 2 });
    // open middenboog: donkere klokkenkamer met tracering in de kop
    const o = niches[1];
    k.mat('natuursteen').slab(lancet(0, o.yb, o.w, o.ys), -0.7, -0.69, C.void, { sides: false });
    k.block(-0.08, o.yb, -0.5, 0.08, o.ys, -0.35, C.stoneLight);
    for (const sx of [-1, 1]) k.slab(lancet(sx * 0.62, o.ys - 0.4, 1.2, o.ys + 0.1, { f: 0.7, n: 3 }), -0.5, -0.38, C.stoneLight, { holes: [lancet(sx * 0.62, o.ys - 0.4, 0.95, o.ys + 0.1, { f: 0.7, n: 3 })], sides: false });
    k.slab(Array.from({ length: 10 }, (_, i) => [0.55 * Math.cos(i * Math.PI / 5), apexOf(o.w, o.ys) - 0.75 + 0.55 * Math.sin(i * Math.PI / 5)]), -0.5, -0.38, C.stoneLight, { holes: [Array.from({ length: 10 }, (_, i) => [0.38 * Math.cos(i * Math.PI / 5), apexOf(o.w, o.ys) - 0.75 + 0.38 * Math.sin(i * Math.PI / 5)])], sides: false });
    // uurwerk: zwarte wijzerplaat Ø 3,5 m met gouden ring, cijfers (blokjes) en wijzers; midden op 62,3 m
    const cy = 62.3, R = 1.75;
    k.at({ x: 0, y: cy, z: 0.18, roll: 0 }, () => {
      k.mat('schrijnwerk').slab(Array.from({ length: 24 }, (_, i) => [R * Math.cos((i * Math.PI) / 12), R * Math.sin((i * Math.PI) / 12)]), -0.2, 0, C.clock);
      k.mat('ijzer').slab(Array.from({ length: 24 }, (_, i) => [(R + 0.12) * Math.cos((i * Math.PI) / 12), (R + 0.12) * Math.sin((i * Math.PI) / 12)]), -0.2, 0.04, C.gold, { holes: [Array.from({ length: 24 }, (_, i) => [(R - 0.05) * Math.cos((i * Math.PI) / 12), (R - 0.05) * Math.sin((i * Math.PI) / 12)])], sides: false });
      for (let h = 0; h < 12; h++) { const a = (h * Math.PI) / 6; k.at({ roll: -a }, () => k.block(-0.09, R - 0.5, 0, 0.09, R - 0.15, 0.04, C.gold)); }
      k.at({ roll: -2.0 }, () => k.block(-0.07, -0.15, 0.04, 0.07, 1.05, 0.08, C.gold)); // uurwijzer
      k.at({ roll: 0.9 }, () => k.block(-0.05, -0.2, 0.08, 0.05, 1.5, 0.11, C.gold)); // minuutwijzer
    });
    k.mat('natuursteen');
    for (const x of [-1.95, 1.95]) k.block(x - 0.3, t3.y0, 0, x + 0.3, t3.y1 - 0.55, 0.25, C.stone);
  });
  cornerPiers(t3, 1.1, 0.25, t3.y0, 3.0);
  tierTop(t3, { balH: 0.95, over: 0.4 });

  // ═══ koperen bekroning (1627): twee open achtkantige lantaarns, kroon, bol en windvaan (paard) ═══
  k.mat('schrijnwerk');
  const lantern = (a, y0, y1, { arches = 2, rail = true } = {}) => {
    const side = 2 * a * Math.tan(Math.PI / 8);
    prism(8, a - 1.1, y0, y1, C.void, { top: false }); // klokkenkooi in de schaduw
    for (let i = 0; i < 8; i++) {
      const t = (Math.PI * i) / 4;
      face(a * Math.cos(t), a * Math.sin(t), Math.cos(t), Math.sin(t), () => {
        const hs = side / 2 + 0.02, aw = arches === 2 ? (side - 0.55 - 0.25) / 2 : side - 0.6;
        const xs = arches === 2 ? [-(aw / 2 + 0.125), aw / 2 + 0.125] : [0];
        const holes = xs.map((x) => lancet(x, y0 + 0.55, aw, y1 - 0.75 - aw * 0.55, { f: 0.55, n: 5 }));
        k.slab(rect(-hs, y0, hs, y1), -0.12, 0.05, C.copper, { holes, back: true });
        if (rail) for (const x of xs) k.block(x - aw / 2, y0 + 0.55, -0.05, x + aw / 2, y0 + 1.25, 0.0, C.copperDark); // borstwering
        k.block(-hs, y0, 0.05, -hs + 0.28, y1, 0.22, C.copperLight); // hoekpilaster
      });
    }
  };
  prism(8, 4.0, 69.9, 70.55, C.copperDark);
  lantern(3.75, 70.55, 76.9, { arches: 2 }); // ronde 3: lantaarns ~12 % hoger (Commons 54607578)
  prism(8, 4.05, 76.9, 77.4, C.copper, { bottom: true });
  prism(8, 4.35, 77.4, 77.8, C.copperDark, { bottom: true });
  const galerij = (a, y, h) => { // witgeschilderde balustrade met spijlen
    for (let i = 0; i < 8; i++) {
      const t = (Math.PI * i) / 4, side = 2 * a * Math.tan(Math.PI / 8);
      face(a * Math.cos(t), a * Math.sin(t), Math.cos(t), Math.sin(t), () => {
        const n = Math.max(2, Math.round(side / 0.42)), st = side / n, holes = [];
        for (let j = 0; j < n; j++) holes.push(rect(-side / 2 + st * j + 0.09, y + 0.15, -side / 2 + st * (j + 1) - 0.09, y + h - 0.14));
        k.slab(rect(-side / 2, y, side / 2, y + h), -0.06, 0.06, C.paint, { holes, back: true });
      });
    }
  };
  galerij(4.25, 77.8, 1.05);
  for (let i = 0; i < 8; i += 2) { // obeliskjes op de hoeken van de omloop
    const t = (Math.PI * (i + 0.5)) / 4, R = 4.25 / Math.cos(Math.PI / 8);
    const x = R * Math.cos(t), z = R * Math.sin(t);
    k.block(x - 0.22, 77.8, z - 0.22, x + 0.22, 79.0, z + 0.22, C.paint);
    spire(x, 79.0, z, 0.22, 1.5, C.paint, { n: 4, phase: Math.PI / 4 });
  }
  lantern(2.55, 77.8, 84.0, { arches: 1, rail: false });
  prism(8, 2.85, 84.0, 84.5, C.copper, { bottom: true });
  prism(8, 3.05, 84.5, 84.8, C.copperDark, { bottom: true });
  galerij(2.95, 84.8, 0.85);
  // kroon: trommel, acht gebogen ribben, kap
  prism(8, 1.45, 84.8, 86.1, C.copper);
  k.turned(0, 86.1, 0, [[0, 0.4], [4.5, 0.3]], C.copperDark, { n: 8 });
  const rib = [[1.35, 86.1], [1.95, 86.8], [2.2, 87.8], [2.15, 88.9], [1.75, 89.9], [1.05, 90.45], [0.45, 90.7]];
  for (let i = 0; i < 8; i++) {
    const t = (Math.PI * (i + 0.5)) / 4;
    for (let j = 0; j < rib.length - 1; j++) k.rod([rib[j][0] * Math.cos(t), rib[j][1], rib[j][0] * Math.sin(t)], [rib[j + 1][0] * Math.cos(t), rib[j + 1][1], rib[j + 1][0] * Math.sin(t)], 0.16, C.copper, { n: 5, caps: false });
  }
  k.turned(0, 90.45, 0, [[0, 0.75], [0.35, 0.7], [0.75, 0.42], [1.0, 0.22], [1.6, 0.15]], C.copper, { n: 10 });
  // gouden kroontje/bol, spil, kruis, paard (Sint-Maarten), top 97 m
  k.mat('ijzer');
  k.turned(0, 92.0, 0, [[0, 0.14], [0.2, 0.42], [0.55, 0.58], [0.95, 0.52], [1.1, 0.4]], C.gold, { n: 10 });
  k.turned(0, 93.1, 0, [[0, 0.4], [0.2, 0.3], [0.4, 0.08]], C.iron, { n: 8 }); // donkere kap op het kroontje
  k.rod([0, 93.4, 0], [0, 96.9, 0], 0.07, C.iron, { n: 5 });
  k.turned(0, 94.0, 0, [[0, 0.04], [0.15, 0.2], [0.3, 0.22], [0.45, 0.04]], C.gold, { n: 8 });
  k.rod([-0.5, 94.6, 0], [0.5, 94.6, 0], 0.04, C.iron, { n: 4 });
  k.rod([0, 94.6, -0.5], [0, 94.6, 0.5], 0.04, C.iron, { n: 4 });
  const horse = [[-1.1, 0], [-0.95, 0.55], [-1.2, 0.75], [-1.05, 0.8], [-0.8, 0.7], [-0.6, 0.95], [0.4, 0.95], [0.75, 1.25], [0.95, 1.65],
    [1.15, 1.6], [1.1, 1.4], [0.9, 1.05], [0.8, 0.75], [0.95, 0.35], [0.85, 0], [0.7, 0], [0.7, 0.4], [0.45, 0.6], [-0.4, 0.6], [-0.75, 0.3], [-0.85, 0]];
  k.at({ y: 95.0, yaw: Math.PI / 2, scale: 0.7 }, () => k.slab(horse, -0.04, 0.04, C.gold, { back: true }));
  k.turned(0, 96.8, 0, [[0, 0.06], [0.1, 0.1], [0.2, 0.01]], C.gold, { n: 6 });
});

// ═════════════════════════════ KERK ═════════════════════════════
// Planmaten uit footprint 5104 (in het planframe), hoogtes uit AHN-DSM: schip met vijf dwarskappen (nok 24 m, goot 16,5),
// koor met kooromgang (goot 12,8 m, lessenaarsdak tot 18,5), lichtbeuk tot 26,5 m, koordak nok 34,5 m.
const K = {
  u0: 7.35, u1: 56.4, vN: -15.6, vS: 15.6, eave: 16.5, ridge: 24.0,
  bays: [7.35, 18.6, 28.2, 37.6, 46.6, 56.4], // steunberen op 18,6 / 28,2 / 37,6 / 46,6 (footprint)
  choirEnd: 77.5, hc: 6.0, ambR: 12.0, ambEave: 12.8, clerTop: 26.5, choirRidge: 34.5, ambTop: 18.5,
};
const segFace = (A, B, nOut, fn) => {
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], right = [nOut[1], -nOut[0]];
  const xa = (A[0] - mid[0]) * right[0] + (A[1] - mid[1]) * right[1], xb = (B[0] - mid[0]) * right[0] + (B[1] - mid[1]) * right[1];
  face(mid[0], mid[1], nOut[0], nOut[1], () => fn(Math.min(xa, xb), Math.max(xa, xb), (p) => (p[0] - mid[0]) * right[0] + (p[1] - mid[1]) * right[1]));
};
/** Bakstenen muur met spitsboogvensters (glas-in-lood als donker vlak, stenen montants). */
function brickWall(x0, x1, y0, y1, wins, { colour = C.brick, thick = 0.9 } = {}) {
  k.mat('baksteen');
  const holes = wins.map((w) => lancet(w.x, w.y0, w.w, w.ys, { f: w.f ?? 0.75 }));
  k.slab(rect(x0, y0, x1, y1), -thick, 0, colour, { holes });
  for (const w of wins) {
    const L = lancet(w.x, w.y0, w.w, w.ys, { f: w.f ?? 0.75 });
    k.mat('ijzer').slab(L, -0.42, -0.4, C.glass, { sides: false });
    k.mat('natuursteen');
    const nm = w.w > 2.2 ? 2 : 1;
    for (let i = 1; i <= nm; i++) { const x = w.x - w.w / 2 + (w.w * i) / (nm + 1); k.block(x - 0.07, w.y0, -0.4, x + 0.07, w.ys + 0.2, -0.28, C.sill); }
    k.block(w.x - w.w / 2, w.ys - 0.06, -0.4, w.x + w.w / 2, w.ys + 0.06, -0.3, C.sill);
    const ap = apexOf(w.w, w.ys, w.f ?? 0.75), rr = Math.min(w.w * 0.28, (ap - w.ys) * 0.42);
    const ring = (r) => Array.from({ length: 10 }, (_, i) => [w.x + r * Math.cos((i * Math.PI) / 5), w.ys + (ap - w.ys) * 0.5 + r * Math.sin((i * Math.PI) / 5)]);
    k.slab(ring(rr + 0.1), -0.4, -0.3, C.sill, { holes: [ring(rr)], sides: false });
    k.block(w.x - w.w / 2 - 0.1, w.y0 - 0.15, -0.4, w.x + w.w / 2 + 0.1, w.y0, 0.1, C.sill); // lekdorpel
    k.mat('baksteen');
  }
}
function buttress(x, y1, depth = 1.6, w = 1.2, colour = C.brickDark) {
  k.mat('baksteen').block(x - w / 2, -1, 0, x + w / 2, y1, depth, colour);
  k.add([[x - w / 2, y1, depth], [x + w / 2, y1, depth], [x + w / 2, y1 + depth * 0.9, 0], [x - w / 2, y1 + depth * 0.9, 0]], [[0, 1, 2, 3]], colour);
  for (const sx of [-1, 1]) k.add(sx < 0 ? [[x - w / 2, y1, 0], [x - w / 2, y1, depth], [x - w / 2, y1 + depth * 0.9, 0]] : [[x + w / 2, y1, depth], [x + w / 2, y1, 0], [x + w / 2, y1 + depth * 0.9, 0]], [[0, 1, 2]], colour);
  k.mat('natuursteen').block(x - w / 2 - 0.05, y1 * 0.45, 0, x + w / 2 + 0.05, y1 * 0.45 + 0.25, depth + 0.08, C.sill);
}

k.at({ x: 0, z: uW, yaw: Math.PI / 2 }, () => {
  // ── schip: zuid- en noordmuur met een groot venster per travee, steunberen, topgevels ──
  for (const [vSide, nv] of [[K.vS, 1], [K.vN, -1]]) {
    segFace([K.u0, vSide], [K.u1, vSide], [0, nv], (xa, xb, X) => {
      const wins = [];
      for (let i = 0; i < 5; i++) { const xm = X([(K.bays[i] + K.bays[i + 1]) / 2, vSide]); wins.push({ x: xm, y0: 3.4, w: i === 0 ? 3.4 : 3.6, ys: 12.2, f: 0.72 }); }
      brickWall(xa, xb, -1, K.eave, wins);
      for (const u of K.bays.slice(1, -1)) buttress(X([u, vSide]), 12.5);
      k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
      k.mat('baksteen').ledge(xa, xb, -1, rectProfile(0.15, 1.6), C.brickDark, { ends: false }); // plint
      // topgevels met witte blindnissen (Commons 117975842, 194156588)
      for (let i = 0; i < 5; i++) {
        const xb0 = X([K.bays[i], vSide]), xb1 = X([K.bays[i + 1], vSide]), x0 = Math.min(xb0, xb1), x1 = Math.max(xb0, xb1), xm = (x0 + x1) / 2;
        const h = K.ridge - K.eave + 0.35, wG = x1 - x0;
        const niches = [];
        // drie grote witte spitsboognissen (midden het hoogst) en twee kleine aan de randen (Commons 117975842)
        for (const [j, sc] of [[-2, 0.6], [-1, 1], [0, 1], [1, 1], [2, 0.6]]) {
          const nw = Math.min(1.25, wG * 0.12) * sc, xn = xm + j * Math.min(1.25, wG * 0.12) * 1.45, edge = 1 - (Math.abs(xn) + nw / 2 - Math.abs(xm)) / (wG / 2);
          const top = K.eave + h * (1 - (Math.abs(xn - xm) + nw / 2) / (wG / 2)) - 0.9 - nw * 0.55;
          void edge;
          if (top - (K.eave + 0.7) > 0.8) niches.push(lancet(xn, K.eave + 0.7, nw, top, { f: 0.6, n: 4 }));
        }
        k.mat('baksteen').slab([[x0, K.eave], [x1, K.eave], [xm, K.eave + h]], -0.6, 0, C.brick, { holes: niches });
        k.mat('natuursteen');
        for (const nn of niches) k.slab(nn, -0.6, -0.14, C.plaster, { sides: false });
        k.block(x0 + 0.6, K.eave + 0.05, -0.1, x1 - 0.6, K.eave + 0.3, 0.06, C.plaster); // witte voetband
        k.mat('baksteen');
        k.ledgeAlong(x0 - 0.05, K.eave, xm, K.eave + h, rectProfile(0.75, 0.28, -0.65), C.brickDark);
        k.ledgeAlong(xm, K.eave + h, x1 + 0.05, K.eave, rectProfile(0.75, 0.28, -0.65), C.brickDark);
        k.block(xm - 0.18, K.eave + h - 0.1, -0.55, xm + 0.18, K.eave + h + 0.55, 0.05, C.brickDark); // topstuk
      }
    });
  }
  // westmuur van het schip naast de toren
  for (const [va, vb] of [[K.vN, -T[0].hv], [T[0].hv, K.vS]]) {
    segFace([K.u0, va], [K.u0, vb], [-1, 0], (xa, xb) => {
      brickWall(xa, xb, -1, K.eave, [{ x: (xa + xb) / 2, y0: 4.5, w: 2.6, ys: 12.0, f: 0.72 }]);
      k.mat('natuursteen').ledge(xa, xb, K.eave - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
    });
  }
  // dwarskappen (nok noord-zuid) en de langskap in het midden (nok 24 m, AHN)
  k.mat('dak');
  for (let i = 0; i < 5; i++) {
    const b0 = K.bays[i], b1 = K.bays[i + 1], um = (b0 + b1) / 2, vA = K.vN + 0.25, vB = K.vS - 0.25, e = K.eave - 0.2;
    quad([[b0 - 0.05, e, vA], [um, K.ridge, vA], [um, K.ridge, vB], [b0 - 0.05, e, vB]], C.slate, [-1, 1, 0]);
    quad([[b1 + 0.05, e, vA], [um, K.ridge, vA], [um, K.ridge, vB], [b1 + 0.05, e, vB]], C.slate, [1, 1, 0]);
    k.block(um - 0.15, K.ridge - 0.1, vA, um + 0.15, K.ridge + 0.12, vB, C.lead);
    // dakgoot tussen de kappen
    if (i > 0) k.block(b0 - 0.3, e - 0.05, vA, b0 + 0.3, e + 0.05, vB, C.lead);
  }
  const lw = (K.ridge - K.eave + 0.2) * ((K.bays[2] - K.bays[1]) / 2) / (K.ridge - K.eave + 0.2); // zelfde helling als de dwarskappen
  quad([[K.u0, K.eave - 0.2, -lw], [K.u1, K.eave - 0.2, -lw], [K.u1, K.ridge, 0], [K.u0, K.ridge, 0]], C.slate, [0, 1, -1]);
  quad([[K.u0, K.eave - 0.2, lw], [K.u1, K.eave - 0.2, lw], [K.u1, K.ridge, 0], [K.u0, K.ridge, 0]], C.slate, [0, 1, 1]);
  k.block(K.u0, K.ridge - 0.1, -0.15, K.u1, K.ridge + 0.12, 0.15, C.lead);

  // ── koor: lichtbeuk (v = ±6) met vensters, apsis (zes zijden), kooromgang met lessenaarsdak, steunberen ──
  const apse = (r) => Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 6; return [K.choirEnd + r * Math.cos(a), r * Math.sin(a)]; });
  const clerWin = (xa, xb) => [{ x: (xa + xb) / 2, y0: 20.0, w: Math.min(2.0, (xb - xa) * 0.55), ys: 24.6, f: 0.7 }];
  // rechte lichtbeukmuren (westelijk deel tot de apsis), drie traveeën
  const cb = [K.u1, 63.4, 70.4, K.choirEnd];
  for (const [vSide, nv] of [[K.hc, 1], [-K.hc, -1]]) {
    for (let i = 0; i < 3; i++) segFace([cb[i], vSide], [cb[i + 1], vSide], [0, nv], (xa, xb) => {
      brickWall(xa, xb, K.ambTop - 1.5, K.clerTop, clerWin(xa, xb), { colour: C.brickChoir });
      k.mat('natuursteen').ledge(xa, xb, K.clerTop - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
      if (i > 0) buttress(xa, K.clerTop - 3.5, 0.7, 0.8, C.brickChoir);
    });
  }
  const P = apse(K.hc);
  for (let i = 0; i < 6; i++) {
    const A = P[i], B = P[i + 1], m = [(A[0] + B[0]) / 2 - K.choirEnd, (A[1] + B[1]) / 2], l = Math.hypot(m[0], m[1]);
    segFace(A, B, [m[0] / l, m[1] / l], (xa, xb) => {
      brickWall(xa - 0.12, xb + 0.12, K.ambTop - 1.5, K.clerTop, clerWin(xa, xb), { colour: C.brickChoir });
      k.mat('natuursteen').ledge(xa - 0.12, xb + 0.12, K.clerTop - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
    });
  }
  // westwand van het koor boven de schipkap
  segFace([K.u1, -K.hc], [K.u1, K.hc], [-1, 0], (xa, xb) => k.mat('baksteen').slab(rect(xa, K.eave - 0.5, xb, K.clerTop), -0.8, 0, C.brickChoir));
  // oostmuur van het schip (tussen schip en kooromgang/kapel)
  segFace([K.u1, K.vN], [K.u1, K.vS], [1, 0], (xa, xb) => k.mat('baksteen').slab(rect(xa, -1, xb, K.eave), -0.8, 0, C.brick));
  // koordak: schild aan de westkant, nok 34,5 m, kegelvormige apsiskap
  k.mat('dak');
  const o = 0.35, hc = K.hc + o, ridgeW = K.u1 - o + 2.2; // kort, steil schild aan de westkant (Commons 117975842)
  quad([[K.u1 - o, K.clerTop, -hc], [K.choirEnd, K.clerTop, -hc], [K.choirEnd, K.choirRidge, 0], [ridgeW, K.choirRidge, 0]], C.slate, [0, 1, -1]);
  quad([[K.u1 - o, K.clerTop, hc], [K.choirEnd, K.clerTop, hc], [K.choirEnd, K.choirRidge, 0], [ridgeW, K.choirRidge, 0]], C.slate, [0, 1, 1]);
  quad([[K.u1 - o, K.clerTop, -hc], [K.u1 - o, K.clerTop, hc], [ridgeW, K.choirRidge, 0]], C.slate, [-1, 1, 0]);
  const Pr = apse(hc);
  for (let i = 0; i < 6; i++) { const A = Pr[i], B = Pr[i + 1]; quad([[A[0], K.clerTop, A[1]], [B[0], K.clerTop, B[1]], [K.choirEnd, K.choirRidge, 0]], C.slate, [(A[0] + B[0]) / 2 - K.choirEnd, 1, (A[1] + B[1]) / 2]); }
  k.block(ridgeW, K.choirRidge - 0.1, -0.15, K.choirEnd, K.choirRidge + 0.12, 0.15, C.lead);
  // dakkapelletjes (Commons 117975842)
  const dormer = (u, y, v, nv) => k.at({ x: u, y, z: v, yaw: Math.atan2(0, nv) }, () => {
    k.mat('schrijnwerk').block(-0.45, 0, -0.9, 0.45, 0.85, 0.05, C.slate);
    k.block(-0.3, 0.1, 0.05, 0.3, 0.7, 0.07, C.paint);
    k.mat('dak').add([[-0.6, 0.85, 0.15], [0.6, 0.85, 0.15], [0, 1.35, 0.15]], [[0, 1, 2]], C.slate);
    quad([[-0.6, 0.85, 0.15], [0, 1.35, 0.15], [0, 1.35, -1.0], [-0.6, 0.85, -1.0]], C.slate, [-1, 1, 0]);
    quad([[0.6, 0.85, 0.15], [0, 1.35, 0.15], [0, 1.35, -1.0], [0.6, 0.85, -1.0]], C.slate, [1, 1, 0]);
  });
  for (const nv of [-1, 1]) for (const u of [61.5, 70]) dormer(u, K.clerTop + 1.8, nv * (K.hc - 1.4), nv);
  // dakruiter op de koornok
  k.mat('dak');
  prism(8, 0.6, K.choirRidge - 0.5, K.choirRidge + 1.8, C.lead, { cx: 77.0 });
  spire(77.0, K.choirRidge + 1.8, 0, 0.75, 3.2, C.lead, { n: 8, phase: 0 });
  k.mat('ijzer').rod([77.0, K.choirRidge + 4.8, 0], [77.0, K.choirRidge + 6.0, 0], 0.04, C.iron, { n: 4 });
  k.turned(77.0, K.choirRidge + 5.2, 0, [[0, 0.02], [0.12, 0.14], [0.24, 0.02]], C.gold, { n: 6 });

  // kooromgang: buitenmuur (zuid recht, apsis twaalfhoekig), vensters, steunberen, lessenaarsdak
  const Q = apse(K.ambR);
  const ambWin = (xa, xb) => [{ x: (xa + xb) / 2, y0: 3.4, w: Math.min(2.8, (xb - xa) * 0.5), ys: 9.6, f: 0.72 }];
  for (let i = 0; i < 3; i++) segFace([cb[i], K.ambR], [cb[i + 1], K.ambR], [0, 1], (xa, xb) => {
    brickWall(xa, xb, -1, K.ambEave, ambWin(xa, xb), { colour: C.brickChoir });
    k.mat('natuursteen').ledge(xa, xb, K.ambEave - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
    buttress(xb, 10.2, 1.4, 0.9, C.brickChoir);
  });
  for (let i = 0; i < 6; i++) {
    const A = Q[i], B = Q[i + 1], m = [(A[0] + B[0]) / 2 - K.choirEnd, (A[1] + B[1]) / 2], l = Math.hypot(m[0], m[1]);
    segFace(A, B, [m[0] / l, m[1] / l], (xa, xb) => {
      brickWall(xa - 0.25, xb + 0.25, -1, K.ambEave, ambWin(xa, xb), { colour: C.brickChoir });
      k.mat('natuursteen').ledge(xa - 0.25, xb + 0.25, K.ambEave - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
      if (i < 5) buttress(xb, 10.2, 1.4, 0.9, C.brickChoir);
    });
  }
  k.mat('dak');
  for (const nv of [-1, 1]) quad([[K.u1, K.ambEave - 0.1, nv * (K.ambR + 0.3)], [K.choirEnd, K.ambEave - 0.1, nv * (K.ambR + 0.3)], [K.choirEnd, K.ambTop, nv * K.hc], [K.u1, K.ambTop, nv * K.hc]], C.slate, [0, 1, nv]);
  const Qr = apse(K.ambR + 0.3);
  for (let i = 0; i < 6; i++) quad([[Qr[i][0], K.ambEave - 0.1, Qr[i][1]], [Qr[i + 1][0], K.ambEave - 0.1, Qr[i + 1][1]], [P[i + 1][0], K.ambTop, P[i + 1][1]], [P[i][0], K.ambTop, P[i][1]]], C.slate, [(Qr[i][0] + Qr[i + 1][0]) / 2 - K.choirEnd, 1.5, (Qr[i][1] + Qr[i + 1][1]) / 2]);
  for (const [u, v] of [[60, 9.6], [67, 9.6], [74, 9.6]]) dormer(u, K.ambEave + 1.75, v, 1);

  // ── Noorderkapel met verdieping (u 56,4–73,5; v −21,7…−11,9), sacristie, zuidelijke aanbouw ──
  const cap = { u0: K.u1, u1: 73.5, v0: -21.7, v1: -K.ambR, eave: 13.5, ridge: 20.0 };
  segFace([cap.u0, cap.v0], [cap.u1, cap.v0], [0, -1], (xa, xb, X) => {
    brickWall(xa, xb, -1, cap.eave, [59.5, 65.0, 70.5].map((u) => ({ x: X([u, cap.v0]), y0: 3.2, w: 2.2, ys: 10.4, f: 0.72 })), { colour: C.brickChoir });
    k.mat('natuursteen').ledge(xa, xb, cap.eave - 0.35, steppedProfile([[0.12, 0.15], [0.25, 0.2]]), C.sill, { ends: false });
    for (const u of [62.2, 67.8]) buttress(X([u, cap.v0]), 10.5, 1.3, 0.9, C.brickChoir);
  });
  const vr = (cap.v0 + cap.v1) / 2;
  for (const [u, nu] of [[cap.u0, -1], [cap.u1, 1]]) segFace([u, cap.v0], [u, cap.v1], [nu, 0], (xa, xb, X) => {
    const xr = X([u, vr]);
    k.mat('baksteen').slab([[xa, -1], [xb, -1], [xb, cap.eave], [xr, cap.ridge], [xa, cap.eave]], -0.8, 0, C.brickChoir, { holes: [lancet(xr, 4.0, 2.0, 10.5, { f: 0.72 })] });
    k.mat('ijzer').slab(lancet(xr, 4.0, 2.0, 10.5, { f: 0.72 }), -0.42, -0.4, C.glass, { sides: false });
  });
  k.mat('dak');
  quad([[cap.u0 - 0.2, cap.eave - 0.15, cap.v0 - 0.3], [cap.u1 + 0.2, cap.eave - 0.15, cap.v0 - 0.3], [cap.u1 + 0.2, cap.ridge, vr], [cap.u0 - 0.2, cap.ridge, vr]], C.slate, [0, 1, -1]);
  quad([[cap.u0 - 0.2, cap.eave - 0.15, cap.v1 + 0.3], [cap.u1 + 0.2, cap.eave - 0.15, cap.v1 + 0.3], [cap.u1 + 0.2, cap.ridge, vr], [cap.u0 - 0.2, cap.ridge, vr]], C.slate, [0, 1, 1]);
  k.block(cap.u0 - 0.2, cap.ridge - 0.1, vr - 0.15, cap.u1 + 0.2, cap.ridge + 0.1, vr + 0.15, C.lead);
  // sacristie (u 73,5–78,7; v −19,8…−11,9), schilddak
  {
    const s = { u0: 73.5, u1: 78.7, v0: -19.8, v1: -11.9, e: 9.0, t: 12.4 };
    k.mat('baksteen').block(s.u0, -1, s.v0, s.u1, s.e, s.v1, C.brickChoir);
    for (const [A, B, n] of [[[s.u0, s.v0], [s.u1, s.v0], [0, -1]], [[s.u1, s.v0], [s.u1, s.v1], [1, 0]]]) segFace(A, B, n, (xa, xb) => {
      for (const x of [xa + (xb - xa) * 0.3, xa + (xb - xa) * 0.7]) { k.mat('ijzer').block(x - 0.5, 3.0, 0.0, x + 0.5, 5.2, 0.02, C.glass); k.block(x - 0.45, 6.4, 0.0, x + 0.45, 8.0, 0.02, C.glass); }
    });
    k.mat('dak');
    const um = (s.u0 + s.u1) / 2, vm = (s.v0 + s.v1) / 2, r = (s.v1 - s.v0) / 2 - (s.u1 - s.u0) / 2;
    const c = [[s.u0 - 0.2, s.v0 - 0.2], [s.u1 + 0.2, s.v0 - 0.2], [s.u1 + 0.2, s.v1 + 0.2], [s.u0 - 0.2, s.v1 + 0.2]];
    const top = [[um, s.t, vm - r], [um, s.t, vm + r]];
    quad([[c[0][0], s.e, c[0][1]], [c[1][0], s.e, c[1][1]], top[0]], C.slate, [0, 1, -1]);
    quad([[c[2][0], s.e, c[2][1]], [c[3][0], s.e, c[3][1]], top[1]], C.slate, [0, 1, 1]);
    quad([[c[1][0], s.e, c[1][1]], [c[2][0], s.e, c[2][1]], top[1], top[0]], C.slate, [1, 1, 0]);
    quad([[c[3][0], s.e, c[3][1]], [c[0][0], s.e, c[0][1]], top[0], top[1]], C.slate, [-1, 1, 0]);
  }
  // zuidelijke aanbouw bij de toren (u 11–26,3; v 15,6–20,8), schilddak tot 10 m
  {
    const s = { u0: 11.0, u1: 26.3, v0: K.vS, v1: 20.8, e: 6.6, t: 10.0 };
    segFace([s.u0, s.v1], [s.u1, s.v1], [0, 1], (xa, xb, X) => brickWall(xa, xb, -1, s.e, [14, 18.6, 23.2].map((u) => ({ x: X([u, s.v1]), y0: 1.6, w: 1.3, ys: 4.6, f: 0.55 })), { colour: C.brickDark }));
    for (const [u, n] of [[s.u0, -1], [s.u1, 1]]) segFace([u, s.v0], [u, s.v1], [n, 0], (xa, xb) => brickWall(xa, xb, -1, s.e, [], { colour: C.brickDark }));
    k.mat('dak');
    const vm = (s.v0 + s.v1) / 2, h = (s.v1 - s.v0) / 2;
    const e = s.e - 0.1, A = [s.u0 - 0.25, s.v0], B = [s.u1 + 0.25, s.v0], Cc = [s.u1 + 0.25, s.v1 + 0.25], D = [s.u0 - 0.25, s.v1 + 0.25];
    const t0 = [s.u0 + h, s.t, vm], t1 = [s.u1 - h, s.t, vm];
    quad([[Cc[0], e, Cc[1]], [D[0], e, D[1]], t0, t1], C.slate, [0, 1, 1]);
    quad([[A[0], e, A[1] + 0.3], [B[0], e, B[1] + 0.3], t1, t0], C.slate, [0, 1, -1]);
    quad([[B[0], e, B[1] + 0.3], [Cc[0], e, Cc[1]], t1], C.slate, [1, 1, 0]);
    quad([[D[0], e, D[1]], [A[0], e, A[1] + 0.3], t0], C.slate, [-1, 1, 0]);
  }
});

// breedte = volle modelbreedte dwars op de as (kerk ±23 m), zodat de rooktest (|x| ≤ breedte/2 + 1) het hele complex dekt
const gevelAll = { ...gevelPl, breedte: 46.4 };
const res = save('martinitoren', k, [{ knoop: 'martini', bag: TOREN_ID, gevel: gevelAll }], { bag: [TOREN_ID, KERK_ID], bron: 'docs/panden/martinitoren.md', append: true });
console.log(`planframe: U=${U.map((a) => a.toFixed(4))}, midden toren ${CEN.map((a) => a.toFixed(2))}, westgevel u=${uW.toFixed(2)}; anker ${gevelPl.anker}, richting ${gevelPl.richting}°, breedte ${gevelPl.breedte}`);
void res;
