// Aangereden voetgangers en fietsers: omvallen, wegglijden, even liggen, opstaan. Puur, geen three.
// Geen bloed of geweldsdetails: de figuur kantelt plat (VAT-figuur via `tip`/`tipX`/`tipZ` in src/people.js), schuift een
// stukje door en staat na een paar seconden weer op. Mensen springen opzij voor een naderende auto (`dodgeStep`).

export const KNOCK = {
  fall: 0.3,      // s: omvallen
  lie: 2.6,       // s: liggen
  rise: 0.7,      // s: opstaan
  tipMax: 1.45,   // rad: bijna plat
  friction: 5,    // 1/s: wegglijden dempt uit
  vMax: 6,        // m/s: maximale wegglijsnelheid
};
export const KNOCK_TIME = KNOCK.fall + KNOCK.lie + KNOCK.rise;

/** Kantelhoek (rad) op tijd t sinds de aanrijding: snel om, liggen, rustig weer op. */
export function knockTip(t) {
  if (!(t > 0)) return 0;
  if (t < KNOCK.fall) { const k = t / KNOCK.fall; return KNOCK.tipMax * k * k; }
  if (t < KNOCK.fall + KNOCK.lie) return KNOCK.tipMax;
  const r = (t - KNOCK.fall - KNOCK.lie) / KNOCK.rise;
  if (r >= 1) return 0;
  return KNOCK.tipMax * (1 - r * r * (3 - 2 * r));
}

let KNOCKS = 0;
/** Aantal nieuwe aanrijdingen sinds de vorige aanroep (main.js: 'Hé!'). */
export function takeKnocks() { const n = KNOCKS; KNOCKS = 0; return n; }

/**
 * Start een aanrijding: weg van de auto (eenheidsvector dx,dz), wegglijden naar de snelheid. Al liggend: niets.
 * @returns {boolean} true als het een nieuwe aanrijding is
 */
export function startKnock(o, dx, dz, speed) {
  if (o.knock) return false;
  KNOCKS++;
  const l = Math.hypot(dx, dz) || 1;
  o.knock = { t: 0, dx: dx / l, dz: dz / l, v: Math.min(KNOCK.vMax, 1 + Math.abs(speed) * 0.4) };
  o.tip = 0; o.tipX = dx / l; o.tipZ = dz / l;
  return true;
}

/**
 * Eén stap: zet o.tip en geeft de verplaatsing (m) van deze stap terug in OUT; OUT.done = net opgestaan.
 * De aanroeper verschuift de figuur (x/z of zijn offset) met OUT.mx/OUT.mz.
 */
const OUT = { mx: 0, mz: 0, done: false };
export function stepKnock(o, dt) {
  OUT.mx = OUT.mz = 0; OUT.done = false;
  const k = o.knock;
  if (!k) return OUT;
  k.t += dt;
  const v = k.v * Math.exp(-KNOCK.friction * k.t);
  if (k.t < KNOCK.fall + KNOCK.lie) { OUT.mx = k.dx * v * dt; OUT.mz = k.dz * v * dt; }
  o.tip = knockTip(k.t);
  if (k.t >= KNOCK_TIME) { o.knock = null; o.tip = 0; OUT.done = true; }
  return OUT;
}

/** Richting van de auto af naar (x,z), met de rijrichting mee (een voetganger vliegt vooruit en opzij). */
export function knockDirection(car, x, z) {
  const fx = Math.sin(car.heading) * Math.sign(car.speed || 1), fz = -Math.cos(car.heading) * Math.sign(car.speed || 1);
  let ax = x - car.x, az = z - car.z;
  const l = Math.hypot(ax, az) || 1;
  ax = ax / l + fx; az = az / l + fz;
  const m = Math.hypot(ax, az) || 1;
  return { x: ax / m, z: az / m };
}

export const DODGE = { ahead: 11, minSpeed: 5, margin: 1.1, speed: 3.2 };

/**
 * Springt een voetganger opzij voor een naderende auto? Geeft de zijwaartse verplaatsing (m) voor deze stap, of null.
 * Alleen als de auto snel genoeg rijdt, de voetganger vóór de auto staat (≤ DODGE.ahead m) en in zijn baan.
 */
export function dodgeStep(px, pz, car, halfWidth, dt) {
  if (!car || Math.abs(car.speed ?? 0) < DODGE.minSpeed) return null;
  const s = Math.sign(car.speed);
  const fx = Math.sin(car.heading) * s, fz = -Math.cos(car.heading) * s, rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const vx = px - car.x, vz = pz - car.z;
  const f = vx * fx + vz * fz, r = vx * rx + vz * rz;
  if (f < 1.5 || f > DODGE.ahead || Math.abs(r) > halfWidth + DODGE.margin) return null;
  const side = r >= 0 ? 1 : -1, step = DODGE.speed * dt;
  return { x: rx * side * step, z: rz * side * step };
}
