// BGT-artefact: een piepklein voetpad-/verhardingsvlakje (< 8 m²) dat midden in de rijbaan ligt, rondom door asfalt omgeven,
// zonder functie van eiland/berm/inrit. Het wordt een verhoogde stoeptegel midden op de weg en geeft auto's 'wielen op stoep'
// (Hoogkerk, Hoendiep). Zulke vlakjes worden asfalt. Echte verkeerseilanden/bermen (fn) blijven staan.
import { createGroundIndex } from './groundCover.js';

export const SPECK = Object.freeze({ maxArea: 8, probe: 0.6, minFrac: 0.9 });
const SPECK_CLASSES = new Set(['trottoir', 'voetgangers', 'verhard']);
const KEEP_FN = new Set(['verkeerseiland', 'berm', 'inrit']);
const CARRIAGE = new Set(['asfalt', 'rijklinker']);

const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a) / 2; };

/** Zet losse stoepvlakjes midden in de rijbaan om in asfalt (muteert de vlakken); geeft het aantal. */
export function absorbRoadSpecks(items, index = createGroundIndex(items), o = SPECK) {
  let n = 0;
  for (const it of items) {
    if (!SPECK_CLASSES.has(it.cls) || KEEP_FN.has(it.fn) || it.rings.length !== 1) continue;
    const ring = it.rings[0];
    if (ring.length < 3 || ringArea(ring) > o.maxArea) continue;
    let cx = 0, cz = 0;
    for (const [x, z] of ring) { cx += x; cz += z; }
    cx /= ring.length; cz /= ring.length;
    let hit = 0, tot = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = mx - cx, dz = mz - cz, l = Math.hypot(dx, dz) || 1;
      tot++;
      const nb = index.at(mx + (dx / l) * o.probe, mz + (dz / l) * o.probe);
      if (nb && nb !== it && CARRIAGE.has(nb.cls)) hit++;
    }
    if (tot && hit / tot >= o.minFrac) { it.cls = 'asfalt'; it.surf = 'asfalt'; it.fn = ''; n++; }
  }
  return n;
}
