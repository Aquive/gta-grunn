// Afgeschuinde inritten en hellingbanen (pure geometrie, geen three): de verhoogde stoep (layers.js SIDEWALK) krijgt
// waar het in het echt vlak loopt een geleidelijke helling in plaats van een trede van 11-13 cm.
//  - zebra's/oversteken (city.markings k z/b/f): de hoge band naast de rijbaan valt over de breedte van de oversteek weg
//    ('verlaagde band', NL: inritband); daar ligt een helling van de stoephoogte naar de rijbaan, met zachte flanken;
//  - overgang stoep -> vlak naburig stoepvlak (oversteekstrook, uitrit, winkelstraat, plein; de buur is een stoepklasse of
//    `flat`): de opsluitband valt weg en de helling ligt over de eerste 0,5-1,2 m van het lagere vlak.
// De helling ligt BOVEN het lagere vlak (loopt uit op nul dikte), dus de verhoogde stoepmesh hoeft niet gesneden te worden.
// Een helling: { a, b, ox, oz, len, flank, yHi, yLo, kind, zebra? }: rand a-b (op de stoephoogte yHi), (ox, oz) = eenheids-
// richting weg van de stoep, len = hellinglengte, flank = uitloop aan de uiteinden (0 of len), yLo = hoogte van het lagere
// vlak. Hoogte op (u, s) (u langs de rand, s weg van de rand): yLo + (yHi - yLo) * max(0, 1 - max(s, uitloop) / len).
// Alleen pure functies van data (city.ground, city.markings), zodat ze zowel bij het laden als in de build draaien.
import { LAYER_Y, PED, ROAD, SIDEWALK } from '../layers.js';
import { raisedEdges } from './groundCover.js';

