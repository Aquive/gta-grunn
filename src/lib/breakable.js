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
  return FALL_END * (0.4 * k + 0.6 * k * k);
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
 * Valrichting van de impact af: van de auto naar de paal, en bij een frontale klap (binnen ~45° van de rijas)
 * 35° opzij gedraaid naar de kant waar de paal staat, zodat hij niet door motorkap/carrosserie valt.
 * @param {{x:number,z:number,heading:number,speed:number}} car
 */
export function fallDirectionFrom(car, poleX, poleZ) {
  const fx = Math.sin(car.heading) * Math.sign(car.speed || 1), fz = -Math.cos(car.heading) * Math.sign(car.speed || 1);
  let ax = poleX - car.x, az = poleZ - car.z;
  const l = Math.hypot(ax, az);
  if (l < 1e-6) return fallDirection(car.heading, car.speed, car.lateral ?? 0);
  ax /= l; az /= l;
  if (ax * fx + az * fz > Math.SQRT1_2) {
    const side = ax * fz - az * fx >= 0 ? 1 : -1; // kant van de paal t.o.v. de rijas
    const a = side * 35 * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return { x: ax * c - az * s, z: ax * s + az * c };
  }
  return { x: ax, z: az };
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
    /** Eén object weer rechtop (opruimen buiten beeld). */
    resetOne(i) { broken[i] = 0; t[i] = 0; animating.delete(i); },
  };
}

export const TIDY_AGE = 40;   // s: zo lang blijft een omgereden object minstens liggen
export const TIDY_DIST = 120; // m: en het staat pas weer recht als de speler minstens zo ver weg is (buiten beeld)

/** Mag een omgereden object (sinds `age` s, op `dist` m van de speler) weer rechtop? */
export const tidyDue = (age, dist) => age >= TIDY_AGE && dist >= TIDY_DIST;

/**
 * Breekbare set met eigen valanimatie: `place(i, angle, dir)` zet object i neer (angle 0 = rechtop, dir null),
 * `touch()` markeert de buffers als gewijzigd. `polys` zijn de botsingspolygonen (index = object); `onBreak` en
 * `broken` worden hier op gezet. step(dt) per frame, reset() zet alles weer rechtop.
 */
export function createFallGroup(n, { place, touch = () => {}, polys = null, onFall = null, mass = 0 }) {
  const b = createBreakables(n);
  const since = new Map(); // i → tijd (s) sinds het omvallen, voor tidy()
  let clock = 0;
  const breakAt = (i, dx, dz) => {
    if (!b.breakAt(i, dx, dz)) return false;
    since.set(i, clock);
    onFall?.(i);
    return true;
  };
  if (polys) polys.forEach((p, i) => { p.breakable = true; if (mass > 0) p.mass ??= mass; p.onBreak = (dx, dz) => breakAt(i, dx, dz); }); // mass: kg (lib/softHit.js)
  const centre = (p) => { let x = 0, z = 0; const m = Math.max(1, p.length - 1); for (let k = 0; k < m; k++) { x += p[k][0]; z += p[k][1]; } return [x / m, z / m]; };
  return {
    breakAt,
    isBroken: b.isBroken,
    brokenCount: b.brokenCount,
    /** Omgereden objecten die lang genoeg liggen en ver van (x,z) zijn weer rechtop zetten (lib/breakable.js tidyDue). */
    tidy(x, z) {
      if (!since.size || !polys) return 0;
      let n = 0;
      for (const [i, t0] of since) {
        const c = centre(polys[i]);
        if (!tidyDue(clock - t0, Math.hypot(c[0] - x, c[1] - z))) continue;
        b.resetOne(i); since.delete(i); polys[i].broken = false; place(i); n++;
      }
      if (n) touch();
      return n;
    },
    step(dt) {
      clock += dt;
      const ch = b.update(dt);
      if (!ch.length) return;
      for (const i of ch) place(i, b.angle(i), b.dir(i));
      touch();
    },
    reset() {
      const was = [];
      for (let i = 0; i < n; i++) if (b.isBroken(i)) was.push(i);
      b.reset(); since.clear();
      for (const i of was) place(i);
      if (polys) for (const p of polys) p.broken = false;
      if (was.length) touch();
    },
  };
}

/** Roteer een botsing-afhandeling: roept `poly.onBreak(dx, dz)` aan. true als het object een eigen handler heeft. */
export function dispatchBreak(poly, dx, dz) {
  if (typeof poly?.onBreak !== 'function') return false;
  poly.onBreak(dx, dz);
  return true;
}

/**
 * Kantel losse hoekpunten (samengevoegde mesh) om een voetpunt, net als de instance-matrix van een omvallende paal.
 * Originelen worden pas bij de eerste kanteling onthouden (liftStatic past de geometrie eerder aan).
 * @param {Float32Array} pos positie-array van de geometrie (xyz per punt)
 */
export function createVertexTilt(pos) {
  const ranges = new Map();
  return {
    /** Punten start..start+count van object i, kantelpunt `base` [x,y,z]. */
    add(i, start, count, base) { ranges.set(i, { start, count, base, orig: null }); },
    apply(i, angle, dir) {
      const r = ranges.get(i);
      if (!r) return false;
      if (!r.orig) r.orig = pos.slice(r.start * 3, (r.start + r.count) * 3);
      const ax = dir.z, az = -dir.x, c = Math.cos(angle), s = Math.sin(angle), [bx, by, bz] = r.base;
      for (let k = 0; k < r.count; k++) {
        const vx = r.orig[k * 3] - bx, vy = r.orig[k * 3 + 1] - by, vz = r.orig[k * 3 + 2] - bz;
        const dot = ax * vx + az * vz;
        const cx = -az * vy, cy = az * vx - ax * vz, cz = ax * vy; // a x v met a = (ax, 0, az)
        const o = (r.start + k) * 3;
        pos[o] = bx + vx * c + cx * s + ax * dot * (1 - c);
        pos[o + 1] = by + vy * c + cy * s;
        pos[o + 2] = bz + vz * c + cz * s + az * dot * (1 - c);
      }
      return true;
    },
    restore(i) {
      const r = ranges.get(i);
      if (r?.orig) pos.set(r.orig, r.start * 3);
    },
  };
}
