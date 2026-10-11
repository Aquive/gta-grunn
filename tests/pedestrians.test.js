import { describe, it, expect } from 'vitest';
import { buildWalkAreas, createPedestrians, distToPlayer, dropBlockedPaths, PED } from '../src/lib/pedestrians.js';
import { mulberry32 } from '../src/lib/traffic.js';

const DT = 1 / 60;
const path = (points, extra = {}) => ({ id: 1, kind: 'pedestrian', group: 'pedestrian', width: 3, name: null, points, ...extra });

describe('pedestrians: loopgebieden', () => {
  it('alleen pedestrian/footway-wegen en pleinen; Herestraat en Grote Markt gewicht 3', () => {
    const roads = [
      path([[0, 0], [100, 0]]),
      path([[0, 10], [100, 10]], { name: 'Herestraat' }),
      path([[0, 20], [100, 20]], { kind: 'footway' }),
      { id: 2, kind: 'residential', group: 'road', width: 6, points: [[0, 30], [100, 30]] },
    ];
    const sq = (s) => [[0, 0], [s, 0], [s, s], [0, s]];
    const { areas } = buildWalkAreas(roads, [{ name: 'Grote Markt', polygon: sq(100) }, { name: 'Vismarkt', polygon: sq(100) }]);
    expect(areas).toHaveLength(5);
    expect(areas[1].weight).toBeCloseTo(3 * areas[0].weight);
    expect(areas[2].weight).toBeCloseTo(areas[0].weight);
    expect(areas[3].weight).toBeCloseTo(3 * areas[4].weight);
  });

  it('pleinvoetgangers blijven in de polygoon', () => {
    const poly = [[0, 0], [40, 0], [40, 40], [0, 40]];
    const sim = createPedestrians(buildWalkAreas([], [{ name: 'X', polygon: poly }]), { count: 20, rng: mulberry32(3), center: { x: 20, z: 20 } });
    for (let i = 0; i < 600; i++) sim.step(DT, null);
    for (const p of sim.peds) {
      expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(40);
      expect(p.z).toBeGreaterThanOrEqual(0); expect(p.z).toBeLessThanOrEqual(40);
    }
  });
});

describe('pedestrians: lopen en stoppen', () => {
  const walk = buildWalkAreas([path([[0, 0], [200, 0]])], []);
  const one = () => {
    const sim = createPedestrians(walk, { count: 1, rng: mulberry32(7), center: { x: 100, z: 0 } });
    const p = sim.peds[0];
    p.t = 100; p.tt = 190; p.lat = 0; p.ox = p.oz = 0;
    return { sim, p };
  };

  it('loopt 1,3 m/s', () => {
    const { sim, p } = one();
    for (let i = 0; i < 60; i++) sim.step(DT, null);
    expect(p.t - 100).toBeCloseTo(PED.speed, 3);
    expect(p.x).toBeCloseTo(100 + PED.speed, 3);
  });

  it('stopt als de speler binnen 3 m is, loopt verder als hij weg is', () => {
    const { sim, p } = one();
    sim.step(DT, null);
    const player = { x: p.x + 4.2, z: 0, heading: Math.PI / 2, speed: 0 }; // achterbumper 2,1 m voor de voetganger
    expect(distToPlayer(p.x, p.z, player)).toBeLessThan(3);
    const x0 = p.x;
    for (let i = 0; i < 60; i++) sim.step(DT, player);
    expect(p.x).toBeCloseTo(x0, 6);
    expect(p.stopped).toBe(true);
    const far = { ...player, x: p.x + 20 };
    for (let i = 0; i < 60; i++) sim.step(DT, far);
    expect(p.x).toBeGreaterThan(x0 + 1);
  });

  it('aanrijding telt één keer (cooldown) en duwt de voetganger opzij', () => {
    const { sim, p } = one();
    sim.step(DT, null);
    const player = { x: p.x, z: p.z, heading: Math.PI / 2, speed: 5 };
    let hits = sim.step(DT, player);
    expect(hits).toBe(1);
    expect(distToPlayer(p.x, p.z, player)).toBeGreaterThan(PED.radius);
    for (let i = 0; i < 30; i++) hits += sim.step(DT, player);
    expect(hits).toBe(1);
  });

  it('stilstaan of kruipen tegen een voetganger geeft geen hits (30 s)', () => {
    const { sim, p } = one();
    sim.step(DT, null);
    const still = { x: p.x, z: p.z, heading: Math.PI / 2, speed: 0 };
    let hits = 0;
    for (let i = 0; i < 60 * 30; i++) hits += sim.step(DT, still);
    expect(hits).toBe(0);
    expect(distToPlayer(p.x, p.z, still)).toBeGreaterThan(PED.radius); // opzij geduwd en blijft daar
    const crawl = { ...still, speed: 0.3 };
    for (let i = 0; i < 60 * 30; i++) { crawl.x += 0.3 * DT; hits += sim.step(DT, crawl); }
    expect(hits).toBe(0);
  });

  it('verplaatst zich naar de buurt van een ver weggereden speler', () => {
    const w = buildWalkAreas([path([[0, 0], [200, 0]]), path([[2000, 0], [2200, 0]])], []);
    const sim = createPedestrians(w, { count: 10, rng: mulberry32(9), center: { x: 100, z: 0 } });
    const player = { x: 2100, z: 0, heading: 0, speed: 0 };
    for (let i = 0; i < 5; i++) sim.step(DT, player);
    for (const p of sim.peds) expect(Math.abs(p.x - 2100)).toBeLessThan(300);
  });
});

