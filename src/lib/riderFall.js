// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/riderFall.ts, aangepast voor GTA Grunn
// (de val zelf: planFall/timing/fallFrame/drop en de impact-/glijtijden zijn 1:1; weggelaten zijn de IK-armen en -benen
// (`pose.goal`, hoort bij het Leuvense skelet), de meespelers (`remoteFall`), de motor-tak en de valcamera (`render`); de
// figuur kantelt als geheel om de heup, zie rideBike.js). Puur, geen three.
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; // MathUtils.smoothstep

/** Botssnelheid (m/s) vanaf waar een fietser valt. */
export const FALL_THRESHOLD = 4;

/**
 * Veeg een schouderbrede gang. Een frontale botsing tegen een solide gevel stuurt het impuls langs de muur; een paal laat
 * ruimte om langs te vliegen. `p` = {x, z}, `bike` = cycleMotion-staat (yaw, impact, bank), `nav.positionOpen`.
 */
export function planFall(p, bike, nav, floor) {
  const { impact: speed, yaw } = bike;
  const threshold = FALL_THRESHOLD;
  if (speed < threshold) return;
  const open = (a, d, s) =>
    nav.positionOpen({
      x: p.x - Math.sin(a) * d + Math.cos(a) * s,
      z: p.z - Math.cos(a) * d - Math.sin(a) * s,
    });
  const nose = 0.94;
  const left = open(yaw, nose, -0.43), right = open(yaw, nose, 0.43);
  // Een stoeprand bijna parallel aan de banden vangt veel minder op dan een vlakke klap of een smalle paal.
  const glancing = left !== right && !open(yaw, nose * 0.55, left ? 0.42 : -0.42);
  if (glancing && speed < threshold * 1.5) return;
  const power = clamp((speed - threshold + 2) / 9, 0.14, 1) * (glancing ? 0.68 : 1);
  const reach = 1.25 + power * 2.55;
  const preference = left !== right ? (left ? 1 : -1) : Math.sign(bike.bank || 1);
  let length = 0, angle = 0, best = 0;
  for (const turn of [0.46, 0.78, 1.08, 1.35, 1.56, 1.81, 2.18, 2.66, Math.PI])
    for (const dir of [preference, -preference]) {
      const a = yaw + turn * dir;
      let distance = 0, y = floor(p.x, p.z);
      for (let d = 0.09; d <= reach + 0.3; d += 0.09) {
        const h = floor(p.x - d * Math.sin(a), p.z - d * Math.cos(a));
        if (!open(a, d, 0) || Math.abs(h - y) > 0.18 || (d > 0.36 && (!open(a, d, 0.22) || !open(a, d, -0.22)))) break;
        distance = d;
        y = h;
      }
      const score = distance * (0.72 + 0.28 * Math.cos(turn)) * (dir === preference ? 1.06 : 1);
      if (score > best) {
        best = score;
        length = Math.max(0, distance - 0.3);
        angle = turn * dir;
      }
    }
  const side = Math.sign(angle) || preference;
  // Laat de fiets van de rijder af vallen, tenzij het stuur in een muur zou gaan.
  const room = (s) => [0.35, 0.67, 0.95].filter((d) => open(yaw, 0.38, s * d) && open(yaw, -0.14, s * d)).length;
  const bikeSide = room(side) >= room(-side) ? side : -side;
  return { x: p.x, z: p.z, yaw, angle, side, bikeSide, length, power, speed, ...timing(power), tumble: power > 0.5 && length > 1.65 };
}

export function timing(power) {
  const flight = (1.25 + power * 2.7 + Math.sqrt((1.25 + power * 2.7) ** 2 + 2 * 9.81 * 0.68)) / 9.81;
  const slide = 0.26 + power * 0.47;
  const duration = flight + slide + 1.23;
  return { flight, slide, duration };
}

/**
 * De horizontale snelheid is continu bij de eerste aanraking en loopt lineair af naar nul; verticaal is het ballistisch tot de
 * schouder landt. Geeft {x, z, facing, hip, tilt, roll} (Leuven-yaw: richting (-sin, -cos)); hip = heuphoogte boven de grond.
 */
