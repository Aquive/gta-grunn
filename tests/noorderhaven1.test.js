// Noorderhaven plak 1: straatdek (parkeerstrook in keien, stoep in tegels) en de gebakken panden.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { materialFor } from '../src/lib/groundSurface.js';
import { profileFor } from '../src/lib/streetProfiles.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';

describe('Noorderhaven plak 1', () => {
  it('parkeervlakken langs het water zijn grijze keien, de stoep is betonstraatsteen, de rijbaan asfalt', () => {
    const profile = profileFor('Noorderhaven');
    expect(materialFor('parkeren', { surf: 'sierbestrating', centre: true, profile })).toBe('kinderkopjesGrijs');
    expect(materialFor('trottoir', { surf: 'tegels', centre: true, profile })).toBe('betonsteen');
    expect(materialFor('asfalt', { surf: 'asfalt', centre: true, profile })).toBe('asfalt');
  });
  it('andere straten houden hun parkeermateriaal (geen profielsleutel parkeren)', () => {
    expect(profileFor('Turfsingel')?.parkeren).toBeUndefined();
    expect(materialFor('parkeren', { surf: 'asfalt', centre: true, profile: profileFor('Turfsingel') })).toBe('asfalt');
  });
  it('de vijf gebakken panden staan in HERO_PANDEN en in placements.json', () => {
    const ids = ['0014100010921078', '0014100010949455', '0014100010907035', '0014100010928101', '0014100010956475'];
    const doc = JSON.parse(fs.readFileSync(new URL('../public/models/placements.json', import.meta.url), 'utf8'));
    const entry = doc.panden.find((p) => p.naam === 'noorderhaven-1');
    expect(entry).toBeTruthy();
    for (const id of ids) {
      expect(HERO_PANDEN.has(id), id).toBe(true);
      expect(entry.delen.some((d) => d.bag === id), id).toBe(true);
    }
  });
});
