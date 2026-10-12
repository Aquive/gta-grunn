import { describe, it, expect } from 'vitest';
import { pointInPolygon } from '../src/lib/polygon.js';
import { extractRailways, stationBikeRacks, facingEdges } from '../src/lib/rails.js';

const node = (x, z) => ({ x, z });
const toXZ = (n) => [n.x, n.z];
const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };

describe('extractRailways', () => {
  const nodes = new Map([
    ['a', node(-200, 0)], ['b', node(-50, 0)], ['c', node(50, 0)], ['d', node(300, 0)],
    ['p1', node(0, 10)], ['p2', node(40, 10)], ['p3', node(40, 14)], ['p4', node(0, 14)],
    ['t1', node(0, 50)], ['t2', node(10, 50)],
  ]);
  const ways = [
    { id: '1', nodeIds: ['a', 'b', 'c', 'd'], tags: { railway: 'rail', 'railway:track_ref': '3' } },
    { id: '2', nodeIds: ['p1', 'p2', 'p3', 'p4', 'p1'], tags: { railway: 'platform', ref: '2' } },
    { id: '3', nodeIds: ['t1', 't2'], tags: { railway: 'rail', tunnel: 'yes' } },
    { id: '4', nodeIds: ['t1', 't2'], tags: { railway: 'abandoned' } },
    { id: '5', nodeIds: ['p1', 'p2'], tags: { highway: 'platform' } },
  ];
  const r = extractRailways({ nodes, ways }, toXZ, bounds, 20);
  it('spoor: alleen railway=rail zonder tunnel, geknipt op bounds + marge', () => {
    const rails = r.filter((x) => x.kind === 'rail');
    expect(rails).toHaveLength(1);
    expect(rails[0].points).toEqual([[-50, 0], [50, 0]]);
  });
  it('perron: gesloten railway=platform wordt een polygoon', () => {
    const p = r.filter((x) => x.kind === 'platform');
    expect(p).toHaveLength(1);
    expect(p[0].polygon).toHaveLength(5);
  });
  it('spoornummer (railway:track_ref) en perronnummer (ref) blijven bewaard', () => {
    expect(r.find((x) => x.kind === 'rail').track).toBe('3');
    expect(r.find((x) => x.kind === 'platform').ref).toBe('2');
  });
});

describe('stationBikeRacks', () => {
  // station langs x, voorzijde (noord, -z) op z = -10
  const station = [[-50, -10], [50, -10], [50, 10], [-50, 10], [-50, -10]];
  const { racks, plaza } = stationBikeRacks(station);
  it('20 fietsenrekken vlak voor de noordgevel, deterministisch', () => {
    expect(racks).toHaveLength(20);
    for (const p of racks) {
      expect(p.kind).toBe('bikes');
      expect(p.z).toBeLessThan(-10);
      expect(p.z).toBeGreaterThan(-40);
    }
    expect(stationBikeRacks(station)).toEqual({ racks, plaza });
  });
  it('plein-polygoon (gesloten) omvat alle rekken', () => {
    expect(plaza).toHaveLength(5);
    expect(plaza[0]).toEqual(plaza[4]);
    for (const p of racks) expect(pointInPolygon([p.x, p.z], plaza)).toBe(true);
  });
  it('mijdt gebouwen, water en autowegen; fietspaden mogen', () => {
    const kiosk = [[-100, -40], [100, -40], [100, -12], [-100, -12], [-100, -40]];
    const road = { group: 'road', width: 6, points: [[-100, -45], [100, -45]] };
    const fiets = { group: 'cycleway', width: 3, points: [[-100, -60], [100, -60]] };
    const r2 = stationBikeRacks(station, { buildings: [kiosk], roads: [road, fiets] }).racks;
    expect(r2).toHaveLength(20);
    for (const p of r2) expect(p.z).toBeLessThan(-49);
  });
  it('noordkant vol: dan de zuidkant', () => {
    const wall = [[-200, -80], [200, -80], [200, -11], [-200, -11], [-200, -80]];
    const r2 = stationBikeRacks(station, { water: [wall] }).racks;
    expect(r2).toHaveLength(20);
    for (const p of r2) expect(p.z).toBeGreaterThan(10);
  });
  it('zonder station: leeg', () => {
    expect(stationBikeRacks(null)).toEqual({ racks: [], plaza: null });
  });
});

describe('facingEdges', () => {
  // vierkant 0..20; weg ten noorden op z = -10
  const ring = [[0, 0], [20, 0], [20, 20], [0, 20], [0, 0]];
  const road = [[[-50, -10], [70, -10]]];
  it('kiest de noordzijde (dichtst bij de weg, normaal naar de weg)', () => {
    const e = facingEdges(ring, road);
    expect(e).toHaveLength(1);
    const [[ax, az], [bx, bz]] = e[0];
    expect(az).toBe(0); expect(bz).toBe(0);
    expect(Math.abs(ax - bx)).toBe(20);
  });
  it('werkt ook met omgekeerde ringoriëntatie', () => {
    const e = facingEdges([...ring].reverse(), road);
    expect(e).toHaveLength(1);
    expect(e[0][0][1]).toBe(0);
  });
});
