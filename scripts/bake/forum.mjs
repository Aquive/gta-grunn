// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Groninger Forum (NL Architects, 2019), Nieuwe Markt 1. Bakken: node scripts/bake/forum.mjs
// → public/models/forum.glb + regel in public/models/placements.json. Bronnen en maten: docs/panden/forum.md.
//
// Volume = 3D BAG LoD2.2 (scripts/bake/forum-3dbag.json, pand 0014100022188313, CC BY 4.0): verticale wanden plus
// de twee schuine vlakken (noordwest en zuidoost) die vanaf de dakrand op 48,4 m naar beneden lopen. Daarop:
// natuursteen, verspreide ramen in rijen per verdieping, de glasbanden, de plint, het dakterras met glazen
// balustrade en de pergola. Landmark-footprints 5143 en 6329 (OSM, `landmark: 'forum'`); geen BAG-schil.
// Assen: richting 180° → model-x = wereld-x − ANKER[0], model-z = wereld-z − ANKER[1] (z = zuid), y = boven maaiveld.
import fs from 'node:fs';
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { createKit } from './kit.mjs';
import { save } from './pandData.mjs';
import { forumLod, groepFrame } from './forum-vorm.mjs';
import { ENTRANCES, DOOR, toWorld } from '../../src/lib/forumBinnen.js';

export const FORUM_IDS = ['5143', '6329'];
const LOD = forumLod(); // 3D BAG plus de overhellende noordoostrand (forum-vorm.mjs)
const k = createKit();
k.node('forum');

// ───────── kleuren (Commons 175308108 bewolkt, 101762796/151995090 zon, 190602964 tegenlicht) ─────────
// Ronde 5: steen warmer (beige-bruin, Commons 128520956/175308108), platen via het patroon `steenplaat`.
const C = {
  stone: '9d917f', stoneLight: 'a89c8a', stoneDark: '857a6a', reveal: '6f6657', frame: '34383b',
  glass: '3b6698', glassBand: '3f6a9c', mullion: '2f3337', roof: 'a8a296', roofDark: '8d887e',
  rail: 'b4e3d6', railTop: '7c8c88', rust: '5a3a29', plinth: '2e3236', door: '2b2f33', strip: '4a4239',
};

// ───────── plaatsing ─────────
const ANKER = [255.5, 49.5]; // ongeveer het midden van de dakrand (wereld)
const M = ([x, y, z]) => [x - ANKER[0], y, z - ANKER[1]];
const xs = LOD.footprint.map((p) => p[0] - ANKER[0]);
/** Wereldpunt (y = 1) van de ingangsas op de gevellijn: daar staat de schuifdeur (zie DOOR in forumBinnen.js). */
const doorPoint = (naam) => {
  const e = ENTRANCES.find((x) => x.naam === naam), L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
  const [x, z] = toWorld(e.a[0] + ((e.b[0] - e.a[0]) / L) * e.gevel, e.a[1] + ((e.b[1] - e.a[1]) / L) * e.gevel);
  return [x, 1, z]; // wereldcoördinaten, zoals de LoD-vlakken (M zet ze later om naar model-lokaal)
};
const gevel = { anker: ANKER, richting: 180, breedte: Math.ceil(2 * Math.max(...xs.map(Math.abs)) + 1) };

