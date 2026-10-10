import { describe, it, expect } from 'vitest';
import { createSurfaceIndex, footprintY } from '../src/lib/surface.js';
import { GROUND, GREEN, PLAZA, CYCLE, PED, ROAD, DECK } from '../src/layers.js';

const city = {
  roads: [
    { group: 'road', width: 6, points: [[0, 0], [100, 0]] },
    { group: 'pedestrian', width: 4, points: [[0, 5], [100, 5]] },
    { group: 'cycleway', width: 2, points: [[0, -5], [100, -5]] },
  ],
  plazas: [{ polygon: [[0, 20], [30, 20], [30, 40], [0, 40], [0, 20]] }],
  green: [{ polygon: [[50, 20], [80, 20], [80, 40], [50, 40]] }],
  bridges: [{ x: 200, z: 0, rot: 0, length: 10, width: 6 }],
};
const f = createSurfaceIndex(city, () => 0); // zonder oprit-veld: alleen de laagstapel (opritten: tests/ramps.test.js)

describe('surfaceY', () => {
  it('rijbaan, voetpad, fietspad, plein, groen', () => {
    expect(f(50, 0)).toBe(ROAD);
    expect(f(50, 5)).toBe(PED);
    expect(f(50, -5)).toBe(CYCLE);
    expect(f(10, 30)).toBe(PLAZA);
    expect(f(60, 30)).toBe(GREEN);
  });
  it('buiten alles is GROUND, ook ver weg', () => {
    expect(f(50, 60)).toBe(GROUND);
    expect(f(-5000, 9000)).toBe(GROUND);
  });
  it('ronde uiteinden en de hoogste laag wint bij overlap', () => {
    expect(f(-2, 0)).toBe(ROAD);
    expect(f(50, 2.9)).toBe(ROAD); // rand rijbaan/voetpad: rijbaan wint
  });
  it('brugdek', () => {
    expect(f(200, 1)).toBe(DECK);
    expect(f(200, 4)).toBe(GROUND);
    expect(f(206, 0)).toBe(GROUND);
  });
  it('footprintY neemt het maximum onder de wielen', () => {
    expect(footprintY(50, 0, 0, 2, 0.9, f)).toBe(ROAD);
    expect(footprintY(50, 6, 0, 1, 0.8, f)).toBe(PED);
    // halve auto op de rijbaan: banden nooit onder het oppervlak
    expect(footprintY(50, 3.4, Math.PI / 2, 2, 0.9, f)).toBe(ROAD);
  });
});
