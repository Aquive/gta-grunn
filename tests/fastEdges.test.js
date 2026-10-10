import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FastEdgesGeometry } from '../src/lib/fastEdges.js';

const same = (g, angle) => {
  const a = new THREE.EdgesGeometry(g, angle).attributes.position.array;
  const b = new FastEdgesGeometry(g, angle).attributes.position.array;
  expect(b.length).toBe(a.length);
  expect(Array.from(b)).toEqual(Array.from(a));
};

describe('FastEdgesGeometry', () => {
  it('geeft exact dezelfde randen als THREE.EdgesGeometry', () => {
    const geos = [
      new THREE.BoxGeometry(2, 3, 4, 2, 2, 2),
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.CylinderGeometry(1, 0.5, 2, 9),
      new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
      mergeGeometries([new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), new THREE.BoxGeometry(1, 2, 1).translate(1.5, 0, 0)].map((g) => g.toNonIndexed())),
    ];
    // willekeurige soep met gedeelde en ontaarde driehoeken
    let s = 5; const r = () => { s = (s * 16807) % 2147483647; return Math.round(((s - 1) / 2147483646) * 6) / 2; };
    const soup = []; for (let i = 0; i < 3000; i++) soup.push(r(), r(), r());
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(soup, 3)); geos.push(sg);
    // -0, NaN en grote coördinaten (afronding/hash-randgevallen)
    const odd = [-0.00001, 0, 0, 1, 0, 0, 0, 0, 1, NaN, 0, 0, 1, 0, 0, 0, 0, 1, NaN, 0, 0, NaN, 0, 0, 0, 0, 1,
      1e7, 0, 0, 1e7 + 1, 0, 0, 1e7, 0, 1, 1e7 + 1, 0, 0, 1e7 + 1, 0, 1, 1e7, 0, 1];
    const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.Float32BufferAttribute(odd, 3)); geos.push(og);
    for (const g of geos) for (const angle of [1, 40, 89]) same(g, angle);
  });
  it('blijft een EdgesGeometry (type/parameters)', () => {
    const g = new THREE.BoxGeometry();
    const e = new FastEdgesGeometry(g, 40);
    expect(e.type).toBe('EdgesGeometry');
    expect(e.parameters).toEqual({ geometry: g, thresholdAngle: 40 });
    expect(new FastEdgesGeometry().attributes.position).toBeUndefined();
  });
});
