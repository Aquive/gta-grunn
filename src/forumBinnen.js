// Groninger Forum van binnen (docs/panden/forum.md, "Binnen"): atrium met kriskras-roltrappen, vloeren, balie, café,
// glaspui, lift naar het dakterras. Plattegrond en logica: lib/forumBinnen.js (puur, getest). Eén opake mesh + één
// glasmesh (2 draw calls), alleen zichtbaar als de speler in het Forum of op het dak is; daarbuiten 0 extra calls.
// Eigen binnenlicht: emissie uit de vertexkleur (lichtpanelen fel), dus ook 's nachts en in de schaduw van de gevel.
// ?forumbinnen=0 = uit (dicht botsvlak, geen interieur).
import * as THREE from 'three';
import {
  O, D, N, INTERIOR, ENTRANCES, LEVELS, ATRIUM, ATRIUM_TOP, SLAB, GROUND_H, ESCALATORS, ESC_W, LIFT, ROOF_TERRACE,
  BALIE, BAR, CAFE_TABLES, BAR_STOOLS, LOUNGES, TRIBUNE_SEAT, EXPO, SHELVES, FORUM_PEOPLE, toWorld, holeSegments, bollards, insetRing, ROOF_TOP, ROOF_STAIR, TRIBUNE_STEPS,
} from './lib/forumBinnen.js';
import { pointInPolygon } from './lib/polygon.js';
import { getPeople } from './people.js';

// trap op het dak: onderrand (44 m) en bovenrand (48,4 m), elk van noord naar zuid
const ROOF_STAIR_E = [[ROOF_STAIR[4][0], ROOF_STAIR[4][1]], [ROOF_STAIR[0][0], ROOF_STAIR[0][1]]];
const ROOF_STAIR_T = [[ROOF_STAIR[3][0], ROOF_STAIR[3][1]], [ROOF_STAIR[2][0], ROOF_STAIR[2][1]]];
const C = {
  floor: '#b4afa5', floorUp: '#bdb8ad', ceiling: '#c9c7c2', wall: '#e2ded6', carpet: '#4a3b30', slat: '#8d8f90', green: '#2e4638', sofa: '#3b2c24',
  tribune: '#c4b79f', glassDoor: '#33404a', slabEdge: '#f1efea', truss: '#e9e9e7',
  steps: '#3d4044', rail: '#1e2124', light: '#fff4dc', wood: '#a8794a', woodLight: '#c9a77c', white: '#f3f2ee',
  chair: '#2f3a44', mullion: '#e9e9e6', door: '#3a3f44', bollard: '#5b6066', shelf: '#2e4638', books: '#8a5a3c',
  seat: '#55697a', sky: '#dfeefa', comb: '#e8b822', skirt: '#f5f4f0', stepsLit: '#585d64', cushion: '#c8573a', cushion2: '#d9a441', teal: '#2f6f73',
};

function acc() { return { pos: [], nor: [], col: [], glow: [] }; }
const col = (hex) => new THREE.Color(hex); // sRGB → lineair (ColorManagement)

