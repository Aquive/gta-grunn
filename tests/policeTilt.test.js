import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { copMatrix } from '../src/police.js';

describe('politieauto kantelt mee', () => {
  const mat = new THREE.Matrix4(), tilt = new THREE.Matrix4();
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  it('vlakke straat: geen kanteling, y op de grond', () => {
    copMatrix(mat, tilt, 5, 7, 0.4, () => 0.02);
    mat.decompose(pos, q, sc);
    expect(pos.y).toBeCloseTo(0.02); expect(pos.x).toBeCloseTo(5);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    expect(up.y).toBeCloseTo(1, 5);
  });
  it('oprit: neus omhoog (heading 0 = -z) bij stijgend terrein richting -z', () => {
    copMatrix(mat, tilt, 0, 0, 0, (x, z) => -0.2 * z); // hoger bij kleinere z
    mat.decompose(pos, q, sc);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    expect(fwd.y).toBeGreaterThan(0.1);
  });
  it('half op de stoep: dwarse rolhoek', () => {
    copMatrix(mat, tilt, 0, 0, 0, (x) => (x > 0 ? 0.11 : 0));
    mat.decompose(pos, q, sc);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    expect(Math.abs(up.x)).toBeGreaterThan(0.01);
  });
});
