import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildLantaarnposters, lanternPosterFrameGeometry } from '../src/lantaarnposter.js';
import { createAdAtlas } from '../src/adAtlas.js';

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
  it('posters op de gedeelde atlas: wegvalafstand 70 m per vlak, uit bij omrijden en weer aan na reset', () => {
    const ads = createAdAtlas({ dom: false });
    const scene = new THREE.Scene();
    const c = buildLantaarnposters(lamps, { groundAt: () => 1.5, skip: () => false, ads });
    scene.add(c.group);
    ads.build(scene);
    expect(c.group.getObjectByName('lantaarnposter-posters')).toBeUndefined(); // opgegaan in de gedeelde mesh
    const mesh = scene.getObjectByName('reclame-posters');
    const ctl = mesh.geometry.attributes.adCtl;
    expect(ctl.count).toBe(c.sites.length * 8);
    expect(ctl.getZ(0)).toBe(70); // fade
    expect(ctl.getX(0)).toBe(0); // niet verlicht
    const s = c.sites[0];
    c.breakLamp(s.lamp);
    const hidden = [];
    for (let v = 0; v < ctl.count; v++) if (ctl.getW(v) === 0) hidden.push(v);
    expect(hidden.length).toBe(8); // 2 zijden × 4 vertices
    c.reset();
    for (let v = 0; v < ctl.count; v++) expect(ctl.getW(v)).toBe(1);
  });
  it('geometrie ~0,7 × 1,0 m rond 2 m hoogte', () => {
    const g = lanternPosterFrameGeometry(); g.computeBoundingBox();
    expect(g.boundingBox.min.y).toBeGreaterThan(1.8);
    expect(g.boundingBox.max.y).toBeLessThan(3.2);
  });
});
