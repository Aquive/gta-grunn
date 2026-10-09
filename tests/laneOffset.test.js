import { describe, it, expect } from 'vitest';
import { laneOffset } from '../src/lib/laneOffset.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';

describe('laneOffset', () => {
  it('tweerichting: kwart van de breedte, begrensd op 1,4–3 m', () => {
    expect(laneOffset(6, false)).toBeCloseTo(1.5);
    expect(laneOffset(8, false)).toBeCloseTo(2);
    expect(laneOffset(10, false)).toBeCloseTo(2.5);
    expect(laneOffset(4, false)).toBeCloseTo(1.4); // smalle weg: minimum
    expect(laneOffset(30, false)).toBe(3);
  });
  it('eenrichting: rechts van het midden vanaf 5 m, smal = midden', () => {
    expect(laneOffset(6, true)).toBeCloseTo(1.5);
    expect(laneOffset(10, true)).toBeCloseTo(2.5);
    expect(laneOffset(4, true)).toBe(0);
  });
  it('fietspad: klein offset, eenrichting midden', () => {
    expect(laneOffset(3, false, 'cycleway')).toBeCloseTo(0.75);
    expect(laneOffset(3, true, 'cycleway')).toBe(0);
  });
  it('beide richtingen liggen tegenover elkaar, elk rechts van de as', () => {
    const g = buildRoadGraph([{ id: 1, kind: 'primary', group: 'road', width: 8, points: [[0, 0], [0, -100]] }]);
    const noord = g.edges.find((e) => e.points[1][1] < e.points[0][1]);
    const zuid = g.edges.find((e) => e.points[1][1] > e.points[0][1]);
    expect(noord.points[0][0]).toBeCloseTo(2);   // noordwaarts: rechts = oost
    expect(zuid.points[0][0]).toBeCloseTo(-2);   // zuidwaarts: rechts = west
    expect(noord.points[0][0] - zuid.points[0][0]).toBeCloseTo(4);
  });
  it('eenrichting-weg ligt rechts van de as, smalle eenrichting op het midden', () => {
    const mk = (w) => buildRoadGraph([{ id: 1, kind: 'residential', group: 'road', width: w, oneway: true, points: [[0, 0], [0, -100]] }]).edges[0].points[0][0];
    expect(mk(6)).toBeCloseTo(1.5);
    expect(mk(4)).toBeCloseTo(0);
  });
});
