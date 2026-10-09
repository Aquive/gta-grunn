import { describe, it, expect } from 'vitest';
import { plateSites, assignCorners, CORNER_RADIUS } from '../src/lib/streetPlates.js';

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
  it('twee borden op één hoek: het tweede verspreidt naar een andere vrije hoek', () => {
    // A en B eindigen bij (0,0); gebouw W (hoek links) en gebouw E (rechts) zijn beide binnen 8 m
    const W = { footprint: [[-12, -10], [-4, -10], [-4, -4], [-12, -4], [-12, -10]] };
    const E = { footprint: [[4, 4], [12, 4], [12, 10], [4, 10], [4, 4]] };
    const s = plateSites([road('A', [[0, 0], [0, -50]]), road('B', [[0, 0], [50, 50]])], [W, E]);
    const at = s.filter((x) => x.name === 'A' || x.name === 'B');
    const near = at.filter((x) => Math.hypot(x.x, x.z) < 14);
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) expect(Math.hypot(near[i].x - near[j].x, near[i].z - near[j].z)).toBeGreaterThanOrEqual(CORNER_RADIUS);
    expect(near.map((x) => x.name).sort()).toEqual(['A', 'B']);
  });
  it('kruispunt met 4 hoeken en 2 straten: elke straat 1x, nooit 2 op een hoek', () => {
    const q = (sx, sz) => ({ footprint: [[sx * 5, sz * 5], [sx * 15, sz * 5], [sx * 15, sz * 15], [sx * 5, sz * 15], [sx * 5, sz * 5]] });
    const bs = [q(1, 1), q(-1, 1), q(1, -1), q(-1, -1)];
    const s = plateSites([road('Noord', [[0, 0], [0, -80]]), road('Oost', [[0, 0], [80, 0]])], bs);
    const near = s.filter((x) => Math.hypot(x.x, x.z) < 20);
    expect(near).toHaveLength(2);
    expect(near.map((x) => x.name).sort()).toEqual(['Noord', 'Oost']);
    expect(Math.hypot(near[0].x - near[1].x, near[0].z - near[1].z)).toBeGreaterThanOrEqual(CORNER_RADIUS);
  });
  it('geen vrije hoek: het overtollige bord vervalt', () => {
    const only = { footprint: [[4, 4], [12, 4], [12, 10], [4, 10], [4, 4]] };
    const s = plateSites([road('A', [[0, 0], [0, -50]]), road('B', [[0, 0], [50, 50]])], [only]);
    expect(s.filter((x) => Math.hypot(x.x, x.z) < 14)).toHaveLength(1);
  });
  it('is deterministisch en tier is altijd 0', () => {
    const rs = [road('A', [[0, 0], [10, 0]]), road('B', [[0, 2], [10, 0]])];
    const bs = [{ footprint: [[14, -20], [30, -20], [30, 20], [14, 20], [14, -20]] }];
    expect(plateSites(rs, bs)).toEqual(plateSites(rs, bs));
    expect(plateSites(rs, bs).every((x) => x.tier === 0)).toBe(true);
  });
  it('assignCorners: gelijke kandidaten, hoogstens 1 per hoek', () => {
    const c = { x: 1, z: 1, rot: 0, pole: false, d: 1 };
    expect(assignCorners([{ name: 'A', cands: [c] }, { name: 'B', cands: [c] }])).toHaveLength(1);
  });
});
