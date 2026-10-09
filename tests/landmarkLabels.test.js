import { describe, it, expect } from 'vitest';
import { landmarkLabel } from '../src/lib/landmarkLabels.js';

describe('landmarkLabel', () => {
  it('geeft afgekorte namen', () => {
    expect(landmarkLabel('martinitoren')).toBe('Martini');
    expect(landmarkLabel('academiegebouw')).toBe('Academie');
    expect(landmarkLabel('station')).toBe('Station');
    expect(landmarkLabel('oosterpoort')).toBe('Oosterpoort');
  });
  it('geeft null voor onbekende id', () => {
    expect(landmarkLabel('onbekend')).toBeNull();
  });
  it('negeert prototype-sleutels', () => {
    expect(landmarkLabel('toString')).toBeNull();
  });
});
