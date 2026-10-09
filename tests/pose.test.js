import { describe, it, expect } from 'vitest';
import { interpolatePose } from '../src/lib/pose.js';

describe('interpolatePose', () => {
  it('interpoleert x en z lineair', () => {
    const p = interpolatePose({ x: 0, z: 10, heading: 0 }, { x: 10, z: 20, heading: 0 }, 0.25);
    expect(p.x).toBeCloseTo(2.5); expect(p.z).toBeCloseTo(12.5);
  });
  it('alpha 0 en 1 geven prev en curr', () => {
    const a = { x: 1, z: 2, heading: 0.1 }, b = { x: 3, z: 4, heading: 0.3 };
    expect(interpolatePose(a, b, 0).heading).toBeCloseTo(0.1);
    expect(interpolatePose(a, b, 1).heading).toBeCloseTo(0.3);
  });
  it('neemt de kortste hoek rond +-pi', () => {
    const h = interpolatePose({ x: 0, z: 0, heading: Math.PI - 0.1 }, { x: 0, z: 0, heading: -Math.PI + 0.1 }, 0.5).heading;
    expect(Math.abs(Math.abs(h) - Math.PI)).toBeLessThan(1e-9);
  });
  it('neemt de kortste hoek in de andere richting', () => {
    const h = interpolatePose({ x: 0, z: 0, heading: -Math.PI + 0.1 }, { x: 0, z: 0, heading: Math.PI - 0.1 }, 0.25).heading;
    expect(h).toBeCloseTo(-Math.PI + 0.1 - 0.05);
  });
});
