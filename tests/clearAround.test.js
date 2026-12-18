import { describe, it, expect } from 'vitest';
import { clearAround } from '../src/lib/roadsideSite.js';

// rijbaan = strook |z| < 2; gebouw bij x > 10
const site = {
  classAt: (x, z) => (Math.abs(z) < 2 ? 'asfalt' : 'tegels'),
  inBuilding: (x) => x > 10,
  inWater: () => false,
};

describe('clearAround (gemeentepunten van de rijbaan)', () => {
  it('laat een vrije plek staan', () => expect(clearAround(site, 0, 5)).toEqual([0, 5]));
  it('schuift van de rijbaan naar de dichtstbijzijnde stoep', () => {
    const [x, z] = clearAround(site, 0, 1.6);
    expect(Math.abs(z)).toBeGreaterThanOrEqual(2);
    expect(Math.hypot(x, z - 1.6)).toBeLessThanOrEqual(1.01);
  });
  it('valt weg als er binnen max niets vrij is', () => expect(clearAround(site, 0, 0, 1)).toBeNull());
  it('zonder site altijd vrij', () => expect(clearAround(null, 1, 1)).toEqual([1, 1]));
});