// ───────── vectoren ─────────
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function newell(p) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  return [x, y, z];
}
const area2 = (c) => { let s = 0; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function inside2([x, y], ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function segDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
/** Breedste horizontale doorsnede [u0, u1] van een polygoon op hoogte v. */
function rowSpan(ring, v) {
  const hits = [];
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if ((a[1] - v) * (b[1] - v) < 0) hits.push(a[0] + ((v - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
  hits.sort((x, y) => x - y);
  let best = null;
  for (let i = 0; i + 1 < hits.length; i += 2) if (!best || hits[i + 1] - hits[i] > best[1] - best[0]) best = [hits[i], hits[i + 1]];
  return best;
}
const edgeDist = (p, ring) => Math.min(...ring.map((a, i) => segDist(p, a, ring[(i + 1) % ring.length])));

/** Vlak van een LoD-polygoon: u = horizontaal (rechts gezien van buiten), v = n × u (langs het vlak omhoog). */
function faceFrame(ring) {
  const n = unit(newell(ring));
  const u = Math.abs(n[1]) > 0.98 ? [1, 0, 0] : unit([n[2], 0, -n[0]]);
  const v = cross(n, u), o = ring[0];
  return {
    n, u, v, o,
    to2: (p) => [dot(sub(p, o), u), dot(sub(p, o), v)],
    to3: (a, b, d = 0) => add3(add3(add3(o, mul(u, a)), mul(v, b)), mul(n, d)),
    /** v-coördinaat waar het vlak (bij u) wereldhoogte h heeft */
    vAt: (h) => (h - o[1]) / v[1],
  };
}

/** Vlakke polygoon (2D in het vlak F, met gaten) op diepte d langs de normaal, driehoeken met normaal n. */
function fill(F, outline, holes, colour, d = 0) {
  const tris = ShapeUtils.triangulateShape(outline.map((p) => new Vector2(p[0], p[1])), holes.map((h) => h.map((p) => new Vector2(p[0], p[1]))));
  const all = [...outline, ...holes.flat()];
  const faces = [];
  for (const t of tris) {
    const a = all[t[0]], b = all[t[1]], c = all[t[2]];
    const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(ar) < 1e-6) continue;
    faces.push(ar > 0 ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]]);
  }
  k.add(all.map((p) => M(F.to3(p[0], p[1], d))), faces, colour);
}
/** Vierhoek in wereldcoördinaten met normaal in de richting `hint`. */
function quadW(pts, colour, hint) {
  const n = newell(pts);
  const ps = dot(n, hint) < 0 ? [...pts].reverse() : pts;
  k.add(ps.map(M), [ps.map((_, i) => i)], colour);
}
/** Doos in het vlak F: u0..u1 × v0..v1, diepte d0..d1 langs n (alle zes kanten, of `skip`). */
function faceBox(F, u0, u1, v0, v1, d0, d1, colour) {
  const P = (a, b, d) => F.to3(a, b, d);
  const c = [P(u0, v0, d1), P(u1, v0, d1), P(u1, v1, d1), P(u0, v1, d1)], bk = [P(u0, v0, d0), P(u1, v0, d0), P(u1, v1, d0), P(u0, v1, d0)];
  quadW(c, colour, F.n);
  quadW([bk[0], bk[1], c[1], c[0]], colour, mul(F.v, -1));
  quadW([bk[3], bk[2], c[2], c[3]], colour, F.v);
  quadW([bk[0], bk[3], c[3], c[0]], colour, mul(F.u, -1));
  quadW([bk[1], bk[2], c[2], c[1]], colour, F.u);
}

// ───────── willekeur (vast zaad: elke bak hetzelfde) ─────────
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ───────── ramen ─────────
// Verdiepingen (Commons 175308108, 190602964: ramen in rijen, de bovenste rij net onder de dakrand)
const ROWS = [6.4, 10.4, 14.4, 18.4, 22.2, 26.0, 29.8, 33.6, 37.4, 41.0, 45.4];
const WIN_H = 1.5, REVEAL = 0.14;

/** Raam (gat in het vlak) met dagkanten en glas. rect = [u0, u1, v0, v1] in F. */
function windowIn(F, [u0, u1, v0, v1], { glass = C.glass, reveal = C.reveal, depth = REVEAL } = {}) {
  const P = (a, b, d) => F.to3(a, b, d);
  k.mat('natuursteen');
  quadW([P(u0, v0, 0), P(u1, v0, 0), P(u1, v0, -depth), P(u0, v0, -depth)], reveal, F.v);
  quadW([P(u0, v1, 0), P(u1, v1, 0), P(u1, v1, -depth), P(u0, v1, -depth)], reveal, mul(F.v, -1));
  quadW([P(u0, v0, 0), P(u0, v1, 0), P(u0, v1, -depth), P(u0, v0, -depth)], reveal, F.u);
  quadW([P(u1, v0, 0), P(u1, v1, 0), P(u1, v1, -depth), P(u1, v0, -depth)], reveal, mul(F.u, -1));
  k.mat('glas');
  quadW([P(u0, v0, -depth), P(u1, v0, -depth), P(u1, v1, -depth), P(u0, v1, -depth)], glass, F.n);
  k.mat('natuursteen');
}
/** Glasband (willekeurige polygoon in F) met stijlen om de `pitch` m en een regel op elke verdieping. */
function glazing(F, poly, { pitch = 1.35, depth = 0.25, rows = [], door = null } = {}) {
  const P = (a, b, d) => F.to3(a, b, d);
  k.mat('natuursteen');
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const inward = [-(b[1] - a[1]), b[0] - a[0]]; // links van de rand (ccw = binnen)
    const hint = add3(mul(F.u, inward[0]), mul(F.v, inward[1]));
    quadW([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], -depth), P(a[0], a[1], -depth)], C.reveal, hint);
  }
  k.mat('glas');
  const us = poly.map((p) => p[0]), vs = poly.map((p) => p[1]);
  // schuifdeur: opening d0..d1 tot vTop, daarboven glas (bovenlicht); links/rechts glas
  const dr = door && (() => {
    const umin = Math.min(...us), umax = Math.max(...us), vmin = Math.min(...vs), vmax = Math.max(...vs);
    const m = Math.min(1.5, (umax - umin - DOOR.w) / 2 - 0.05), uc = Math.max(umin + DOOR.w / 2 + m, Math.min(umax - DOOR.w / 2 - m, door.uc));
    console.log(`deur ${door.naam}: band u ${umin.toFixed(2)}…${umax.toFixed(2)}, deur ${uc.toFixed(2)} (as ${door.uc.toFixed(2)})`);
    return { d0: uc - DOOR.w / 2, d1: uc + DOOR.w / 2, umin, umax, vmin, vmax, vTop: vmin + DOOR.h / Math.abs(F.v[1]) };
  })();
  if (dr) {
    fill(F, rect(dr.umin, dr.d0, dr.vmin, dr.vmax), [], C.glassBand, -depth);
    fill(F, rect(dr.d1, dr.umax, dr.vmin, dr.vmax), [], C.glassBand, -depth);
    fill(F, rect(dr.d0, dr.d1, dr.vTop, dr.vmax), [], C.glassBand, -depth);
  } else fill(F, poly, [], C.glassBand, -depth);
  // stijlen en regels (ijzer), geclipt op de polygoon
  k.mat('ijzer');
  const span = (val, axis) => { // snijpunten van de lijn (u = val of v = val) met de polygoon
    const hits = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], p = axis, q = 1 - axis;
      if ((a[p] - val) * (b[p] - val) < 0) hits.push(a[q] + ((val - a[p]) / (b[p] - a[p])) * (b[q] - a[q]));
    }
    return hits.sort((x, y) => x - y);
  };
  for (let u = Math.min(...us) + pitch; u < Math.max(...us) - 0.2; u += pitch) {
    if (dr && u > dr.d0 - 0.5 && u < dr.d1 + 0.5) continue; // in de deuropening/schuifdeuren staat geen stijl
    const h = span(u, 0);
    for (let i = 0; i + 1 < h.length; i += 2) faceBox(F, u - 0.09, u + 0.09, h[i], h[i + 1], -depth, -depth + 0.14, C.mullion);
  }
  for (const y of rows) {
    const v = F.vAt(y), h = span(v, 1);
    if (v <= Math.min(...vs) || v >= Math.max(...vs)) continue;
    for (let i = 0; i + 1 < h.length; i += 2) faceBox(F, h[i], h[i + 1], v - 0.14, v + 0.14, -depth, -depth + 0.14, C.mullion);
  }
  if (dr) { // kozijn en twee schuifdeuren (open, voor het zijglas geschoven), Commons 130175241 (entree)
    const fz = -depth, W = 0.12;
    faceBox(F, dr.d0 - W, dr.d0, dr.vmin, dr.vTop, fz, fz + 0.2, C.mullion);
    faceBox(F, dr.d1, dr.d1 + W, dr.vmin, dr.vTop, fz, fz + 0.2, C.mullion);
    faceBox(F, dr.d0 - W, dr.d1 + W, dr.vTop, dr.vTop + 0.2, fz, fz + 0.2, C.mullion);
    const lw = Math.max(0.3, Math.min(1.25, dr.d0 - W - dr.umin - 0.05, dr.umax - dr.d1 - W - 0.05));
    for (const [a, b] of [[dr.d0 - W - lw, dr.d0 - W], [dr.d1 + W, dr.d1 + W + lw]]) {
      const f0 = fz + 0.2, T = 0.06;
      for (const [u0, u1, v0, v1] of [[a, a + T, dr.vmin, dr.vTop - 0.1], [b - T, b, dr.vmin, dr.vTop - 0.1], [a, b, dr.vmin, dr.vmin + 0.1], [a, b, dr.vTop - 0.2, dr.vTop - 0.1]]) faceBox(F, u0, u1, v0, v1, f0, f0 + 0.05, C.frame);
      k.mat('glas');
      quadW([F.to3(a + T, dr.vmin + 0.1, f0 + 0.02), F.to3(b - T, dr.vmin + 0.1, f0 + 0.02), F.to3(b - T, dr.vTop - 0.2, f0 + 0.02), F.to3(a + T, dr.vTop - 0.2, f0 + 0.02)], C.glassBand, F.n);
      k.mat('ijzer');
    }
  }
  k.mat('natuursteen');
  return poly;
}

