import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { initSurface, liftY } from '../src/lib/surface.js';
import { liftStatic } from '../src/terrain.js';
import { cullInstancesByCell } from '../src/cellCull.js';
import { buildProps } from '../src/props.js';

const canal = { id: 1, line: [[-200, 0], [200, 0]], width: 10 };
const city = { roads: [{ group: 'road', width: 6, points: [[0, -80], [0, 80]] }], water: [canal], bridges: [{ x: 0, z: 0, rot: Math.PI / 2, length: 14, width: 6 }] };

describe('liftStatic + cullInstancesByCell (H1)', () => {
  initSurface(city);
  const make = () => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 6, 0.2), new THREE.MeshBasicMaterial(), 3);
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8));
    m.setMatrixAt(1, new THREE.Matrix4().makeTranslation(500, 3, 500));
    m.setMatrixAt(2, new THREE.Matrix4().makeTranslation(900, 3, 900));
    return m;
  };
  it('de lift blijft bij setMatrixAt na liftStatic en cellCull', () => {
    const lift = liftY(3, 8);
    expect(lift).toBeGreaterThan(0.5);
    const m = make();
    liftStatic(m);
    cullInstancesByCell(m, { cell: 100 });
    const e = new THREE.Matrix4();
    m.getMatrixAt(0, e); expect(e.elements[13]).toBeCloseTo(3 + lift, 5);
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8)); // reset zoals lamps.reset()
    m.getMatrixAt(0, e); expect(e.elements[13]).toBeCloseTo(3 + lift, 5);
    m.getMatrixAt(1, e); expect(e.elements[13]).toBe(3);
  });
  it('de lift landt ook in de getekende instancematrix', () => {
    const m = make();
    liftStatic(m);
    const ctl = cullInstancesByCell(m, { cell: 100 });
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8));
    const cam = new THREE.OrthographicCamera(-50, 50, 50, -50, 0.1, 500);
    cam.position.set(0, 200, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    ctl.update([new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))]);
    expect(m.count).toBe(1);
    expect(m.instanceMatrix.array[13]).toBeCloseTo(3 + liftY(3, 8), 5);
  });
  it('omgekeerde volgorde (cellCull eerst) werkt ook', () => {
    const m = make();
    cullInstancesByCell(m, { cell: 100 });
    liftStatic(m);
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8));
    const e = new THREE.Matrix4();
    m.getMatrixAt(0, e); expect(e.elements[13]).toBeCloseTo(3 + liftY(3, 8), 5);
  });
});

describe('abri op een oprit wordt niet dubbel opgetild (M1)', () => {
  it('frame en glas zijn voor liftStatic gemarkeerd als al gelift', () => {
    const c = { ...city, props: [{ kind: 'busstop', x: 3, z: 8, rot: 0, name: 'Test' }], buildings: [] };
    const p = buildProps(c);
    const frame = p.group.getObjectByName('abri-frame'), glass = p.group.getObjectByName('abri-glas');
    expect(frame).toBeTruthy();
    const y0 = new THREE.Matrix4(); frame.getMatrixAt(0, y0);
    const before = y0.elements[13];
    liftStatic(p.group);
    const y1 = new THREE.Matrix4(); frame.getMatrixAt(0, y1);
    expect(y1.elements[13]).toBe(before);
    glass.getMatrixAt(0, y1); expect(y1.elements[13]).toBeCloseTo(before, 5);
  });
});
