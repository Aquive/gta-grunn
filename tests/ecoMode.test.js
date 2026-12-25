import { describe, it, expect } from 'vitest';
import { createEco, lowerQuality } from '../src/lib/ecoMode.js';

const run = (eco, from, to, ms, ctx) => { let r = null, t = from; for (; t < to; t += ms) { const x = eco.push(t, ms, ctx); if (x) { r = [t, x]; break; } } return r; };
const ctx = { quality: 'hoog', enabled: true, pixelFloor: true, busy: false };

describe('lowerQuality', () => {
  it('stapt omlaag tot laag', () => {
    expect(lowerQuality('hoog')).toBe('standaard');
    expect(lowerQuality('standaard')).toBe('laag');
    expect(lowerQuality('laag')).toBeNull();
    expect(lowerQuality('onzin')).toBeNull();
  });
});

describe('createEco', () => {
  it('grijpt in bij aanhoudend < 30 fps, na de opwarmtijd', () => {
    const r = run(createEco(), 0, 60000, 50, ctx);
    expect(r[1]).toBe('standaard');
    expect(r[0]).toBeGreaterThanOrEqual(15000 + 4500);
  });
  it('laat 60 fps met een enkele piek met rust', () => {
    const eco = createEco(); let hit = null;
    for (let t = 0, i = 0; t < 60000; i++) { const ms = i % 50 === 0 ? 90 : 16; t += ms; hit ||= eco.push(t, ms, ctx); }
    expect(hit).toBeNull();
  });
  it('wacht tot de pixelratio al op zijn minimum zit', () => {
    expect(run(createEco(), 0, 60000, 50, { ...ctx, pixelFloor: false })).toBeNull();
  });
  it('doet niets als uitgezet of tijdens laden/titelscherm', () => {
    expect(run(createEco(), 0, 60000, 50, { ...ctx, enabled: false })).toBeNull();
    expect(run(createEco(), 0, 60000, 50, { ...ctx, busy: true })).toBeNull();
  });
  it('geen stap onder laag en wacht na een stap een afkoelperiode af', () => {
    expect(run(createEco(), 0, 60000, 50, { ...ctx, quality: 'laag' })).toBeNull();
    const eco = createEco(); const first = run(eco, 0, 60000, 50, ctx);
    const second = run(eco, first[0] + 50, first[0] + 9000, 50, { ...ctx, quality: 'standaard' });
    expect(second).toBeNull();
  });
  it('lange hik (verborgen tab) breekt de meting af', () => {
    const eco = createEco(); let hit = null;
    for (let t = 0; t < 40000; t += 50) { hit ||= eco.push(t, t % 3000 < 50 ? 400 : 50, ctx); }
    expect(hit).toBeNull();
  });
});
