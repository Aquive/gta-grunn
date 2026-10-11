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

describe('slapen en wakker worden van auto\'s en bussen', () => {
  const recount = (tr) => {
    const c = new Int32Array(tr.edgeCount.length);
    for (const a of tr.agents) if (a.kind === 'car' && !a.removed && a.edge >= 0) c[a.edge]++;
    return Array.from(c);
  };
  it('auto\'s: hooguit 2 wissels per stap, niet in beeld of dichtbij, edgeCount klopt', () => {
    const tr = createTraffic(buildRoadGraph(grid()), { cars: 60, bikes: 0, rng: mulberry32(11), center: null });
    const p = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 30; i++) tr.step(0.1, p);
    const cars = tr.agents.filter((a) => a.kind === 'car');
    const awakeSet = () => new Set(cars.filter((a) => !a.removed));
    const n0 = awakeSet().size;
    expect(n0).toBeGreaterThan(10);
    tr.setDensity(0.3);
    let slept = 0;
    for (let i = 0; i < 600; i++) {
      const before = awakeSet();
      tr.step(0.1, p);
      const now = awakeSet();
      const gone = [...before].filter((a) => !now.has(a));
      expect(gone.length).toBeLessThanOrEqual(2);
      for (const a of gone) if (a.dormant) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(45);
      slept += gone.length;
      if (i % 20 === 0) expect(Array.from(tr.edgeCount)).toEqual(recount(tr));
    }
    expect(slept).toBeGreaterThan(0);
    expect(awakeSet().size).toBeLessThan(n0);
    tr.setDensity(1);
    for (let i = 0; i < 600; i++) {
      const before = awakeSet();
      tr.step(0.1, p);
      const added = [...awakeSet()].filter((a) => !before.has(a));
      expect(added.length).toBeLessThanOrEqual(2);
      for (const a of added) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(150);
      if (i % 20 === 0) expect(Array.from(tr.edgeCount)).toEqual(recount(tr));
    }
    expect(Array.from(tr.edgeCount)).toEqual(recount(tr));
    expect(awakeSet().size).toBeGreaterThanOrEqual(n0 - 2);
  });
  it('bussen slapen alleen buiten beeld en komen terug', () => {
    const buses = [0, 1, 2, 3].map((i) => ({ points: [[-500, i * 70 + 160], [500, i * 70 + 160]] }));
    const tr = createTraffic(buildRoadGraph(grid()), { cars: 0, bikes: 0, buses, rng: mulberry32(8), center: null });
    const p = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 20; i++) tr.step(0.1, p);
    const bs = tr.agents.filter((a) => a.kind === 'bus');
    expect(bs.length).toBeGreaterThan(1);
    const awake = () => bs.filter((a) => !a.removed).length;
    tr.setLifeDensity({ bus: 0 });
    let prev = awake();
    for (let i = 0; i < 600; i++) {
      const before = bs.filter((a) => !a.removed);
      tr.step(0.1, p);
      for (const a of before.filter((b) => b.removed)) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(45);
      expect(prev - awake()).toBeLessThanOrEqual(2); prev = awake();
    }
    expect(awake()).toBeLessThan(bs.length);
    tr.setLifeDensity({ bus: 1 });
    for (let i = 0; i < 1500; i++) tr.step(0.1, p);
    expect(bs.filter((a) => a.dormant).length).toBe(0);
    expect(awake()).toBe(bs.length);
  });
  it('klasse-budget: geleidelijk (max 2 per stap), nooit in beeld, en geen filterwerk per stap bij blokkade', () => {
    // klein net: budget (MIN_BUDGET 8) ligt ver onder het aantal auto's
    const tk = [-100, 0, 100];
    const small = tk.flatMap((v) => [road(tk.map((u) => [u, v])), road(tk.map((u) => [v, u]))]);
    const tr = createTraffic(buildRoadGraph(small), { cars: 40, bikes: 0, rng: mulberry32(3), center: null });
    const p = { x: 0, z: 0, heading: 0 };
    const cars = tr.agents.filter((a) => a.kind === 'car');
    const awakeSet = () => new Set(cars.filter((a) => !a.removed));
    for (let i = 0; i < 5; i++) tr.step(0.1, p);
    const n0 = awakeSet().size;
    let maxGone = 0, slept = 0;
    for (let i = 0; i < 600; i++) {
      const before = awakeSet();
      tr.step(0.1, p);
      const now = awakeSet();
      const gone = [...before].filter((a) => !now.has(a));
      maxGone = Math.max(maxGone, gone.length); slept += gone.length;
      for (const a of gone) if (a.dormant) expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeGreaterThanOrEqual(45);
    }
    expect(maxGone).toBeLessThanOrEqual(2);
    expect(slept).toBeGreaterThan(0);
    expect(awakeSet().size).toBeLessThan(n0);
    // blokkade: gefilterde lijsten hooguit eens per 0,5 s (+ budgetcheck 1 s), niet elke stap
    let calls = 0;
    const orig = tr.agents.filter.bind(tr.agents);
    tr.agents.filter = (...args) => { calls++; return orig(...args); };
    for (let i = 0; i < 100; i++) tr.step(0.02, p); // 2 s
    expect(calls).toBeLessThanOrEqual(3 * 5 + 4);
  });
});

describe('slaapkeuze op afstand tot de speler', () => {
  it('de verste fietsers slapen eerst; nabije blijven (geblokkeerd pad: blijven staan boven de doelwaarde)', () => {
    const tr = createTraffic(buildRoadGraph(grid()), { cars: 0, bikes: 60, rng: mulberry32(9), center: null });
    const p = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 20; i++) tr.step(0.1, p);
    const bikes = tr.agents.filter((a) => a.kind === 'bike');
    const near = bikes.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 45);
    expect(near.length).toBeGreaterThan(0); // voorwaarde: er zijn nabije agents die het geblokkeerde pad raken
    const dist = (a) => Math.hypot(a.x - p.x, a.z - p.z);
    tr.setLifeDensity({ bike: 0.5 });
    let blocked = false;
    for (let i = 0; i < 300; i++) {
      tr.step(0.1, { ...p });
      // pin de speler: nabije agents die buiten keep vallen blijven wakker zolang ze < 45 m zijn
      for (const a of near) if (Math.hypot(a.x - p.x, a.z - p.z) < 45) expect(a.removed).toBe(false);
      if (bikes.filter((a) => !a.removed).length > 30) blocked = true;
    }
    expect(blocked).toBe(true);
    const asleep = bikes.filter((a) => a.removed), awake = bikes.filter((a) => !a.removed);
    expect(asleep.length).toBeGreaterThan(0);
    const mean = (l) => l.reduce((s, a) => s + dist(a), 0) / l.length;
    expect(mean(asleep)).toBeGreaterThan(mean(awake));
  });
});
