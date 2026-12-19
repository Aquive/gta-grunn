import { describe, it, expect } from 'vitest';
import { festivalPartGeometries, sign, SIGN_GAP } from '../src/festival.js';
import { findCoplanarOverlaps } from '../src/lib/coplanar.js';

// Festivalobjecten (src/festival.js): twee zichtbare vlakken die dezelfde kant op kijken in hetzelfde vlak vechten om de
// diepte (z-fighting, flikkert bij het lopen). Onderkanten op de grond (y ≈ 0) zie je niet en tellen niet mee.
describe('festival: geen coplanaire vlakken (z-fighting)', () => {
  for (const [name, geo] of Object.entries(festivalPartGeometries())) {
    it(`${name}: geen overlappende vlakken in hetzelfde vlak`, () => {
      const r = findCoplanarOverlaps([{ name, positions: geo.attributes.position.array }], { eps: 0.002, minArea: 0.002 });
      const zichtbaar = r.pairs.filter((p) => p.at[1] > 0.01).map((p) => p.at.map((v) => +v.toFixed(2)));
      expect(zichtbaar).toEqual([]);
    });
  }
});

describe('festival: dubbelzijdig bord', () => {
  const uv = [0.1, 0.2, 0.5, 0.3];
  const normalOf = (g) => {
    const P = g.attributes.position.array;
    const a = [P[3] - P[0], P[4] - P[1], P[5] - P[2]], b = [P[6] - P[0], P[7] - P[1], P[8] - P[2]];
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  };
  for (const ry of [0, 1.1, Math.PI]) {
    it(`achterplaat ligt SIGN_GAP achter de voorplaat (ry = ${ry.toFixed(2)}), niet in hetzelfde vlak`, () => {
      const [f, b] = sign(2, 0.5, 1, 3, 0.4, uv, ry);
      const n = normalOf(f), len = Math.hypot(...n), u = n.map((c) => c / len);
      const pf = f.attributes.position.array, pb = b.attributes.position.array;
      const d = (pf[0] - pb[0]) * u[0] + (pf[1] - pb[1]) * u[1] + (pf[2] - pb[2]) * u[2];
      expect(d).toBeCloseTo(SIGN_GAP, 5);
      expect(SIGN_GAP).toBeGreaterThanOrEqual(0.01);
    });
  }
});