// ───────── gevels ─────────
// Ronde 5: de glasbanden zijn één doorlopend figuur per lange gevel, getekend in een gevelvlak (u, h) van de hele zijde
// (groepFrame: u = horizontaal langs vlak 65/72, h = wereldhoogte) en per LoD-vlak bijgesneden. Zo lopen ze over de knik
// tussen het loodrechte en het schuine/overhellende deel door, zoals op de foto's (de stijlen gaan daar scheef staan).
// Het glas ligt 3 cm vóór de steen (geen gaten nodig in de grillige 3D BAG-vlakken), met een donker kader en stijlen.
// Maten: terugprojectie van Commons 175308108 op het volume (camera 121,45,8 → 265,24,64, fov 41; alle drie de
// dakhoeken binnen ~5 px), afgerond op de verdiepingen. Zuid: geen sluitende pose; figuur naar Commons 128520956.
const BANDS2 = {
  noord: [
    { p: [[5.0, 35.4], [63.8, 35.4], [63.8, 39.6], [5.0, 39.6]] }, // A: bovenste lange band, tot de westkop
    { p: [[26.7, 31.4], [40.4, 31.4], [40.4, 35.4], [26.7, 35.4]] }, // trap A → B
    { p: [[6.0, 27.2], [56.0, 27.2], [57.0, 31.4], [6.0, 31.4]] }, // B: loopt over de knik door naar het schuine vlak
    { p: [[21.0, 21.6], [32.7, 21.6], [32.7, 27.2], [21.0, 27.2]] }, // trap B → C
    { p: [[32.7, 22.9], [53.4, 22.9], [53.4, 27.2], [32.7, 27.2]] }, // onder B, tot de knik
    { p: [[6.0, 14.4], [32.7, 14.4], [32.7, 21.6], [6.0, 21.6]], rows: [18.0] }, // C: dubbelhoge zaal
    { p: [[23.4, 10.0], [63.0, 14.4], [63.0, 21.0], [23.4, 17.3]], rows: [] }, // D: schuine band rechtsonder
    { p: [[10.0, 0.3], [32.7, 0.3], [32.7, 14.4], [10.0, 14.4]], rows: [5.0, 9.8] }, // plint: glaspui tot de grond
  ],
  zuid: [
    { p: [[30.0, 35.4], [70.0, 35.4], [70.0, 39.6], [30.0, 39.6]] },
    { p: [[47.0, 31.4], [57.0, 31.4], [57.0, 35.4], [47.0, 35.4]] },
    { p: [[38.0, 27.2], [70.0, 27.2], [70.0, 31.4], [38.0, 31.4]] },
    { p: [[47.0, 14.4], [56.0, 14.4], [56.0, 27.2], [47.0, 27.2]] },
    { p: [[26.0, 14.4], [47.0, 14.4], [47.0, 19.0], [26.0, 19.0]] },
    { p: [[57.0, 10.0], [76.0, 10.0], [76.0, 14.4], [57.0, 14.4]] },
    { p: [[2.0, 0.3], [56.0, 0.3], [56.0, 5.4], [2.0, 5.4]] }, // plint aan de Nieuwe Markt-kant
  ],
};
const STRIPS2 = { noord: [[[6.0, 41.4], [41.0, 41.4], [41.0, 42.8], [6.0, 42.8]]], zuid: [[[30.0, 41.4], [58.0, 41.4], [58.0, 42.8], [30.0, 42.8]]] };
// Entrees op de koppen (gaten in het vlak, zoals ronde 4): over de onderste 5,2 m, 0,8 m van de randen
const ENTREES = { 10: [0.4, 5.6], 14: [0.4, 5.2] };
const DEBUG = process.env.FORUM_DEBUG ? [] : null; // meethulp: overlay-polygonen (wereld) naar een JSON-bestand
const PITCH = 1.75; // stijlafstand (Commons 175308108: ~33 stijlen over band A)