export const INRIT = Object.freeze({ len: 1.2, minLen: 0.5, crossHalf: 1.6, step: 0.25, sideReach: 3, minDrop: 0.02 });
const SIDE = new Set(['trottoir', 'voetgangers', 'verhard']);
// BGT-functie van een inrit: ook als het vlak als halfverhard (grind) of anders is geclassificeerd hoort er een helling
const INRIT_FN = new Set(['inrit', 'calamiteitendoorsteek']);
const EDGE_BIAS = 0.005; // helling ligt een paar mm boven het lagere vlak (zelfde mesh als de bestrating: z-volgorde)
const CROSS_KINDS = new Set(['z', 'b', 'f']);
const CELL = 16;
const ck = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Raster op de oversteekmarkeringen; near(x, z) → de oversteek (marking) waarvan de zone het punt bevat, of null. */
export function crossingZones(markings, { half = INRIT.crossHalf, reach = INRIT.sideReach } = {}) {
  const cells = new Map();
  for (const m of markings ?? []) {
    if (!CROSS_KINDS.has(m.k)) continue;
    const R = (m.w ?? 6) / 2 + reach + half;
    for (let cx = Math.floor((m.x - R) / CELL); cx <= Math.floor((m.x + R) / CELL); cx++) {
      for (let cz = Math.floor((m.z - R) / CELL); cz <= Math.floor((m.z + R) / CELL); cz++) {
        const l = cells.get(ck(cx, cz));
        if (l) l.push(m); else cells.set(ck(cx, cz), [m]);
      }
    }
  }
  return (x, z) => {
    for (const m of cells.get(ck(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const dx = Math.sin(m.rot), dz = Math.cos(m.rot), rx = x - m.x, rz = z - m.z;
      const td = rx * dx + rz * dz, tp = -rx * dz + rz * dx;
      if (Math.abs(td) <= half && Math.abs(tp) <= (m.w ?? 6) / 2 + reach) return m;
    }
    return null;
  };
}

/**
 * Splitst `edges` (raisedEdges) in: overgebleven randstukken (zonder de verlaagde stukken) en hellingen.
 * @param {object} o  { markings, cover (index.at), isCarriage, probe }
 * @returns {{edges: Array, ramps: Array}}
 */
export function planInritten(edges, { markings = [], cover, isCarriage, probe = 0.35 } = {}) {
  const zoneAt = crossingZones(markings);
  const kept = [], ramps = [], nbOf = new Map();
  for (const e of edges) {
    const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], len = Math.hypot(dx, dz);
    if (len < 0.05) { kept.push(e); continue; }
    const tx = dx / len, tz = dz / len, ox = -e.nx, oz = -e.nz;
    const at = (t) => [e.a[0] + dx * t, e.a[1] + dz * t];
    if (e.kind === 'kerb') {
      // alleen langs een rijbaan en alleen in de zone van een oversteek, kerb evenwijdig aan de rijrichting
      const n = Math.max(1, Math.ceil(len / INRIT.step));
      const hit = [];
      for (let k = 0; k < n; k++) {
        const [mx, mz] = at((k + 0.5) / n), m = zoneAt(mx, mz);
        hit.push(m && Math.abs(tx * Math.sin(m.rot) + tz * Math.cos(m.rot)) > 0.85 ? m : null);
      }
      if (!hit.some(Boolean)) { kept.push(e); continue; }
      for (let k = 0; k < n;) {
        const m = hit[k];
        let j = k + 1;
        while (j < n && hit[j] === m) j++;
        const piece = { ...e, a: at(k / n), b: at(j / n) };
        if (!m) kept.push(piece);
        else ramps.push(rampOf(piece, ox, oz, ROAD + 0.003, INRIT.len, INRIT.len, 'kerb', m.k === 'z' ? { x: m.x, z: m.z, rot: m.rot, w: m.w } : null));
        k = j;
      }
      continue;
    }
    // 'edge': ligt een vlak stoepvlak aan de lage kant? Dan helling over de hele rand.
    const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2;
    const nb = cover?.(mx + ox * probe, mz + oz * probe);
    if (!nb || isCarriage?.(nb) || !(SIDE.has(nb.cls) || nb.flat || INRIT_FN.has(nb.fn))) { kept.push(e); continue; }
    const yLo = LAYER_Y[nb.layer] ?? PED;
    if (SIDEWALK - yLo < INRIT.minDrop) { kept.push(e); continue; }
    // lengte: het lagere vlak moet er minstens zo breed zijn (anders korter)
    let L = 0;
    for (const cand of [INRIT.len, 0.9, INRIT.minLen]) {
      if ([0.25, 0.5, 0.75].every((f) => { const [px, pz] = at(f); return cover(px + ox * cand, pz + oz * cand) === nb; })) { L = cand; break; }
    }
    if (!L) { kept.push(e); continue; }
    const r = rampOf(e, ox, oz, yLo + EDGE_BIAS, L, 0, 'edge', null, nb.mat);
    if (nb.frame) r.frame = nb.frame;
    ramps.push(r);
    nbOf.set(r, nb);
  }
  addEdgeFlanks(ramps, nbOf, cover);
  return { edges: kept, ramps };
}

/**
 * Aan een uiteinde van een randhelling staat het stoepniveau plotseling tegenover het lagere vlak: een trede tot 11 cm
 * (de zijkant van de helling). Ligt aan dat uiteinde nog ruimte van hetzelfde lagere vlak (len x len), dan krijgt het
 * uiteinde een flank (uitloop, `fa` aan a, `fb` aan b) en loopt de rand geleidelijk uit. Niet als daar al een andere
 * helling ligt (hoek) of als de stoeprand aan de andere kant ook lager vlak heeft (geen trede).
 */
function addEdgeFlanks(ramps, nbOf, cover) {
  if (!cover || !nbOf.size) return;
  const grid = new Map();
  for (const r of ramps) {
    const b = rampBounds(r);
    for (let cx = Math.floor(b.minX / CELL); cx <= Math.floor(b.maxX / CELL); cx++) {
      for (let cz = Math.floor(b.minZ / CELL); cz <= Math.floor(b.maxZ / CELL); cz++) {
        const l = grid.get(ck(cx, cz));
        if (l) l.push(r); else grid.set(ck(cx, cz), [r]);
      }
    }
  }
  const covered = (self, x, z) => (grid.get(ck(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []).some((o) => o !== self && rampHeight(o, x, z) !== null);
  for (const [r, nb] of nbOf) {
    const tx = r.b[0] - r.a[0], tz = r.b[1] - r.a[1], L = Math.hypot(tx, tz);
    if (L < 1e-6) continue;
    const ux = tx / L, uz = tz / L, f = r.len, at = (u, s) => [r.a[0] + ux * u + r.ox * s, r.a[1] + uz * u + r.oz * s];
    const end = (base, dir) => {
      // stoepzijde voorbij het uiteinde mag geen lager vlak zijn (anders loopt het vlak gewoon door: geen trede)
      const [wx, wz] = at(base + dir * 0.1, -0.1);
      if (cover(wx, wz) === nb) return 0;
      for (const o of [0.1, f / 2, f * 0.95]) for (const s of [0.1, f / 2, f * 0.95]) {
        const [x, z] = at(base + dir * o, s);
        if (cover(x, z) !== nb || covered(r, x, z)) return 0;
      }
      return f;
    };
    const fa = end(0, -1), fb = end(L, 1);
    if (fa || fb) { r.fa = fa; r.fb = fb; r.flank = Math.max(fa, fb); }
  }
}

function rampOf(e, ox, oz, yLo, len, flank, kind, zebra, mat) {
  const r = { a: [r3(e.a[0]), r3(e.a[1])], b: [r3(e.b[0]), r3(e.b[1])], ox: r3(ox), oz: r3(oz), len, flank, yHi: SIDEWALK, yLo, kind };
  if (zebra) r.zebra = zebra;
  if (mat) r.mat = mat;
  return r;
}

/** Hoogte (m) van de helling op (x, z), of null buiten de helling. */
export function rampHeight(r, x, z) {
  const tx = r.b[0] - r.a[0], tz = r.b[1] - r.a[1], L = Math.hypot(tx, tz);
  if (L < 1e-6) return null;
  const rx = x - r.a[0], rz = z - r.a[1];
  const u = (rx * tx + rz * tz) / L, s = rx * r.ox + rz * r.oz;
  if (s < 0 || s > r.len) return null;
  const out = u < 0 ? -u : u > L ? u - L : 0;
  if (out > (u < 0 ? r.fa ?? r.flank : r.fb ?? r.flank)) return null;
  return r.yLo + (r.yHi - r.yLo) * Math.max(0, 1 - Math.max(s, out) / r.len);
}

/** Omhullende (x/z) van een helling, voor de ruimtelijke index. */
export function rampBounds(r) {
  const tx = r.b[0] - r.a[0], tz = r.b[1] - r.a[1], L = Math.hypot(tx, tz) || 1, ux = tx / L, uz = tz / L;
  const pts = [];
  for (const u of [-(r.fa ?? r.flank), L + (r.fb ?? r.flank)]) for (const s of [0, r.len]) pts.push([r.a[0] + ux * u + r.ox * s, r.a[1] + uz * u + r.oz * s]);
  return { minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])), minZ: Math.min(...pts.map((p) => p[1])), maxZ: Math.max(...pts.map((p) => p[1])) };
}

