import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildLantaarnposters, lanternPosterFrameGeometry } from '../src/lantaarnposter.js';

const lamps = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) * 12 - 100, z: Math.floor(i / 20) * 12 - 100, style: 'classic', rot: 0 }));

describe('lantaarnposter bouw', () => {
  const b = buildLantaarnposters(lamps, { groundAt: () => 1.5, skip: () => false });
  const frame = b.group.getObjectByName('lantaarnposter-frame'), posters = b.group.getObjectByName('lantaarnposter-posters');
  it('frame instanced + posters samengevoegd, hoogte via groundAt, lodFar-paar onzichtbaar', () => {
    expect(b.sites.length).toBeGreaterThan(30);
    expect(frame.isInstancedMesh).toBe(true);
    expect(frame.count).toBe(b.sites.length);
    expect(frame.instanceMatrix.array[13]).toBeCloseTo(1.5);
    expect(frame.userData.lifted).toBe(true);
    expect(frame.userData.lodFar.dist).toBe(70);
    expect(frame.userData.lodFar.mesh.visible).toBe(false);
    expect(posters.geometry.attributes.position.count).toBe(b.sites.length * 8);
    expect(posters.geometry.userData.lifted).toBe(true);
  });
  it('twee surfaces per paneel op de juiste hoogte', () => {
    const list = b.surfaces.debugList();
    expect(list.length).toBe(b.sites.length * 2);
    expect(list[0].id).toMatch(/^lantaarn:\d+:front$/);
    expect(list[0].position[1]).toBeGreaterThan(3);
  });
  it('posters vallen voorbij 70 m weg en bij omrijden', () => {
    const s = b.sites[0];
    b.update(new THREE.Vector3(s.x, 0, s.z));
    const near = posters.geometry.drawRange.count;
    expect(near).toBeGreaterThanOrEqual(12);
    b.update(new THREE.Vector3(5000, 0, 5000));
    expect(posters.geometry.drawRange.count).toBe(0);
    b.update(new THREE.Vector3(s.x, 0, s.z));
    b.breakLamp(s.lamp);
    b.update(new THREE.Vector3(s.x + 0.1, 0, s.z));
    expect(posters.geometry.drawRange.count).toBe(near - 12);
    b.reset();
    b.update(new THREE.Vector3(s.x, 0, s.z + 0.2));
    expect(posters.geometry.drawRange.count).toBe(near);
  });
  it('geometrie ~0,7 × 1,0 m rond 2 m hoogte', () => {
    const g = lanternPosterFrameGeometry(); g.computeBoundingBox();
    expect(g.boundingBox.min.y).toBeGreaterThan(1.8);
    expect(g.boundingBox.max.y).toBeLessThan(3.2);
  });
});
