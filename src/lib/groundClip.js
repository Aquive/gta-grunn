// Coplanaire overlap tussen BGT-grondvlakken wegsnijden (bake-stap, scripts/bgt-ground.mjs).
//
// Vlakken in dezelfde laag én dezelfde mesh (zelfde materiaal, zelfde hoogte) kunnen elkaar overlappen (BGT-objecten uit
// verschillende collecties, dubbele wegdelen, gras onder heesters). Daar vechten twee vlakken om dezelfde pixel (z-fighting).
// Hier krijgt elk punt één vlak: het verliezende vlak wordt in convexe stukken geknipt waar het winnende vlak ligt.
// Alleen klassen die in dezelfde `FAMILY` zitten (= dezelfde laag en mesh, zie layerOf in groundSurface.js) worden vergeleken;
// binnen een familie wint de hoogste RANK, bij gelijke rang het kleinste vlak (detail op een groter vlak), dan het latere.
import { ShapeUtils, Vector2 } from 'three';
import { clipHalfPlane } from './eilanden.js';

/** Familie = klassen die in dezelfde laag en mesh landen en dus echt kunnen vechten. */
export const FAMILY = Object.freeze({
  asfalt: 'weg', parkeren: 'weg', rijklinker: 'weg',
  trottoir: 'stoep', verhard: 'stoep', voetgangers: 'stoep',
  gras: 'groen', plantsoen: 'groen', heesters: 'groen', erf: 'groen',
  fietspad: 'fiets', fietsklinker: 'fiets',
  halfverhard: 'halfverhard',
});
/** Rang binnen een familie: specifieker (kleiner, dieper in het gras) wint. */
export const RANK = Object.freeze({ asfalt: 0, rijklinker: 1, parkeren: 2, verhard: 0, trottoir: 1, voetgangers: 2, gras: 0, erf: 1, plantsoen: 2, heesters: 3, fietspad: 0, fietsklinker: 1 });

const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const polyArea = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

/** Driehoeken [[x,z],[x,z],[x,z]] van een vlak (zelfde triangulatie als groundMesh.js). */
export function itemTriangles(it) {
  const contour = it.rings[0].map((c) => new Vector2(c[0], c[1]));
  const holes = it.rings.slice(1).map((r) => r.map((c) => new Vector2(c[0], c[1])));
  let faces;
  try { faces = ShapeUtils.triangulateShape(contour, holes); } catch { return []; }
  const pts = [...contour, ...holes.flat()];
  return faces.map((f) => f.map((i) => [pts[i].x, pts[i].y]));
}

/** Convex veelhoek `poly` min convexe driehoek `tri` → lijst convexe stukken (buiten de driehoek). */
export function subtractTriangle(poly, tri) {
  const t = cross(tri[0], tri[1], tri[2]) > 0 ? tri : [tri[0], tri[2], tri[1]]; // interieur links van elke rand
  const out = [];
  let rest = poly;
  for (let k = 0; k < 3 && rest.length >= 3; k++) {
    const a = t[k], b = t[(k + 1) % 3];
    const nx = -(b[1] - a[1]), nz = b[0] - a[0], d = a[0] * nx + a[1] * nz;
    const outside = clipHalfPlane(rest, nx, nz, d, 'le');
    if (outside.length >= 3) out.push(outside);
    rest = clipHalfPlane(rest, nx, nz, d, 'ge');
  }
  return out;
}

/** Oppervlak van de doorsnede van twee driehoeken. */
function overlapArea(a, b) {
  const t = cross(b[0], b[1], b[2]) > 0 ? b : [b[0], b[2], b[1]];
  let poly = a;
  for (let k = 0; k < 3 && poly.length >= 3; k++) {
    const p = t[k], q = t[(k + 1) % 3];
    poly = clipHalfPlane(poly, -(q[1] - p[1]), q[0] - p[0], -(q[1] - p[1]) * p[0] + (q[0] - p[0]) * p[1], 'ge');
  }
  return poly.length >= 3 ? polyArea(poly) : 0;
}

const bboxOf = (ring) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of ring) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }
  return { x0, x1, z0, z1 };
};

