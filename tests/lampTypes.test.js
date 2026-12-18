import { describe, it, expect } from 'vitest';
import { lampTypeFor, retypeLamps, kelvinRgb, LAMP_KELVIN, lampGlowColour, inRingArea, RING_MARGIN } from '../src/lib/lampTypes.js';
import { roadIndex } from '../src/lib/gemeenteObjecten.js';
import { inDiepenring } from '../src/lib/diepenring.js';

const near = (kind) => ({ road: { kind }, dist: 3, dx: 0, dz: 1 });

describe('lampTypeFor', () => {
  it('binnen de Diepenring klassiek, ook aan secondary/tertiary en zonder weg', () => {
    expect(lampTypeFor(near('residential'), true)).toBe('classic');
    expect(lampTypeFor(near('secondary'), true)).toBe('classic');
    expect(lampTypeFor(near('tertiary'), true)).toBe('classic');
    expect(lampTypeFor(null, true)).toBe('classic');
  });
  it('binnen de ring houdt een primary/trunk een wegmast', () => {
    expect(lampTypeFor(near('primary'), true)).toBe('highway');
    expect(lampTypeFor(near('trunk_link'), true)).toBe('highway');
  });
  it('buiten de ring: hoofdwegen een wegmast, de rest modern', () => {
    expect(lampTypeFor(near('secondary'), false)).toBe('highway');
    expect(lampTypeFor(near('primary_link'), false)).toBe('highway');
    expect(lampTypeFor(near('residential'), false)).toBe('modern');
    expect(lampTypeFor(near('tertiary'), false)).toBe('modern');
    expect(lampTypeFor(null, false)).toBe('modern');
  });
  it('rand van de ring (overkant van het water): klassiek, maar een buitensingel (secondary) houdt de wegmast', () => {
    expect(lampTypeFor(near('residential'), 'edge')).toBe('classic');
    expect(lampTypeFor(near('secondary'), 'edge')).toBe('highway');
    expect(lampTypeFor(near('secondary'), 'in')).toBe('classic');
  });
});

describe('retypeLamps', () => {
  const roads = [
    { kind: 'residential', group: 'road', points: [[-50, 0], [50, 0]] },
    { kind: 'secondary', group: 'road', points: [[2000, -50], [2000, 50]] },
  ];
  const nearest = roadIndex(roads);
  const inRing = (x) => x < 1000;
  it('houdt volgorde en lengte (instance-indexen) en zet type + armrichting', () => {
    const lamps = [
      { kind: 'lamp', x: 0, z: 5, style: 'modern', rot: 1 },
      { kind: 'lamp', x: 2005, z: 0, style: 'modern', rot: 0 },
      { kind: 'lamp', x: 1500, z: 500, style: 'modern', rot: 0.5 },
    ];
    const out = retypeLamps(lamps, nearest, inRing);
    expect(out).toHaveLength(3);
    expect(out.map((l) => l.style)).toEqual(['classic', 'highway', 'modern']);
    expect(out[0].rot).toBe(0); // klassiek: geen arm
    expect(Math.cos(out[1].rot)).toBeLessThan(-0.99); // arm naar −x (de weg ligt west van de paal)
    expect(out[2]).toBe(lamps[2]); // ongewijzigd → zelfde object
    expect(lamps[0].style).toBe('modern'); // invoer niet gewijzigd
  });
  it('Diepenring-polygoon: Grote Markt binnen, Emmaplein buiten', () => {
    expect(inDiepenring(0, 0)).toBe(true);
    expect(inDiepenring(-320, 790)).toBe(false);
  });
  it('inRingArea: ook de overkant van de singels (marge), niet verder', () => {
    expect(inRingArea(0, 0)).toBe('in');
    expect(inDiepenring(410 + RING_MARGIN / 2, -40)).toBe(false);
    expect(inRingArea(410 + RING_MARGIN / 2, -40)).toBe('edge');
    expect(inRingArea(410 + RING_MARGIN * 2, -40)).toBe(false);
  });
});

describe('kleurtemperatuur', () => {
  it('rood = 1 (gloei-markering), warmer = minder blauw', () => {
    for (const k of Object.values(LAMP_KELVIN)) expect(kelvinRgb(k)[0]).toBe(1);
    expect(kelvinRgb(2500)[2]).toBeLessThan(kelvinRgb(3000)[2]);
    expect(kelvinRgb(3000)[2]).toBeLessThan(kelvinRgb(4000)[2]);
    expect(kelvinRgb(1500)[2]).toBe(0);
  });
  it('gloeikleur per type: r = 1, binnenstad warmer dan hoofdweg', () => {
    const c = lampGlowColour('classic'), h = lampGlowColour('highway');
    expect(c[0]).toBe(1); expect(h[0]).toBe(1);
    expect(c[2]).toBeLessThan(h[2]);
    expect(lampGlowColour('onbekend')).toEqual(lampGlowColour('modern'));
  });
});
