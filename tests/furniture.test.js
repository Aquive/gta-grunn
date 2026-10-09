import { describe, it, expect } from 'vitest';
import { buildFurniture } from '../src/furniture.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';

const city = {
  roads: [{ name: 'Teststraat', group: 'road', width: 6, points: [[-50, 0], [50, 0]] }],
  buildings: [{ footprint: [[40, -10], [60, -10], [60, -4], [40, -4], [40, -10]] }],
  props: [
    { kind: 'bench', x: 10, z: 5, rot: Math.PI / 2 },
    { kind: 'bin', x: 12, z: 5 },
    { kind: 'signal', x: 20, z: 5, rot: 0 },
    { kind: 'sign', x: 30, z: 5, rot: 0, code: 'NL:B6' },
    { kind: 'sign', x: 32, z: 5, rot: 0, code: 'NL:ONBEKEND' },
    { kind: 'flowerbed', x: 0, z: 20, polygon: [[-3, 18], [3, 18], [3, 22], [-3, 22], [-3, 18]] },
  ],
};

describe('buildFurniture', () => {
  const f = buildFurniture(city);
  it('telt per soort en maakt bordjes voor beide uiteinden', () => {
    expect(f.counts).toMatchObject({ bench: 1, bin: 1, signal: 1, sign: 2, flowerbed: 1, plates: 2, platePoles: 1 });
  });
  it('gebruikt hoogstens 10 meshes (draw calls)', () => {
    expect(f.group.children.length).toBeLessThanOrEqual(10);
  });
  it('bankje, verkeerslicht, bordpalen en paaltjes botsen; bak en perk niet', () => {
    expect(f.collisionPolygons).toHaveLength(1 + 1 + 2 + 1);
    const grid = createGrid(f.collisionPolygons, 50);
    const hit = (x, z) => findCollision(grid, createCar({ x, z, heading: 0 })) != null;
    expect(hit(10, 5)).toBe(true);
    expect(hit(20, 5)).toBe(true);
    expect(hit(12, 5)).toBe(false);
  });
  it('werkt zonder props en zonder DOM', () => {
    expect(buildFurniture({ roads: [], props: [] }).group.children).toHaveLength(0);
  });
});
