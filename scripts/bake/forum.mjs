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

export const FORUM_IDS = ['5143', '6329'];
const LOD = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'forum-3dbag.json'), 'utf8'));
const k = createKit();
k.node('forum');

// ───────── kleuren (Commons 175308108 bewolkt, 101762796/151995090 zon, 190602964 tegenlicht) ─────────
const C = {
  stone: '8a8579', stoneLight: '948f84', stoneDark: '7d786d', reveal: '6d665b', frame: '3b3a38',
  glass: '3b6698', glassBand: '6a859b', mullion: '7d8286', roof: 'a8a296', roofDark: '8d887e',
  rail: '9cc4bc', railTop: '6c7a78', rust: '5a3a29', plinth: '2e3236', door: '2b2f33',
};

// ───────── plaatsing ─────────
const ANKER = [255.5, 49.5]; // ongeveer het midden van de dakrand (wereld)
const M = ([x, y, z]) => [x - ANKER[0], y, z - ANKER[1]];
const xs = LOD.footprint.map((p) => p[0] - ANKER[0]);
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
function glazing(F, poly, { pitch = 1.35, depth = 0.25, rows = [] } = {}) {
  const P = (a, b, d) => F.to3(a, b, d);
  k.mat('natuursteen');
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const inward = [-(b[1] - a[1]), b[0] - a[0]]; // links van de rand (ccw = binnen)
    const hint = add3(mul(F.u, inward[0]), mul(F.v, inward[1]));
    quadW([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], -depth), P(a[0], a[1], -depth)], C.reveal, hint);
  }
  k.mat('glas');
  fill(F, poly, [], C.glassBand, -depth);
  // stijlen en regels (ijzer), geclipt op de polygoon
  k.mat('ijzer');
  const us = poly.map((p) => p[0]), vs = poly.map((p) => p[1]);
  const span = (val, axis) => { // snijpunten van de lijn (u = val of v = val) met de polygoon
    const hits = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], p = axis, q = 1 - axis;
      if ((a[p] - val) * (b[p] - val) < 0) hits.push(a[q] + ((val - a[p]) / (b[p] - a[p])) * (b[q] - a[q]));
    }
    return hits.sort((x, y) => x - y);
  };
  for (let u = Math.min(...us) + pitch; u < Math.max(...us) - 0.2; u += pitch) {
    const h = span(u, 0);
    for (let i = 0; i + 1 < h.length; i += 2) faceBox(F, u - 0.09, u + 0.09, h[i], h[i + 1], -depth, -depth + 0.14, C.mullion);
  }
  for (const y of rows) {
    const v = F.vAt(y), h = span(v, 1);
    if (v <= Math.min(...vs) || v >= Math.max(...vs)) continue;
    for (let i = 0; i + 1 < h.length; i += 2) faceBox(F, h[i], h[i + 1], v - 0.14, v + 0.14, -depth, -depth + 0.14, C.mullion);
  }
  k.mat('natuursteen');
  return poly;
}

// ───────── gevels ─────────
// Glasbanden per LoD-vlak als polygonen in (u, h): u = horizontaal langs het vlak vanaf het eerste LoD-punt (rechts
// gezien van buiten), h = wereldhoogte. Maten afgelezen op Commons 175308108 (noordkant vanaf de Martinitoren),
// 128520956 (zuidkant), 101762837 / 190602964 (schuine vlakken, plint).
const BANDS = {
  // noordgevel (34 m, u = 0 bij de noordoosthoek): de trapsgewijze glasbanden van het roltrappenatrium
  65: [
    [[5, 35.6], [33.5, 35.6], [33.5, 39.8], [5, 39.8]],
    [[10, 31.6], [29, 31.6], [29, 35.6], [10, 35.6]],
    [[7, 27.6], [33.5, 27.6], [33.5, 31.6], [7, 31.6]],
    [[18, 23.4], [33.5, 23.4], [33.5, 27.6], [18, 27.6]],
    [[17, 12.4], [30, 12.4], [30, 19.2], [17, 19.2]],
    [[20, 0.4], [32.6, 0.4], [32.6, 5.6], [20, 5.6]], // plint (ingang Sint Jansstraat)
  ],
  // schuin noordwestvlak: de banden lopen schuin verder (Commons 175308108)
  85: [
    [[-3.5, 39.8], [8, 39.8], [5, 35.6], [-1.5, 35.6]],
    [[1, 31.6], [6.5, 31.6], [4.5, 27.6], [1.8, 27.6]],
    [[3.5, 23.2], [12, 23.2], [10, 19.2], [7.5, 19.2]],
  ],
  // zuidgevel (31,5 m, u = 0 bij de zuidwesthoek): zelfde ritme, gespiegeld (Commons 128520956)
  72: [
    [[0, 35.6], [24, 35.6], [24, 39.8], [0, 39.8]],
    [[4, 31.6], [20, 31.6], [20, 35.6], [4, 35.6]],
    [[0, 27.6], [26, 27.6], [26, 31.6], [0, 31.6]],
    [[0, 23.4], [14, 23.4], [14, 27.6], [0, 27.6]],
    [[3, 12.4], [16, 12.4], [16, 19.2], [3, 19.2]],
    [[1, 0.4], [14, 0.4], [14, 5.6], [1, 5.6]], // plint aan de Nieuwe Markt
  ],
  // schuin zuidoostvlak: één schuine band (Commons 101762837)
  91: [[[-3, 45.4], [5, 45.4], [10.5, 33.6], [4, 33.6]]],
  10: [[[1, 0.4], [8.6, 0.4], [8.6, 5.6], [1, 5.6]]], // westkop: entree Nieuwe Markt
  14: [[[2, 0.4], [13.4, 0.4], [13.4, 5.2], [2, 5.2]]], // oostkop: entree Schoolstraat
};
const DARK_STRIP = { 65: [[5, 42.0], [33.5, 42.0], [33.5, 42.8], [5, 42.8]], 85: [[-16.6, 42.0], [-14, 42.0], [-14, 42.8], [-16.6, 42.8]] };