/**
 * Driehoeken van een helling: [{p: [[x,y,z]*3], zebraBar?: bool}] (rijen van INRIT.step langs de helling, flanken als twee
 * driehoeken per kant). Zebra: rijen die in een balk vallen krijgen `bar` = true (witte kleur).
 */
export function rampTris(r) {
  const tx = r.b[0] - r.a[0], tz = r.b[1] - r.a[1], L = Math.hypot(tx, tz) || 1, ux = tx / L, uz = tz / L;
  const P = (u, s, h) => [r.a[0] + ux * u + r.ox * s, h, r.a[1] + uz * u + r.oz * s];
  const hAt = (s) => r.yLo + (r.yHi - r.yLo) * (1 - s / r.len);
  const out = [];
  const rows = r.zebra ? Math.max(1, Math.round(r.len / INRIT.step)) : 1;
  for (let i = 0; i < rows; i++) {
    const s0 = (i / rows) * r.len, s1 = ((i + 1) / rows) * r.len;
    let bar = false;
    if (r.zebra) {
      const z = r.zebra, dx = Math.sin(z.rot), dz = Math.cos(z.rot);
      const sm = (s0 + s1) / 2, cx = r.a[0] + ux * L / 2 + r.ox * sm - z.x, cz = r.a[1] + uz * L / 2 + r.oz * sm - z.z;
      const tp = -cx * dz + cz * dx; // dwars op de rijrichting (langs de oversteek)
      const bars = Math.floor((z.w + 0.5) / 1);
      const first = -((bars * 0.5 + (bars - 1) * 0.5) / 2) + 0.25;
      const k = Math.round((tp - first) / 1);
      bar = k >= 0 && k < bars && Math.abs(tp - (first + k)) <= 0.25;
    }
    const q = [P(0, s0, hAt(s0)), P(L, s0, hAt(s0)), P(L, s1, hAt(s1)), P(0, s1, hAt(s1))];
    out.push({ p: [q[0], q[1], q[2]], bar }, { p: [q[0], q[2], q[3]], bar });
  }
  const fa = r.fa ?? r.flank, fb = r.fb ?? r.flank;
  if (fa > 0) {
    out.push({ p: [P(0, 0, r.yHi), P(-fa, 0, r.yLo), P(-fa, fa, r.yLo)], bar: false }, { p: [P(0, 0, r.yHi), P(-fa, fa, r.yLo), P(0, fa, r.yLo)], bar: false });
  }
  if (fb > 0) {
    out.push({ p: [P(L, 0, r.yHi), P(L + fb, 0, r.yLo), P(L + fb, fb, r.yLo)], bar: false }, { p: [P(L, 0, r.yHi), P(L + fb, fb, r.yLo), P(L, fb, r.yLo)], bar: false });
  }
  return out;
}

/** Eén aanroep: verhoogde randen -> { edges, ramps }. `cover` = createGroundIndex(...); isRaised/isCarriage uit groundSurface.js. */
export function inrittenFor(items, cover, { markings, isRaised, isCarriage, skip } = {}) {
  return planInritten(raisedEdges(items, cover, { isRaised, isCarriage, skip }), { markings, cover: cover.at, isCarriage });
}
