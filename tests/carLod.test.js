import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createCarMesh, PASSENGER_CAR_KINDS, carProfile } from '../src/car-mesh.js';
import { carGeometries, createCarBatches } from '../src/traffic.js';
import { lodCarGeometries } from '../src/lib/carLod.js';

const tris = (g) => g.attributes.position.count / 3;

describe('carLod', () => {
  for (const kind of PASSENGER_CAR_KINDS) {
    it(`${kind}: veel minder driehoeken, zelfde afmetingen`, () => {
      const full = carGeometries(createCarMesh, kind);
      const lod = lodCarGeometries(full, carProfile(kind));
      const sum = (g) => tris(g.body) + tris(g.detail) + tris(g.wheels);
      expect(sum(lod)).toBeLessThan(sum(full) / 6);
      expect(sum(lod)).toBeGreaterThan(40);
      const a = new THREE.Box3(), b = new THREE.Box3();
      for (const k of ['body', 'detail', 'wheels']) { a.union(new THREE.Box3().setFromBufferAttribute(full[k].attributes.position)); b.union(new THREE.Box3().setFromBufferAttribute(lod[k].attributes.position)); }
      for (const ax of ['x', 'y', 'z']) {
        expect(Math.abs(a.min[ax] - b.min[ax])).toBeLessThan(0.25);
        expect(Math.abs(a.max[ax] - b.max[ax])).toBeLessThan(0.35);
      }
      for (const g of Object.values(lod)) {
        expect(g.attributes.normal.count).toBe(g.attributes.position.count);
        expect(g.attributes.color.count).toBe(g.attributes.position.count);
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      }
    });
  }

  it('createCarBatches met LOD geeft lodIds en past in de batch', () => {
    const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true });
    const b = createCarBatches(createCarMesh, ['hatchback', 'bus'], 4, [mat(), mat(), mat()], null, true);
    for (const { mesh, ids, lodIds } of b) {
      expect(lodIds.hatchback).not.toBe(ids.hatchback);
      expect(lodIds.bus).toBe(ids.bus);
      const i = mesh.addInstance(ids.hatchback);
      mesh.setGeometryIdAt(i, lodIds.hatchback);
    }
    const none = createCarBatches(createCarMesh, ['hatchback'], 2, [mat(), mat(), mat()]);
    expect(none[0].lodIds).toBeNull();
  });
});