/** Sutherland–Hodgman: polygoon ∩ convex polygoon (2D). */
function clipPoly(subject, clip) {
  const sgn = area2(clip) > 0 ? 1 : -1;
  const inside = (p, a, b) => sgn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= -1e-9;
  const cut = (p, q, a, b) => {
    const A1 = b[1] - a[1], B1 = a[0] - b[0], C1 = A1 * a[0] + B1 * a[1];
    const A2 = q[1] - p[1], B2 = p[0] - q[0], C2 = A2 * p[0] + B2 * p[1];
    const det = A1 * B2 - A2 * B1;
    return [(B2 * C1 - B1 * C2) / det, (A1 * C2 - A2 * C1) / det];
  };
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length], inp = out;
    out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], pi = inside(p, a, b), qi = inside(q, a, b);
      if (pi) out.push(p);
      if (pi !== qi) out.push(cut(p, q, a, b));
    }
  }
  return out;
}
const rect = (u0, u1, h0, h1) => [[u0, h0], [u1, h0], [u1, h1], [u0, h1]];

const faces = LOD.surfaces.map((s, i) => {
  const F = faceFrame(s.p), ring = s.p.map(F.to2), holes = (s.h ?? []).map((h) => h.map(F.to2));
  const A = Math.abs(area2(ring));
  return { i, s, F, ring, holes, A, kind: s.k, dir: Math.round((Math.atan2(F.n[0], -F.n[2]) * 180) / Math.PI + 360) % 360 };
});

