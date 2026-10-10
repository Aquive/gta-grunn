import { describe, it, expect } from 'vitest';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32, edgeCapacity, carBudget, MIN_BUDGET } from '../src/lib/traffic.js';

const ticks = Array.from({ length: 5 }, (_, i) => i * 200 - 400);
const road = (kind, points) => ({ id: 1, kind, group: 'road', width: 6, name: null, points });
/** Rooster van 5 x 5 wegen van één klasse. */
const grid = (kind) => ticks.flatMap((v) => [road(kind, ticks.map((u) => [u, v])), road(kind, ticks.map((u) => [v, u]))]);

describe('verkeersdichtheid per wegklasse', () => {
  it('rustige straten hebben minder capaciteit dan doorgaande wegen', () => {
    const e = (hw) => ({ hw, length: 400 });
    expect(edgeCapacity(e('residential'))).toBeLessThan(edgeCapacity(e('secondary')));
    expect(edgeCapacity(e('living_street'))).toBeLessThan(edgeCapacity(e('residential')));
    expect(edgeCapacity(e('primary'))).toBeGreaterThan(edgeCapacity(e('tertiary')));
    expect(edgeCapacity({ hw: 'residential', length: 5 })).toBe(1);
  });

  it('autobudget schaalt met de netlengte en heeft een ondergrens', () => {
    expect(carBudget(0)).toBe(MIN_BUDGET);
    expect(carBudget(1000)).toBeGreaterThan(carBudget(100));
    expect(carBudget(1000, 110)).toBe(110);
  });

  const activeCars = (kind) => {
    const g = buildRoadGraph(grid(kind));
    const tr = createTraffic(g, { cars: 110, bikes: 0, rng: mulberry32(3), center: null });
    for (let i = 0; i < 300; i++) tr.step(0.1, { x: 0, z: 0, heading: 0 });
    return tr.agents.filter((a) => a.kind === 'car' && !a.removed).length;
  };

  it('een woonstraat-net krijgt veel minder auto’s dan hetzelfde net als hoofdweg', () => {
    expect(activeCars('residential')).toBeLessThan(activeCars('secondary') * 0.7);
  });

  it('de bijgehouden telling per wegkant klopt met een hertelling (ook na slapen, wachten en verplaatsen)', () => {
    const g = buildRoadGraph(grid('residential'));
    const tr = createTraffic(g, { cars: 60, bikes: 10, rng: mulberry32(9), center: null });
    const recount = () => {
      const c = new Int32Array(tr.edgeCount.length);
      for (const a of tr.agents) if (a.kind === 'car' && !a.removed && a.edge >= 0) c[a.edge]++;
      return c;
    };
    const p = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 400; i++) {
      p.x = Math.sin(i / 20) * 300; p.z = Math.cos(i / 30) * 300;
      tr.step(0.1, p);
      if (i === 100) tr.setDensity(0.3);
      if (i === 200) tr.setDensity(1);
      if (i === 250) tr.removeAgent(tr.agents.find((a) => a.kind === 'car' && !a.removed));
      if (i % 25 === 0) expect(Array.from(tr.edgeCount)).toEqual(Array.from(recount()));
    }
    expect(Array.from(tr.edgeCount)).toEqual(Array.from(recount()));
  });
});
