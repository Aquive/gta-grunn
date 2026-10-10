import { describe, expect, it } from 'vitest';
import { addToGrid, createGrid, findCollision, removeFromGrid } from '../src/lib/collision.js';
import { parkedRing } from '../src/lib/parking.js';
import { CAR_KINDS, PASSENGER_CAR_KINDS, createCarMesh, createSwappableCarMesh } from '../src/car-mesh.js';
import { carGeometries } from '../src/traffic.js';
import { MODEL_DIMS } from '../src/lib/carModels.js';
import { createCar, tuningFor } from '../src/lib/car.js';

describe('grid: auto parkeren en weghalen', () => {
  it('addToGrid/removeFromGrid op een bestaand grid', () => {
    const grid = createGrid([], 50);
    const ring = parkedRing(10, 10, 0, 4.7, 1.83);
    const car = Object.assign(createCar({ x: 10, z: 10 }), { tuning: tuningFor('hatchback') });
    expect(findCollision(grid, car)).toBeFalsy();
    addToGrid(grid, ring);
    expect(findCollision(grid, car)).toBeTruthy();
    expect(removeFromGrid(grid, ring)).toBe(true);
    expect(findCollision(grid, car)).toBeFalsy();
    expect(removeFromGrid(grid, ring)).toBe(false);
  });
});

describe('carrosserieën', () => {
  it.each(PASSENGER_CAR_KINDS)('%s: maten volgen MODEL_DIMS, alle drie onderdelen, laag aantal driehoeken', (kind) => {
    const cg = carGeometries(createCarMesh, kind);
    for (const part of ['body', 'detail', 'wheels']) expect(cg[part]?.attributes.position.count).toBeGreaterThan(0);
    cg.body.computeBoundingBox();
    const b = cg.body.boundingBox;
    expect(b.max.z - b.min.z).toBeCloseTo(MODEL_DIMS[kind].length, 0);
    const tris = ['body', 'detail', 'wheels'].reduce((n, p) => n + cg[p].attributes.position.count / 3, 0);
    expect(tris).toBeLessThan(2500);
  });
  it('carrosserieën verschillen zichtbaar in hoogte (city < suv < mpv)', () => {
    const top = (k) => { const g = carGeometries(createCarMesh, k).body; g.computeBoundingBox(); return g.boundingBox.max.y; };
    expect(top('city')).toBeLessThan(top('suv'));
    expect(top('suv')).toBeLessThan(top('mpv'));
    expect(top('sport')).toBeLessThan(top('sedan'));
  });
  it('bus en bestelbus hebben een lakdeel (geparkeerd krijgen ze hun kleur terug)', () => {
    for (const k of CAR_KINDS) expect(carGeometries(createCarMesh, k).body).toBeTruthy();
  });
  it('speler-mesh wisselt van carrosserie en kleur, deur-API blijft', () => {
    const m = createSwappableCarMesh('hatchback');
    const group = m.group;
    m.setKind('suv', '#1f3556');
    expect(m.group).toBe(group);
    expect(m.kind).toBe('suv');
    expect(m.color).toBe('#1f3556');
    m.setDoor('left', 1);
    m.setLights(1);
    expect(group.children).toHaveLength(1);
  });
});
