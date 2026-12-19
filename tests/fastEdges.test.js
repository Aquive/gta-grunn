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

describe('FastEdgesGeometry faceNormals (depth.js hideBackEdges)', () => {
  // zelfde regel als de shader: weg als beide vlakken van de camera af kijken
  const hidden = (e, i, cam) => {
    const P = e.attributes.position, A = e.attributes.edgeFaceA, B = e.attributes.edgeFaceB;
    const to = [cam[0] - P.getX(i), cam[1] - P.getY(i), cam[2] - P.getZ(i)];
    const d = (X) => X.getX(i) * to[0] + X.getY(i) * to[1] + X.getZ(i) * to[2];
    return d(A) < 0 && d(B) < 0;
  };
  const box = new THREE.BoxGeometry(4, 10, 6).translate(0, 5, 0);
  const e = new FastEdgesGeometry(box, 40, { faceNormals: true });
  it('posities blijven gelijk aan de gewone uitvoer', () => {
    expect(Array.from(e.attributes.position.array)).toEqual(Array.from(new FastEdgesGeometry(box, 40).attributes.position.array));
    expect(e.attributes.edgeFaceA.count).toBe(e.attributes.position.count);
    expect(new FastEdgesGeometry(box, 40).attributes.edgeFaceA).toBeUndefined();
  });
  it('van binnen in het pand: alle hoeklijnen weg', () => {
    for (let i = 0; i < e.attributes.position.count; i++) expect(hidden(e, i, [0.5, 2, -1])).toBe(true);
  });
  it('van buiten: de hoeklijnen van de zichtbare kant blijven, de achterste verticale hoek valt weg', () => {
    const cam = [20, 1.7, 15]; // schuin voor de hoek (+x, +z)
    const count = e.attributes.position.count;
    const shown = [];
    for (let i = 0; i < count; i += 2) if (!hidden(e, i, cam)) shown.push(i);
    const P = e.attributes.position;
    const vertical = (i) => P.getX(i) === P.getX(i + 1) && P.getZ(i) === P.getZ(i + 1);
    const at = (i) => [P.getX(i), P.getZ(i)];
    expect(shown.filter(vertical).map(at)).not.toContainEqual([-2, -3]); // hoek aan de verre kant
    expect(shown.filter(vertical).map(at)).toContainEqual([2, 3]); // hoek naar de camera
    expect(shown.length).toBeGreaterThan(4);
  });
});