describe('voetgangersdichtheid', () => {
  it('klontert niet: in een gebied met weinig looproute blijft het aantal actieve voetgangers beperkt', async () => {
    const { buildWalkAreas, createPedestrians, PED_PER_WEIGHT, PED_MIN_ACTIVE } = await import('../src/lib/pedestrians.js');
    // groot net in het oosten (meer dan de helft van de gebieden), één kort pad ver in het westen
    const roads = [];
    for (let i = 0; i < 40; i++) roads.push({ kind: 'footway', width: 2, points: [[i * 50, 0], [i * 50, 400]] });
    roads.push({ kind: 'footway', width: 2, points: [[-5000, 0], [-5000, 60]] });
    const sim = createPedestrians(buildWalkAreas(roads, []), { center: null });
    sim.step(0.016, { x: -5000, z: 30, heading: 0, speed: 0 });
    const active = sim.peds.filter((p) => !p.hidden).length;
    expect(active).toBe(Math.max(PED_MIN_ACTIVE, Math.round(60 / PED_PER_WEIGHT)));
    // terug in het drukke net: weer iedereen (herplaatsen gespreid over enkele stappen, PED_RELOCATE_PER_STEP)
    for (let i = 0; i < 180; i++) sim.step(1 / 60, { x: 1000, z: 200, heading: 0, speed: 0 });
    expect(sim.peds.filter((p) => !p.hidden).length).toBe(sim.peds.length);
  });

  it('crasht niet als een verborgen voetganger met lopende retry weer binnen het budget valt (Kerkstraat-vastloper)', async () => {
    const { buildWalkAreas, createPedestrians } = await import('../src/lib/pedestrians.js');
    const roads = [];
    for (let i = 0; i < 40; i++) roads.push({ kind: 'footway', width: 2, points: [[i * 50, 0], [i * 50, 400]] });
    roads.push({ kind: 'footway', width: 2, points: [[-5000, 0], [-5000, 60]] });
    const sim = createPedestrians(buildWalkAreas(roads, []), { center: null });
    sim.step(0.016, { x: -5000, z: 30, heading: 0, speed: 0 }); // klein net: de meesten verborgen, area -1
    const p = sim.peds[sim.peds.length - 1];
    expect(p.area).toBe(-1);
    p.retry = 0.5; // eerdere mislukte relocate
    expect(() => sim.step(0.016, { x: 1000, z: 200, heading: 0, speed: 0 })).not.toThrow();
    expect(p.hidden).toBe(true);
  });
});

describe('pedestrians: herplaatsen gespreid (geen periodieke hapering)', () => {
  it('hooguit PED_RELOCATE_PER_STEP herplaatspogingen per stap, ook als er rond de speler geen plek is', async () => {
    const { PED_RELOCATE_PER_STEP } = await import('../src/lib/pedestrians.js');
    // plein ver van de speler: elke relocate mislukt (geen plek op 40–150 m)
    const poly = [[0, 0], [40, 0], [40, 40], [0, 40]];
    let calls = 0;
    const base = mulberry32(5), rng = () => { calls++; return base(); };
    const sim = createPedestrians(buildWalkAreas([], [{ name: 'X', polygon: poly }]), { count: 40, rng, center: { x: 20, z: 20 } });
    const far = { x: 5000, z: 5000, heading: 0, speed: 0 };
    const perStep = [];
    for (let i = 0; i < 180; i++) { calls = 0; sim.step(DT, far); perStep.push(calls); }
    // vierkant plein: een mislukte relocate = 80 pogingen × 3 rng (pickArea + één punt); vóór de fix deden alle 10
    // actieve voetgangers dat in dezelfde stap (2400 aanroepen), elke seconde opnieuw
    const oneRelocate = 80 * 3 + 25;
    expect(Math.max(...perStep)).toBeLessThanOrEqual(PED_RELOCATE_PER_STEP * oneRelocate);
    expect(sim.peds.every((p) => p.hidden || p.area >= 0)).toBe(true);
  });
});

describe('dropBlockedPaths', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  const foot = (points) => ({ kind: 'footway', points, width: 2 });
  it('laat voetpaden door een blok weg, andere paden en wegen blijven', () => {
    const through = foot([[-5, 5], [15, 5]]), beside = foot([[-5, 20], [15, 20]]);
    const road = { kind: 'residential', points: [[-5, 5], [15, 5]] };
    expect(dropBlockedPaths([through, beside, road], [ring])).toEqual([beside, road]);
  });
  it('zonder blokken verandert er niets', () => {
    const r = [foot([[0, 0], [5, 5]])];
    expect(dropBlockedPaths(r, [])).toBe(r);
  });
});
