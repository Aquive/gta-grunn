import { describe, it, expect } from 'vitest';
import { pickTarget, createMission, isArrived, scoreFor, distanceTo } from '../src/lib/missions.js';

const road = (name, pts, group = 'road') => ({ name, group, points: pts });
const roads = [
  road('Dichtbij', [[0, 0], [50, 0]]),
  road('Midden', [[300, 0], [320, 0], [400, 0]]),
  road('Midden', [[300, 10], [310, 10]]),
  road('Ver', [[2000, 0], [2100, 0]]),
  road(null, [[300, 300], [310, 300]]),
  road('Fietspad', [[400, 100], [420, 100]], 'path'),
  road('Noord', [[0, -500], [0, -600]]),
];

describe('pickTarget', () => {
  it('kiest alleen benoemde roads binnen min/max afstand', () => {
    for (const v of [0, 0.3, 0.6, 0.99]) {
      const t = pickTarget(roads, { x: 0, z: 0 }, () => v);
      expect(['Midden', 'Noord']).toContain(t.name);
    }
  });
  it('neemt het midden van het langste segment', () => {
    const t = pickTarget(roads, { x: 0, z: 0 }, () => 0); // Midden < Noord alfabetisch? 'Midden' eerst
    expect(t.name).toBe('Midden');
    expect(t.point).toEqual([360, 0]);
  });
  it('geeft null zonder kandidaten; maxDist is instelbaar', () => {
    expect(pickTarget(roads, { x: 0, z: 0 }, () => 0, { minDist: 5000 })).toBeNull();
    expect(pickTarget(roads, { x: 0, z: 0 }, () => 0, { minDist: 1000, maxDist: 3000 }).name).toBe('Ver');
  });
});

describe('isArrived', () => {
  it('vereist 1 s op de doelstraat', () => {
    const m = createMission({ name: 'X', point: [0, 0] }, 0);
    expect(isArrived(m, 'X', 1000)).toBe(false);
    expect(isArrived(m, 'X', 1900)).toBe(false);
    expect(isArrived(m, 'X', 2000)).toBe(true);
  });
  it('reset als de auto de straat verlaat', () => {
    const m = createMission({ name: 'X', point: [0, 0] }, 0);
    isArrived(m, 'X', 1000);
    isArrived(m, 'Y', 1500);
    expect(isArrived(m, 'X', 2100)).toBe(false);
    expect(isArrived(m, 'X', 3100)).toBe(true);
  });
});

describe('scoreFor', () => {
  const m = () => createMission({ name: 'X', point: [0, 0] }, 0);
  it('500 m in 47 s (~38 km/u) geeft ~400 punten', () => {
    expect(scoreFor(m(), 47000, 500).points).toBe(406);
    expect(scoreFor(m(), 47000, 500).avgKmh).toBe(38);
  });
  it('trekt 25 per botsing af, max 100', () => {
    const a = m(); a.collisions = 2;
    expect(scoreFor(a, 47000, 500).points).toBe(356);
    a.collisions = 10;
    expect(scoreFor(a, 47000, 500).points).toBe(306);
  });
  it('nooit onder 50', () => {
    const a = m(); a.collisions = 4;
    expect(scoreFor(a, 1e9, 1).points).toBe(50);
  });
});

describe('distanceTo', () => {
  it('afstand tot doelpunt', () => {
    expect(distanceTo(createMission({ name: 'X', point: [30, 40] }, 0), { x: 0, z: 0 })).toBe(50);
  });
});
