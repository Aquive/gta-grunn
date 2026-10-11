import { describe, it, expect } from 'vitest';
import { parseTurnLanes, turnLaneField, turnLaneArrows, turnArrowTris } from '../src/lib/turnLaneArrows.js';
import { laneRoadFields } from '../src/lib/laneMarkings.js';

describe('turn:lanes', () => {
  it('parseert tags', () => {
    expect(parseTurnLanes('left|through;right|right')).toEqual(['l', 'sr', 'r']);
    expect(parseTurnLanes('slight_left|none|')).toEqual(['l', '', '']);
    expect(parseTurnLanes('none|none')).toBeNull();
    expect(parseTurnLanes(undefined)).toBeNull();
  });
  it('wegveld voor eenrichting en tweerichting', () => {
    expect(turnLaneField({ 'turn:lanes': 'left|through' }, true)).toEqual([['l', 's'], null]);
    expect(turnLaneField({ 'turn:lanes': 'left|through' }, false)).toBeNull();
    expect(turnLaneField({ 'turn:lanes:forward': 'through|right', 'turn:lanes:backward': 'left' }, false)).toEqual([['s', 'r'], ['l']]);
    expect(laneRoadFields({ lanes: '3', 'turn:lanes:forward': 'left|through' }).tl).toEqual([['l', 's'], null]);
  });
  const roads = [
    { group: 'road', kind: 'secondary', width: 9, lanes: 3, points: [[0, 0], [100, 0]], tl: [['l', 'sr'], null] },
    { group: 'road', kind: 'secondary', width: 7, points: [[100, -50], [100, 0], [100, 50]] },
  ];
  it('plaatst pijlen per rijstrook vóór het kruispunt', () => {
    const a = turnLaneArrows(roads);
    expect(a).toHaveLength(2);
    expect(a[0].x).toBeCloseTo(76); expect(a[0].dx).toBeCloseTo(1);
    // rechts van rijrichting +x is +z; strook 0 ligt dichter bij de middenlijn
    expect(a[0].z).toBeLessThan(a[1].z);
    expect(a.every((p) => p.z > 0)).toBe(true);
  });
  it('geen pijlen bij einde zonder kruispunt of zonder ruimte', () => {
    expect(turnLaneArrows([roads[0]])).toHaveLength(0);
    expect(turnLaneArrows([{ ...roads[0], width: 4 }, roads[1]])).toHaveLength(0);
  });
  it('tekent driehoeken', () => {
    expect(turnArrowTris({ x: 0, z: 0, dx: 1, dz: 0, code: 's' }).length).toBe(3);
    expect(turnArrowTris({ x: 0, z: 0, dx: 1, dz: 0, code: 'sr' }).length).toBeGreaterThan(3);
    expect(turnArrowTris({ x: 0, z: 0, dx: 1, dz: 0, code: 'l' }).every((t) => t.every((p) => p.every(Number.isFinite)))).toBe(true);
  });
});
