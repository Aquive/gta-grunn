import { describe, it, expect } from 'vitest';
import { PassingSteps, footingOf, strideCounter, FootstepBank } from '../src/lib/footsteps.js';
import { roadTone, cycleTone } from '../src/lib/roadSound.js';
import { waterLevel, nearestWater } from '../src/lib/waterSound.js';
import { levelOf, nextLevel, rainGain } from '../src/lib/geluidMix.js';
import { GROUND_CLASSES } from '../src/lib/bgt.js';

const fakeCtx = { createBuffer: (c, n, r) => ({ length: n, sampleRate: r, data: new Float32Array(n), getChannelData() { return this.data; } }) };

describe('footingOf', () => {
  it('kent elke BGT-grondklasse een ondergrond', () => {
    const ok = new Set(['tile', 'street', 'square', 'grass', 'path']);
    for (const c of GROUND_CLASSES) expect(ok.has(footingOf(c.id))).toBe(true);
    expect(footingOf('gras')).toBe('grass');
    expect(footingOf('asfalt')).toBe('street');
    expect(footingOf('rijklinker')).toBe('square');
    expect(footingOf(null)).toBe('tile');
  });
});
describe('strideCounter', () => {
  it('wisselt links en rechts per pasafstand', () => {
    const s = strideCounter(0.72, 1.05, 3), out = [];
    for (let i = 0; i < 40; i++) { const f = s.advance(0.1, 1.4); if (f) out.push(f); }
    expect(out.length).toBe(5);
    expect(out[0]).not.toBe(out[1]);
  });
  it('rennen = langere pas', () => {
    const a = strideCounter(), b = strideCounter();
    let w = 0, r = 0;
    for (let i = 0; i < 100; i++) { if (a.advance(0.1, 1.4)) w++; if (b.advance(0.1, 4)) r++; }
    expect(w).toBeGreaterThan(r);
  });
});
describe('PassingSteps', () => {
  it('geeft niets bij verre of stilstaande voetgangers', () => {
    const p = new PassingSteps(), pos = { x: 0, y: 0, z: 0 };
    p.consider(pos, 12, 1.4, 'left'); expect(p.take(1)).toBeUndefined();
    p.consider(pos, 3, 0.1, 'left'); expect(p.take(2)).toBeUndefined();
  });
  it('dichtbij = luider, en stappen worden gespreid', () => {
    const p = new PassingSteps(), pos = { x: 0, y: 0, z: 0 };
    p.consider(pos, 2, 1.4, 'left'); const near = p.take(10);
    p.consider(pos, 7, 1.4, 'right'); const far = p.take(11);
    expect(near.level).toBeGreaterThan(far.level);
    p.consider(pos, 2, 1.4, 'left'); expect(p.take(11.05)).toBeUndefined();
  });
});
describe('FootstepBank', () => {
  it('synthetiseert eindige buffers en hergebruikt ze', () => {
    const bank = new FootstepBank();
    const b = bank.contact(fakeCtx, 'walker', 'grass', 'left');
    expect(b.length).toBeGreaterThan(500);
    expect(Array.from(b.data).every(Number.isFinite)).toBe(true);
    expect(Math.max(...b.data.map(Math.abs))).toBeGreaterThan(0);
  });
});
describe('roadSound', () => {
  it('auto is stil als hij ver weg is of binnen staat', () => {
    expect(roadTone('car', 10, 50, false).tyre).toBe(0);
    expect(roadTone('car', 10, 8, true).tyre).toBeLessThan(roadTone('car', 10, 8, false).tyre);
    expect(roadTone('bus', 8, 10, false).motor).toBeGreaterThan(roadTone('car', 8, 10, false).motor);
  });
  it('fietstik alleen bij uitrollen', () => {
    expect(cycleTone(3, 5, false, false).tick).toBe(0);
    expect(cycleTone(3, 5, false, true).tick).toBeGreaterThan(0);
  });
});
describe('water', () => {
  it('niveau neemt af met afstand', () => {
    expect(waterLevel(0)).toBeGreaterThan(waterLevel(8));
    expect(waterLevel(30)).toBe(0);
  });
  it('vindt het dichtstbijzijnde water', () => {
    const wet = (x, z) => x > 9.5 && x < 11;
    const w = nearestWater(0, 0, wet);
    expect(w).not.toBeNull(); expect(w.d).toBeLessThanOrEqual(16);
    expect(nearestWater(100, 0, wet)).toBeNull();
    expect(nearestWater(10, 0, wet).d).toBe(0);
  });
});
describe('volumes', () => {
  it('stand-keuze', () => {
    expect(levelOf(0.6)).toBe(0.5); expect(levelOf('x')).toBe(1);
    expect(nextLevel(1)).toBe(0); expect(nextLevel(0)).toBe(0.25);
  });
  it('regenvolume', () => {
    expect(rainGain(0)).toBe(0); expect(rainGain(1)).toBeGreaterThan(rainGain(0.3));
  });
});
