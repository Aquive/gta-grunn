import { describe, it, expect } from 'vitest';
import { createDynRes, effectiveRatio } from '../src/lib/dynRes.js';

// Simuleert `sec` seconden; ms(scale) geeft de frametijd bij de huidige schaal.
function run(c, sec, ms, t0 = 0) {
  let t = t0, changes = 0;
  const end = t0 + sec * 1000;
  while (t < end) { const f = ms(c.scale); t += f; if (c.push(t, f) != null) changes++; }
  return { t, changes };
}

describe('dynRes', () => {
  it('blijft stabiel op 1,0 bij 60 fps', () => {
    const c = createDynRes({ warmupMs: 0 });
    const r = run(c, 30, () => 16.7);
    expect(c.scale).toBe(1); expect(r.changes).toBe(0);
  });
  it('blijft stabiel op een 120 Hz-scherm', () => {
    const c = createDynRes({ warmupMs: 0 });
    run(c, 20, () => 8.3);
    expect(c.scale).toBe(1);
  });
  it('zakt bij 40 fps tot de schaal genoeg is', () => {
    const c = createDynRes({ warmupMs: 0 });
    // frametijd evenredig met pixels: 25 ms bij 1,0 → 16,7 ms bij ~0,82 (schaal² ≈ pixels)
    run(c, 20, (s) => Math.max(16.7, 25 * s * s));
    expect(c.scale).toBeLessThan(1); expect(c.scale).toBeGreaterThanOrEqual(0.6);
    expect(c.scale).toBeLessThanOrEqual(0.8);
  });
  it('wijzigt niet vaker dan 1× per seconde', () => {
    const c = createDynRes({ warmupMs: 0 });
    const r = run(c, 5, () => 50);
    expect(r.changes).toBeLessThanOrEqual(5);
    expect(c.scale).toBeGreaterThanOrEqual(0.6);
  });
  it('klimt terug na een rustige periode', () => {
    const c = createDynRes({ warmupMs: 0 });
    let r = run(c, 6, () => 40);
    const low = c.scale; expect(low).toBeLessThan(1);
    run(c, 60, () => 16.7, r.t);
    expect(c.scale).toBe(1);
  });
  it('pendelt niet rond de grens: klimt hooguit enkele keren en vertraagt', () => {
    const c = createDynRes({ warmupMs: 0 });
    // capaciteit: tot schaal 0,8 haalbaar, daarboven te traag
    const ms = (s) => (s > 0.8 ? 25 : 16.7);
    const r = run(c, 120, ms);
    expect(c.scale).toBeLessThanOrEqual(0.8);
    expect(r.changes).toBeLessThanOrEqual(12);
    expect(c.calmNeeded).toBeGreaterThan(4000);
  });
  it('negeert extreem lange frames (verborgen tab)', () => {
    const c = createDynRes({ warmupMs: 0 });
    run(c, 3, () => 16.7);
    expect(c.push(10000, 3000)).toBeNull();
    expect(c.scale).toBe(1);
  });
  it('effectiveRatio begrenst', () => {
    expect(effectiveRatio(2, 0.6)).toBe(1.2);
    expect(effectiveRatio(1, 0.6)).toBe(0.6);
    expect(effectiveRatio(0.5, 0.6)).toBe(0.5);
  });
});

describe('dynRes opwarmen en snel herstel', () => {
  const feed = (c, secs, ms, t0 = 0) => { let t = t0; while (t < t0 + secs * 1000) { t += ms; c.push(t, ms); } return t; };
  it('zakt niet tijdens de eerste 10 s (laden is geen belasting)', () => {
    const c = createDynRes();
    feed(c, 9, 40);
    expect(c.scale).toBe(1);
  });
  it('klimt vanaf een lage schaal sneller terug dan 0,05 per 4 s', () => {
    const c = createDynRes({ warmupMs: 0, initial: 0.6 });
    feed(c, 12, 16.7);
    expect(c.scale).toBeGreaterThanOrEqual(0.8);
  });
});
