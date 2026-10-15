import { describe, it, expect } from 'vitest';
import { clearOfRoadway } from '../src/lib/roadsideSite.js';

// weg tot x<2, daarna stoep
const site = { classAt: (x) => (x < 2 ? 'rijklinker' : 'trottoir'), inBuilding: () => false, inWater: () => false };

describe('clearOfRoadway', () => {
  it('laat een vrije plek staan', () => expect(clearOfRoadway(site, 5, 0, 1, 0)).toEqual([5, 0]));
  it('schuift van de weg af langs de normaal', () => {
    const [x] = clearOfRoadway(site, 1, 0, 1, 0);
    expect(x).toBeGreaterThanOrEqual(2);
  });
  it('slaat over zonder uitweg of richting', () => {
    expect(clearOfRoadway(site, 1, 0, 0, 0)).toBeNull();
    expect(clearOfRoadway(site, -5, 0, -1, 0)).toBeNull();
  });
  it('zonder site altijd vrij', () => expect(clearOfRoadway(null, 1, 2)).toEqual([1, 2]));
});