// Gevelgroepen: elk vlak dat naar dezelfde kant kijkt (ook schuin), niet de binnenwanden van het dakterras.
const groups = {};
for (const g of Object.keys(BANDS2)) {
  const G = groepFrame(g);
  const members = faces.filter((f) => Math.abs(f.F.n[1]) < 0.9 && f.F.n[0] * G.n[0] + f.F.n[2] * G.n[1] > 0.35 && Math.min(...f.s.p.map((p) => p[1])) < 41);
  const tris = [];
  for (const f of members) {
    const idx = ShapeUtils.triangulateShape(f.ring.map((p) => new Vector2(p[0], p[1])), []);
    for (const t of idx) {
      const P = t.map((j) => f.s.p[j]), UH = P.map(G.uh);
      const ar = (UH[1][0] - UH[0][0]) * (UH[2][1] - UH[0][1]) - (UH[1][1] - UH[0][1]) * (UH[2][0] - UH[0][0]);
      if (Math.abs(ar) < 1e-4) continue;
      tris.push({ f, P, UH, ar });
    }
  }
  groups[g] = { G, members: new Set(members.map((f) => f.i)), tris };
}
/** (u, h) in een groepsdriehoek → wereldpunt op dat vlak, d m langs de vlaknormaal naar buiten. */
function lift(t, [u, h], d) {
  const [a, b, c] = t.UH;
  const l1 = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (h - c[1])) / ((b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]));
  const l2 = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (h - c[1])) / ((b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]));
  const l3 = 1 - l1 - l2, n = t.f.F.n;
  return [0, 1, 2].map((k) => l1 * t.P[0][k] + l2 * t.P[1][k] + l3 * t.P[2][k] + n[k] * d);
}
/** Convexe vorm in (u, h) op de gevel leggen: per vlak één samenhangend stuk (gedeelde hoekpunten → één ruit). */
function overlay(g, poly, colour, d) {
  const byFace = new Map();
  for (const t of groups[g].tris) {
    const piece = clipPoly(poly, t.ar > 0 ? t.UH : [...t.UH].reverse());
    if (piece.length < 3 || Math.abs(area2(piece)) < 1e-4) continue;
    if (!byFace.has(t.f.i)) byFace.set(t.f.i, []);
    byFace.get(t.f.i).push({ t, piece });
  }
  for (const list of byFace.values()) {
    const pts = [], key = new Map(), fcs = [];
    const id = (p) => { const kk = p.map((v) => Math.round(v * 500)).join(','); if (!key.has(kk)) { key.set(kk, pts.length); pts.push(p); } return key.get(kk); };
    for (const { t, piece } of list) {
      const P = piece.map((q) => lift(t, q, d));
      if (DEBUG && colour !== C.mullion) DEBUG.push({ pts: P, col: colour === C.glassBand ? 'cyan' : 'orange' });
      const ids = P.map(id);
      const nn = newell(P);
      const ord = dot(nn, t.f.F.n) < 0 ? [...ids].reverse() : ids;
      for (let i = 1; i + 1 < ord.length; i++) if (ord[0] !== ord[i] && ord[i] !== ord[i + 1] && ord[0] !== ord[i + 1]) fcs.push([ord[0], ord[i], ord[i + 1]]);
    }
    if (fcs.length) k.add(pts.map(M), fcs, colour);
  }
}
function bandOverlay(g, band) {
  const poly = band.p;
  const us = poly.map((p) => p[0]), hs = poly.map((p) => p[1]);
  const u0 = Math.min(...us), u1 = Math.max(...us), h0 = Math.min(...hs), h1 = Math.max(...hs);
  const rows = band.rows ?? (h1 - h0 > 5 ? [(h0 + h1) / 2] : []);
  const hcuts = [h0, ...rows.filter((r) => r > h0 && r < h1), h1];
  const n = Math.max(1, Math.round((u1 - u0) / PITCH)), du = (u1 - u0) / n;
  // schuifdeur in de glaspui (noord): opening d0..d1 over de onderste DOOR.h m
  const dd = (() => {
    if (g !== 'noord') return null;
    const [uc, hc] = groups.noord.G.uh(doorPoint('noord'));
    if (uc < u0 + 2 || uc > u1 - 2 || hc < h0 || hc > h1 || h1 - h0 < DOOR.h + 1) return null;
    console.log(`deur noord: band u ${u0.toFixed(1)}…${u1.toFixed(1)}, as ${uc.toFixed(2)}`);
    return { d0: uc - DOOR.w / 2, d1: uc + DOOR.w / 2, h0, top: h0 + DOOR.h };
  })();
  // ruiten: band ∩ cel (één stijlvak × één verdieping)
  k.mat('glas');
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < hcuts.length; j++) {
    const cu0 = u0 + i * du, cu1 = u0 + (i + 1) * du, ch0 = hcuts[j], ch1 = hcuts[j + 1];
    const pieces = dd && j === 0 && cu1 > dd.d0 && cu0 < dd.d1
      ? [[cu0, Math.min(cu1, dd.d0), ch0, ch1], [Math.max(cu0, dd.d1), cu1, ch0, ch1], [Math.max(cu0, dd.d0), Math.min(cu1, dd.d1), dd.top, ch1]].filter((r) => r[1] - r[0] > 0.02)
      : [[cu0, cu1, ch0, ch1]];
    for (const r of pieces) {
      const cell = clipPoly(poly, rect(...r));
      if (cell.length >= 3) overlay(g, cell, C.glassBand, 0.03);
    }
  }
  // kader en stijlen (ijzer, donker), 5–7 cm vóór de steen
  k.mat('ijzer');
  for (let i = 1; i < n; i++) {
    const u = u0 + i * du, inDoor = dd && u > dd.d0 - 0.5 && u < dd.d1 + 0.5;
    if (inDoor) continue; // in de deuropening/schuifdeuren staat geen stijl
    const s = clipPoly(poly, rect(u - 0.07, u + 0.07, h0, h1)); if (s.length >= 3) overlay(g, s, C.mullion, 0.06);
  }
  if (dd) { // kozijn en twee open schuifdeuren (voor het zijglas)
    const W = 0.12, seg = (r, col, d) => { const s = clipPoly(poly, rect(...r)); if (s.length >= 3) overlay(g, s, col, d); };
    seg([dd.d0 - W, dd.d0, dd.h0, dd.top], C.mullion, 0.1); seg([dd.d1, dd.d1 + W, dd.h0, dd.top], C.mullion, 0.1);
    seg([dd.d0 - W, dd.d1 + W, dd.top, dd.top + 0.2], C.mullion, 0.1);
    for (const [a, b] of [[dd.d0 - W - 1.25, dd.d0 - W], [dd.d1 + W, dd.d1 + W + 1.25]]) {
      k.mat('glas'); seg([a, b, dd.h0 + 0.1, dd.top - 0.2], C.glassBand, 0.12);
      k.mat('ijzer');
      for (const r of [[a, a + 0.06, dd.h0, dd.top - 0.1], [b - 0.06, b, dd.h0, dd.top - 0.1], [a, b, dd.h0, dd.h0 + 0.1], [a, b, dd.top - 0.2, dd.top - 0.1]]) seg(r, C.frame, 0.14);
    }
  }
  for (const r of hcuts.slice(1, -1)) { const s = clipPoly(poly, rect(u0, u1, r - 0.1, r + 0.1)); if (s.length >= 3) overlay(g, s, C.mullion, 0.06); }
  for (let i = 0; i < poly.length; i++) { // kader: strook van 0,22 m langs elke rand, binnen de band
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const sg = area2(poly) > 0 ? 1 : -1, nx = (-(b[1] - a[1]) / L) * sg * 0.22, ny = ((b[0] - a[0]) / L) * sg * 0.22;
    const s = clipPoly([a, b, [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], poly);
    if (s.length >= 3) overlay(g, s, C.frame, 0.05);
  }
}
const inBand = (g, uv) => BANDS2[g].some((b) => {
  const us = b.p.map((p) => p[0]), hs = b.p.map((p) => p[1]);
  return uv[0] > Math.min(...us) - 0.9 && uv[0] < Math.max(...us) + 0.9 && uv[1] > Math.min(...hs) - 0.9 && uv[1] < Math.max(...hs) + 0.9;
}) || STRIPS2[g].some((st) => uv[0] > st[0][0] - 0.9 && uv[0] < st[1][0] + 0.9 && uv[1] > st[0][1] - 0.9 && uv[1] < st[2][1] + 0.9);