/** Driehoek/vierhoek in lokale coördinaten (u, h, v) met gewenste normaal n; volgorde wordt omgedraaid als nodig. */
function poly(a, pts, n, hex, glow = 0) {
  const c = col(hex);
  const [p0] = pts;
  for (let i = 1; i + 1 < pts.length; i++) {
    let p1 = pts[i], p2 = pts[i + 1];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) [p1, p2] = [p2, p1];
    for (const p of [p0, p1, p2]) { a.pos.push(p[0], p[1], p[2]); a.nor.push(n[0], n[1], n[2]); a.col.push(c.r, c.g, c.b); a.glow.push(glow); }
  }
}
/** As-uitgelijnde doos in (u, h, v). */
function box(a, [u0, h0, v0], [u1, h1, v1], hex, { glow = 0, bottom = false } = {}) {
  poly(a, [[u0, h1, v0], [u1, h1, v0], [u1, h1, v1], [u0, h1, v1]], [0, 1, 0], hex, glow);
  if (bottom) poly(a, [[u0, h0, v0], [u1, h0, v0], [u1, h0, v1], [u0, h0, v1]], [0, -1, 0], hex, glow);
  poly(a, [[u0, h0, v0], [u1, h0, v0], [u1, h1, v0], [u0, h1, v0]], [0, 0, -1], hex, glow);
  poly(a, [[u0, h0, v1], [u1, h0, v1], [u1, h1, v1], [u0, h1, v1]], [0, 0, 1], hex, glow);
  poly(a, [[u0, h0, v0], [u0, h0, v1], [u0, h1, v1], [u0, h1, v0]], [-1, 0, 0], hex, glow);
  poly(a, [[u1, h0, v0], [u1, h0, v1], [u1, h1, v1], [u1, h1, v0]], [1, 0, 0], hex, glow);
}
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const norm = (p) => { const l = Math.hypot(...p) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
const addv = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
/** Balk van p0 naar p1 (lokale 3D-punten), doorsnede w (horizontaal) × h (loodrecht), vier zijvlakken + kopse kanten. */
function beam(a, p0, p1, w, h, hex) {
  const d = norm(sub(p1, p0));
  const s = norm(cross(d, [0, 1, 0])), up = norm(cross(s, d));
  const c = (p, i, j) => addv(addv(p, s, (i * w) / 2), up, (j * h) / 2);
  const q = (i, j) => [c(p0, i, j), c(p1, i, j)];
  const faces = [[[1, -1], [1, 1], s], [[-1, -1], [-1, 1], s.map((x) => -x)], [[-1, 1], [1, 1], up], [[-1, -1], [1, -1], up.map((x) => -x)]];
  for (const [[i0, j0], [i1, j1], n] of faces) { const [a0, a1] = q(i0, j0), [b0, b1] = q(i1, j1); poly(a, [a0, a1, b1, b0], n, hex); }
  for (const [p, n] of [[p0, d.map((x) => -x)], [p1, d]]) poly(a, [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], n, hex);
}
/** Liggend vlak (u, v)-ring met gaten op hoogte h; normaal omhoog of omlaag. */
function flat(a, ring, holes, h, up, hex, glow = 0) {
  const tris = THREE.ShapeUtils.triangulateShape(ring.map(([u, v]) => new THREE.Vector2(u, v)), holes.map((r) => r.map(([u, v]) => new THREE.Vector2(u, v))));
  const all = [ring, ...holes].flat();
  for (const t of tris) poly(a, t.map((i) => [all[i][0], h, all[i][1]]), [0, up ? 1 : -1, 0], hex, glow);
}
/** Staande wand langs p → q (u, v) van h0 tot h1, normaal naar kant `side` (+1 = links), met rechthoekige openingen [s0, s1, h0, h1]. */
function wall(a, p, q, h0, h1, side, hex, openings = []) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L;
  const n = [-ez * side, 0, ex * side];
  const ss = [...new Set([0, L, ...openings.flatMap((o) => [o[0], o[1]]).map((s) => Math.min(L, Math.max(0, s)))])].sort((x, y) => x - y);
  const hs = [...new Set([h0, h1, ...openings.flatMap((o) => [o[2], o[3]]).map((h) => Math.min(h1, Math.max(h0, h)))])].sort((x, y) => x - y);
  const at = (s, h) => [p[0] + ex * s, h, p[1] + ez * s];
  for (let i = 0; i + 1 < ss.length; i++) for (let j = 0; j + 1 < hs.length; j++) {
    const sm = (ss[i] + ss[i + 1]) / 2, hm = (hs[j] + hs[j + 1]) / 2;
    if (ss[i + 1] - ss[i] < 1e-3 || hs[j + 1] - hs[j] < 1e-3) continue;
    if (openings.some((o) => sm > o[0] && sm < o[1] && hm > o[2] && hm < o[3])) continue;
    poly(a, [at(ss[i], hs[j]), at(ss[i + 1], hs[j]), at(ss[i + 1], hs[j + 1]), at(ss[i], hs[j + 1])], n, hex);
  }
}
const area2 = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };

