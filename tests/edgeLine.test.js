import { describe, it, expect } from 'vitest';
import { dashSegments, dashQuads, polylineLength, dropInsideFootprints, dropOverWater, edgeDistance, edgeBrake, edgeGlow, boundsCorners } from '../src/lib/edgeLine.js';

const B = { minX: 0, maxX: 30, minZ: 0, maxZ: 12 }; // omtrek 84 m

describe('dashSegments', () => {
  it('telt floor(omtrek / periode) streepjes van elk precies `dash` m', () => {
    const d = dashSegments(B, 3, 3);
    expect(d).toHaveLength(14);
    for (const s of d) expect(polylineLength(s)).toBeCloseTo(3, 6);
  });
  it('knikt om de hoek: een streep over een hoek heeft 3 punten met het hoekpunt in het midden', () => {
    const d = dashSegments({ minX: 0, maxX: 31, minZ: 0, maxZ: 10 }, 3, 3); // streep 5: 30..33 → over (31,0)
    const bent = d.filter((s) => s.length === 3);
    expect(bent.length).toBeGreaterThan(0);
    expect(bent[0][1]).toEqual([31, 0]);
    expect(polylineLength(bent[0])).toBeCloseTo(3, 6);
  });
  it('alle punten liggen op de rand', () => {
    for (const s of dashSegments(B)) for (const [x, z] of s) {
      expect(Math.min(Math.abs(x - B.minX), Math.abs(x - B.maxX), Math.abs(z - B.minZ), Math.abs(z - B.maxZ))).toBeLessThan(1e-9);
    }
  });
  it('begint in het noordwesten en loopt met de klok mee', () => {
    expect(boundsCorners(B)[0]).toEqual([0, 0]);
    const d = dashSegments(B);
    expect(d[0]).toEqual([[0, 0], [3, 0]]);
  });
});

describe('dashQuads', () => {
  it('6 vertices per segment, uv dwars 0..1 en langs 0..1', () => {
    const d = dashSegments(B);
    const segs = d.reduce((n, s) => n + s.length - 1, 0);
    const { positions, uvs } = dashQuads(d, 0.8, 0.2);
    expect(positions.length).toBe(segs * 18);
    expect(uvs.length).toBe(segs * 12);
    expect(Math.max(...uvs)).toBe(1); expect(Math.min(...uvs)).toBe(0);
    for (let i = 1; i < positions.length; i += 3) expect(positions[i]).toBeCloseTo(0.2);
  });
  it('quad is `width` breed', () => {
    const { positions } = dashQuads([[[0, 0], [3, 0]]], 0.8);
    const zs = [...positions].filter((_, i) => i % 3 === 2);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.8);
  });
});

it('dropInsideFootprints laat streepjes in een pand weg', () => {
  const d = dashSegments(B);
  const left = dropInsideFootprints(d, [[[2, -2], [8, -2], [8, 2], [2, 2], [2, -2]]]);
  expect(left.length).toBe(d.length - 1); // alleen de streep 0..3 (midden 1,5) ligt erbuiten; 6..9 midden 7,5 erin
});

