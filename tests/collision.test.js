import { describe, it, expect } from 'vitest';
import { createGrid, queryGrid, findCollision, resolveCollision } from '../src/lib/collision.js';
import { createCar, stepCar, carCorners } from '../src/lib/car.js';

const block = (x0, z0, s) => [[x0, z0], [x0 + s, z0], [x0 + s, z0 + s], [x0, z0 + s], [x0, z0]];

describe('collision', () => {
  const polys = [block(100, 100, 20), block(-500, -500, 20), block(0, -40, 10)];
  const grid = createGrid(polys, 50);

  it('queryGrid geeft alleen polygonen in de buurt', () => {
    const near = queryGrid(grid, carCorners({ x: 105, z: 98, heading: 0 }));
    expect(near).toContain(polys[0]);
    expect(near).not.toContain(polys[1]);
  });
  it('findCollision null in de vrije ruimte', () => {
    expect(findCollision(grid, { x: 0, z: 0, heading: 0 })).toBeNull();
  });
  it('findCollision vindt polygon waar de auto in staat', () => {
    expect(findCollision(grid, { x: 110, z: 110, heading: 0.3 })).toBe(polys[0]);
  });
  it('auto die naar noorden rijdt botst op blok bij z=-40 en wordt teruggezet', () => {
    const car = createCar({ x: 5, z: 0, heading: 0 });
    let hit = null;
    for (let i = 0; i < 600 && !hit; i++) {
      stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60);
      hit = findCollision(grid, car);
      if (hit) resolveCollision(car, hit);
    }
    expect(hit).toBe(polys[2]);
    const minZ = Math.min(...carCorners(car).map((c) => c[1]));
    expect(minZ).toBeGreaterThanOrEqual(-30); // voorkant dringt de blokwand niet binnen
    expect(car.speed).toBeLessThan(0);
    expect(findCollision(grid, car)).toBeNull();
  });
  it('polygon op celgrens zit in beide cellen', () => {
    const g = createGrid([block(45, 45, 10)], 50);
    expect(queryGrid(g, [[40, 40], [42, 40], [42, 42], [40, 42]])).toHaveLength(1);
    expect(queryGrid(g, [[58, 58], [60, 58], [60, 60], [58, 60]])).toHaveLength(1);
  });
  it('hoek tussen twee blokken: één terugzetting, auto komt vrij', () => {
    const g = createGrid([block(0, -40, 10), block(10, -40, 10)], 50);
    const car = createCar({ x: 10, z: 0, heading: 0 });
    let resolves = 0;
    for (let i = 0; i < 600; i++) {
      stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60);
      const hit = findCollision(g, car);
      if (hit) { resolveCollision(car, hit); resolves++; break; }
    }
    expect(resolves).toBe(1);
    expect(findCollision(g, car)).toBeNull();
    expect(car.speed).toBeLessThan(0);
  });
  it('schuine botsing met sturen: heading wordt hersteld en auto blijft niet overlappen', () => {
    const g = createGrid([block(14, -14, 10)], 50);
    const car = createCar({ x: 5, z: 0, heading: 0 });
    let prevOverlap = false, resolves = 0;
    for (let i = 0; i < 600; i++) {
      stepCar(car, { throttle: 1, steer: 0.6, handbrake: false }, 1 / 60);
      const hit = findCollision(g, car);
      if (hit) {
        const h = car.prevHeading;
        resolveCollision(car, hit);
        resolves++;
        expect(car.heading).toBe(h);
      }
      const overlap = findCollision(g, car) !== null;
      expect(overlap && prevOverlap).toBe(false);
      prevOverlap = overlap;
    }
    expect(resolves).toBeGreaterThan(0);
  });
});
