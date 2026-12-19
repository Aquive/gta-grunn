import { describe, it, expect } from 'vitest';
import { profileFor } from '../src/lib/streetProfiles.js';
import { materialFor } from '../src/lib/groundSurface.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';

describe('Poeleplein (plak 1)', () => {
  it('straatdek: grijsbruine klinkers met de lange kant dwars op de Poelestraat, op één niveau', () => {
    const p = profileFor('Poeleplein');
    expect(p.vlak).toBe(true);
    for (const cls of ['trottoir', 'voetgangers', 'erf']) expect(materialFor(cls, { surf: 'x', centre: true, profile: p })).toBe('klinkerBruin90');
  });
  it('gebakken panden staan in HERO_PANDEN', () => {
    for (const id of ['0014100010925594', '0014100010930263', '0014100010916153', '0014100010906523', '0014100010941774']) expect(HERO_PANDEN.has(id)).toBe(true);
  });
});
