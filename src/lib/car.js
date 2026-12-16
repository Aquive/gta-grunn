export const TUNING = {
  accel: 11,         // m/s² bij vol gas
  brake: 14,         // m/s² bij gas tegen rijrichting in
  drag: 0.35,        // rolweerstand (fractie/s)
  handbrakeDrag: 2.5,
  maxSpeed: 28,
  maxReverse: 8,
  maxSteer: 0.61,    // 35°
  steerSpeed: 6,     // hoe snel steer naar input gaat (per s)
  steerPaceLow: 0.4, // × tempo van insturen bij stilstand: rustig in de stad
  steerPaceHigh: 1.9, // × idem vanaf 100 km/u: vlotter, want de uitslag is daar klein
  steerReturn: 12,   // hoe snel steer terugveert bij loslaten of omslaan (per s)
  maxLat: 15,        // m/s² (≈1,5 g, arcade): zijwaartse grip, begrenst de stuurhoek bij snelheid
  holdLat: 2,        // × maxLat bij vasthouden: een tik is een kleine correctie, inhouden haalt de bocht
  holdDelay: 0.15,   // s: korter indrukken telt als tik
  holdRamp: 0.5,     // s: opbouw van maxLat naar holdLat × maxLat (bij tempo 1)
  handbrakeLat: 1.6, // × maxLat met handrem: scherper insturen voor drifts
  wheelbase: 2.6,
  grip: 6,           // afbouw laterale snelheid (per s)
  handbrakeGrip: 1.5,
  driftGain: 0.15,   // zijwaartse snelheid per stuurhoek (naar buiten)
  driftIdle: 0.05,   // fractie van driftGain zonder handrem (bijna geen zijslip in gewone bochten)
  length: 4.2,
  width: 1.9,
  mass: 1150,       // kg, informatief
};

/**
 * Per auto-soort: TUNING-overrides (hatchback = standaard). mass (kg) is informatief en verklaart de rest: zwaarder =
 * trager optrekken, langer remmen en minder grip; EV's trekken krachtig op maar zijn begrensd.
 */
export const CAR_TUNING = {
  hatchback: TUNING,
  city: { ...TUNING, mass: 900, length: 3.6, width: 1.66, maxSpeed: 25, accel: 10, wheelbase: 2.35, grip: 6.2, maxSteer: 0.66 },
  ev: { ...TUNING, mass: 1750, length: 4.25, width: 1.81, maxSpeed: 29, accel: 14, brake: 14, wheelbase: 2.75, grip: 6.3 },
  suv: { ...TUNING, mass: 1450, length: 4.4, width: 1.84, maxSpeed: 29, accel: 9.5, brake: 13, wheelbase: 2.65, grip: 5.4, driftGain: 0.13 },
  wagon: { ...TUNING, mass: 1450, length: 4.7, width: 1.83, maxSpeed: 31, accel: 10, wheelbase: 2.8, grip: 6.3 },
  sedan: { ...TUNING, mass: 1400, length: 4.7, width: 1.84, maxSpeed: 30, accel: 10, wheelbase: 2.82, grip: 6.5 },
  mpv: { ...TUNING, mass: 1500, length: 4.45, width: 1.84, maxSpeed: 25, accel: 8, brake: 12.5, wheelbase: 2.75, grip: 5, driftGain: 0.12 },
  sport: { ...TUNING, mass: 1350, length: 4.35, width: 1.92, maxSpeed: 35, accel: 15, brake: 17, wheelbase: 2.55, grip: 7.5, driftGain: 0.18 },
  taxi: { ...TUNING, mass: 1450, length: 4.7, width: 1.83, maxSpeed: 29, accel: 10, wheelbase: 2.8 },
  bestelbus: { ...TUNING, mass: 2100, length: 4.8, maxSpeed: 25, accel: 9, wheelbase: 2.8 },
  bus: { ...TUNING, mass: 12000, length: 12, width: 2.5, maxSpeed: 20, accel: 6, wheelbase: 6, grip: 4 },
};
export const tuningFor = (kind) => CAR_TUNING[kind] ?? TUNING;

