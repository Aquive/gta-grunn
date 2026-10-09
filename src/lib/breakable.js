// Breekbare straatobjecten (lantaarnpalen): drempel, snelheidsverlies en kantelanimatie. Puur, geen three.

export const BREAK_SPEED = 4;     // m/s: vanaf hier valt de paal om
export const SPEED_KEEP = 0.85;   // fractie van de snelheid die de auto houdt na het omrijden
export const FALL_TIME = 0.6;     // s
export const FALL_END = Math.PI / 2 - 0.04; // eindhoek: bijna plat (kop net boven de grond)

export const canBreak = (speed) => Math.abs(speed) >= BREAK_SPEED;

/** Kantelhoek (rad) op tijd t (s) sinds de klap: versnelt als een vallende paal, eindigt liggend. */
export function fallAngle(t) {
  if (!(t > 0)) return 0;
  if (t >= FALL_TIME) return FALL_END;
  const k = t / FALL_TIME;
  return FALL_END * (0.15 * k + 0.85 * k * k);
}

/** Valrichting (eenheidsvector x,z) = rijrichting van de auto (achteruit: tegengesteld). */
export function fallDirection(heading, speed, lateral = 0) {
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  let x = fx * speed + rx * lateral, z = fz * speed + rz * lateral;
  const l = Math.hypot(x, z);
  if (l < 1e-6) return { x: fx, z: fz };
  return { x: x / l, z: z / l };
}

/**
 * Toestand van `n` palen. update(dt) geeft de indices terug waarvan de hoek is veranderd
 * (de aanroeper past daar de instancematrix van aan).
 */
export function createBreakables(n) {
  const broken = new Uint8Array(n);
  const t = new Float32Array(n);
  const dirX = new Float32Array(n), dirZ = new Float32Array(n);
  const animating = new Set();
  const changed = [];
  return {
    isBroken: (i) => broken[i] === 1,
    /** true als de paal nu pas breekt; een al gebroken paal blijft liggen. */
    breakAt(i, dx, dz) {
      if (i < 0 || i >= n || broken[i]) return false;
      broken[i] = 1; t[i] = 0; dirX[i] = dx; dirZ[i] = dz;
      animating.add(i);
      return true;
    },
    update(dt) {
      changed.length = 0;
      for (const i of animating) {
        t[i] += dt;
        changed.push(i);
        if (t[i] >= FALL_TIME) animating.delete(i);
      }
      return changed;
    },
    angle: (i) => (broken[i] ? fallAngle(t[i]) : 0),
    dir: (i) => ({ x: dirX[i], z: dirZ[i] }),
    brokenCount: () => broken.reduce((a, b) => a + b, 0),
    reset() { broken.fill(0); t.fill(0); animating.clear(); },
  };
}
