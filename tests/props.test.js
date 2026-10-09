import { describe, it, expect } from 'vitest';
import { buildProps } from '../src/props.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';

const city = {
  roads: [{ name: 'Teststraat', points: [[-50, 0], [50, 0]] }],
  props: [
    { kind: 'tree', x: 10, z: 10 },
    { kind: 'tree', x: 20, z: 10 },
    { kind: 'bikes', x: 0, z: 5, rot: 1.57, capacity: 20 },
    { kind: 'bikes', x: 0, z: 9, rot: 0, capacity: 400 },
    { kind: 'lamp', x: -5, z: 5 },
    { kind: 'busstop', x: 30, z: 4, rot: 1.57, name: 'Grote Markt' },
    { kind: 'busstop', x: 40, z: 4, rot: 1.57, name: 'Vismarkt' },
  ],
};

describe('buildProps', () => {
  const p = buildProps(city);
  it('telt per soort, fietsen = ceil(capacity/2) met max 30 per rek', () => {
    expect(p.counts).toMatchObject({ tree: 2, bikes: 2, bicycles: 10 + 30, lamp: 1, busstop: 2 });
  });
  it('gebruikt hoogstens 10 meshes (draw calls)', () => {
    expect(p.group.children.length).toBeLessThanOrEqual(10);
  });
  it('bomen en bushaltes botsen, fietsenrekken en lantaarns niet', () => {
    // 2 bomen + 2 abri's + 1 bus (alleen eerste halte, 1 op 3)
    expect(p.collisionPolygons).toHaveLength(2 + 2 + 1);
    const grid = createGrid(p.collisionPolygons, 50);
    const car = (x, z) => ({ ...createCar({ x, z, heading: 0 }), x, z });
    expect(findCollision(grid, car(10, 10))).not.toBeNull(); // boom
    expect(findCollision(grid, car(0, 5))).toBeNull(); // fietsenrek
    expect(findCollision(grid, car(-5, 5))).toBeNull(); // lantaarn
  });
  it('is deterministisch', () => {
    const a = buildProps(city).group.children[1].instanceColor.array;
    expect([...a]).toEqual([...p.group.children[1].instanceColor.array]);
  });
  it('werkt zonder props', () => {
    expect(buildProps({ roads: [], props: [] }).group.children).toHaveLength(0);
  });
  it('zet geen bus bij een halte binnen 4 m van de wegas', () => {
    const narrow = { roads: city.roads, props: [{ kind: 'busstop', x: 30, z: 2, rot: 1.57, name: 'Smal' }] };
    const r = buildProps(narrow);
    expect(r.collisionPolygons).toHaveLength(1); // alleen de abri
    expect(r.group.children.length).toBeLessThan(buildProps({ roads: city.roads, props: [{ ...narrow.props[0], z: 5 }] }).group.children.length);
  });
});
