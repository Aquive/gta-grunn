import { describe, it, expect } from 'vitest';
import { abriItems } from '../src/lib/interactSources.js';
import { hourlyFor } from '../src/lib/busFleet.js';
import { busLayover, createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { dayTypeOf } from '../src/lib/dayType.js';
import { addDays } from '../src/lib/sun.js';

const stop = { name: 'Halte', x: 0, z: 0, board: [{ ref: '5', dests: [{ dest: 'Station' }], perHour: 6, times: { wk: [600, 660, 720], sa: [700], su: [900] } }] };
const infoOf = (items) => items.find((i) => i.kind === 'dienstregeling').info();

describe('abri-dienstregeling volgt het dagtype', () => {
  const mk = (dt) => abriItems([stop], [{ ax: 0, az: 0, face: 0 }], () => 0, () => 10, dt);
  it('getter: tekst wisselt mee zonder de items opnieuw te maken', () => {
    let dt = 'wk';
    const items = mk(() => dt);
    expect(infoOf(items).omschrijving).toContain('doordeweeks');
    dt = 'su';
    expect(infoOf(items).omschrijving).toContain('zondag');
  });
  it('string blijft werken', () => {
    expect(infoOf(mk('sa')).omschrijving).toContain('zaterdag');
  });
});

describe('busvloot na middernacht', () => {
  it('hourlyFor kiest het dagtype en valt terug op perHour', () => {
    const labels = [{ perHour: 6, perHourByDay: { wk: 6, sa: 4, su: 2 } }, { perHour: 3 }];
    expect(hourlyFor(labels, 'su')).toEqual([2, 3]);
    expect(hourlyFor(labels, 'wk')).toEqual([6, 3]);
  });
  it('setBusFrequencies past de keertijd aan en houdt het aantal bussen', () => {
    const graph = buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points: [[-300, 0], [900, 0]] }]);
    const tr = createTraffic(graph, { cars: 0, bikes: 0, buses: [{ ref: '3', points: [[0, 0], [800, 0]], count: 2, perHour: 6 }], rng: mulberry32(3), center: { x: 400, z: 0, heading: 0 } });
    const r = tr.routes[0], n = tr.agents.length;
    expect(r.layover).toBe(busLayover(6, 2, r.length));
    tr.setBusFrequencies([2]);
    expect(r.perHour).toBe(2);
    expect(r.layover).toBe(busLayover(2, 2, r.length));
    expect(r.layover).toBeGreaterThan(busLayover(6, 2, r.length));
    expect(tr.agents).toHaveLength(n);
    tr.setBusFrequencies([]); // onbekende index: ongemoeid
    expect(r.perHour).toBe(2);
  });
  it('zaterdag 23:58 gaat naar zondag, 24 dec naar eerste kerstdag', () => {
    expect(dayTypeOf(addDays({ y: 2026, m: 10, d: 17 }, 1))).toBe('su');
    expect(dayTypeOf(addDays({ y: 2026, m: 12, d: 24 }, 1))).toBe('su');
  });
});
