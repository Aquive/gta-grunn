// Perf-ronde: LOD van de kerstmarkt (lib/kerstmarkt.js) en kleine objecten in de waterspiegeling (lib/waterReflection.js).
import { describe, it, expect } from 'vitest';
import { zoneDistance, kerstLod, kerstTier, KERST_TIERS, KERST_DETAIL_R, isWaren } from '../src/lib/kerstmarkt.js';
import { tinyInMirror, MIRROR_TINY, matchesSkip } from '../src/lib/waterReflection.js';

describe('kerstmarkt-LOD', () => {
  const zone = { minX: 40, maxX: 120, minZ: 30, maxZ: 110 };
  it('afstand tot de zone: 0 erbinnen, anders tot de dichtste rand', () => {
    expect(zoneDistance(zone, 80, 70)).toBe(0);
    expect(zoneDistance(zone, 0, 70)).toBe(40);
    expect(zoneDistance(zone, 150, 150)).toBeCloseTo(50);
  });
  it('dichtbij binnen KERST_DETAIL_R, met speling op de grens', () => {
    const x = 120 + KERST_DETAIL_R + 5; // net buiten de straal
    expect(kerstLod(zone, x, 70, false)).toBe(false);
    expect(kerstLod(zone, x, 70, true)).toBe(true); // was dichtbij: blijft dichtbij tot +10 m
    expect(kerstLod(zone, x + 10, 70, true)).toBe(false);
    expect(kerstLod(zone, 80, 70, false)).toBe(true);
  });
  it('waren vallen ver weg weg en spiegelen niet in het water', () => {
    expect(isWaren('Waren3')).toBe(true);
    expect(isWaren('Kraam')).toBe(false);
    expect(matchesSkip('kerstmarkt-waren')).toBe(true);
    expect(matchesSkip('kerstmarkt-kramen')).toBe(false);
  });
});

describe('waterspiegeling: kleine verre objecten overslaan', () => {
  it('straal/afstand onder MIRROR_TINY = overslaan; dichtbij of groot = tekenen', () => {
    expect(tinyInMirror(100, 0, 0, 0.5, 0, 0, 0)).toBe(true); // bankje op 100 m
    expect(tinyInMirror(20, 0, 0, 0.5, 0, 0, 0)).toBe(false); // op 20 m
    expect(tinyInMirror(300, 0, 0, 40, 0, 0, 0)).toBe(false); // groot gebouwblok
    expect(tinyInMirror(1, 0, 0, 5, 0, 0, 0)).toBe(false); // camera in de bol
    expect(MIRROR_TINY).toBeLessThan(0.02);
  });
});

import { reflectionEvery } from '../src/lib/waterReflection.js';
describe('waterspiegeling: stilstaande camera', () => {
  it('stil = half zo vaak, bewegen of draaien = normaal', () => {
    expect(reflectionEvery(2, 0.01, 1)).toBe(4);
    expect(reflectionEvery(2, 1.2, 1)).toBe(2);
    expect(reflectionEvery(2, 0.01, Math.cos(5 * Math.PI / 180))).toBe(2);
  });
});

describe('kerstTier (drie niveaus met 10 m speling per grens)', () => {
  const zone = { minX: 0, maxX: 100, minZ: 0, maxZ: 100 };
  const at = (d, was) => kerstTier(zone, 100 + d, 50, was); // d m ten oosten van de zone
  it('vol dichtbij, middel tot 140 m, daarna ver', () => {
    expect(at(0, 0)).toBe(0);
    expect(at(KERST_DETAIL_R + 15, 0)).toBe(1);
    expect(at(KERST_TIERS[0].r + 15, 1)).toBe(2);
    expect(at(-50, 2)).toBe(0);
  });
  it('speling: wie al verder zat blijft daar tot de grens zelf, wie dichterbij zat tot +10 m', () => {
    expect(at(KERST_DETAIL_R + 5, 0)).toBe(0);
    expect(at(KERST_DETAIL_R + 5, 1)).toBe(1);
    expect(at(KERST_DETAIL_R - 5, 1)).toBe(0);
    expect(at(KERST_TIERS[0].r + 5, 1)).toBe(1);
    expect(at(KERST_TIERS[0].r + 5, 2)).toBe(2);
    expect(at(KERST_TIERS[0].r - 5, 2)).toBe(1);
  });
});
