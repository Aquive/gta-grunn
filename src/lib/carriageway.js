// Rijbaanbreedte uit de BGT-grondlaag voor verkeer en geparkeerde auto's (pure geometrie, geen three).
// `roadAt(x, z)` zegt of een punt op de rijbaan ligt (main.js: grondhoogte tussen ROAD en de verhoogde stoep, zie
// carriagewayTest); de rijstrook en parkeerlijn blijven daarbinnen, zodat geen band op de stoep komt.
import { laneOffset } from './laneOffset.js';
import { ROAD, SIDEWALK } from '../layers.js';

/** Halve voertuigbreedte (grootste personenauto 1,92 m) plus marge tot de band: afstand van auto-as tot de trottoirband. */
export const CAR_CLEARANCE = 1.15;
/** Breedte (m) die een rij geparkeerde auto's inneemt, en de vrije rijbaan die er minstens naast moet overblijven (één spoor + marge). */
export const PARK_SLOT = 1.95;
export const PARK_FREE_MIN = 2.3;
/** Rijbaan nodig voor twee auto's naast elkaar; smaller = één spoor in het midden (eenrichting of gedeelde straat). */
export const TWO_LANE_MIN = 4.8;
const STEP = 0.7, MAX_SCAN = 5.6, MAX_GAP = 5;

/** `groundY(x, z)` (surface.js baseY) → test of het punt op de rijbaan ligt (niet op de verhoogde stoep, niet op groen of fietspad). */
export const carriagewayTest = (groundY) => (x, z) => {
  const y = groundY(x, z);
  return y >= ROAD - 0.015 && y < SIDEWALK - 0.03;
};

/** Afstand (m) vanaf (x, z) langs (nx, nz) tot de rand van de rijbaan, of -1 als het startpunt zelf niet op de rijbaan ligt. */
export function extentToKerb(roadAt, x, z, nx, nz, max = MAX_SCAN) {
  if (!roadAt(x, z)) return -1;
  let lo = 0, hi = STEP;
  while (hi <= max && roadAt(x + nx * hi, z + nz * hi)) { lo = hi; hi += STEP; }
  for (let k = 0; k < 3; k++) { const mid = (lo + hi) / 2; if (roadAt(x + nx * mid, z + nz * mid)) lo = mid; else hi = mid; } // 7,5 cm
  return lo;
}

/** Vult de polylijn aan zodat geen segment langer is dan `gap` m (voor een rijstrookprofiel dat de rijbaan volgt). */
export function densify(pts, gap = MAX_GAP) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / gap);
    for (let k = 1; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    out.push(pts[i]);
  }
  return out;
}

/** Normaal rechts van de rijrichting op punt i (gemiddelde van de aanliggende segmenten, zoals offsetPolyline). */
function normalAt(pts, i) {
  const seg = (k) => {
    const dx = pts[k + 1][0] - pts[k][0], dz = pts[k + 1][1] - pts[k][1], l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  };
  const a = seg(Math.max(0, i - 1)), b = seg(Math.min(pts.length - 2, i));
  let nx = a[0] + b[0], nz = a[1] + b[1];
  const l = Math.hypot(nx, nz);
  if (l < 1e-6) return b;
  return [nx / l, nz / l];
}

/** Afstand tot de rijbaanrand rechts (R) en links (L) van de hartlijn, per punt; -1 = punt ligt niet op de rijbaan. */
export function scanKerbs(pts, roadAt) {
  const n = pts.length, R = new Array(n), L = new Array(n);
  for (let i = 0; i < n; i++) {
    const [nx, nz] = normalAt(pts, i);
    R[i] = extentToKerb(roadAt, pts[i][0], pts[i][1], nx, nz);
    L[i] = extentToKerb(roadAt, pts[i][0], pts[i][1], -nx, -nz);
  }
  return { R, L };
}

/** Dezelfde afstanden gezien in de tegenrichting (punten omgekeerd, rechts en links verwisseld). */
export const reverseKerbs = ({ R, L }) => ({ R: [...L].reverse(), L: [...R].reverse() });

