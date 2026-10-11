// Detectie van coplanaire, overlappende driehoeken (de oorzaak van z-fighting). Puur, zonder three.
// Invoer: lijst { name, positions } met positions = Float32Array van niet-geïndexeerde driehoeken (x,y,z × 3).
// Twee driehoeken botsen als ze dezelfde kant op kijken, binnen `eps` m in hetzelfde vlak liggen en elkaar met
// meer dan `minArea` m² overlappen (randen die elkaar alleen raken tellen niet).

const cross = (ax, ay, az, bx, by, bz) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];

/** Vlak van een driehoek: genormaliseerde normaal, afstand en oppervlak; null bij een gedegenereerde driehoek. */
function planeOf(P, i) {
  const ax = P[i], ay = P[i + 1], az = P[i + 2];
  const [nx, ny, nz] = cross(P[i + 3] - ax, P[i + 4] - ay, P[i + 5] - az, P[i + 6] - ax, P[i + 7] - ay, P[i + 8] - az);
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-9) return null;
  const n = [nx / len, ny / len, nz / len];
  return { n, d: n[0] * ax + n[1] * ay + n[2] * az, area: len / 2 };
}

/** Sutherland–Hodgman: polygoon `subject` (2D) geknipt met convexe driehoek `clip` (2D, willekeurige winding). */
function clipConvex(subject, clip) {
  const area2 = (clip[1][0] - clip[0][0]) * (clip[2][1] - clip[0][1]) - (clip[1][1] - clip[0][1]) * (clip[2][0] - clip[0][0]);
  const s = area2 > 0 ? 1 : -1;
  let out = subject;
  for (let k = 0; k < 3 && out.length; k++) {
    const a = clip[k], b = clip[(k + 1) % 3];
    const side = (p) => s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const p = out[i], q = out[(i + 1) % out.length], sp = side(p), sq = side(q);
      if (sp >= 0) next.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    out = next;
  }
  return out;
}

const polyArea = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
};

/** Overlapoppervlak (m²) van twee driehoeken in het vlak met normaal n; project op de twee grootste assen. */
export function triangleOverlapArea(P, i, Q, j, n) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  const drop = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2;
  const [u, v] = drop === 0 ? [1, 2] : drop === 1 ? [0, 2] : [0, 1];
  const tri = (A, o) => [[A[o + u], A[o + v]], [A[o + 3 + u], A[o + 3 + v]], [A[o + 6 + u], A[o + 6 + v]]];
  const clipped = clipConvex(tri(P, i), tri(Q, j));
  if (clipped.length < 3) return 0;
  // projectie verkleint het oppervlak met |n[drop]|: terugrekenen naar het echte vlak
  return polyArea(clipped) / Math.max(Math.abs(n[drop]), 1e-6);
}

/**
 * @param {{name:string, positions:Float32Array}[]} meshes
 * @param {{eps?:number, minArea?:number, normalTol?:number, cell?:number, maxPairs?:number}} o
 * @returns {{pairs:{a:string,b:string,ta:number,tb:number,area:number,at:number[]}[], totalArea:number, byPair:Map<string,{count:number,area:number}>}}
 *  ta/tb = driehoeksindex binnen de mesh. Een mesh tegen zichzelf geeft a === b.
 */
export function findCoplanarOverlaps(meshes, { eps = 0.005, minArea = 0.01, normalTol = 0.002, cell = 8, maxPairs = 100000 } = {}) {
  // 1. Alle driehoeken in vlak-emmers: genormaliseerde normaal (afgerond op normalTol) × afstand (afgerond op eps).
  const buckets = new Map();
  const tris = [];
  meshes.forEach((m, mi) => {
    const P = m.positions;
    for (let i = 0, t = 0; i + 8 < P.length; i += 9, t++) {
      const pl = planeOf(P, i);
      if (!pl || pl.area < minArea) continue;
      const id = tris.length;
      const x0 = Math.min(P[i], P[i + 3], P[i + 6]), x1 = Math.max(P[i], P[i + 3], P[i + 6]);
      const z0 = Math.min(P[i + 2], P[i + 5], P[i + 8]), z1 = Math.max(P[i + 2], P[i + 5], P[i + 8]);
      tris.push({ mi, t, i, n: pl.n, d: pl.d, x0, x1, z0, z1 });
      const nk = pl.n.map((c) => Math.round(c / normalTol)).join(',');
      const dk = Math.round(pl.d / (eps * 2));
      for (const dd of [dk, dk + 1]) { // d-emmer en de volgende: twee driehoeken binnen eps delen altijd minstens één emmer
        const key = `${nk}|${dd}`;
        let b = buckets.get(key); if (!b) buckets.set(key, b = []);
        b.push(id);
      }
    }
  });
  // 2. Per emmer een grof raster op bbox (x,z); kandidaatparen daarna exact testen.
  const pairs = [], seen = new Set();
  let totalArea = 0;
  const byPair = new Map();
  for (const ids of buckets.values()) {
    if (ids.length < 2) continue;
    const grid = new Map();
    for (const id of ids) {
      const T = tris[id];
      for (let gx = Math.floor(T.x0 / cell); gx <= Math.floor(T.x1 / cell); gx++) {
        for (let gz = Math.floor(T.z0 / cell); gz <= Math.floor(T.z1 / cell); gz++) {
          const k = gx * 100003 + gz; let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(id);
        }
      }
    }
    for (const c of grid.values()) {
      for (let p = 0; p < c.length; p++) for (let q = p + 1; q < c.length; q++) {
        const A = tris[c[p]], B = tris[c[q]];
        const key = c[p] < c[q] ? c[p] * 4294967 + c[q] : c[q] * 4294967 + c[p];
        if (seen.has(key)) continue;
        seen.add(key);
        if (A.mi === B.mi && A.t === B.t) continue;
        if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < 1 - normalTol * 4) continue;
        if (Math.abs(A.d - B.d) > eps) continue;
        if (A.x1 <= B.x0 || B.x1 <= A.x0 || A.z1 <= B.z0 || B.z1 <= A.z0) { // alleen bbox in xz is onvoldoende voor verticale vlakken
          if (Math.abs(A.n[1]) > 0.5) continue; // horizontaal: xz-bbox beslist
        }
        const area = triangleOverlapArea(meshes[A.mi].positions, A.i, meshes[B.mi].positions, B.i, A.n);
        if (area < minArea) continue;
        const na = meshes[A.mi].name, nb = meshes[B.mi].name;
        const label = na <= nb ? `${na} | ${nb}` : `${nb} | ${na}`;
        const agg = byPair.get(label) ?? { count: 0, area: 0 };
        agg.count++; agg.area += area; byPair.set(label, agg);
        totalArea += area;
        if (pairs.length < maxPairs) {
          const P = meshes[A.mi].positions, i = A.i;
          pairs.push({ a: na, b: nb, ta: A.t, tb: B.t, area, at: [(P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3] });
        }
      }
    }
  }
  return { pairs, totalArea, byPair };
}
