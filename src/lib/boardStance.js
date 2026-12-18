// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/boardStance.ts
// en landingWeight uit web/src/game/jump.ts, aangepast voor GTA Grunn (TS → JS). De standen sturen hier de
// IK-houding van het spelerfiguur (survivor of Kenney) (src/riderPose.js) i.p.v. gebakken clips.
import { MathUtils } from 'three';

export function landingWeight(phase) {
  if (phase === undefined || phase < 1 || phase >= 1.48) return 0;
  const smooth = (x) => x * x * (3 - 2 * x);
  return phase < 1.135 ? smooth((phase - 1) / 0.135) : 1 - smooth((phase - 1.135) / 0.345);
}

// The board points along local +Z. Positive bank is a left turn (+X).
// Mix solved poses with identical foot targets so the grip stays planted.
export const stances = {
  board: { flex: 0, drive: 0, carve: 0 },
  coast: { flex: 0.46, drive: 0.16, carve: 0 },
  accelerate: { flex: 0.7, drive: 1, carve: 0 },
  brake: { flex: 0.93, drive: -1, carve: 0 },
  carveLeft: { flex: 0.78, drive: 0, carve: 1 },
  carveRight: { flex: 0.78, drive: 0, carve: -1 },
  compress: { flex: 1.42, drive: 0.04, carve: 0 },
};
export const boardClips = Object.keys(stances);

/** Gewogen mix van de standen (dezelfde voetdoelen): { flex, drive, carve } voor de IK-houding. */
export function blendStance(weights) {
  const out = { flex: 0, drive: 0, carve: 0 };
  for (const key of boardClips) {
    const w = weights[key] ?? 0, s = stances[key];
    out.flex += w * s.flex;
    out.drive += w * s.drive;
    out.carve += w * s.carve;
  }
  return out;
}

export function boardMotion() {
  let velocity = 0,
    bank = 0,
    thrust = 0,
    flex = 0,
    lastYaw = 0,
    pitch = 0,
    mounted = false;
  const weights = {
    board: 1,
    coast: 0,
    accelerate: 0,
    brake: 0,
    carveLeft: 0,
    carveRight: 0,
    compress: 0,
  };
  return {
    weights,
    reset() {
      mounted = false;
    },
    update(dt, speed, yaw, slope, still = false, phase) {
      const { clamp, damp } = MathUtils;
      if (!mounted) {
        bank = thrust = flex = 0;
        velocity = 0;
        pitch = slope;
        lastYaw = yaw;
        mounted = true;
      }
      const elapsed = Math.max(0.008, dt);
      const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)) / elapsed;
      const acceleration = (speed - velocity) / elapsed;
      const change = Math.abs(slope - pitch) / elapsed;
      const load = clamp(acceleration / (acceleration > 0 ? 8 : 16) + 2.4 * slope, -1, 1);
      const bend = clamp(Math.abs(slope) * 2.1 + change * 0.32, 0, 1);
      const lean = still ? 0 : clamp(turn * speed * 0.022, -0.14, 0.14);
      bank = damp(bank, lean, 8, dt);
      thrust = damp(thrust, load, 9, dt);
      flex = damp(flex, bend, bend > flex ? 16 : 6, dt);
      lastYaw = yaw;
      pitch = slope;
      velocity = speed;
      const compression = Math.max(flex * 0.88, landingWeight(phase));
      const carve = (bank / 0.14) * (1 - compression);
      const drive = thrust * (1 - compression - Math.abs(carve));
      const remaining = 1 - compression - Math.abs(carve) - Math.abs(drive);
      weights.compress = compression;
      weights.carveLeft = Math.max(0, carve);
      weights.carveRight = Math.max(0, -carve);
      weights.accelerate = Math.max(0, drive);
      weights.brake = Math.max(0, -drive);
      weights.coast = remaining * clamp(Math.abs(speed) / 8, 0, 1);
      weights.board = remaining - weights.coast;
      return bank;
    },
  };
}
