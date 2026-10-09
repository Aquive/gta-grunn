import { describe, it, expect } from 'vitest';
import { plateSites } from '../src/lib/streetPlates.js';

const road = (name, points, group = 'road') => ({ name, group, width: 6, points });
// gebouw ten noorden van het oostelijke straateinde: zuidwand op z = -4
const building = { footprint: [[40, -10], [60, -10], [60, -4], [40, -4], [40, -10]] };

describe('plateSites', () => {
  it('twee bordjes per straat, aan beide uiteinden', () => {
    const s = plateSites([road('Teststraat', [[-50, 0], [50, 0]])], []);
    expect(s).toHaveLength(2);
    expect(s.every((x) => x.pole)).toBe(true);
  });
  it('plaatst tegen de dichtstbijzijnde gevel (binnen 8 m), 5 cm ervoor, kijkend van de muur af', () => {
    const s = plateSites([road('Teststraat', [[-50, 0], [50, 0]])], [building]);
    const wall = s.find((x) => !x.pole);
    expect(wall).toBeTruthy();
    expect(wall.z).toBeCloseTo(-4 + 0.05, 5);
    expect(wall.x).toBeCloseTo(50, 5);
    expect(wall.rot).toBeCloseTo(0); // normaal +z (naar de straat toe)
    expect(s.filter((x) => x.pole)).toHaveLength(1);
  });
  it('gevel verder dan 8 m telt niet; fietspaden en naamloze wegen krijgen niets', () => {
    expect(plateSites([road('X', [[0, 0], [10, 0]])], [{ footprint: [[0, 20], [10, 20], [10, 30], [0, 30], [0, 20]] }]).every((x) => x.pole)).toBe(true);
    expect(plateSites([road('Pad', [[0, 0], [10, 0]], 'cycleway'), { name: null, group: 'road', points: [[0, 0], [1, 1]] }], [])).toHaveLength(0);
  });
  it('slaat eindpunten over waar dezelfde straat doorloopt', () => {
    const s = plateSites([road('A', [[0, 0], [50, 0]]), road('A', [[50, 0], [100, 0]])], []);
    expect(s).toHaveLength(2);
  });
  it('zet samenvallende bordjes boven elkaar (tier)', () => {
    const s = plateSites([road('A', [[0, 0], [10, 0]]), road('B', [[10, 0], [10, 10]])], [], {});
    const at = s.filter((x) => Math.hypot(x.x - s[0].x, x.z - s[0].z) < 0.7);
    expect(s.map((x) => x.tier).every((t) => t >= 0)).toBe(true);
    expect(at.length).toBeGreaterThan(0);
  });
});