const report = [];
for (const f of faces) {
  const { F, ring, kind } = f;
  const horizontal = Math.abs(F.n[1]) > 0.9;
  const holes = [...f.holes];
  const grp = Object.keys(groups).find((g) => groups[g].members.has(f.i));
  const bands = [];
  if (ENTREES[f.i]) { // entree: onderaan over de breedte van het vlak
    const [lo, hi] = ENTREES[f.i], vm = F.vAt((lo + hi) / 2), xs = rowSpan(ring, vm), xs0 = rowSpan(ring, F.vAt(lo + 0.05));
    if (xs && xs0) { const a = Math.max(xs[0], xs0[0]) + 0.8, b = Math.min(xs[1], xs0[1]) - 0.8; let q = [[a, F.vAt(lo)], [b, F.vAt(lo)], [b, F.vAt(hi)], [a, F.vAt(hi)]]; if (F.v[1] < 0) q = q.reverse(); bands.push(q); }
  }
  const blocked = bands.map((b) => { const us = b.map((p) => p[0]), vs = b.map((p) => p[1]); return [Math.min(...us) - 0.9, Math.max(...us) + 0.9, Math.min(...vs) - 0.9, Math.max(...vs) + 0.9]; });
  const wins = [];
  if (Math.abs(F.n[1]) < 0.6 && f.A > 60) {
    const R = rng(1000 + f.i * 7919);
    const us = ring.map((p) => p[0]), u0 = Math.min(...us), u1 = Math.max(...us), width = u1 - u0;
    const narrow = width < 14; // kopgevels: rijen van 2–4 ramen rond het midden
    const tryWin = (r) => [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]].every((p) => inside2(p, ring) && edgeDist(p, ring) > 0.8)
      && holes.every((h) => !inside2([(r[0] + r[1]) / 2, (r[2] + r[3]) / 2], h))
      && blocked.every((b) => r[1] < b[0] || r[0] > b[1] || r[3] < b[2] || r[2] > b[3])
      && (!grp || [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]].every((p) => !inBand(grp, groups[grp].G.uh(F.to3(p[0], p[1])))));
    for (const y of ROWS) {
      const vb = F.vAt(y), vt = F.vAt(y + WIN_H);
      const top = y === ROWS[ROWS.length - 1];
      if (!top && R() < (narrow ? 0.2 : 0.1)) continue; // lege verdieping
      if (top) { // bovenste rij: regelmatig, net onder de dakrand (Commons 175308108)
        for (let u = u0 + 1.4; u < u1 - 2.6; u += 3.9) { const r = [u, u + 2.2, vb, vt]; if (R() < 0.85 && tryWin(r)) wins.push(r); }
        continue;
      }
      if (narrow) { // kopgevels: rijen van 2–3 brede ramen gecentreerd (Commons 190602964, 195990931)
        const vm = (vb + vt) / 2, xs = ring.length ? rowSpan(ring, vm) : null;
        if (!xs) continue;
        const pat = [[2.6, 2.6, 1.3], [2.6, 1.3, 2.6], [2.6, 2.6], [1.3, 2.6, 2.6], [2.6, 2.6, 2.6]][Math.floor(R() * 5)];
        const gap = 1.1, tot = pat.reduce((a, b) => a + b, 0) + gap * (pat.length - 1);
        let u = (xs[0] + xs[1]) / 2 - tot / 2;
        for (const w of pat) { const r = [u, u + w, vb, vt]; if (tryWin(r)) wins.push(r); u += w + gap; }
        continue;
      }
      let u = u0 + 1.0 + R() * 2.5;
      while (u < u1 - 2) {
        const w = [1.8, 2.4, 3.0, 3.6][Math.floor(R() * 4)];
        const r = [u, u + w, vb, vt];
        if (R() < 0.5 && tryWin(r)) wins.push(r);
        u += w + 1.2 + R() * 4.0;
      }
    }
  }
  for (const r of wins) holes.push([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]);
  for (const b of bands) holes.push(b);
  k.mat(horizontal ? 'natuursteen' : 'steenplaat');
  fill(F, ring, holes, horizontal ? C.roof : C.stone);
  k.mat('natuursteen');
  for (const r of wins) windowIn(F, r);
  const doorNaam = { 10: 'west', 14: 'oost' }[f.i];
  for (const b of bands) glazing(F, b, { rows: [], door: doorNaam ? { naam: doorNaam, uc: F.to2(doorPoint(doorNaam))[0] } : null });
  report.push(`${f.i}\t${kind}\t${f.dir}°\tA=${f.A.toFixed(0)}\tramen ${wins.length}\tentree ${bands.length}\t${grp ?? ''}`);
}
for (const g of Object.keys(groups)) {
  for (const b of BANDS2[g]) bandOverlay(g, b);
  k.mat('ijzer');
  for (const st of STRIPS2[g]) overlay(g, st, C.strip, 0.03); // donkere strook (lamellen) onder de bovenste raamrij
  const us = groups[g].tris.flatMap((t) => t.UH.map((p) => p[0]));
  report.push(`groep ${g}: ${groups[g].members.size} vlakken, u ${Math.min(...us).toFixed(1)}…${Math.max(...us).toFixed(1)}`);
}
// ───────── dakrand: glazen balustrade rond het dakterras (Commons 175308108, 85793501) ─────────
{
  const top = Math.max(...LOD.surfaces.flatMap((s) => s.p.map((p) => p[1])));
  const roofRing = LOD.surfaces.filter((s) => s.k === 'r').sort((a, b) => Math.abs(area2(b.p.map((p) => [p[0], p[2]]))) - Math.abs(area2(a.p.map((p) => [p[0], p[2]]))))
    .find((s) => s.p.every((p) => Math.abs(p[1] - top) < 0.05));
  const ring = roofRing.p;
  k.mat('ijzer');
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (L < 0.3) continue;
    const d = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], nOut = [d[2], 0, -d[0]];
    // ronde 5: het glas oogt op alle foto's als een lichte, groenblauwe band (dik gelaagd glas, kopse kant groen):
    // mat en licht (schrijnwerk), 1,3 m hoog, met een dunne bovenregel; zo blijft hij van ver zichtbaar
    const inset = mul(nOut, -0.12), h0 = top, h1 = top + 1.3;
    const A = add3(a, inset), B = add3(b, inset);
    k.mat('schrijnwerk');
    quadW([[A[0], h0, A[2]], [B[0], h0, B[2]], [B[0], h1, B[2]], [A[0], h1, A[2]]], C.rail, nOut);
    quadW([[A[0], h0, A[2]], [B[0], h0, B[2]], [B[0], h1, B[2]], [A[0], h1, A[2]]], C.rail, mul(nOut, -1));
    k.mat('ijzer');
    quadW([[A[0], h1, A[2]], [B[0], h1, B[2]], [B[0], h1 + 0.06, B[2]], [A[0], h1 + 0.06, A[2]]], C.railTop, nOut);
    quadW([[A[0], h1 + 0.06, A[2]], [B[0], h1 + 0.06, B[2]], add3([B[0], h1 + 0.06, B[2]], mul(nOut, -0.08)), add3([A[0], h1 + 0.06, A[2]], mul(nOut, -0.08))], C.railTop, [0, 1, 0]);
  }
  // pergola (cortenstaal) op het dakterras, Commons 175308108 / 85793501
  k.mat('ijzer');
  const pc = [262, top, 41], pw = 6, pd = 4, ph = 3.6;
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.block(...M([pc[0] + (dx * pw) / 2 - 0.12, top, pc[2] + (dz * pd) / 2 - 0.12]), ...M([pc[0] + (dx * pw) / 2 + 0.12, top + ph, pc[2] + (dz * pd) / 2 + 0.12]), C.rust);
  for (const dz of [-1, 1]) k.block(...M([pc[0] - pw / 2 - 0.12, top + ph - 0.3, pc[2] + (dz * pd) / 2 - 0.12]), ...M([pc[0] + pw / 2 + 0.12, top + ph, pc[2] + (dz * pd) / 2 + 0.12]), C.rust);
  for (let x = -pw / 2; x <= pw / 2 + 0.01; x += 1) k.block(...M([pc[0] + x - 0.05, top + ph - 0.15, pc[2] - pd / 2]), ...M([pc[0] + x + 0.05, top + ph, pc[2] + pd / 2]), C.rust);
}

// ───────── opslaan + botsvlak (3D BAG-footprint; de OSM-footprint wijkt op plaatsen meters af) ─────────
const res = save('forum', k, [{ knoop: 'forum', bag: FORUM_IDS[0], gevel }], { bag: FORUM_IDS, bron: 'docs/panden/forum.md', append: true });
{
  const file = path.resolve(import.meta.dirname, '../../public/models/placements.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ring = LOD.footprint.map(([x, z]) => [Math.round((x - ANKER[0]) * 100) / 100, Math.round((z - ANKER[1]) * 100) / 100]);
  Object.assign(doc.panden.find((p) => p.naam === 'forum').delen[0], { botsing: [ring], botsingVervangt: true });
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
}
if (DEBUG) fs.writeFileSync(process.env.FORUM_DEBUG, JSON.stringify(DEBUG));
if (process.argv.includes('--rapport')) console.log(report.join('\n'));
console.log(`anker ${gevel.anker}, richting ${gevel.richting}°, breedte ${gevel.breedte}`);
void res;

