const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smoothstep = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export const VEHICLE_INTERACTION_DURATION = 1.25;

/** De deur opent vóór de speler beweegt en sluit tijdens het laatste kwart. */
export function doorAmount(progress) {
  const p = clamp01(progress);
  if (p < 0.24) return smoothstep(p / 0.24);
  if (p > 0.74) return 1 - smoothstep((p - 0.74) / 0.26);
  return 1;
}

/** Speler beweegt pas wanneer de deur grotendeels geopend is. */
export function characterAmount(progress) {
  return smoothstep((clamp01(progress) - 0.18) / 0.58);
}

/** Lokale voertuigpositie naar wereldpositie; side is -1 links en +1 rechts. */
export function vehiclePose(car, side, distance, forward = 0) {
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  return {
    x: car.x + fx * forward + rx * side * distance,
    z: car.z + fz * forward + rz * side * distance,
    heading: car.heading,
  };
}

export function driverSeatPose(car, side = -1) {
  return vehiclePose(car, side, 0.34, -0.05);
}

export function driverDoorPose(car, side = -1) {
  const width = car.tuning?.width ?? 1.9;
  return vehiclePose(car, side, width / 2 + 0.78, 0.08);
}

export function lerpPose(from, to, amount) {
  const t = clamp01(amount);
  return {
    x: from.x + (to.x - from.x) * t,
    z: from.z + (to.z - from.z) * t,
    heading: from.heading + (to.heading - from.heading) * t,
  };
}

/** Instappen bij een andere auto: hoogstens zo ver (m, tot het midden) en zo snel (m/s) mag die auto zijn. */
export const ENTER_RADIUS = 2.5;
export const ENTER_MAX_SPEED = 2;

/**
 * Dichtstbijzijnde geschikte auto om in te stappen. candidates: { x, z, speed?, radius? } (radius per kandidaat
 * overschrijft ENTER_RADIUS, bv. de eigen auto). Te snel rijdende auto's (|speed| > maxSpeed) tellen niet mee.
 */
export function pickEnterableCar(walker, candidates, { radius = ENTER_RADIUS, maxSpeed = ENTER_MAX_SPEED } = {}) {
  let best = null, bestD = Infinity;
  for (const c of candidates) {
    if (Math.abs(c.speed ?? 0) > maxSpeed) continue;
    const d = Math.hypot(c.x - walker.x, c.z - walker.z);
    if (d <= (c.radius ?? radius) && d < bestD) { best = c; bestD = d; }
  }
  return best;
}

/** De speler-auto neemt pose en tuning over van een geparkeerde auto of verkeersagent (stilstaand, rechte wielen). */
export function takeOver(car, target, tuning) {
  Object.assign(car, {
    x: target.x, z: target.z, heading: target.heading,
    prevX: target.x, prevZ: target.z, prevHeading: target.heading,
    speed: 0, lateral: 0, steer: 0, tuning,
  });
  return car;
}