/** Zoekt overlappende paren; geeft { cut: Map(verliezer → Map(driehoek → [winnende driehoeken])), stats, trisOf }. */
function scanOverlaps(items, { minArea = 0.05, family = FAMILY, rank = RANK, cell = 25 } = {}) {
  const bb = items.map((it) => bboxOf(it.rings[0]));
  const areaOf = items.map((it) => polyArea(it.rings[0]));
  const grid = new Map();
  const big = []; // vlakken met een enorme bbox (bos, water): niet in het raster, apart vergeleken
  items.forEach((it, i) => {
    if (!family[it.cls]) return;
    const b = bb[i];
    if ((b.x1 - b.x0) * (b.z1 - b.z0) > cell * cell * 400) { big.push(i); return; }
    for (let gx = Math.floor(b.x0 / cell); gx <= Math.floor(b.x1 / cell); gx++) for (let gz = Math.floor(b.z0 / cell); gz <= Math.floor(b.z1 / cell); gz++) {
      const k = gx * 100003 + gz; let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(i);
    }
  });
  const tris = new Map();
  const trisOf = (i) => { let t = tris.get(i); if (!t) tris.set(i, t = itemTriangles(items[i]).map((tr) => ({ tr, ...bboxOf(tr) }))); return t; };
  const beats = (i, j) => { // wint i van j?
    const ri = rank[items[i].cls] ?? 0, rj = rank[items[j].cls] ?? 0;
    if (ri !== rj) return ri > rj;
    if (Math.abs(areaOf[i] - areaOf[j]) > 1e-6) return areaOf[i] < areaOf[j];
    return i > j;
  };
  const cut = new Map(); // verliezer → [winnende driehoeken]
  const stats = { pairs: 0, area: 0, clipped: 0, pieces: 0, byPair: {} };
  for (let i = 0; i < items.length; i++) {
    const fam = family[items[i].cls];
    if (!fam) continue;
    const a = bb[i], cand = new Set();
    for (const j of big) if (j > i) cand.add(j);
    if (big.includes(i)) { for (let j = i + 1; j < items.length; j++) if (family[items[j].cls] === fam) cand.add(j); } else
    for (let gx = Math.floor(a.x0 / cell); gx <= Math.floor(a.x1 / cell); gx++) for (let gz = Math.floor(a.z0 / cell); gz <= Math.floor(a.z1 / cell); gz++) {
      for (const j of grid.get(gx * 100003 + gz) ?? []) if (j > i) cand.add(j);
    }
    for (const j of cand) {
      if (family[items[j].cls] !== fam) continue;
      const b = bb[j];
      if (a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0) continue;
      const [w, l] = beats(i, j) ? [i, j] : [j, i];
      let total = 0; const hits = [];
      const TL = trisOf(l), TW = trisOf(w);
      for (let a2 = 0; a2 < TL.length; a2++) {
        const tl = TL[a2];
        for (const tw of TW) {
          if (tl.x1 <= tw.x0 || tw.x1 <= tl.x0 || tl.z1 <= tw.z0 || tw.z1 <= tl.z0) continue;
          const ar = overlapArea(tl.tr, tw.tr);
          if (ar > 1e-9) { total += ar; hits.push([a2, tw.tr]); }
        }
      }
      if (total < minArea) continue;
      stats.pairs++; stats.area += total;
      const label = `${items[w].cls} > ${items[l].cls}`; stats.byPair[label] = (stats.byPair[label] ?? 0) + total;
      let list = cut.get(l); if (!list) cut.set(l, list = new Map());
      for (const [t, tr] of hits) { let e = list.get(t); if (!e) list.set(t, e = []); e.push(tr); }
    }
  }
  return { cut, stats, trisOf };
}

/**
 * items: [{cls, rings, …}] → { items, stats }. Verliezende vlakken worden vervangen door convexe stukken (zelfde cls/surf/fn,
 * ringen CCW zoals prepareRings); vlakken zonder overlap blijven ongewijzigd (zelfde object). minArea (m²): kleinere overlap negeren.
 */
export function clipGroundOverlaps(items, opts = {}) {
  const { cut, stats, trisOf } = scanOverlaps(items, opts);
  if (!cut.size) return { items, stats };
  const out = [];
  items.forEach((it, i) => {
    const byTri = cut.get(i);
    if (!byTri) { out.push(it); return; }
    stats.clipped++;
    trisOf(i).forEach(({ tr }, t) => {
      let pieces = [cross(tr[0], tr[1], tr[2]) > 0 ? tr : [tr[0], tr[2], tr[1]]];
      for (const w of byTri.get(t) ?? []) {
        const next = [];
        for (const pc of pieces) next.push(...subtractTriangle(pc, w));
        pieces = next;
        if (!pieces.length) break;
      }
      for (const pc of pieces) {
        if (polyArea(pc) < 1e-6) continue;
        stats.pieces++;
        out.push({ ...it, rings: [pc] });
      }
    });
  });
  return { items: out, stats };
}

/**
 * Alleen meten (zonder te knippen): { pairs, area, byPair, selfPairs, selfArea }. `self` = driehoeken van één vlak die elkaar
 * overlappen (zelfdoorsnijdende ring uit de bron); die zijn niet met een vlakkenpaar weg te snijden.
 */
export function groundOverlapReport(items, opts = {}) {
  const { stats, trisOf } = scanOverlaps(items, opts);
  const fam = opts.family ?? FAMILY;
  let selfPairs = 0, selfArea = 0;
  items.forEach((it, i) => {
    if (!fam[it.cls]) return;
    const T = trisOf(i);
    if (T.length > 600) return;
    for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) {
      if (T[a].x1 <= T[b].x0 || T[b].x1 <= T[a].x0 || T[a].z1 <= T[b].z0 || T[b].z1 <= T[a].z0) continue;
      const ar = overlapArea(T[a].tr, T[b].tr);
      if (ar > 1e-4) { selfPairs++; selfArea += ar; }
    }
  });
  return { pairs: stats.pairs + selfPairs, area: stats.area + selfArea, byPair: stats.byPair, selfPairs, selfArea };
}
