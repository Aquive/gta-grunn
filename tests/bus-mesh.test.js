import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBusGeometries, BUS_MATERIAL_KEYS } from '../src/bus-mesh.js';

describe('bus-mesh', () => {
  const geos = createBusGeometries();
  it('heeft maximaal 5 materialen (draw calls)', () => {
    expect(Object.keys(geos)).toEqual(BUS_MATERIAL_KEYS);
    expect(Object.keys(geos).length).toBeLessThanOrEqual(5);
  });
  it('is ongeveer 12 x 2,6 x 3,1 m (voorkant -z)', () => {
    const box = new THREE.Box3();
    for (const g of Object.values(geos)) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const s = box.getSize(new THREE.Vector3());
    expect(s.z).toBeGreaterThan(11.95); expect(s.z).toBeLessThan(12.1);
    expect(s.x).toBeGreaterThan(2.5); expect(s.x).toBeLessThan(2.7);
    expect(s.y).toBeGreaterThan(3.0); expect(s.y).toBeLessThan(3.2);
    expect(box.min.y).toBeGreaterThan(-1e-6);
  });
  it('heeft uv voor display/livery en vertexkleur voor de rest', () => {
    for (const k of ['display', 'livery']) expect(geos[k].attributes.uv).toBeDefined();
    for (const k of ['body', 'glass', 'lights']) expect(geos[k].attributes.color).toBeDefined();
  });
});