export function createCar(spawn) {
  return { x: spawn.x, z: spawn.z, heading: spawn.heading ?? 0, speed: 0, lateral: 0, steer: 0, steerHold: 0, prevX: spawn.x, prevZ: spawn.z, prevHeading: spawn.heading ?? 0 };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function stepCar(car, input, dt, T = TUNING) {
  car.prevX = car.x;
  car.prevZ = car.z;
  car.prevHeading = car.heading;

  // gas / rem
  const throttle = clamp(input.throttle ?? 0, -1, 1);
  const braking = throttle !== 0 && Math.sign(throttle) !== Math.sign(car.speed) && car.speed !== 0;
  car.speed += throttle * (braking ? T.brake : T.accel) * dt;

  // weerstand
  const drag = input.handbrake ? T.handbrakeDrag : T.drag;
  car.speed -= car.speed * drag * dt;
  if (Math.abs(car.speed) < 0.02 && throttle === 0) car.speed = 0;
  car.speed = clamp(car.speed, -T.maxReverse, T.maxSpeed);

  const v = Math.abs(car.speed);
  const steer = clamp(input.steer ?? 0, -1, 1);
  const pace = T.steerPaceLow + (T.steerPaceHigh - T.steerPaceLow) * Math.min(v / TUNING.maxSpeed, 1);

  // hoe lang (s, met teken) er al naar dezelfde kant wordt gestuurd; loslaten of omslaan begint opnieuw
  car.steerHold = steer === 0 ? 0 : (steer * car.steerHold > 0 ? car.steerHold : 0) + Math.sign(steer) * dt;
  // × |steer|: een half uitgeslagen stick doseert zelf al en krijgt minder extra
  const hold = clamp((Math.abs(car.steerHold) - T.holdDelay) * pace / T.holdRamp, 0, 1) * Math.abs(steer);

  // zijwaartse versnelling in een bocht = v²·tan(stuurhoek)/wielbasis; hieruit volgt de grootste hoek die de grip toelaat
  const lat = T.maxLat * (T.grip / TUNING.grip) * (1 + (T.holdLat - 1) * hold) * (input.handbrake ? T.handbrakeLat : 1);
  const gripSteer = Math.atan(lat * T.wheelbase / Math.max(v * v, 1e-3));
  const target = steer * Math.min(T.maxSteer, gripSteer);
  const returning = Math.abs(target) < Math.abs(car.steer) || target * car.steer < 0;
  car.steer += (target - car.steer) * clamp((returning ? T.steerReturn : T.steerSpeed * pace) * dt, 0, 1);
  if (Math.abs(car.speed) > 0.01) {
    car.heading += (car.speed / T.wheelbase) * Math.tan(car.steer) * dt;
  }

  // drift: deel van de draai wordt zijwaartse snelheid
  const grip = input.handbrake ? T.handbrakeGrip : T.grip;
  // `dt * 60` normaliseert de gain naar een 60 Hz-stap; min = slip naar buiten de bocht
  car.lateral -= car.speed * Math.tan(car.steer) * T.driftGain * dt * 60 * (input.handbrake ? 1 : T.driftIdle);
  car.lateral -= car.lateral * clamp(grip * dt, 0, 1);

  // positie: heading 0 = -z, rechtsom positief
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  car.x += (fx * car.speed + rx * car.lateral) * dt;
  car.z += (fz * car.speed + rz * car.lateral) * dt;
  return car;
}

export function carCorners(car, T = car.tuning ?? TUNING) {
  const hl = T.length / 2, hw = T.width / 2;
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const pt = (f, r) => [car.x + fx * f + rx * r, car.z + fz * f + rz * r];
  return [pt(hl, -hw), pt(hl, hw), pt(-hl, hw), pt(-hl, -hw)];
}
