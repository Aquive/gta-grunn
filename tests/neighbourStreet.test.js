import { describe, it, expect } from 'vitest';
import { neighbourAt } from '../src/lib/groundSurface.js';

describe('neighbourAt met straatnaam', () => {
  // lijn langs x; eind (10,0) kijkt naar +x: 1,5 m = singel (asfalt), 3 m = kade (klinker)
  const line = [[0, 0], [10, 0]];
  const index = { at: (x) => (x < 11.6 ? { mat: 'asfalt', street: 'Trompsingel' } : { mat: 'klinker', street: 'Trompkade' }) };
  it('geeft voorrang aan dezelfde straat', () => {
    expect(neighbourAt(index, line, 'Trompkade').mat).toBe('klinker');
  });
  it('valt terug op de dichtstbijzijnde buur zonder match of naam', () => {
    expect(neighbourAt(index, line, 'Onbekend').mat).toBe('asfalt');
    expect(neighbourAt(index, line).mat).toBe('asfalt');
  });
});