/**
 * Zijdelingse ligging van de rijstrook (m rechts van de as, per punt) die binnen de BGT-rijbaan blijft.
 *  - twee richtingen: midden van de rechterhelft van de rijbaan; smaller dan TWO_LANE_MIN → midden van de rijbaan;
 *  - eenrichting: idem, onder 5,5 m het midden van de rijbaan;
 *  - altijd minstens CAR_CLEARANCE tot de rijbaanrand (waar dat past), gladgestreken over de punten;
 *  - ligt de as zelf buiten de rijbaan (geen BGT): de standaard laneOffset.
 * @param {{R:number[], L:number[]}} kerbs  uit scanKerbs (in de rijrichting)
 * @param {number[][]} pts  de hartlijn waar kerbs bij hoort; met `roadAt` worden afwijkingen (bocht, hoek, smalle strook
 *   dwars op de weg) daarna per punt hersteld: auto-omtrek (3 stations × beide zijden) moet op de rijbaan liggen
 * @returns {number[]} offset per punt
 */
export function laneProfile({ R, L }, { width, oneway }, pts = null, roadAt = null, parking = { right: false, left: false }) {
  const n = R.length;
  const std = laneOffset(width, oneway);
  const lo = new Array(n), hi = new Array(n), want = new Array(n);
  for (let i = 0; i < n; i++) {
    if (R[i] < 0 || L[i] < 0) { want[i] = std; lo[i] = -Infinity; hi[i] = Infinity; continue; }
    // geparkeerde auto's langs de rand (parked.js, zelfde regel) nemen rijbaan in beslag
    const nPark = (parking.right ? 1 : 0) + (parking.left ? 1 : 0);
    const park = nPark && R[i] + L[i] - PARK_SLOT * nPark >= PARK_FREE_MIN;
    const Rf = R[i] - (park && parking.right ? PARK_SLOT : 0), Lf = L[i] - (park && parking.left ? PARK_SLOT : 0);
    const W = Rf + Lf, c = (Rf - Lf) / 2; // c: midden van de vrije rijbaan t.o.v. de as
    const lane = oneway ? (W >= 5.5 ? W / 4 : 0) : (W >= TWO_LANE_MIN ? Math.min(W / 4, 3) : 0);
    want[i] = c + lane;
    hi[i] = Rf - CAR_CLEARANCE; lo[i] = -(Lf - CAR_CLEARANCE);
    if (lo[i] > hi[i]) lo[i] = hi[i] = c; // te smal voor de marge: het midden
  }
  const clampI = (v, i) => Math.min(hi[i], Math.max(lo[i], v));
  let off = want.map(clampI);
  for (let pass = 0; pass < 2; pass++) {
    const prev = off;
    off = prev.map((v, i) => clampI((prev[Math.max(0, i - 1)] + 2 * v + prev[Math.min(n - 1, i + 1)]) / 4, i));
  }
  if (pts && roadAt) repairLane(pts, off, roadAt, R, L);
  return off;
}

const HALF = 0.95, SEARCH_STEP = 0.1, SEARCH_MAX = 6;
/** Steekproefraster van de auto-omtrek: langs de weg (m) en dwars (aandeel van HALF). Fijn genoeg (~0,45 m) voor een 0,5 m brede stoepstrook. */
const GRID_S = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], GRID_L = [-1, -0.5, 0, 0.5, 1];
/**
 * Schuift de offset per punt naar de dichtstbijzijnde ligging waar de auto-omtrek (halve breedte HALF, raster langs de
 * weg) volledig op de rijbaan ligt. Zoekt beide kanten op in stappen van SEARCH_STEP (tot SEARCH_MAX m), zodat ook een smalle
 * stoep-/eilandstrook naast of tussen de rijstroken wordt omzeild in plaats van dat het midden erop uitkomt. Past niets
 * (dwars oversteek, geen BGT), dan blijft de offset staan.
 */
function repairLane(pts, off, roadAt, R, L) {
  const n = pts.length;
  const nrm = pts.map((_, i) => normalAt(pts, i));
  // omtrek op positie (px, pz) met normaal (nx, nz) en laterale ligging o
  const fitsAt = (px, pz, nx, nz, o) => {
    const tx = nz, tz = -nx;
    for (const st of GRID_S) {
      const bx = px + tx * st, bz = pz + tz * st;
      for (const g of GRID_L) if (!roadAt(bx + nx * (o + g * HALF), bz + nz * (o + g * HALF))) return false;
    }
    return true;
  };
  const fits = (i, o) => fitsAt(pts[i][0], pts[i][1], nrm[i][0], nrm[i][1], o);
  for (let i = 0; i < n; i++) {
    if (fits(i, off[i])) continue;
    const c = R[i] >= 0 && L[i] >= 0 ? (R[i] - L[i]) / 2 : off[i];
    // eerst de richting naar het midden van de rijbaan (de strook ligt meestal aan de rand), dan de andere kant
    const dir = Math.sign(c - off[i]) || 1;
    for (let k = 1; k * SEARCH_STEP <= SEARCH_MAX; k++) {
      const d = k * SEARCH_STEP;
      if (fits(i, off[i] + dir * d)) { off[i] += dir * d; break; }
      if (fits(i, off[i] - dir * d)) { off[i] -= dir * d; break; }
    }
  }
}

