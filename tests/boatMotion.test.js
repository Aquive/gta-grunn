// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), cities/leuven/tests/boatMotion.test.ts,
// aangepast voor GTA Grunn (open water in plaats van de vaartkom, bootje via createVessel).
import { it, expect } from 'vitest';
import { Wake, foamCount, foamDuration, LaunchMotion } from '../src/lib/boatMotion.js';
import { castOff, steer } from '../src/lib/boating.js';
import { createVessel } from '../src/lib/mooring.js';

const vessel = createVessel('Test', { berth: { u: 0, d: 0, heading: 0 }, approach: { u: 6, d: 0, heading: 0 }, step: { x: 0, z: 3, yaw: 0 } });
const open = { wet: () => true, bank: () => false, others: () => [] }; // open water
const trip0 = () => castOff(vessel);

it.each([15, 30, 60, 120])('trims, banks and comes to rest with real launch controls at %i fps', (fps) => {
  const motion = new LaunchMotion();
  const trip = { ...trip0(), u: 67, d: 14, heading: 0 };
  const p = { x: 0, z: 0, yaw: 0 };
  let pose = motion.update(trip, 0);
  const dt = 1 / fps;
  const advance = (seconds, forward, strafe = 0) => {
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      steer(trip, p, { forward, strafe, sprint: false }, dt, open);
      pose = motion.update(trip, dt);
    }
    return pose;
  };
  expect(advance(1, 1).pitch).toBeGreaterThan(0.016);
  expect(advance(2, 1).lift).toBeGreaterThan(0.015);
  expect(advance(0.45, 1, 1).roll).toBeLessThan(-0.025);
  expect(advance(0.68, -1).pitch).toBeLessThan(0);
  expect(advance(2, -1).pitch).toBeLessThan(-0.01);
  const stopped = advance(7, 0);
  expect(Math.abs(stopped.roll) + Math.abs(stopped.pitch) + Math.abs(stopped.lift)).toBeLessThan(0.001);
  expect(Math.abs(advance(0.5, 0, 1).roll)).toBeLessThan(0.001);
  expect(motion.update(trip0(), 0)).toEqual({ pitch: 0, roll: 0, lift: 0 });
});

it.each([10, 30, 60, 120])('spreads a delayed wave towards both banks without stretching the wash at %i fps', (fps) => {
  const trip = { ...trip0(), heading: 0, speed: 6, u: 27, d: 15 };
  const wake = new Wake(),
    dt = 1 / fps;
  wake.update(trip, 0);
  let near = 0,
    far = 0;
  for (let i = 0; i < fps * 6; i++) {
    trip.u += dt * trip.speed;
    wake.update(trip, dt);
    const north = wake.wave(39, 7),
      south = wake.wave(39, 23);
    if (i < fps) near = Math.max(near, Math.abs(north.lift));
    far = Math.max(far, Math.abs(north.roll));
    expect(north.roll).toBeCloseTo(-south.roll, 7);
    expect(north.lift).toBeCloseTo(south.lift, 7);
  }
  expect(far).toBeGreaterThan(0.01);
  expect(near).toBe(0);
  const first = wake.trail[0],
    last = wake.trail[foamCount - 1];
  expect(first.u - last.u).toBeCloseTo(6 * (foamDuration - 1 / 24), 5);
  trip.speed = -3;
  for (let i = 0; i < fps; i++) {
    trip.u -= 3 * dt;
    wake.update(trip, dt);
  }
  expect(wake.trail[0].direction).toBe(-1);
  expect(wake.trail[0].power).toBeGreaterThan(0.4);
  trip.speed = 0;
  for (let i = 0; i < fps * 6; i++) wake.update(trip, dt);
  expect(wake.trail.every((s) => s.power === 0)).toBe(true);
  expect(wake.wave(39, 7)).toEqual({ lift: 0, roll: 0 });
  wake.update(undefined, dt);
  expect(wake.trail).toHaveLength(0);
});
