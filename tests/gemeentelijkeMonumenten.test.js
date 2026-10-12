import { describe, it, expect } from 'vitest';
import { isGemeentelijkMonument, matchMonumentBuildings, monumentIdList } from '../src/lib/gemeentelijkeMonumenten.js';

const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s], [x, z]];
const buildings = [{ id: 'A', footprint: sq(2, 2, 4) }, { id: 'B', footprint: sq(50, 50, 4) }, { id: 'C', footprint: sq(12, 2, 4), monument: { nr: 1 } }];

describe('gemeentelijke monumenten', () => {
  it('alleen G en GL zijn monument', () => {
    expect(isGemeentelijkMonument({ beschermingscode: 'G' })).toBe(true);
    expect(isGemeentelijkMonument({ beschermingscode: 'GL' })).toBe(true);
    for (const c of ['Y', 'B', 'B2', 'N', undefined]) expect(isGemeentelijkMonument({ beschermingscode: c })).toBe(false);
    expect(isGemeentelijkMonument(null)).toBe(false);
  });
  it('koppelt panden via zwaartepunt en sluit rijksmonumenten uit de lijst', () => {
    const m = matchMonumentBuildings([{ ring: sq(0, 0, 20), props: { beschermingscode: 'G' } }], buildings);
    expect([...m.keys()].sort()).toEqual(['A', 'C']);
    expect(monumentIdList(m, buildings)).toEqual(['A']);
  });
});
