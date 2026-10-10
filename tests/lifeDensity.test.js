import { describe, it, expect } from 'vitest';
import { bikeDensity, busDensity } from '../src/lib/dayclock.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';

describe('fiets- en busdichtheid per uur', () => {
  it('fietsers: druk in de spits, ~15-25 % \'s nachts, studenten na middernacht', () => {
    expect(bikeDensity(8)).toBeGreaterThan(0.9);
    expect(bikeDensity(17.5)).toBeGreaterThan(0.9);
    for (const h of [2, 3, 4, 5]) { expect(bikeDensity(h)).toBeGreaterThanOrEqual(0.12); expect(bikeDensity(h)).toBeLessThanOrEqual(0.25); }
    expect(bikeDensity(0.5)).toBeGreaterThan(bikeDensity(4));
    expect(bikeDensity(8)).toBeGreaterThan(bikeDensity(13) - 0.01);
  });
  it('bussen: vanaf 0:30 minder, niets 1:30-5:30, daarna opbouwen', () => {
    expect(busDensity(12)).toBe(1);
    expect(busDensity(0.5)).toBeLessThan(busDensity(23));
    for (const h of [1.5, 3, 5.5]) expect(busDensity(h)).toBe(0);
    expect(busDensity(6.5)).toBeGreaterThan(0);
    expect(busDensity(7.5)).toBe(1);
  });
  it('wrapt rond middernacht en blijft in 0..1', () => {
    expect(bikeDensity(24)).toBeCloseTo(bikeDensity(0));
    for (let h = -2; h < 30; h += 0.25) for (const f of [bikeDensity, busDensity]) { const v = f(h); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
});

const ticks = Array.from({ length: 7 }, (_, i) => i * 200 - 600);
const road = (points) => ({ id: 1, kind: 'road', group: 'road', width: 6, name: null, points });
const grid = () => ticks.flatMap((v) => [road(ticks.map((u) => [u, v])), road(ticks.map((u) => [v, u]))]);

describe('slapen en wakker worden van fietsers', () => {
  it('geleidelijk, nooit in beeld, en terug bij hogere dichtheid', () => {
    const tr = createTraffic(buildRoadGraph(grid()), { cars: 10, bikes: 40, rng: mulberry32(5), center: null });
    const p = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 20; i++) tr.step(0.1, p);
    const bikes = tr.agents.filter((a) => a.kind === 'bike');
    const awake = () => bikes.filter((a) => !a.removed).length;
    expect(awake()).toBe(40);
    tr.setLifeDensity({ bike: 0.2 });
    let prev = awake(), maxDrop = 0;
    for (let i = 0; i < 400; i++) {
      const before = bikes.filter((a) => !a.removed);
      tr.step(0.1, p);
      const slept = before.filter((a) => a.removed);
      for (const a of slept) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(45);
      maxDrop = Math.max(maxDrop, prev - awake()); prev = awake();
    }
    expect(maxDrop).toBeLessThanOrEqual(2);
    expect(awake()).toBeLessThanOrEqual(8 + 6); // doel 8; agents in beeld/dichtbij mogen blijven tot ze wegrijden
    tr.setLifeDensity({ bike: 1 });
    let maxUp = 0; prev = awake();
    for (let i = 0; i < 400; i++) {
      const before = new Set(bikes.filter((a) => !a.removed));
      tr.step(0.1, p);
      for (const a of bikes) if (!a.removed && !before.has(a)) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(150);
      maxUp = Math.max(maxUp, awake() - prev); prev = awake();
    }
    expect(maxUp).toBeLessThanOrEqual(2);
    expect(awake()).toBe(40);
  });
});
