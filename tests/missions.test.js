import { describe, it, expect } from 'vitest';
import { pickTarget, createMission, isArrived, scoreFor, distanceTo, kindFor, pickLandmarkTarget, missionText, photoProgress, wallDistance } from '../src/lib/missions.js';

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
  it('kiest bij een lange corridorweg het punt binnen het afstandsvenster, niet het verre midden', () => {
    const corridor = [road('Hoendiep', [[0, 0], [4000, 0]]), road('Dichtbij', [[0, 0], [50, 0]])];
    const t = pickTarget(corridor, { x: 1000, z: 0 }, () => 0, { minDist: 150, maxDist: 700 });
    expect(t.name).toBe('Hoendiep');
    const d = Math.hypot(t.point[0] - 1000, t.point[1]);
    expect(d).toBeGreaterThanOrEqual(150);
    expect(d).toBeLessThanOrEqual(700);
    expect(pickTarget([road('Hoendiep', [[0, 0], [4000, 0]])], { x: 9000, z: 0 }, () => 0)).toBeNull();
  });
  it('geeft null zonder kandidaten; maxDist is instelbaar', () => {
    expect(pickTarget(roads, { x: 0, z: 0 }, () => 0, { minDist: 5000 })).toBeNull();
    expect(pickTarget(roads, { x: 0, z: 0 }, () => 0, { minDist: 1000, maxDist: 3000 }).name).toBe('Ver');
  });
});

const S = (street, o = {}) => ({ street, x: 0, z: 0, speed: 0, ...o });

describe('isArrived', () => {
  it('vereist 1 s op de doelstraat', () => {
    const m = createMission({ name: 'X', point: [0, 0] }, 0);
    expect(isArrived(m, S('X'), 1000)).toBe(false);
    expect(isArrived(m, S('X'), 1900)).toBe(false);
    expect(isArrived(m, S('X'), 2000)).toBe(true);
  });
  it('reset als de auto de straat verlaat', () => {
    const m = createMission({ name: 'X', point: [0, 0] }, 0);
    isArrived(m, S('X'), 1000);
    isArrived(m, S('Y'), 1500);
    expect(isArrived(m, S('X'), 2100)).toBe(false);
    expect(isArrived(m, S('X'), 3100)).toBe(true);
  });
});

describe('missietypen', () => {
  it('wisselt deterministisch af', () => {
    expect([0, 1, 2, 3].map(kindFor)).toEqual(['street', 'deliver', 'photo', 'street']);
  });
  it('teksten', () => {
    expect(missionText('deliver', 'het Academiegebouw')).toBe('Bezorg bij het Academiegebouw');
    expect(missionText('photo', 'de Martinitoren')).toBe('Fotografeer de Martinitoren');
    expect(missionText('street', 'Ver')).toBe('Rij naar Ver');
  });
  it('bezorg: binnen 15 m', () => {
    const m = createMission({ name: 'A', point: [100, 0] }, 0, null, 'deliver');
    expect(isArrived(m, S(null, { x: 80, speed: 10 }), 0)).toBe(false);
    expect(isArrived(m, S(null, { x: 90, speed: 10 }), 0)).toBe(true);
  });
  it('foto: stilstaan binnen 10 m, 2 s', () => {
    const m = createMission({ name: 'A', point: [100, 0] }, 0, null, 'photo');
    expect(isArrived(m, S(null, { x: 95, speed: 3 }), 0)).toBe(false);
    expect(isArrived(m, S(null, { x: 95 }), 1000)).toBe(false);
    expect(photoProgress(m, 2000)).toBe(0.5);
    expect(isArrived(m, S(null, { x: 95 }), 2900)).toBe(false);
    expect(isArrived(m, S(null, { x: 95 }), 3000)).toBe(true);
  });
  it('radius houdt rekening met de gevel (30x30 m footprint)', () => {
    const ring = [[-15, -15], [15, -15], [15, 15], [-15, 15], [-15, -15]];
    const wd = wallDistance(ring, [0, 0]);
    expect(wd).toBe(15);
    const t = pickLandmarkTarget([{ id: 'a', name: 'A', x: 100, z: 0, wallDist: wd }], { x: 0, z: 0 }, 'photo', () => 0);
    expect(t.radius).toBeGreaterThanOrEqual(19);
    const m = createMission(t, 0, null, 'photo');
    expect(isArrived(m, S(null, { x: 118 }), 0)).toBe(false);
    expect(isArrived(m, S(null, { x: 118 }), 2000)).toBe(true);
  });
  it('pickLandmarkTarget kiest binnen bereik', () => {
    const ls = [{ id: 'a', name: 'A', x: 10, z: 0 }, { id: 'b', name: 'B', x: 300, z: 0 }];
    const t = pickLandmarkTarget(ls, { x: 0, z: 0 }, 'photo', () => 0);
    expect(t).toMatchObject({ name: 'B', point: [300, 0], kind: 'photo' });
    expect(pickLandmarkTarget([], { x: 0, z: 0 }, 'photo')).toBeNull();
  });
});

describe('scoreFor', () => {
  const m = () => createMission({ name: 'X', point: [0, 0] }, 0);
  it('500 m in 47 s (~38 km/u) geeft missionPoints', () => {
    expect(scoreFor(m(), 47000, 500).points).toBe(638);
    expect(scoreFor(m(), 47000, 500).avgKmh).toBe(38);
  });
  it('trekt 25 per botsing af, max 100', () => {
    const a = m(); a.collisions = 2;
    expect(scoreFor(a, 47000, 500).points).toBe(588);
    a.collisions = 10;
    expect(scoreFor(a, 47000, 500).points).toBe(538);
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
