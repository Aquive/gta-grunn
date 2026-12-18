import { describe, it, expect } from 'vitest';
import { KNOCK, KNOCK_TIME, knockTip, startKnock, stepKnock, knockDirection, dodgeStep, takeKnocks } from '../src/lib/knockdown.js';
import { createPedestrians, buildWalkAreas } from '../src/lib/pedestrians.js';
import { mulberry32 } from '../src/lib/traffic.js';

describe('knockdown', () => {
  it('kantelt snel om, blijft liggen en staat weer op', () => {
    expect(knockTip(0)).toBe(0);
    expect(knockTip(KNOCK.fall)).toBeCloseTo(KNOCK.tipMax);
    expect(knockTip(KNOCK.fall + KNOCK.lie / 2)).toBe(KNOCK.tipMax);
    expect(knockTip(KNOCK_TIME)).toBe(0);
  });
  it('start één keer, glijdt weg van de auto en is na KNOCK_TIME klaar', () => {
    takeKnocks();
    const o = { x: 0, z: 0 };
    expect(startKnock(o, 0, -1, 10)).toBe(true);
    expect(startKnock(o, 1, 0, 10)).toBe(false); // al liggend
    expect(takeKnocks()).toBe(1);
    let z = 0, done = false;
    for (let t = 0; t < KNOCK_TIME + 0.1; t += 1 / 60) { const r = stepKnock(o, 1 / 60); z += r.mz; done ||= r.done; }
    expect(z).toBeLessThan(-0.5); // naar −z geschoven
    expect(z).toBeGreaterThan(-3);
    expect(done).toBe(true);
    expect(o.knock).toBeNull();
    expect(o.tip).toBe(0);
  });
  it('valrichting: van de auto af, met de rijrichting mee', () => {
    const d = knockDirection({ x: 0, z: 0, heading: 0, speed: 8 }, 0.5, -2);
    expect(d.z).toBeLessThan(-0.9);
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1);
  });
  it('springt opzij voor een snelle auto, niet voor een langzame of als hij er al naast staat', () => {
    const car = { x: 0, z: 0, heading: 0, speed: 10 };
    const s = dodgeStep(0.3, -6, car, 0.95, 0.1);
    expect(s).not.toBeNull();
    expect(s.x).toBeGreaterThan(0); // staat rechts van de as → naar rechts
    expect(dodgeStep(0.3, -6, { ...car, speed: 2 }, 0.95, 0.1)).toBeNull();
    expect(dodgeStep(4, -6, car, 0.95, 0.1)).toBeNull();
    expect(dodgeStep(0, 6, car, 0.95, 0.1)).toBeNull(); // achter de auto
  });
});

describe('voetganger aangereden (lib/pedestrians.js)', () => {
  it('valt om, ligt stil, staat weer op en loopt verder', () => {
    const walk = buildWalkAreas([{ id: 1, kind: 'pedestrian', group: 'pedestrian', width: 3, name: null, points: [[0, 0], [200, 0]] }], []);
    const sim = createPedestrians(walk, { count: 1, rng: mulberry32(7), center: { x: 100, z: 0 } });
    const p = sim.peds[0];
    p.t = 100; p.tt = 190; p.lat = 0; p.ox = p.oz = 0;
    sim.step(1 / 60, null);
    const car = { x: p.x, z: p.z, heading: Math.PI / 2, speed: 9 };
    expect(sim.step(1 / 60, car)).toBe(1);
    expect(p.knock).toBeTruthy();
    for (let i = 0; i < 30; i++) sim.step(1 / 60, null);
    expect(p.tip).toBeGreaterThan(1);
    expect(p.speed).toBe(0);
    for (let i = 0; i < 60 * KNOCK_TIME; i++) sim.step(1 / 60, null);
    expect(p.knock).toBeNull();
    expect(p.tip).toBe(0);
    expect(p.speed).toBeGreaterThan(0);
  });
});

import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic } from '../src/lib/traffic.js';

describe('fietser aangereden (lib/traffic.js)', () => {
  it('fietser zit niet in nearbyRects (blokkeert niet) en valt om als de auto hem raakt', () => {
    const graph = buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[0, -100], [0, 100]] }]);
    const tr = createTraffic(graph, { cars: 0, bikes: 1, rng: mulberry32(5), center: { x: 0, z: 0 } });
    tr.step(1 / 60, null);
    const [b] = tr.agents;
    const car = { x: b.x, z: b.z, heading: 0, speed: 8 };
    expect(tr.nearbyRects(car)).toHaveLength(0);
    tr.step(1 / 60, car);
    expect(b.knock).toBeTruthy();
    for (let i = 0; i < 30; i++) tr.step(1 / 60, null);
    expect(b.tip).toBeGreaterThan(1);
    expect(b.speed).toBe(0);
    for (let i = 0; i < 60 * KNOCK_TIME + 10; i++) tr.step(1 / 60, null);
    expect(b.knock).toBeNull();
    expect(b.tip).toBe(0);
  });
});
