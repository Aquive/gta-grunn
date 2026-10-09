import { describe, it, expect } from 'vitest';
import { streetSides } from '../src/streetstyles.js';
import { signedArea2 } from '../src/lib/polygon.js';

const ring = [[0, 0], [10, 0], [10, 8], [0, 8], [0, 0]];
const road = (name, points) => ({ name, points });

describe('streetSides (Herestraat-zijde)', () => {
  it('kiest alleen de zijde binnen 6 m van de straat, met buitennormaal naar de straat', () => {
    const sides = streetSides(ring, [road('Herestraat', [[-20, 11], [30, 11]])], 'Herestraat');
    expect(sides).toHaveLength(1);
    const s = sides[0];
    expect(s.len).toBeCloseTo(10);
    expect([s.ax, s.az, s.bx, s.bz].every((v) => [0, 8, 10].includes(Math.abs(v)))).toBe(true);
    expect(s.az).toBe(8); expect(s.bz).toBe(8);
    expect(s.nx).toBeCloseTo(0); expect(s.nz).toBeCloseTo(1);
  });
  it('windrichting van de ring maakt niet uit', () => {
    const rev = [...ring].reverse();
    expect(signedArea2(rev)).toBe(-signedArea2(ring));
    const [s] = streetSides(rev, [road('Herestraat', [[-20, 11], [30, 11]])], 'Herestraat');
    expect(s.nz).toBeCloseTo(1);
  });
  it('negeert andere straatnamen, verre wegen en haaks lopende wegen', () => {
    expect(streetSides(ring, [road('Andere', [[-20, 11], [30, 11]])], 'Herestraat')).toEqual([]);
    expect(streetSides(ring, [road('Herestraat', [[-20, 30], [30, 30]])], 'Herestraat')).toEqual([]);
    expect(streetSides(ring, [road('Herestraat', [[5, 9], [5, 40]])], 'Herestraat')).toEqual([]);
  });
  it('hoekpand: beide zijden langs de straat', () => {
    const sides = streetSides(ring, [road('Herestraat', [[-3, 11], [-3, -3]]), road('Herestraat', [[-3, 11], [13, 11]])], 'Herestraat');
    expect(sides.map((s) => [Math.round(s.nx) + 0, Math.round(s.nz) + 0]).sort()).toEqual([[-1, 0], [0, 1]]);
  });
});