describe('grens', () => {
  it('edgeDistance positief binnen, negatief buiten', () => {
    expect(edgeDistance(15, 6, B)).toBe(6);
    expect(edgeDistance(-1, 6, B)).toBe(-1);
  });
  it('edgeBrake remt alleen naar buiten en binnen de zone', () => {
    const Big = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
    const toward = { x: 95, z: 0, heading: Math.PI / 2, speed: 20, lateral: 0 }; // heading π/2 = oost
    expect(edgeBrake(toward, Big, 1 / 60)).toBeGreaterThan(0);
    expect(toward.speed).toBeLessThan(20);
    const away = { x: 95, z: 0, heading: -Math.PI / 2, speed: 20, lateral: 0 };
    expect(edgeBrake(away, Big, 1 / 60)).toBe(0);
    const far = { x: 0, z: 0, heading: Math.PI / 2, speed: 20, lateral: 0 };
    expect(edgeBrake(far, Big, 1 / 60)).toBe(0);
  });
  it('edgeBrake stopt de auto zacht vóór/op de rand (geen harde stop)', () => {
    const Big = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
    const car = { x: 80, z: 0, heading: Math.PI / 2, speed: 15, lateral: 0 };
    const speeds = [];
    for (let i = 0; i < 240; i++) {
      edgeBrake(car, Big, 1 / 60);
      car.x = Math.min(Big.maxX, car.x + car.speed / 60);
      speeds.push(car.speed);
    }
    for (let i = 1; i < speeds.length; i++) expect(speeds[i - 1] - speeds[i]).toBeLessThan(1); // < 60 m/s² per stap
    expect(car.speed).toBeLessThan(3);
  });
  it('edgeGlow 0 ver weg, 1 op de rand', () => {
    expect(edgeGlow(15, 6, { minX: -100, maxX: 100, minZ: -100, maxZ: 100 })).toBe(0);
    expect(edgeGlow(100, 0, { minX: -100, maxX: 100, minZ: -100, maxZ: 100 })).toBe(1);
    expect(edgeGlow(87.5, 0, { minX: -100, maxX: 100, minZ: -100, maxZ: 100 })).toBeCloseTo(0.5);
  });
});

describe('fixronde 1', () => {
  const Big = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
  it('edgeBrake: evenwijdig langs de rand met een kleine naar-buiten-component blijft vrijwel ongemoeid', () => {
    // 5 m van de oostrand, rijdend naar het noorden (heading 0) met 3° naar buiten
    const car = { x: 95, z: 0, heading: 3 * Math.PI / 180, speed: 20, lateral: 0 };
    for (let i = 0; i < 60; i++) edgeBrake(car, Big, 1 / 60);
    expect(car.speed).toBeGreaterThan(19.8);
    expect(Math.abs(car.lateral)).toBeLessThan(1.1); // alleen de uitwaartse ~1 m/s is weggenomen
  });
  it('edgeBrake: zijwaarts driften naar de rand dempt alleen de lateral naar buiten, niet de voorwaartse snelheid', () => {
    const car = { x: 95, z: 0, heading: 0, speed: 15, lateral: 4 }; // lateral + = naar rechts = oost = naar buiten
    edgeBrake(car, Big, 1 / 60);
    expect(car.speed).toBeCloseTo(15, 6);
    expect(car.lateral).toBeLessThan(4);
    const inward = { x: 95, z: 0, heading: 0, speed: 15, lateral: -4 };
    expect(edgeBrake(inward, Big, 1 / 60)).toBe(0);
  });
  it('edgeBrake: recht op de rand af neemt de demping toe met de nabijheid', () => {
    const far = { x: 90, z: 0, heading: Math.PI / 2, speed: 20, lateral: 0 };
    const near = { x: 99, z: 0, heading: Math.PI / 2, speed: 20, lateral: 0 };
    expect(edgeBrake(near, Big, 1 / 60)).toBeGreaterThan(edgeBrake(far, Big, 1 / 60));
  });
  it('dropOverWater: streepjes boven waterpolygonen en lijnwater vallen weg', () => {
    const d = dashSegments(B);
    const poly = [[10, -5], [20, -5], [20, 5], [10, 5]]; // dekt de noordrand tussen x 10 en 20
    const left = dropOverWater(d, [{ polygon: poly }]);
    expect(left.length).toBeLessThan(d.length);
    for (const s of left) for (const [x, z] of s) if (z === 0) expect(x < 10 || x > 20).toBe(true);
    const line = dropOverWater(d, [{ line: [[0, 6], [40, 6]], width: 4 }]); // langs z = 6 kruist de oost- en westrand
    expect(line.length).toBeLessThan(d.length);
  });
});
