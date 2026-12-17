// Uitweg als je vastzit: detectie (gas/looprichting maar niet vooruit, of in gebouw/water) en het kiezen van het
// dichtstbijzijnde geldige punt. Pure logica (geen three); main.js koppelt de wereld-checks (src/unstuck.js).
// Hergebruik: `findNearestValid` (bv. voor de brug die opengaat: wie op het dek staat wegzetten).

export const STUCK = Object.freeze({ delay: 3, minMove: 0.3, badDelay: 0.8 });

/**
 * Vast-detector. `update(dt, {x, z, wantsMove, bad})` per frame; geeft true zolang de speler vastzit.
 * Vast = `delay` s gas/looprichting zonder `minMove` m voortgang, of `badDelay` s op een ongeldige plek (`bad`).
 */
export function createStuckDetector({ delay = STUCK.delay, minMove = STUCK.minMove, badDelay = STUCK.badDelay, release = 1.5 } = {}) {
  let ax = 0, az = 0, t = 0, badT = 0, has = false, flagged = false;
  return {
    update(dt, { x, z, wantsMove, bad = false }) {
      badT = bad ? badT + dt : 0;
      const d = has ? Math.hypot(x - ax, z - az) : 0;
      if (flagged) {
        // blijft staan tot je echt loskomt (kruipen langs een muur telt niet), zodat de tip niet flikkert
        if (d >= release) { flagged = false; ax = x; az = z; t = 0; }
      } else if (!wantsMove || !has || d >= minMove) { ax = x; az = z; has = true; t = 0; }
      else { t += dt; if (t >= delay) flagged = true; }
      return flagged || badT >= badDelay;
    },
    reset() { t = 0; badT = 0; has = false; flagged = false; },
  };
}

/**
 * Dichtstbijzijnde geldige punt rond (x, z): spiraal van ringen (stap `step` m) tot `maxR`, 16+ kandidaten per ring.
 * `isValid(x, z)` → bool; `cost(x, z)` (optioneel, ≥ 0) telt op bij de afstand (bv. voorkeur voor stoep boven weg).
 * Binnen de eerste ring met een geldig punt wint de laagste afstand+cost; een iets verdere ring met veel lagere cost
 * kan nog winnen doordat we `lookahead` ringen extra bekijken. Geeft {x, z, dist} of null.
 */
export function findNearestValid(x, z, isValid, { step = 1.25, maxR = 80, cost = null, lookahead = 2 } = {}) {
  let best = null, bestScore = Infinity, found = -1;
  for (let ring = 0, r = 0; r <= maxR; ring++, r = ring * step) {
    if (found >= 0 && ring > found + lookahead) break;
    if (best && r > bestScore) break;
    const n = ring === 0 ? 1 : Math.max(16, Math.ceil((2 * Math.PI * r) / step));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!isValid(px, pz)) continue;
      const score = r + (cost ? cost(px, pz) : 0);
      if (score < bestScore) { bestScore = score; best = { x: px, z: pz, dist: r }; if (found < 0) found = ring; }
    }
  }
  return best;
}

/** Heading (0 = −z, rechtsom positief) van richting (dx, dz). */
export const headingOf = (dx, dz) => Math.atan2(dx, -dz);

/**
 * Rijrichting op een wegsegment a→b: de richting die het dichtst bij `heading` ligt; bij een eenrichtingsweg altijd a→b.
 */
export function laneHeading(a, b, heading, oneway = false) {
  const h = headingOf(b[0] - a[0], b[1] - a[1]);
  if (oneway) return h;
  const diff = Math.atan2(Math.sin(heading - h), Math.cos(heading - h));
  return Math.abs(diff) <= Math.PI / 2 ? h : h + Math.PI;
}

/**
 * Doelpositie voor 'ik zit vast'. `mode`: 'foot' of 'car'. `valid(x, z)` = geldig voor die modus, `cost` optioneel,
 * `headingAt(x, z, heading)` (auto) → rijrichting op dat punt. Geeft {x, z, heading} of null.
 */
export function unstuckTarget({ mode, x, z, heading, valid, cost = null, headingAt = null, maxR = mode === 'car' ? 120 : 60 }) {
  const p = findNearestValid(x, z, valid, { maxR, cost });
  if (!p) return null;
  const h = mode === 'car' && headingAt ? headingAt(p.x, p.z, heading) : heading;
  return { x: p.x, z: p.z, heading: h ?? heading };
}