/** Opbouw (lokaal) → { opaque, glass } accumulators. */
export function buildForumInterior() {
  const A = acc(), G = acc();
  const inner = area2(INTERIOR) > 0 ? 1 : -1; // kant van het interieur t.o.v. een rand (links = +1)
  // ── vloeren en plafonds ──
  flat(A, INTERIOR, [], GROUND_H, true, C.floor);
  for (let i = 1; i < LEVELS.length; i++) {
    const L = LEVELS[i];
    flat(A, INTERIOR, [L.hole], L.h, true, i <= 2 ? C.floorUp : C.floorUp);
    flat(A, INTERIOR, [L.hole], L.h - SLAB, false, C.ceiling);
    const hs = area2(L.hole) > 0 ? 1 : -1;
    for (let k = 0; k < L.hole.length; k++) wall(A, L.hole[k], L.hole[(k + 1) % L.hole.length], L.h - SLAB, L.h, hs, C.slabEdge); // kopse kant naar het atrium
    // glazen balustrade 1,1 m met donkere leuning, open waar een roltrap aankomt
    for (const [p, q] of holeSegments(L, true)) {
      poly(G, [[p[0], L.h, p[1]], [q[0], L.h, q[1]], [q[0], L.h + 1.1, q[1]], [p[0], L.h + 1.1, p[1]]], [0, 0, 1], C.sky);
      beam(A, [p[0], L.h + 1.12, p[1]], [q[0], L.h + 1.12, q[1]], 0.07, 0.05, C.rail);
    }
  }
  flat(A, INTERIOR, [], ATRIUM_TOP, false, C.ceiling);
  // daklicht boven het atrium
  { const [u0, u1, v0, v1] = ATRIUM; poly(A, [[u0 + 1, ATRIUM_TOP - 0.02, v0 + 1], [u1 - 1, ATRIUM_TOP - 0.02, v0 + 1], [u1 - 1, ATRIUM_TOP - 0.02, v1 - 1], [u0 + 1, ATRIUM_TOP - 0.02, v1 - 1]], [0, -1, 0], C.sky, 1.4); }
  // lichtlijnen onder elke vloer (2,4 × 0,1 m om de 3 m, Commons 151995091: lange smalle armaturen in een lamellenplafond)
  const lightRing = insetRing(INTERIOR, 0.9);
  for (let i = 1; i <= LEVELS.length; i++) {
    const L = LEVELS[i], h = (L ? L.h - SLAB : ATRIUM_TOP) - 0.015;
    for (let u = 2; u < 72; u += 3) for (let v = -10; v < 13; v += 3) {
      if (!pointInPolygon([u, v], lightRing) || (L?.hole && pointInPolygon([u, v], L.hole)) || (!L && pointInPolygon([u, v], [[ATRIUM[0], ATRIUM[2]], [ATRIUM[1], ATRIUM[2]], [ATRIUM[1], ATRIUM[3]], [ATRIUM[0], ATRIUM[3]]]))) continue;
      poly(A, [[u - 1.2, h, v - 0.05], [u + 1.2, h, v - 0.05], [u + 1.2, h, v + 0.05], [u - 1.2, h, v + 0.05]], [0, -1, 0], C.light, 2.6);
    }
  }
  // ── binnenkant gevel, met de ingangen en de glaspui aan de Nieuwe Markt (noordrand, u 40–62, tot 14,4 m) ──
  for (let k = 0; k < INTERIOR.length; k++) {
    const p = INTERIOR[k], q = INTERIOR[(k + 1) % INTERIOR.length];
    const Lg = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / Lg, ez = (q[1] - p[1]) / Lg;
    const sOf = (u, v) => (u - p[0]) * ex + (v - p[1]) * ez;
    const openings = [];
    for (const e of ENTRANCES) {
      const t = crossAt(p, q, e.a, e.b);
      if (t !== null) openings.push([t - e.w / 2, t + e.w / 2, 0, e.h]);
    }
    if (k === 1) { // noordrand: glaspui (plint) + mullions; bij de ingang is de pui open (de strook is de ingangsgang)
      const s0 = sOf(41, -8), s1 = sOf(61, -2);
      const gap = openings.map(([a, b, , h]) => [a, b, h]).find(([a, b]) => a > s0 - 1 && b < s1 + 1); // [s0, s1, h] van de ingang
      openings.push([s0, s1, 0, 14.4]);
      const at = (s, h) => [p[0] + ex * s, h, p[1] + ez * s];
      const inGap = (s) => gap && s > gap[0] - 0.05 && s < gap[1] + 0.05;
      for (let s = s0; s <= s1 + 0.01; s += (s1 - s0) / Math.round((s1 - s0) / 1.75)) beam(A, at(s, inGap(s) ? gap[2] : 0), at(s, 14.4), 0.09, 0.14, C.mullion);
      for (const h of [5.0, 9.8, 14.4]) beam(A, at(s0, h), at(s1, h), 0.12, 0.12, C.mullion);
      const pane = (a, b, h0, h1) => poly(G, [at(a, h0), at(b, h0), at(b, h1), at(a, h1)], [-ez * inner, 0, ex * inner], C.sky);
      if (gap) { pane(s0, gap[0], 0, 14.4); pane(gap[1], s1, 0, 14.4); pane(gap[0], gap[1], gap[2], 14.4); } else pane(s0, s1, 0, 14.4);
    }
    wall(A, p, q, 0, ATRIUM_TOP, inner, C.wall, openings);
  }
  // ── lamellenwand langs de zuidkant van het atrium (Commons 151995091, 84587576: hoge wand met staande lamellen) ──
  {
    const p = INTERIOR[3], q = INTERIOR[4]; // zuidrand (oost → west)
    const Lg = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / Lg, ez = (q[1] - p[1]) / Lg, nx = -ez * inner, nz = ex * inner;
    const sOf = (u) => ((u - p[0]) / ex); // langs de rand, ruwweg per u
    const sA = Math.max(0, Math.min(sOf(42), sOf(20))), sB = Math.min(Lg, Math.max(sOf(42), sOf(20)));
    for (let s = sA; s < sB; s += 0.3) {
      const a = [p[0] + ex * s + nx * 0.06, p[1] + ez * s + nz * 0.06], b = [p[0] + ex * (s + 0.12) + nx * 0.06, p[1] + ez * (s + 0.12) + nz * 0.06];
      poly(A, [[a[0], 0.3, a[1]], [b[0], 0.3, b[1]], [b[0], ATRIUM_TOP, b[1]], [a[0], ATRIUM_TOP, a[1]]], [nx, 0, nz], C.slat);
    }
  }
  // ── ingangen: vloer, plafond en zijwanden vanaf de gevel; paaltjes achter de deuren ──
  for (const e of ENTRANCES) {
    const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    const s0 = e.gevel - 0.1, s1 = L;
    const P = (s, o, h) => [e.a[0] + tx * s + nx * o, h, e.a[1] + tz * s + nz * o];
    poly(A, [P(s0, -e.w / 2, GROUND_H), P(s1, -e.w / 2, GROUND_H), P(s1, e.w / 2, GROUND_H), P(s0, e.w / 2, GROUND_H)], [0, 1, 0], C.floor);
    poly(A, [P(s0, -e.w / 2, e.h), P(s1, -e.w / 2, e.h), P(s1, e.w / 2, e.h), P(s0, e.w / 2, e.h)], [0, -1, 0], C.ceiling);
    for (const sg of [-1, 1]) poly(A, [P(s0, sg * e.w / 2, 0), P(s1, sg * e.w / 2, 0), P(s1, sg * e.w / 2, e.h), P(s0, sg * e.w / 2, e.h)], [-nx * sg, 0, -nz * sg], C.wall);
    for (const [u, v] of bollards(e)) box(A, [u - 0.1, 0, v - 0.1], [u + 0.1, 0.9, v + 0.1], C.bollard);
  }
  // ── roltrappen: vakwerk, treden, glazen zijkanten, leuningen ──
  for (const e of ESCALATORS) {
    const a = e.a, b = e.b, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    const prof = [[-0.8, a[2]], [0, a[2]], [L, b[2]], [L + 0.8, b[2]]];
    const P = (s, o, h) => [a[0] + tx * s + nx * o, h, a[1] + tz * s + nz * o];
    for (let i = 0; i + 1 < prof.length; i++) {
      const [s0, h0] = prof[i], [s1, h1] = prof[i + 1];
      let up = norm(cross(sub(P(s1, 0, h1), P(s0, 0, h0)), [nx, 0, nz]));
      if (up[1] < 0) up = up.map((x) => -x);
      poly(A, [P(s0, -ESC_W / 2, h0 + 0.01), P(s1, -ESC_W / 2, h1 + 0.01), P(s1, ESC_W / 2, h1 + 0.01), P(s0, ESC_W / 2, h0 + 0.01)], up, C.stepsLit, 0.35);
      beam(A, P(s0, 0, h0 - 0.5), P(s1, 0, h1 - 0.5), ESC_W + 0.1, 1.0, C.truss);
      // onderkant: warm licht dat het vakwerk uit het atrium laat oplichten
      poly(A, [P(s0, -ESC_W / 2, h0 - 1.01), P(s1, -ESC_W / 2, h1 - 1.01), P(s1, ESC_W / 2, h1 - 1.01), P(s0, ESC_W / 2, h0 - 1.01)], up.map((x) => -x), C.light, 1.5);
      for (const sg of [-1, 1]) {
        const o = sg * (ESC_W / 2);
        poly(A, [P(s0, o + sg * 0.05, h0 - 1.0), P(s1, o + sg * 0.05, h1 - 1.0), P(s1, o + sg * 0.05, h1 + 0.32), P(s0, o + sg * 0.05, h0 + 0.32)], [nx * sg, 0, nz * sg], C.skirt, 0.25); // witte zijpanelen
        poly(A, [P(s0, o + sg * 0.052, h0 + 0.3), P(s1, o + sg * 0.052, h1 + 0.3), P(s1, o + sg * 0.052, h1 + 0.36), P(s0, o + sg * 0.052, h0 + 0.36)], [nx * sg, 0, nz * sg], C.light, 2.4); // lichtlijn
        poly(G, [P(s0, o, h0 + 0.32), P(s1, o, h1 + 0.32), P(s1, o, h1 + 0.95), P(s0, o, h0 + 0.95)], [nx * sg, 0, nz * sg], C.sky);
        beam(A, P(s0, o, h0 + 0.98), P(s1, o, h1 + 0.98), 0.09, 0.07, C.rail);
      }
    }
  }
  for (const e of ESCALATORS) { // gele kamplaten aan beide einden (opvallend, waarschuwt bij het opstappen)
    const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    for (const [s0, s1, h] of [[-0.4, 0.05, e.a[2]], [L - 0.05, L + 0.4, e.b[2]]]) {
      const Q = (s, o) => [e.a[0] + tx * s + nx * o, h + 0.02, e.a[1] + tz * s + nz * o];
      poly(A, [Q(s0, -ESC_W / 2), Q(s1, -ESC_W / 2), Q(s1, ESC_W / 2), Q(s0, ESC_W / 2)], [0, 1, 0], C.comb, 0.5);
    }
  }
  // ── lift: glazen schacht met stijlen, deuren per stop, lifthuis op het dakterras ──
  {
    const [u0, u1, v0, v1] = LIFT.box, top = ROOF_TERRACE + 2.8;
    for (const [p, q, n] of [[[u0, v0], [u1, v0], [0, 0, -1]], [[u1, v0], [u1, v1], [1, 0, 0]], [[u1, v1], [u0, v1], [0, 0, 1]], [[u0, v1], [u0, v0], [-1, 0, 0]]]) {
      poly(G, [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], ATRIUM_TOP, q[1]], [p[0], ATRIUM_TOP, p[1]]], n, C.sky);
    }
    for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) beam(A, [u, 0, v], [u, ATRIUM_TOP, v], 0.12, 0.12, C.mullion);
    box(A, [u0 + 0.15, 0.05, v0 + 0.15], [u1 - 0.15, 2.5, v1 - 0.15], C.white, { bottom: false }); // cabine beneden
    for (const h of [GROUND_H, 5.4, 10.2]) poly(A, [[LIFT.door[0] - 0.55, h, v0 - 0.02], [LIFT.door[0] + 0.55, h, v0 - 0.02], [LIFT.door[0] + 0.55, h + 2.2, v0 - 0.02], [LIFT.door[0] - 0.55, h + 2.2, v0 - 0.02]], [0, 0, -1], C.door);
    box(A, [u0, ROOF_TERRACE, v0], [u1, top, v1], C.glassDoor);
    box(A, [u0 - 0.1, top, v0 - 0.1], [u1 + 0.1, top + 0.15, v1 + 0.1], C.white);
    poly(A, [[LIFT.door[0] - 0.55, ROOF_TERRACE, v0 - 0.02], [LIFT.door[0] + 0.55, ROOF_TERRACE, v0 - 0.02], [LIFT.door[0] + 0.55, ROOF_TERRACE + 2.2, v0 - 0.02], [LIFT.door[0] - 0.55, ROOF_TERRACE + 2.2, v0 - 0.02]], [0, 0, -1], C.door);
    poly(A, [[LIFT.door[0] - 0.7, ROOF_TERRACE + 2.35, v0 - 0.03], [LIFT.door[0] + 0.7, ROOF_TERRACE + 2.35, v0 - 0.03], [LIFT.door[0] + 0.7, ROOF_TERRACE + 2.55, v0 - 0.03], [LIFT.door[0] - 0.7, ROOF_TERRACE + 2.55, v0 - 0.03]], [0, 0, -1], C.light, 1.5);
  }
  // ── balie met bord en lichtlijn (westkant), café met bar, krukken en tafeltjes (oostkant), zitjes, leestribune, expo, boekenkasten ──
  { const [u0, u1, v0, v1, h] = BALIE; box(A, [u0, 0, v0], [u1, h - 0.05, v1], C.white); box(A, [u0 - 0.05, h - 0.05, v0 - 0.05], [u1 + 0.05, h, v1 + 0.05], C.wood);
    box(A, [u0 + 0.2, 0.25, v1 - 0.02], [u1 - 0.2, 0.32, v1 + 0.02], C.light, { glow: 2 }); // lichtlijn voor de balie
    box(A, [u0 + 0.4, h, v0 + 0.1], [u0 + 1.0, h + 0.4, v0 + 0.6], C.chair); box(A, [u1 - 1.0, h, v0 + 0.1], [u1 - 0.4, h + 0.4, v0 + 0.6], C.chair); // schermen
    box(A, [u0 + 0.5, 3.0, v0 + 0.4], [u1 - 0.5, 3.6, v0 + 0.5], C.teal); // hangend bord 'Informatie'
    box(A, [u0 + 0.6, 3.05, v0 + 0.36], [u1 - 0.6, 3.55, v0 + 0.4], C.light, { glow: 1.6 }); }
  { const [u0, u1, v0, v1, h] = BAR; box(A, [u0, 0, v0], [u1, h - 0.05, v1], C.wood); box(A, [u0 - 0.05, h - 0.05, v0 - 0.05], [u1 + 0.05, h, v1 + 0.05], C.white);
    box(A, [u1 + 0.3, 0, v0], [u1 + 0.7, 2.2, v1], C.shelf); box(A, [u1 + 0.1, 1.2, v0 + 0.2], [u1 + 0.3, 2.1, v1 - 0.2], C.light, { glow: 1.4 }); // achterwand met flessen/licht
    box(A, [u0 - 0.3, 0.2, v0 + 0.1], [u0 - 0.25, 0.3, v1 - 0.1], C.light, { glow: 2 }); }
  for (const [u, v] of BAR_STOOLS) { box(A, [u - 0.04, 0, v - 0.04], [u + 0.04, 0.65, v + 0.04], C.rail); box(A, [u - 0.2, 0.65, v - 0.2], [u + 0.2, 0.72, v + 0.2], C.cushion); }
  for (const [u, v] of CAFE_TABLES) {
    box(A, [u - 0.4, 0.7, v - 0.4], [u + 0.4, 0.75, v + 0.4], C.woodLight);
    box(A, [u - 0.05, 0, v - 0.05], [u + 0.05, 0.7, v + 0.05], C.rail);
    for (const sg of [-1, 1]) { const cv = v + sg * 0.75; box(A, [u - 0.22, 0, cv - 0.22], [u + 0.22, 0.45, cv + 0.22], C.chair); box(A, [u - 0.22, 0.45, cv + sg * 0.17], [u + 0.22, 0.85, cv + sg * 0.22], C.chair); }
  }
  // loungebanken op de begane grond (rug naar de noordkant, kussens)
  for (const [u0, u1, v0, v1, h] of LOUNGES) {
    box(A, [u0, h, v0], [u1, h + 0.42, v1], C.sofa); box(A, [u0, h + 0.42, v0], [u1, h + 0.9, v0 + 0.22], C.sofa);
    for (let u = u0 + 0.2; u < u1 - 0.5; u += 1.2) box(A, [u, h + 0.42, v0 + 0.25], [u + 1.0, h + 0.55, v1 - 0.05], Math.round(u) % 2 ? C.cushion : C.cushion2);
  }
  // leestribune: brede houten treden met kussens (Commons 85793545-serie)
  { const T = TRIBUNE_SEAT; for (let r = 0; r < T.rows; r++) {
      const v0 = T.v0 + r * T.depth, h = GROUND_H + (r + 1) * T.rise;
      box(A, [T.u[0], GROUND_H, v0], [T.u[1], h, v0 + T.depth], C.woodLight);
      for (let u = T.u[0] + 0.3; u < T.u[1] - 1; u += 2.2) box(A, [u, h, v0 + 0.1], [u + 1.1, h + 0.1, v0 + T.depth - 0.1], (Math.round(u) + r) % 2 ? C.cushion : C.teal);
    } }
  // expo-panelen: vrijstaande witte panelen met gekleurde vlakken (informatie/kunst), lichtlijn erboven
  EXPO.forEach(([u, v, k], n) => {
    const f = [C.teal, C.cushion, C.cushion2, '#3b5b8a'][k % 4];
    box(A, [u - 1.25, 0, v - 0.06], [u + 1.25, 2.4, v + 0.06], C.white);
    box(A, [u - 1.0, 0.7, v - 0.07], [u + 0.1, 2.0, v + 0.07], f);
    box(A, [u + 0.25, 1.1, v - 0.07], [u + 1.0, 2.0, v + 0.07], C.sky, { glow: 0.5 });
    box(A, [u - 1.25, 2.4, v - 0.1], [u + 1.25, 2.5, v + 0.1], C.light, { glow: 1.8 });
  });
  // boekenkasten (donkergroen met gekleurde ruggen), verdieping 1 en 2
  for (const [u0, u1, v0, v1, h] of SHELVES) {
    box(A, [u0, h, v0], [u1, h + 2.2, v1], C.shelf);
    box(A, [u0 + 0.06, h + 0.3, v0 - 0.02], [u1 - 0.06, h + 2.1, v1 + 0.02], C.books);
    for (let hh = 0.7; hh < 2.1; hh += 0.45) box(A, [u0 + 0.05, h + hh, v0 - 0.03], [u1 - 0.05, h + hh + 0.04, v1 + 0.03], C.shelf);
  }
  // leeshoek op bruin tapijt (1e verdieping west, 2e verdieping oost) met banken
  for (const [u0, u1, v0, v1, h] of [[6, 18, 0.5, 4.5, 5.4], [48, 62, -0.5, 4.5, 10.2]]) {
    poly(A, [[u0, h + 0.01, v0], [u1, h + 0.01, v0], [u1, h + 0.01, v1], [u0, h + 0.01, v1]], [0, 1, 0], C.carpet);
    for (let u = u0 + 2; u < u1 - 1; u += 4) { box(A, [u - 1.1, h, v0 + 1.2], [u + 1.1, h + 0.45, v0 + 2.0], C.sofa); box(A, [u - 1.1, h + 0.45, v0 + 1.2], [u + 1.1, h + 0.85, v0 + 1.45], C.sofa); }
  }
  // dakterras: tribune (treden op de trap van 3D BAG-vlak 83) en terrastafeltjes (Commons 195952700, 85793501)
  {
    const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const P = (k, t) => { const [u, v] = lerp2(lerp2(ROOF_STAIR_E[0], ROOF_STAIR_E[1], t), lerp2(ROOF_STAIR_T[0], ROOF_STAIR_T[1], t), k); return [u, 0, v]; };
    const n = TRIBUNE_STEPS, rise = (ROOF_TOP - ROOF_TERRACE) / n;
    for (let i = 0; i < n; i++) {
      const h = ROOF_TERRACE + rise * (i + 1), k0 = i / n, k1 = (i + 1) / n;
      const c = [P(k0, 0), P(k0, 1), P(k1, 1), P(k1, 0)];
      poly(A, c.map((p) => [p[0], h, p[2]]), [0, 1, 0], C.tribune);
      const f0 = P(k0, 0), f1 = P(k0, 1), d = norm([P(k1, 0)[0] - f0[0], 0, P(k1, 0)[2] - f0[2]]);
      poly(A, [[f0[0], h - rise, f0[2]], [f1[0], h - rise, f1[2]], [f1[0], h, f1[2]], [f0[0], h, f0[2]]], d.map((x) => -x), C.tribune);
    }
    for (const [u, v] of [[31, -2], [31, 1.5], [33.5, -2.6], [37.5, -2.2], [38.5, 1.2]]) {
      box(A, [u - 0.35, ROOF_TERRACE + 0.72, v - 0.35], [u + 0.35, ROOF_TERRACE + 0.76, v + 0.35], C.white);
      box(A, [u - 0.04, ROOF_TERRACE, v - 0.04], [u + 0.04, ROOF_TERRACE + 0.72, v + 0.04], C.rail);
      for (const sg of [-1, 1]) box(A, [u - 0.2, ROOF_TERRACE, v + sg * 0.65 - 0.2], [u + 0.2, ROOF_TERRACE + 0.45, v + sg * 0.65 + 0.2], C.chair);
    }
  }
  return { opaque: A, glass: G };
}