const faces = LOD.surfaces.map((s, i) => {
  const F = faceFrame(s.p), ring = s.p.map(F.to2), holes = (s.h ?? []).map((h) => h.map(F.to2));
  const A = Math.abs(area2(ring));
  return { i, s, F, ring, holes, A, kind: s.k, dir: Math.round((Math.atan2(F.n[0], -F.n[2]) * 180) / Math.PI + 360) % 360 };
});

const report = [];
for (const f of faces) {
  const { F, ring, kind } = f;
  const horizontal = Math.abs(F.n[1]) > 0.9;
  const holes = [...f.holes];
  const toUV = (poly) => poly.map(([u, h]) => [u, F.vAt(h)]);
  let bands = (BANDS[f.i] ?? []).map(toUV);
  if (F.v[1] < 0) bands = bands.map((b) => [...b].reverse());
  const strip = DARK_STRIP[f.i] ? toUV(DARK_STRIP[f.i]) : null;
  const blocked = [...bands, ...(strip ? [strip] : [])].map((b) => { const us = b.map((p) => p[0]), vs = b.map((p) => p[1]); return [Math.min(...us) - 0.9, Math.max(...us) + 0.9, Math.min(...vs) - 0.9, Math.max(...vs) + 0.9]; });
  const wins = [];
  if (Math.abs(F.n[1]) < 0.6 && f.A > 60) {
    const R = rng(1000 + f.i * 7919);
    const us = ring.map((p) => p[0]), u0 = Math.min(...us), u1 = Math.max(...us), width = u1 - u0;
    const narrow = width < 14; // kopgevels: rijen van 2–4 ramen rond het midden
    const tryWin = (r) => [[r[0], r[2]], [r[1], r[2]], [r[0], r[3]], [r[1], r[3]]].every((p) => inside2(p, ring) && edgeDist(p, ring) > 0.8)
      && holes.every((h) => !inside2([(r[0] + r[1]) / 2, (r[2] + r[3]) / 2], h))
      && blocked.every((b) => r[1] < b[0] || r[0] > b[1] || r[3] < b[2] || r[2] > b[3]);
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
        const w = narrow ? 2.2 + R() * 0.9 : [1.8, 2.4, 3.0, 3.6][Math.floor(R() * 4)];
        const r = [u, u + w, vb, vt];
        if (R() < (narrow ? 0.8 : 0.5) && tryWin(r)) wins.push(r);
        u += w + (narrow ? 0.8 + R() * 0.9 : 1.2 + R() * 4.0);
      }
    }
  }
  for (const r of wins) holes.push([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]]);
  for (const b of bands) holes.push(b);
  if (strip) holes.push(strip);
  k.mat('natuursteen');
  fill(F, ring, holes, horizontal ? C.roof : C.stone);
  for (const r of wins) windowIn(F, r);
  for (const b of bands) { const hs = b.map((p) => F.to3(0, p[1])[1]); const lo = Math.min(...hs), hi = Math.max(...hs); glazing(F, b, { rows: hi - lo > 5 ? [lo + (hi - lo) / 2] : [] }); }
  if (strip) { // donkere, verdiepte strook (lamellen) onder de bovenste rij
    const P = (a, bb, d) => F.to3(a, bb, d), [p0, p1, p2, p3] = strip;
    quadW([P(...p0, -0.3), P(...p1, -0.3), P(...p2, -0.3), P(...p3, -0.3)], C.frame, F.n);
    for (let i = 0; i < 4; i++) { const a = strip[i], bq = strip[(i + 1) % 4]; quadW([P(...a, 0), P(...bq, 0), P(...bq, -0.3), P(...a, -0.3)], C.reveal, add3(F.to3((strip[0][0] + strip[2][0]) / 2, (strip[0][1] + strip[2][1]) / 2), mul(P(...a, 0), -1))); }
  }
  report.push(`${f.i}\t${kind}\t${f.dir}°\tA=${f.A.toFixed(0)}\tramen ${wins.length}\tbanden ${bands.length}`);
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
    const inset = mul(nOut, -0.15), h0 = top, h1 = top + 1.25;
    const A = add3(a, inset), B = add3(b, inset);
    quadW([[A[0], h0, A[2]], [B[0], h0, B[2]], [B[0], h1, B[2]], [A[0], h1, A[2]]], C.rail, nOut);
    quadW([[A[0], h0, A[2]], [B[0], h0, B[2]], [B[0], h1, B[2]], [A[0], h1, A[2]]], C.rail, mul(nOut, -1));
    quadW([[A[0], h1, A[2]], [B[0], h1, B[2]], [B[0], h1 + 0.05, B[2]], [A[0], h1 + 0.05, A[2]]], C.railTop, nOut);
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
if (process.argv.includes('--rapport')) console.log(report.join('\n'));
console.log(`anker ${gevel.anker}, richting ${gevel.richting}°, breedte ${gevel.breedte}`);
void res;

