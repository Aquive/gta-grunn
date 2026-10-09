import { describe, it, expect } from 'vitest';
import { frontAt, createSegmentIndex, liftSign, wallSegments, bulgeSegments, MAX_FRONT } from '../src/lib/signFront.js';

// gevellijn op z=0, normaal +z, tangent +x
const base = { x: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0 };
const seg = (ax, az, bx, bz, y0 = 0, y1 = 9) => ({ ax, az, bx, bz, y0, y1 });
const box = { w: 3, y0: 3.5, y1: 4.5, edgeLen: 10 };

describe('frontAt', () => {
  it('eigen muur op de lijn telt niet', () => {
    expect(frontAt(createSegmentIndex([seg(-5, 0.02, 5, 0.02)]), { ...base, half: 1.5, y0: 3.5, y1: 4.5 })).toBe(0);
  });
  it('vooruitspringend muurstuk binnen het bord geeft het uitsteeksel', () => {
    expect(frontAt(createSegmentIndex([seg(0, 0.4, 5, 0.4)]), { ...base, half: 1.5, y0: 3.5, y1: 4.5 })).toBeCloseTo(0.4);
  });
  it('muur buiten het bord, onder het bord of aan de overkant telt niet', () => {
    const f = (s) => frontAt(createSegmentIndex([s]), { ...base, half: 1.5, y0: 3.5, y1: 4.5 });
    expect(f(seg(2, 0.4, 5, 0.4))).toBe(0);
    expect(f(seg(-5, 0.4, 5, 0.4, 0, 3))).toBe(0);
    expect(f(seg(-5, 9, 5, 9))).toBe(0);
  });
});

describe('liftSign', () => {
  it('niets ervoor: geen lift, geen verschuiving', () => {
    expect(liftSign(createSegmentIndex([]), base, box)).toEqual({ along: 0, lift: 0, front: 0, w: 3 });
  });
  it('klein uitsteeksel (<= 0,2 m): bord komt er SIGN_OFFSET voor, lift = uitsteeksel', () => {
    const r = liftSign(createSegmentIndex([seg(-5, 0.18, 5, 0.18)]), base, box);
    expect(r.along).toBe(0);
    expect(r.lift).toBeCloseTo(0.18);
    expect(0.15 + r.lift).toBeLessThanOrEqual(0.35 + 1e-9);
  });
  it('uitsteeksel > 0,2 m over de hele gevel: weglaten, niet laten zweven', () => {
    expect(liftSign(createSegmentIndex([seg(-9, 0.3, 9, 0.3)]), base, box)).toBeNull();
  });
  it('uitsteeksel over een deel van de breedte: smaller bord naast het uitsteeksel', () => {
    // gevel 4,4 m: stuk van x=0.4..2.2 steekt 0,5 m uit; bord 3 m past alleen smaller aan de linkerkant
    const idx = createSegmentIndex([seg(0.4, 0.5, 2.2, 0.5)]);
    const r = liftSign(idx, base, { w: 3, y0: 3.5, y1: 4.5, edgeLen: 4.4 });
    expect(r).not.toBeNull();
    expect(r.w).toBeLessThan(3);
    expect(r.front).toBeLessThanOrEqual(0.2);
  });
  it('erker in het midden: bord schuift opzij naar vrije gevel, binnen het segment', () => {
    const idx = createSegmentIndex(bulgeSegments(0, 0, 0, 1, 1.75, 0, 9));
    const r = liftSign(idx, base, { ...box, w: 2 });
    expect(r).not.toBeNull();
    expect(Math.abs(r.along)).toBeGreaterThan(1.7);
    expect(Math.abs(r.along) + 1).toBeLessThanOrEqual(5 - 0.2 + 1e-9);
    expect(r.front).toBeLessThanOrEqual(MAX_FRONT);
  });
  it('overal geblokkeerd: null; deterministisch', () => {
    const idx = createSegmentIndex([seg(-9, 1.2, 9, 1.2)]);
    expect(liftSign(idx, base, box)).toBeNull();
    const idx2 = createSegmentIndex(bulgeSegments(0, 0, 0, 1, 1.75, 0, 9));
    expect(liftSign(idx2, base, box)).toEqual(liftSign(idx2, base, box));
  });
});

describe('wallSegments', () => {
  it('verticale driehoek wordt een segment, dakdriehoek niet', () => {
    const s = 0.04, q = (v) => Math.round(v / s);
    const tri = (...p) => p.flat().map(q);
    const wall = tri([0, 0, 0], [5, 0, 0], [5, 6, 0]);
    const roof = tri([0, 6, 0], [5, 6, 0], [5, 6, 5]);
    const out = wallSegments(new Int16Array([...wall, ...roof]), [{ wallStart: 0, wallCount: 18 }], s);
    expect(out).toHaveLength(1);
    expect(out[0].y1).toBeCloseTo(6);
  });
});