// ---- bochten: kwadratische Bezier-boog tussen twee rijstrooklijnen (kruispunten en routehoeken)

const cross2 = (ax, az, bx, bz) => ax * bz - az * bx;

/**
 * Controlepunt van de boog van p0 (richting t0) naar p2 (richting t2): snijpunt van beide rijstrooklijnen. Evenwijdig,
 * achterwaarts of ver weg (> 3× de afstand p0-p2): het midden van p0 en p2. null bij een kering (> ~125 graden).
 */
export function cornerControl(p0, t0, p2, t2) {
  if (t0[0] * t2[0] + t0[1] * t2[1] < -0.55) return null;
  const wx = p2[0] - p0[0], wz = p2[1] - p0[1], c = cross2(t0[0], t0[1], t2[0], t2[1]);
  const mid = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
  if (Math.abs(c) < 0.05) return mid;
  const s = cross2(wx, wz, t2[0], t2[1]) / c, u = cross2(t0[0], t0[1], wx, wz) / c, far = 3 * Math.hypot(wx, wz) + 1;
  if (s < 0 || u < 0 || s > far || u > far) return mid;
  return [p0[0] + t0[0] * s, p0[1] + t0[1] * s];
}

/** Punt (x, z) en eenheidsrichting (dx, dz) van de boog p0-ctrl-p2 op u in [0, 1]; `out` wordt hergebruikt. */
export function bezierAt(p0, ctrl, p2, u, out = { x: 0, z: 0, dx: 0, dz: 0 }) {
  const v = 1 - u, a = v * v, b = 2 * u * v, c = u * u;
  out.x = a * p0[0] + b * ctrl[0] + c * p2[0];
  out.z = a * p0[1] + b * ctrl[1] + c * p2[1];
  const dx = 2 * v * (ctrl[0] - p0[0]) + 2 * u * (p2[0] - ctrl[0]), dz = 2 * v * (ctrl[1] - p0[1]) + 2 * u * (p2[1] - ctrl[1]);
  const l = Math.hypot(dx, dz) || 1;
  out.dx = dx / l; out.dz = dz / l;
  return out;
}

/** Hoeveel van de 3 steekpunten (midden, links, rechts van de as; halve breedte `half`) op de boog buiten de rijbaan liggen. */
export function arcViolations(p0, ctrl, p2, roadAt, half = HALF, steps = 8) {
  const q = { x: 0, z: 0, dx: 0, dz: 0 };
  let bad = 0;
  for (let i = 0; i <= steps; i++) {
    bezierAt(p0, ctrl, p2, i / steps, q);
    for (const s of [0, half, -half]) if (!roadAt(q.x - q.dz * s, q.z + q.dx * s)) bad++;
  }
  return bad;
}

/**
 * Rondt de hoeken van een polylijn af met bochtbogen (lengte <= `dmax` m per kant), zodat een lange bus niet over de
 * stoeprand scherpt. Een hoek (> 20 graden) wordt alleen afgerond als de boog (breedte `half`) binnen de rijbaan blijft;
 * anders probeert hij een kleinere straal, anders blijft de hoek staan. Zonder roadAt wordt de grootste boog gebruikt.
 */
export function roundCorners(pts, roadAt = null, { dmax = 9, half = 1.3 } = {}) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i + 1 < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (l1 < 0.5 || l2 < 0.5) { out.push(b); continue; }
    const t0 = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], t2 = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2];
    if (t0[0] * t2[0] + t0[1] * t2[1] > 0.94 || t0[0] * t2[0] + t0[1] * t2[1] < -0.55) { out.push(b); continue; }
    let done = false;
    for (const f of [1, 0.65, 0.4]) {
      const d = Math.min(dmax * f, l1 * 0.45, l2 * 0.45);
      if (d < 1.5) break;
      const p0 = [b[0] - t0[0] * d, b[1] - t0[1] * d], p2 = [b[0] + t2[0] * d, b[1] + t2[1] * d];
      if (!roadAt || arcViolations(p0, b, p2, roadAt, half) === 0) {
        const q = { x: 0, z: 0, dx: 0, dz: 0 };
        for (let k = 0; k <= 6; k++) { bezierAt(p0, b, p2, k / 6, q); out.push([q.x, q.z]); }
        done = true; break;
      }
    }
    if (!done) out.push(b);
  }
  out.push(pts.at(-1));
  return out;
}

