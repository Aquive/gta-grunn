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

const HALF = 0.95, STATIONS = [-1.4, 1.4], REPAIR_STEP = 0.25;
/** Schuift de offset per punt op tot de auto-omtrek (halve breedte HALF, 2 stations langs de weg) op de rijbaan ligt. */
function repairLane(pts, off, roadAt, R, L) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [nx, nz] = normalAt(pts, i);
    const tx = nz, tz = -nx;
    const [px, pz] = pts[i];
    const c = R[i] >= 0 && L[i] >= 0 ? (R[i] - L[i]) / 2 : off[i];
    for (let it = 0; it < 8; it++) {
      let failR = false, failL = false;
      for (const s of STATIONS) {
        const bx = px + tx * s, bz = pz + tz * s;
        if (!roadAt(bx + nx * (off[i] + HALF), bz + nz * (off[i] + HALF))) failR = true;
        if (!roadAt(bx + nx * (off[i] - HALF), bz + nz * (off[i] - HALF))) failL = true;
      }
      if (!failR && !failL) break;
      if (failR && !failL) off[i] -= REPAIR_STEP;
      else if (failL && !failR) off[i] += REPAIR_STEP;
      else off[i] += Math.sign(c - off[i]) * Math.min(REPAIR_STEP, Math.abs(c - off[i]));
    }
  }
}
