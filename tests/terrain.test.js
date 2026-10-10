import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { initSurface, liftY, getLiftField } from '../src/lib/surface.js';
import { liftStatic, buildRampGround } from '../src/terrain.js';
import { ROAD } from '../src/layers.js';

const canal = { id: 1, line: [[-200, 0], [200, 0]], width: 10 };
const city = { roads: [{ group: 'road', width: 6, points: [[0, -80], [0, 80]] }], water: [canal], bridges: [{ x: 0, z: 0, rot: Math.PI / 2, length: 14, width: 6 }] };

describe('terrain: statische objecten op de oprit', () => {
  initSurface(city);
  const H = getLiftField().ramps[0].H;
  it('platte rijbaanmesh wordt verdeeld en opgetild; ver weg ongewijzigd', () => {
    const g = new THREE.PlaneGeometry(6, 160, 1, 1).rotateX(-Math.PI / 2).translate(0, ROAD, 0);
    const road = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    const far = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2).translate(900, ROAD, 900), new THREE.MeshBasicMaterial());
    const tall = new THREE.Mesh(new THREE.BoxGeometry(4, 10, 4).translate(10, 5, 10), new THREE.MeshBasicMaterial()); // "gebouw"
    const root = new THREE.Group(); root.add(road, far, tall);
    const farGeo = far.geometry, tallGeo = tall.geometry;
    const st = liftStatic(root, { maxHeight: 1.5 });
    expect(st.meshes).toBe(1);
    expect(far.geometry).toBe(farGeo);
    expect(tall.geometry).toBe(tallGeo);
    const p = road.geometry.attributes.position;
    let top = -Infinity;
    for (let i = 0; i < p.count; i++) { expect(p.getY(i)).toBeCloseTo(ROAD + liftY(p.getX(i), p.getZ(i)), 4); top = Math.max(top, p.getY(i)); }
    expect(top).toBeCloseTo(ROAD + H, 2);
    expect(liftStatic(root).meshes).toBe(0); // niet dubbel
  });
  it('liftStatic past geometrie in place aan: zelfde geometrie- en attribuutobjecten, correcte attributen', () => {
    const g = new THREE.PlaneGeometry(6, 160, 1, 1).rotateX(-Math.PI / 2).translate(0, ROAD, 0);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    const uvAttr = g.attributes.uv, posAttr = g.attributes.position, colAttr = g.attributes.color;
    expect(g.index).not.toBeNull();
    expect(liftStatic(mesh).meshes).toBe(1);
    expect(mesh.geometry).toBe(g);
    expect(g.attributes.uv).toBe(uvAttr);
    expect(g.attributes.position).toBe(posAttr);
    expect(g.attributes.color).toBe(colAttr);
    expect(g.index).toBeNull();
    expect(posAttr.count).toBeGreaterThan(n);
    expect(uvAttr.count).toBe(posAttr.count);
    expect(colAttr.count).toBe(posAttr.count);
    expect(uvAttr.array.length).toBe(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) expect(posAttr.getY(i)).toBeCloseTo(ROAD + liftY(posAttr.getX(i), posAttr.getZ(i)), 4);
    for (let i = 0; i < colAttr.count; i++) expect(colAttr.getX(i)).toBeCloseTo(0.5, 5);
    expect(g.boundingBox.max.y).toBeCloseTo(ROAD + H, 2);
    expect(g.userData.lifted).toBe(true);
  });
  it('geometry.userData.lifted blijft een opt-out (per-vertexoffsets)', () => {
    const g = new THREE.PlaneGeometry(6, 160, 1, 1).rotateX(-Math.PI / 2).translate(0, ROAD, 0);
    g.userData.lifted = true;
    const before = g.attributes.position.count;
    expect(liftStatic(new THREE.Mesh(g, new THREE.MeshBasicMaterial())).meshes).toBe(0);
    expect(g.attributes.position.count).toBe(before);
  });
  it('instanties schuiven mee, ook bij latere setMatrixAt (omgevallen lantaarn)', () => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 6, 0.2), new THREE.MeshBasicMaterial(), 2);
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8));
    m.setMatrixAt(1, new THREE.Matrix4().makeTranslation(500, 3, 500));
    liftStatic(m);
    const e = new THREE.Matrix4();
    m.getMatrixAt(0, e); expect(e.elements[13]).toBeCloseTo(3 + liftY(3, 8), 5);
    m.getMatrixAt(1, e); expect(e.elements[13]).toBe(3);
    m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(3, 3, 8));
    m.getMatrixAt(0, e); expect(e.elements[13]).toBeCloseTo(3 + liftY(3, 8), 5);
  });
  it('grondlap: alleen land, op de oprithoogte', () => {
    const m = buildRampGround(city, new THREE.MeshBasicMaterial());
    const p = m.geometry.attributes.position;
    expect(p.count).toBeGreaterThan(300);
    for (let i = 0; i < p.count; i += 7) { expect(Math.abs(p.getZ(i))).toBeGreaterThanOrEqual(5 - 1e-3); expect(p.getY(i)).toBeCloseTo(liftY(p.getX(i), p.getZ(i)), 4); }
  });
});
