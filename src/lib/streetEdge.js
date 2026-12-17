import { numKey } from './nearestRoad.js';
import { distToSegment, pointInPolygon, signedArea2 } from './polygon.js';

/** Zijde van de footprint telt als straatzijde als een benoemde weg ≤ STREET_MAX_DIST m voor de zijde ligt. */
export const STREET_MAX_DIST = 25;

/** Afstand van punt p tot de dichtstbijzijnde benoemde weg in de roadIndex (Infinity als > maxDist). */
function roadDistance(index, [x, z], maxDist, name = null) {
  const { cells, ncells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = Infinity;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      const list = ncells ? ncells.get(numKey(cx, cz)) : cells.get(`${cx},${cz}`);
      if (!list) continue;
      for (const seg of list) {
        if (name && seg.name !== name) continue;
        // snelle ondergrens: afstand tot de omhullende van het segment; alleen als die kan winnen exact rekenen
        const { a, b } = seg;
        const ex = Math.max(Math.min(a[0], b[0]) - x, 0, x - Math.max(a[0], b[0]));
        const ez = Math.max(Math.min(a[1], b[1]) - z, 0, z - Math.max(a[1], b[1]));
        if (ex * ex + ez * ez > (best + 1e-6) * (best + 1e-6)) continue; // marge tegen afronding
        best = Math.min(best, distToSegment([x, z], a, b));
      }
    }
  }
  return best <= maxDist ? best : Infinity;
}

/** Kompasrichting (N = −z, O = +x) → eenheidsvector [x, z]. */
export const COMPASS_DIR = { N: [0, -1], NO: [Math.SQRT1_2, -Math.SQRT1_2], O: [1, 0], ZO: [Math.SQRT1_2, Math.SQRT1_2], Z: [0, 1], ZW: [-Math.SQRT1_2, Math.SQRT1_2], W: [-1, 0], NW: [-Math.SQRT1_2, -Math.SQRT1_2] };

/**
 * Straatzijde: de footprint-zijde (≥ 2 m) waarvan het punt 1 m vóór het midden het dichtst bij een benoemde weg ligt,
 * mits de weg aan de buitenkant ligt (vóór de zijde dichterbij dan op het midden zelf).
 * `side` (straatreferentie, hoekpanden): een straatnaam (alleen die weg telt) of een kompasrichting (N/NO/O/ZO/Z/ZW/W/NW:
 * de zijde ≥ 2 m waarvan de buitennormaal het best die kant op wijst, ook zonder weg ervoor). Vindt die niets, dan de
 * gewone keuze.
 * @returns {{a, b, length, u:[ux,uz], n:[nx,nz], dist}|null}  n = naar buiten gerichte normaal.
 */
export function streetEdge(footprint, roadIndex, maxDist = STREET_MAX_DIST, side = null) {
  if (side) {
    const e = COMPASS_DIR[side] ? compassEdge(footprint, COMPASS_DIR[side]) : streetEdgeNamed(footprint, roadIndex, maxDist, side, true);
    if (e) return e;
  }
  return streetEdgeNamed(footprint, roadIndex, maxDist, null);
}

/**
 * Gevelzijden als [a, b]-paren. merge: opeenvolgende bijna-collineaire stukken (afwijking ≤ 0,3 m van de lijn a→b, bv. een
 * BAG-gevel die in stukjes van 0,2–5 m is geknipt) worden één zijde; alleen voor straatreferentie-keuzes.
 */
function segments(fp, merge) {
  const n = fp.length - 1, out = [];
  if (!merge || n < 3) { for (let i = 0; i < n; i++) out.push([fp[i], fp[i + 1]]); return out; }
  const dev = (a, b, p) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / l; };
  const fits = (from, to) => { for (let k = from + 1; k < to; k++) if (dev(fp[from % n], fp[to % n], fp[k % n]) > 0.3) return false; return true; };
  // begin op een hoekpunt dat zelf een echte hoek is, anders loopt de samenvoeging rond het beginpunt mis
  let start = 0;
  for (let i = 0; i < n; i++) if (!fits(i + n - 1, i + n + 1)) { start = i; break; }
  for (let i = start; i < start + n;) {
    let j = i + 1;
    while (j < start + n && fits(i, j + 1)) j++;
    out.push([fp[i % n], fp[j % n]]);
    i = j;
  }
  return out;
}

/** Zijden van de footprint (≥ 2 m) met buitennormaal. */
function sides(footprint, merge = false) {
  const sgn = signedArea2(footprint) >= 0 ? 1 : -1, out = [];
  for (const [a, b] of segments(footprint, merge)) {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 2) continue;
    const u = [dx / length, dz / length];
    let n = [u[1] * sgn, -u[0] * sgn];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pointInPolygon([mid[0] + n[0] * 0.3, mid[1] + n[1] * 0.3], footprint)) n = [-n[0], -n[1]];
    out.push({ a, b, length, u, n, mid });
  }
  return out;
}

/** Zijde die het best naar `dir` kijkt (cos ≥ 0,7); bij gelijke richting de langste. */
function compassEdge(footprint, dir) {
  let best = null, bestS = -Infinity;
  for (const s of sides(footprint, true)) {
    const c = s.n[0] * dir[0] + s.n[1] * dir[1];
    if (c < 0.7) continue;
    const score = c + Math.min(s.length, 20) * 0.01;
    if (score > bestS) { bestS = score; best = { ...s, dist: 0 }; }
  }
  return best;
}

function streetEdgeNamed(footprint, roadIndex, maxDist, name, merge = false) {
  let best = null;
  for (const s of sides(footprint, merge)) {
    const probe = [s.mid[0] + s.n[0], s.mid[1] + s.n[1]];
    const dist = roadDistance(roadIndex, probe, maxDist, name);
    if (!Number.isFinite(dist) || dist >= roadDistance(roadIndex, s.mid, maxDist + 1, name)) continue;
    if (!best || dist < best.dist) best = { ...s, dist };
  }
  return best;
}


/** Alle straatzijden (zelfde regel als streetEdge), dichtstbijzijnde weg eerst: voor zijgevels van hoekpanden. */
export function streetEdges(footprint, roadIndex, maxDist = STREET_MAX_DIST) {
  const out = [];
  for (const s of sides(footprint, true)) {
    const dist = roadDistance(roadIndex, [s.mid[0] + s.n[0], s.mid[1] + s.n[1]], maxDist);
    const dMid = roadDistance(roadIndex, s.mid, maxDist + 1);
    if (!Number.isFinite(dist) || dist >= dMid) continue;
    out.push({ ...s, dist, gain: dMid - dist }); // gain ≈ 1 m: zijde kijkt recht naar de weg; ≈ 0: scheidsmuur langs de straat
  }
  return out.sort((a, b) => a.dist - b.dist);
}
