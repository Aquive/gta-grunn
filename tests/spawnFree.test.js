// Vrije spawnplek (src/lib/spawnFree.js): uit een gebouw of weg van een auto, camera-ruimte als voorkeur.
import { describe, it, expect } from 'vitest';
import { findFreeSpawn } from '../src/lib/spawnFree.js';

const inBox = (b) => (x, z) => x > b[0] && x < b[2] && z > b[1] && z < b[3];

describe('findFreeSpawn', () => {
  it('vrije plek blijft staan', () => {
    expect(findFreeSpawn({ x: 5, z: 5, heading: 0 }, { blocked: () => false })).toEqual({ x: 5, z: 5, moved: false });
  });
  it('spawn in een gebouw: dichtstbijzijnde vrije plek erbuiten', () => {
    const inB = inBox([-34, 65, 0, 91]);
    const r = findFreeSpawn({ x: -10, z: 69, heading: 0 }, { blocked: inB });
    expect(r.moved).toBe(true);
    expect(inB(r.x, r.z)).toBe(false);
    expect(Math.hypot(r.x + 10, r.z - 69)).toBeLessThan(6);
  });
  it('geparkeerde/verkeers-auto binnen 6 m: schuift weg', () => {
    const r = findFreeSpawn({ x: 0, z: 0, heading: 0 }, { blocked: () => false, others: [{ x: 2, z: 1 }] });
    expect(r.moved).toBe(true);
    expect(Math.hypot(r.x - 2, r.z - 1)).toBeGreaterThanOrEqual(6);
    expect(findFreeSpawn({ x: 0, z: 0, heading: 0 }, { blocked: () => false, others: [{ x: 9, z: 0 }] }).moved).toBe(false);
  });
  it('geeft camera-ruimte achter de auto voorrang, maar eist die niet', () => {
    // heading 0 = kijkt naar −z, camera achter = +z; muur op z ∈ [3, 20]
    const wall = inBox([-50, 3, 50, 20]);
    const r = findFreeSpawn({ x: 0, z: 0, heading: 0 }, { blocked: () => false, others: [{ x: 0, z: 0 }], behind: (x, z) => !wall(x, z) });
    expect(wall(r.x, r.z + 8)).toBe(false);
    const none = findFreeSpawn({ x: 0, z: 0, heading: 0 }, { blocked: () => false, others: [{ x: 0, z: 0 }], behind: () => false });
    expect(none.moved).toBe(true); // geen camera-ruimte: toch de dichtstbijzijnde vrije plek
  });
  it('niets vrij binnen maxR: blijft staan', () => {
    expect(findFreeSpawn({ x: 0, z: 0, heading: 0 }, { blocked: () => true, maxR: 10 }).moved).toBe(false);
  });
});
