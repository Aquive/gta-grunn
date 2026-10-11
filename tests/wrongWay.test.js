import { describe, it, expect } from 'vitest';
import { createWrongWayIndex, isWrongWay, createWrongWayWatch, WRONG_WAY } from '../src/lib/wrongWay.js';

// eenrichting van west naar oost (x oplopend) langs z = 0; tweerichtingsstraat langs x = 100
const roads = [
  { id: 1, group: 'road', kind: 'residential', width: 6, access: 'all', oneway: true, points: [[0, 0], [100, 0]] },
  { id: 2, group: 'road', kind: 'residential', width: 6, access: 'all', points: [[100, -50], [100, 50]] },
  { id: 3, group: 'road', kind: 'residential', width: 6, access: 'all', oneway: true, contra: 'psv', points: [[0, 30], [100, 30]] },
];
const cells = createWrongWayIndex(roads);
const EAST = Math.PI / 2, WEST = -Math.PI / 2; // vooruit = (sin h, -cos h)

describe('spookrijden', () => {
  it('met de richting mee is goed, ertegenin fout', () => {
    expect(isWrongWay(cells, 50, 0, EAST, 8)).toBe(false);
    expect(isWrongWay(cells, 50, 0, WEST, 8)).toBe(true);
  });
  it('achteruit rijden telt als de omgekeerde richting', () => {
    expect(isWrongWay(cells, 50, 0, WEST, -8)).toBe(false);
    expect(isWrongWay(cells, 50, 0, EAST, -8)).toBe(true);
  });
  it('stapvoets, dwars of op een tweerichtingsweg niet', () => {
    expect(isWrongWay(cells, 50, 0, WEST, 1)).toBe(false);
    expect(isWrongWay(cells, 50, 0, 0, 8)).toBe(false);
    expect(isWrongWay(cells, 100, 20, WEST, 8)).toBe(false);
    expect(isWrongWay(cells, 50, 20, WEST, 8)).toBe(false); // niet op een weg
  });
  it('een eenrichtingsweg met OV-tegenrichting telt niet (busbaan)', () => {
    expect(isWrongWay(cells, 50, 30, WEST, 8)).toBe(false);
  });
  it('op het kruispunt wint de dichtstbijzijnde tweerichtingsweg', () => {
    expect(isWrongWay(cells, 100, 1, WEST, 8)).toBe(false);
  });
  it('melding na aanhoudend spookrijden, daarna cooldown', () => {
    const w = createWrongWayWatch(roads);
    const car = { x: 50, z: 0, heading: WEST, speed: 8 };
    let fired = 0;
    for (let i = 0; i < (WRONG_WAY.sustain + 1) * 60; i++) if (w.step(1 / 60, car)) fired++;
    expect(fired).toBe(1);
    car.heading = EAST; w.step(1 / 60, car);
    expect(w.state.t).toBe(0);
  });
});
