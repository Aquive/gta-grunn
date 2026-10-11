import { describe, it, expect } from 'vitest';
import { benchFacing, createFacingFinder } from '../src/lib/benchFacing.js';

const seat = (th) => [Math.sin(th), Math.cos(th)]; // lokale +z in de wereld
const near = (a, b) => { expect(a[0]).toBeCloseTo(b[0], 3); expect(a[1]).toBeCloseTo(b[1], 3); };

describe('benchFacing', () => {
  it('expliciete richting wint', () => {
    expect(benchFacing({ x: 0, z: 0, nx: 1, nz: 0, facing: 1.2 }, { water: { px: 1, pz: 0, dist: 1 } })).toBe(1.2);
  });
  it('zitkant naar het water', () => {
    near(seat(benchFacing({ x: 0, z: 0, nx: 0, nz: 1 }, { water: { px: 0, pz: -3, dist: 3 } })), [0, -1]);
  });
  it('rug tegen de gevel, ook als de rijbaan aan de andere kant ligt', () => {
    // gevel op x=-1, weg-normaal wijst naar -x (gevel ligt dus tussen weg en bank is onmogelijk; hier: weg aan +x)
    near(seat(benchFacing({ x: 0, z: 0, nx: 1, nz: 0 }, { wall: { px: -1, pz: 0, dist: 1 } })), [1, 0]);
    near(seat(benchFacing({ x: 0, z: 0, nx: -1, nz: 0 }, { wall: { px: -1, pz: 0, dist: 1 } })), [1, 0]);
  });
  it('langs een weg zonder gevel: rug naar de rijbaan', () => {
    near(seat(benchFacing({ x: 0, z: 0, nx: 0, nz: 1 }, { wall: { px: 0, pz: 9, dist: 9 } })), [0, 1]);
  });
  it('zonder context valt hij terug op rot', () => {
    near(seat(benchFacing({ x: 0, z: 0, rot: Math.PI / 2 })), [0, 1]);
  });
  it('finder vindt gevel en water in stadsdata', () => {
    const f = createFacingFinder([{ footprint: [[-10, -5], [-1, -5], [-1, 5], [-10, 5], [-10, -5]] }], [{ line: [[20, -50], [20, 50]], width: 4 }]);
    near(seat(f({ x: 0, z: 0, nx: -1, nz: 0 })), [1, 0]); // gevel op 1 m links → zitkant naar rechts
    near(seat(f({ x: 16, z: 0, nx: -1, nz: 0 })), [1, 0]); // water op x=20 → kijkt naar +x
  });
});