export function fallFrame(path, time) {
  const { flight, slide, power, side, tumble, yaw, angle, length, x, z } = path;
  const air = clamp(time / flight, 0, 1), skid = clamp((time - flight) / slide, 0, 1);
  const distance = (length * (flight * air + slide * (skid - 0.5 * skid ** 2))) / (flight + slide * 0.5);
  const d = time - flight - slide;
  const sit = ease(d, -0.16, 0.41), plant = ease(d, 0.24, 0.77), rise = ease(d, 0.65, 1.21);
  const shock = Math.sin(skid * Math.PI * 2.8) * Math.exp(-skid * 5);
  const direction = yaw + angle;
  const facing = yaw + angle * ease(air, 0, 0.85);
  const tilt = tumble
    ? 4.74 * ease(air, 0, 1) + (Math.PI * 2 - 4.74) * sit + 0.58 * plant - 0.58 * rise
    : 1.07 * ease(air, 0, 1) - 0.15 * sit - 0.27 * plant - 0.65 * rise;
  const roll =
    side * ((tumble ? 0.61 : 0.46) * Math.sin(air * Math.PI) + 0.32 * skid * (1 - plant) + 0.16 * plant * (1 - rise));
  const hip =
    lerp(0.96, 0.25, air) + 4.905 * flight ** 2 * air * (1 - air) + 0.18 * Math.max(0, shock) - 0.126 * sit + 0.328 * plant + 0.337 * rise;
  return {
    x: x - distance * Math.sin(direction),
    z: z - distance * Math.cos(direction),
    facing, hip, tilt, roll,
    /** 1 = volledig gevallen houding, 0 = weer gewoon (Leuven: pose.weight). */
    weight: 1 - ease(d, 0.83, 1.2),
  };
}

/** Fiets tijdens de val: kantelt, schopt op en rolt door (zelfde formules als `drop` in riderFall.ts). Past `bike` aan. */
export function dropBike({ bike, path, lean, wheel, grade }, time) {
  const t = clamp(time / 0.54, 0, 1), kick = Math.sin(Math.PI * t);
  const contact = Math.max(0, time - 0.54);
  const rebound = Math.abs(Math.sin(17 * contact)) * Math.exp(-7 * contact);
  bike.fallen = lerp(lean, path.bikeSide * (1.34 - 0.28 * rebound), ease(t, 0.15, 1));
  bike.kick = kick * (0.18 + 0.28 * path.power);
  bike.grade = grade - bike.kick;
  bike.wheel = wheel + path.speed * 0.86 * (1 - Math.exp(-3.4 * time));
  bike.turn = path.bikeSide * 0.46 * ease(t, 0.1, 0.76);
}

/** Val-controller: start(bike, p, nav) → step(p, dt) → active/frame/cancel. `impact(event)` voor geluid/effecten. */
export function riderFall(floor, impact = () => {}) {
  let active;
  function cancel() {
    if (active) dropBike(active, active.path.duration);
    active = undefined;
  }
  return {
    get active() { return !!active; },
    get time() { return active?.time ?? 0; },
    get path() { return active?.path; },
    cancel,
    start(bike, p, nav) {
      const path = planFall(p, bike, nav, floor);
      if (!path) return false;
      active = { bike, path, time: 0, lean: bike.bank, grade: bike.grade, wheel: bike.wheel };
      bike.impact = 0;
      p.velocity = 0;
      impact({ kind: 'bike', x: p.x - 0.75 * Math.sin(path.yaw), z: p.z - 0.75 * Math.cos(path.yaw), yaw: path.yaw, power: path.power });
      return true;
    },
    /** Beweegt p (x, z, yaw) mee met de val; true zolang de val loopt. */
    step(p, dt) {
      if (!active) return false;
      const { time, path } = active;
      const next = (active.time += dt);
      dropBike(active, next);
      const frame = fallFrame(path, next);
      p.x = frame.x; p.z = frame.z; p.velocity = 0;
      p.yaw = path.yaw + path.angle * ease(next, path.flight * 0.18, path.duration - 0.35);
      if (time < path.flight && next >= path.flight)
        impact({ kind: 'slide', x: p.x, z: p.z, yaw: path.yaw + path.angle, power: path.power });
      if (next >= path.duration) { cancel(); return false; }
      return true;
    },
    /** Huidig beeld van de val voor de figuur (zie fallFrame), of undefined. */
    frame() { return active ? fallFrame(active.path, active.time) : undefined; },
    /** Fractie van de val waarin de figuur nog zichtbaar neerligt (fade uit tegen het eind, zoals Leuven). */
    fade() { return active ? 1 - ease(active.time, active.path.duration - 0.54, active.path.duration) : 1; },
  };
}
