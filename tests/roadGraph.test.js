import { describe, it, expect } from 'vitest';
import { buildRoadGraph, offsetPolyline, pointAlong } from '../src/lib/roadGraph.js';

const road = (points, extra = {}) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points, ...extra });

describe('buildRoadGraph', () => {
  const cross = [road([[-50, 0], [0, 0], [50, 0]]), road([[0, -50], [0, 0.2], [0, 50]])];

  it('twee kruisende wegen → 5 knopen, 8 gerichte kanten', () => {
    const g = buildRoadGraph(cross);
    expect(g.nodes).toHaveLength(5);
    expect(g.edges).toHaveLength(8);
    expect(g.edges.every((e) => Math.abs(e.length - 50) < 0.5)).toBe(true);
  });

  it('oneway → 4 kanten minder', () => {
    const g = buildRoadGraph(cross.map((r) => ({ ...r, oneway: true })));
    expect(g.nodes).toHaveLength(5);
    expect(g.edges).toHaveLength(4);
  });

  it('negeert voetpaden; neemt fietspaden mee', () => {
    const g = buildRoadGraph([...cross, road([[100, 0], [150, 0]], { group: 'pedestrian' }), road([[200, 0], [250, 0]], { group: 'cycleway' })]);
    expect(g.edges).toHaveLength(10);
    expect(g.edges.filter((e) => e.kind === 'cycleway')).toHaveLength(2);
  });

  it('rijstrook ligt width/4 rechts (auto, 6,4 m breed → 1,6 m) en 0,8 m rechts (fiets)', () => {
    const g = buildRoadGraph([road([[0, 0], [0, -100]], { width: 6.4 }), road([[10, 0], [10, -100]], { group: 'cycleway', width: 3.2 })]);
    const north = g.edges.find((e) => e.kind === 'road' && e.points[1][1] < e.points[0][1]);
    expect(north.points[0][0]).toBeCloseTo(1.6); // noordwaarts → rechts is oost (+x)
    const bike = g.edges.find((e) => e.kind === 'cycleway' && e.points[1][1] < e.points[0][1]);
    expect(bike.points[0][0]).toBeCloseTo(10.8);
  });

  it('uitgaande kanten per knoop', () => {
    const g = buildRoadGraph(cross);
    const centre = g.nodes.findIndex((n) => n.x === 0 && n.z === 0);
    expect(g.out[centre]).toHaveLength(4);
  });
});

describe('offsetPolyline / pointAlong', () => {
  it('pointAlong interpoleert', () => {
    const pts = [[0, 0], [10, 0], [10, 10]];
    const p = pointAlong(pts, [0, 10, 20], 15);
    expect(p.x).toBeCloseTo(10);
    expect(p.z).toBeCloseTo(5);
    expect(p.dz).toBeCloseTo(1);
  });
  it('offset 0 kopieert', () => {
    expect(offsetPolyline([[1, 2], [3, 4]], 0)).toEqual([[1, 2], [3, 4]]);
  });
});

describe('fietsers tegen de eenrichting in', () => {
  it('bikeContra geeft een alleen-fietsenkant (access none, bikeContra); zonder niets extra', () => {
    const plain = buildRoadGraph([road([[0, 0], [50, 0]], { oneway: true })]);
    expect(plain.edges).toHaveLength(1);
    const g = buildRoadGraph([road([[0, 0], [50, 0]], { oneway: true, bikeContra: true })]);
    expect(g.edges).toHaveLength(2);
    const back = g.edges.find((e) => e.dir < 0);
    expect(back).toMatchObject({ access: 'none', bikeContra: true, contra: true });
    expect(g.edges.find((e) => e.dir > 0).bikeContra).toBeUndefined();
  });
});
