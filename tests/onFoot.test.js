import { describe, expect, it } from 'vitest';
import { canEnterCar, createWalker, exitCandidates, stepWalker, WALKER_TUNING } from '../src/lib/onFoot.js';

const input = (overrides = {}) => ({ throttle: 0, steer: 0, run: false, ...overrides });

describe('lopen als karakter', () => {
  it('loopt vooruit in de richting van de heading', () => {
    const p = createWalker({ x: 0, z: 0, heading: 0 });
    for (let i = 0; i < 60; i++) stepWalker(p, input({ throttle: 1 }), 1 / 60);
    expect(p.z).toBeLessThan(-1.5);
    expect(Math.abs(p.x)).toBeLessThan(0.001);
  });

  it('rennen is sneller dan wandelen en begrensd', () => {
    const walk = createWalker({ x: 0, z: 0, heading: 0 });
    const run = createWalker({ x: 0, z: 0, heading: 0 });
    for (let i = 0; i < 120; i++) {
      stepWalker(walk, input({ throttle: 1 }), 1 / 60);
      stepWalker(run, input({ throttle: 1, run: true }), 1 / 60);
    }
    expect(Math.abs(run.z)).toBeGreaterThan(Math.abs(walk.z) * 1.8);
    expect(run.speed).toBeLessThanOrEqual(WALKER_TUNING.runSpeed);
  });

  it('kan op de plaats draaien en achteruit lopen', () => {
    const p = createWalker({ x: 0, z: 0, heading: 0 });
    stepWalker(p, input({ steer: 1 }), 0.5);
    expect(p.heading).toBeGreaterThan(1);
    for (let i = 0; i < 60; i++) stepWalker(p, input({ throttle: -1 }), 1 / 60);
    expect(p.speed).toBeLessThan(0);
  });

  it('bewaart de vorige pose voor interpolatie', () => {
    const p = createWalker({ x: 4, z: 5, heading: 0.2 });
    stepWalker(p, input({ throttle: 1, steer: 1 }), 1 / 60);
    expect(p).toMatchObject({ prevX: 4, prevZ: 5, prevHeading: 0.2 });
  });

  it('kan alleen dicht bij de auto instappen', () => {
    const car = { x: 0, z: 0 };
    expect(canEnterCar({ x: 2.9, z: 0 }, car)).toBe(true);
    expect(canEnterCar({ x: 3.1, z: 0 }, car)).toBe(false);
  });

  it('maakt uitstappunten relatief aan de auto', () => {
    const car = { x: 10, z: 20, heading: 0, tuning: { width: 2, length: 4 } };
    const points = exitCandidates(car);
    expect(points).toHaveLength(4);
    expect(points[0]).toMatchObject({ x: 8.2, z: 20, heading: 0 });
    expect(points[1]).toMatchObject({ x: 11.8, z: 20, heading: 0 });
  });
});