/** Kruist de middellijn a → b de rand p → q? Positie langs de rand (m) of null. */
function crossAt(p, q, a, b) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L, dx = b[0] - a[0], dz = b[1] - a[1];
  const det = dx * ez - dz * ex;
  if (Math.abs(det) < 1e-9) return null;
  const t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / det;
  if (t < 0 || t > 1) return null;
  const s = (a[0] + dx * t - p[0]) * ex + (a[1] + dz * t - p[1]) * ez;
  return s >= 0 && s <= L ? s : null;
}

function toGeometry(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.setAttribute('aGlow', new THREE.Float32BufferAttribute(a.glow, 1));
  g.computeBoundingSphere();
  return g;
}

/**
 * Mesh in de scène zetten (onzichtbaar tot de speler binnen is). `fb` = createForumBinnen(y0) uit lib/forumBinnen.js.
 * update({x, z, y}, camera) per frame: zichtbaarheid en binnenmodus (camera.far omlaag: de stad buiten valt weg).
 */
export function createForumInterior(scene, fb, { indoorFar = 260 } = {}) {
  const { opaque, glass } = buildForumInterior();
  const group = new THREE.Group();
  group.name = 'forum-binnen';
  group.matrixAutoUpdate = false;
  group.matrix.set(D[0], 0, N[0], O[0], 0, 1, 0, fb.y0, D[1], 0, N[1], O[1], 0, 0, 0, 1);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    // binnenlicht: elke kleur licht zelf een beetje op (geen schaduw van de gevel), lichtpanelen fel
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * (0.16 + vGlow);');
  };
  mat.customProgramCacheKey = () => 'forum-binnen';
  mat.userData.snow = false; // binnen: geen sneeuwlaag (src/snow.js)
  const gmat = new THREE.MeshStandardMaterial({ color: '#cfe6e4', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }); gmat.userData.snow = false;
  const mOpaque = new THREE.Mesh(toGeometry(opaque), mat);
  const mGlass = new THREE.Mesh(toGeometry(glass), gmat);
  mOpaque.name = 'forum-binnen'; mGlass.name = 'forum-binnen-glas';
  mGlass.renderOrder = 2;
  for (const m of [mOpaque, mGlass]) { m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; group.add(m); }
  group.visible = false;
  scene.add(group);
  group.updateMatrixWorld(true);
  let indoor = false, farBefore = null;
  return {
    group,
    tris: (opaque.pos.length + glass.pos.length) / 9,
    get indoor() { return indoor; },
    update(p, camera) {
      const vis = fb.inside(p.x, p.z) || fb.onRoof(p.x, p.z, p.y);
      if (vis !== group.visible) group.visible = vis;
      const want = fb.indoors(p.x, p.z, p.y);
      if (want !== indoor) {
        indoor = want;
        if (indoor) { farBefore = camera.far; camera.far = Math.min(camera.far, indoorFar); }
        else if (farBefore !== null) camera.far = farBefore;
        camera.updateProjectionMatrix();
      }
    },
  };
}

/**
 * Stilstaande bezoekers en personeel (VAT-idle, bestaande voetgangersfiguren: +0 draw calls). Alleen zichtbaar als het
 * interieur zichtbaar is. Zittende figuren bestaan niet in de VAT-set; ze staan bij balie, bar, expo, kasten en roltrap.
 */
export function createForumPeople(fb, interior, people = getPeople()) {
  const list = FORUM_PEOPLE.map(([u, v, h, look], i) => {
    const [x, z] = toWorld(u, v), [lx, lz] = toWorld(look[0], look[1]);
    const heading = Math.atan2(lx - x, -(lz - z));
    return { id: 7000 + i * 13, x, z, prevX: x, prevZ: z, heading, prevHeading: heading, speed: 0, gy: fb.y0 + h };
  });
  people.addSource({ list, kind: 'ped', idBase: 460000, visible: () => interior.group.visible });
  return { list };
}