/**
 * Bochtpad van p0 (richting t0) naar p2 (richting t2) als polylijn van `n`+1 punten: de Bezier-boog door het snijpunt van
 * de rijstrooklijnen, waarvan de binnenpunten met `roadAt` zijwaarts op de rijbaan worden gezet (auto-omtrek: halve breedte
 * `half`, stations -1,4 / 0 / 1,4 m langs het pad). Het begin en eind blijven staan. null bij een kering.
 * @returns {{pts:number[][], cum:number[], length:number, bad:number}|null}  bad = overgebleven omtrekpunten buiten de rijbaan
 */
export function bendPath(p0, t0, p2, t2, roadAt = null, { half = HALF, n = 10 } = {}) {
  const ctrl = cornerControl(p0, t0, p2, t2);
  if (!ctrl) return null;
  const q = { x: 0, z: 0, dx: 0, dz: 0 };
  const pts = [], dirs = [];
  for (let i = 0; i <= n; i++) { bezierAt(p0, ctrl, p2, i / n, q); pts.push([q.x, q.z]); dirs.push([q.dx, q.dz]); }
  const outline = (x, z, dx, dz, off) => {
    let bad = 0;
    for (const s of [-1.4, 0, 1.4]) for (const side of [half, -half]) if (!roadAt(x + dx * s - dz * (off + side), z + dz * s + dx * (off + side))) bad++;
    return bad;
  };
  const badAt = (i) => outline(pts[i][0], pts[i][1], dirs[i][0], dirs[i][1], 0);
  if (roadAt) {
    const fix = () => {
      for (let i = 1; i < n; i++) {
        const [dx, dz] = dirs[i];
        let best = 0, bestBad = outline(pts[i][0], pts[i][1], dx, dz, 0);
        for (let k = 1; k <= 12 && bestBad > 0; k++) for (const sgn of [1, -1]) {
          const off = sgn * k * 0.2, b = outline(pts[i][0], pts[i][1], dx, dz, off);
          if (b < bestBad) { bestBad = b; best = off; }
        }
        pts[i] = [pts[i][0] - dz * best, pts[i][1] + dx * best];
      }
    };
    fix();
    for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; pts[i] = [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4]; }
    fix();
  }
  let bad = 0;
  if (roadAt) for (let i = 0; i <= n; i++) bad += badAt(i);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, length: cum.at(-1), bad };
}

/** Halve busbreedte (2,55 m + spiegels ~ 2,8 m) plus marge tot de band: afstand van bus-as tot de trottoirband. */
export const BUS_CLEARANCE = 1.55;
/**
 * Rijstrookligging van een bus: de autoligging (`base`, m rechts per punt) maar minstens BUS_CLEARANCE van de rijbaanrand
 * (breder dan een auto: CAR_CLEARANCE). Past dat niet, dan het midden van de rijbaan; punten buiten de rijbaan houden `base`.
 * @param {{R:number[], L:number[]}} kerbs  uit scanKerbs op dezelfde punten
 */
export function busProfile({ R, L }, base, clearance = BUS_CLEARANCE) {
  const n = R.length;
  const lo = new Array(n), hi = new Array(n);
  for (let i = 0; i < n; i++) {
    if (R[i] < 0 || L[i] < 0) { lo[i] = -Infinity; hi[i] = Infinity; continue; }
    hi[i] = R[i] - clearance; lo[i] = -(L[i] - clearance);
    if (lo[i] > hi[i]) lo[i] = hi[i] = (R[i] - L[i]) / 2;
  }
  const clampI = (v, i) => Math.min(hi[i], Math.max(lo[i], v));
  let off = base.map(clampI);
  for (let pass = 0; pass < 2; pass++) {
    const prev = off;
    off = prev.map((v, i) => clampI((prev[Math.max(0, i - 1)] + 2 * v + prev[Math.min(n - 1, i + 1)]) / 4, i));
  }
  return off;
}
