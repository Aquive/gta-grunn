import { describe, it, expect } from 'vitest';
import { buildFurniture } from '../src/furniture.js';
import { createGrid, findCollision } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';
import { unpackCity } from '../src/lib/cityPack.js';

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
  it('gebruikt hoogstens 12 meshes, inclusief drie dynamische lichtfasen', () => {
    expect(f.group.children.length).toBeLessThanOrEqual(12);
  });
  it('bankje, bak, verkeerslicht, bordpalen en paaltjes botsen; perk niet', () => {
    expect(f.collisionPolygons).toHaveLength(1 + 1 + 1 + 2 + 1);
    const grid = createGrid(f.collisionPolygons, 50);
    const hit = (x, z) => findCollision(grid, createCar({ x, z, heading: 0 })) != null;
    expect(hit(10, 5)).toBe(true);
    expect(hit(20, 5)).toBe(true);
    expect(hit(12, 5)).toBe(true); // bak
    expect(hit(15, 5)).toBe(false);
  });
  it('bakken en bordpalen zijn omrijdbaar: onBreak laat ze omvallen, reset zet ze terug', () => {
    const b = f.collisionPolygons.filter((p) => p.breakable);
    expect(b.length).toBe(f.collisionPolygons.length); // omrijden (lib/softHit.js): alles omrijdbaar, ook bank en verkeerslicht
    expect(b.length).toBe(1 + 2 + 1 + 2); // bak, twee bordpalen, straatnaampaal + bank en verkeerslicht
    expect(b.every((p) => p.mass > 0)).toBe(true);
    for (const p of b) { expect(typeof p.onBreak).toBe('function'); p.onBreak(1, 0); p.broken = true; }
    f.step(1);
    f.reset();
    expect(b.every((p) => !p.broken)).toBe(true);
  });
  it('werkt zonder props en zonder DOM', () => {
    expect(buildFurniture({ roads: [], props: [] }).group.children).toHaveLength(0);
  });
});

describe('plaatsing (fixronde 1)', () => {
  const road = { id: 1, name: 'Teststraat', group: 'road', width: 6, points: [[-50, 0], [50, 0]] };
  const c = {
    roads: [road],
    buildings: [],
    props: [
      { kind: 'sign', x: 0, z: 0, rot: Math.PI / 2, code: 'NL:B6' },
      { kind: 'signal', x: 10, z: 0.5, rot: Math.PI / 2 },
      { kind: 'bench', x: 20, z: 0, rot: Math.PI / 2 },
    ],
  };
  const f = buildFurniture(c);
  it('geen botsingspaal binnen width/2 van de wegas (palen op de rand)', () => {
    const polePolys = f.collisionPolygons.filter((p) => Math.max(...p.map((q) => Math.abs(q[0]))) < 25);
    expect(polePolys.length).toBeGreaterThanOrEqual(3);
    for (const poly of polePolys) for (const [, z] of poly.slice(0, 4)) expect(Math.abs(z)).toBeGreaterThanOrEqual(3);
  });
  it('alle straatnamen van de echte stad krijgen een bordje', async () => {
    const { readFileSync } = await import('node:fs');
    const real = unpackCity(JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8')));
    const { plateNames } = buildFurniture(real);
    for (const n of ['Waagplein', 'Langestraat', 'Winkelstraat', 'Herestraat']) expect(plateNames).toContain(n);
  });
  it('300 namen passen in de atlas', () => {
    const roads = Array.from({ length: 300 }, (_, i) => ({ id: i, name: `Straat ${i}`, group: 'road', width: 4, points: [[i * 20, 500], [i * 20 + 10, 500]] }));
    expect(buildFurniture({ roads, buildings: [], props: [] }).plateNames).toHaveLength(300);
  });
});
