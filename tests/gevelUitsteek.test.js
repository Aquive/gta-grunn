// gevel() in scripts/bake/pandData.mjs: de uitsteek van een getrapte gevel wordt gecapt (poststraat-1: vleugel 13 m naar buiten).
import { describe, it, expect } from 'vitest';
import { gevelUitsteek, MAX_UITSTEEK } from '../scripts/bake/pandData.mjs';

const pl = { rechts: [1, 0], normaal: [0, 1], breedte: 10 };
describe('gevelUitsteek', () => {
  it('kleine trap blijft ongewijzigd', () => {
    expect(gevelUitsteek([[0, 0], [10, 0], [5, 0.3]], [0, 0], pl)).toBeCloseTo(0.3);
  });
  it('niet-convexe vleugel (13 m) wordt op MAX_UITSTEEK gecapt', () => {
    expect(gevelUitsteek([[0, 0], [10, 0], [5, 13]], [0, 0], pl)).toBe(MAX_UITSTEEK);
  });
  it('hoeken buiten de gevelbreedte tellen niet mee', () => {
    expect(gevelUitsteek([[0, 0], [10, 0], [12, 5], [-2, 5]], [0, 0], pl)).toBe(0);
  });
});
