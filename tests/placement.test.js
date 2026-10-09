import { describe, it, expect } from 'vitest';
import { createPlacer } from '../src/lib/placement.js';

const roads = [{ id: 1, group: 'road', width: 6, points: [[-50, 0], [50, 0]] }];
const bld = { footprint: [[10, -20], [30, -20], [30, -2], [10, -2], [10, -20]] };

describe('createPlacer', () => {
  it('verschuift een punt op de as naar width/2 + 0,5 aan de rechterkant (rijrichting +x → zuid, +z)', () => {
    const p = createPlacer(roads, []).toRoadside(0, 0);
    expect(p.moved).toBe(true);
    expect(Math.abs(p.z)).toBeCloseTo(3.5);
    expect(p.z).toBeGreaterThan(0);
  });
  it('kiest de andere kant als rechts in een gebouw valt', () => {
    const p = createPlacer(roads, [{ footprint: [[10, 1], [30, 1], [30, 20], [10, 20], [10, 1]] }]).toRoadside(20, 0);
    expect(p.z).toBeCloseTo(-3.5);
  });
  it('laat punten naast de weg staan en geeft de buitennormaal', () => {
    const p = createPlacer(roads, []).toRoadside(5, -6);
    expect(p).toMatchObject({ x: 5, z: -6, moved: false });
    expect(p.nz).toBeLessThan(0);
  });
  it('zet punten in een footprint 0,3 m buiten de rand', () => {
    const [x, z] = createPlacer(roads, [bld]).pushOut(20, -3);
    expect(z).toBeCloseTo(-1.7);
    expect(x).toBeCloseTo(20);
  });
  it('onRoadway', () => {
    const pl = createPlacer(roads, []);
    expect(pl.onRoadway(0, 2)).toBe(true);
    expect(pl.onRoadway(0, 4)).toBe(false);
  });
});
