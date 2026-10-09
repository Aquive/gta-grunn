import { describe, it, expect } from 'vitest';
import { createStreetIndex, facesStreet } from '../src/lib/streetWall.js';

// Pand 10 × 10 m van (0,0) tot (10,10); straat langs z = -6 (noordkant), steeg-weg op x = 30 (> 12 m van de oostgevel).
const index = createStreetIndex([
  { name: 'Herestraat', points: [[-50, -6], [60, -6]] },
  { name: null, points: [[30, -50], [30, 60]] },
]);

describe('facesStreet', () => {
  it('straatwand (normaal naar de weg, < 12 m) → ja', () => {
    expect(facesStreet(index, [5, 0], [0, -1])).toBe(true);
  });
  it('achterwand (normaal van de weg af) → nee', () => {
    expect(facesStreet(index, [5, 10], [0, 1])).toBe(false);
  });
  it('zijwand naar een steeg, weg verder dan 12 m → nee', () => {
    expect(facesStreet(index, [10, 5], [1, 0])).toBe(false);
  });
  it('zijwand loodrecht op de straat → nee (hoek ≥ 60°)', () => {
    expect(facesStreet(index, [0, 2], [-1, 0])).toBe(false);
  });
  it('wegen zonder naam tellen mee', () => {
    expect(facesStreet(index, [25, 5], [1, 0])).toBe(true);
  });
});
