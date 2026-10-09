import { describe, expect, it } from 'vitest';
import { trafficCarKind } from '../src/traffic.js';

describe('trafficCarKind', () => {
  it('is deterministisch en levert meerdere carrosserieën', () => {
    expect(trafficCarKind(42)).toBe(trafficCarKind(42));
    const kinds = new Set(Array.from({ length: 2000 }, (_, i) => trafficCarKind(i + 1)));
    expect(kinds).toEqual(new Set(['city', 'hatchback', 'ev', 'suv', 'wagon', 'sedan', 'mpv', 'sport'])); // taxi-model alleen voor agents met a.taxi
  });
  it('taxi-agents krijgen altijd de taxi-carrosserie', () => {
    expect(trafficCarKind(42, true)).toBe('taxi');
  });
});
