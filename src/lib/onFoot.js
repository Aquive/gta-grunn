export const WALKER_TUNING = Object.freeze({
  length: 0.65,
  width: 0.65,
  walkSpeed: 2.4,
  runSpeed: 5.4,
  backSpeed: 1.8,
  acceleration: 14,
  turnSpeed: 2.8,
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createWalker(pose) {
  return {
    x: pose.x,
    z: pose.z,
    heading: pose.heading ?? 0,
    speed: 0,
    lateral: 0,
    steer: 0,
    prevX: pose.x,
    prevZ: pose.z,
    prevHeading: pose.heading ?? 0,
    tuning: WALKER_TUNING,
  };
}

/** Pure loopstap. Dezelfde posevorm als een auto houdt camera, kaart en missies generiek. */
export function stepWalker(walker, input, dt, T = WALKER_TUNING) {
  walker.prevX = walker.x;
  walker.prevZ = walker.z;
  walker.prevHeading = walker.heading;

  const move = clamp(input.throttle ?? 0, -1, 1);
  const turn = clamp(input.steer ?? 0, -1, 1);
  walker.heading += turn * T.turnSpeed * dt;

  const limit = move < 0 ? T.backSpeed : input.run ? T.runSpeed : T.walkSpeed;
  const target = move * limit;
  const k = Math.min(1, T.acceleration * dt);
  walker.speed += (target - walker.speed) * k;
  if (!move && Math.abs(walker.speed) < 0.02) walker.speed = 0;

  walker.x += Math.sin(walker.heading) * walker.speed * dt;
  walker.z -= Math.cos(walker.heading) * walker.speed * dt;
  walker.lateral = 0;
  walker.steer = turn;
  return walker;
}

export function canEnterCar(walker, car, maxDistance = 3) {
  return Math.hypot(walker.x - car.x, walker.z - car.z) <= maxDistance;
}

/** Kandidaten naast beide deuren en achter de auto, in lokale voertuigruimte. */
export function exitCandidates(car, T = car.tuning) {
  const halfWidth = (T?.width ?? 1.9) / 2;
  const halfLength = (T?.length ?? 4.2) / 2;
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const point = (forward, right) => ({
    x: car.x + fx * forward + rx * right,
    z: car.z + fz * forward + rz * right,
    heading: car.heading,
  });
  return [
    point(0, -(halfWidth + 0.8)),
    point(0, halfWidth + 0.8),
    point(halfLength + 0.8, 0),
    point(-(halfLength + 0.8), 0),
  ];
}
