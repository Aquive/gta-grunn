// Geport uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), cities/leuven/tests/roof-normals.test.ts
// (eerste test; de andere twee gaan over isolatedEaves/correctSurveyedRoofs, die we niet overnemen).
import { expect, it } from 'vitest';
import { roofNormals } from '../src/lib/roofNormals.js';

it('averages adjoining surveyed roof faces by area while leaving wall and landmark normals empty', () => {
  const positions = new Int16Array([
    0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 2, -4, 0,
    0, 0, 0, 0, 4, 0, 0, 0, 0, -4, 0, 0,
    0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0,
  ]);
  const materials = new Uint8Array(positions.length);
  for (const i of [0, 1, 2, 3]) materials[i * 4 + 3] = 32;
  for (const i of [7, 8, 9]) materials[i * 4 + 3] = 43;
  const triangles = new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9]);
  const normals = roofNormals(positions, materials, triangles);
  expect(Array.from(normals.slice(0, 4))).toEqual([0, 123, 31, 0]);
  expect(Array.from(normals.slice(4, 8))).toEqual([0, 127, 0, 0]);
  expect(normals.slice(16).every((v) => v === 0)).toBe(true);
  expect(roofNormals(positions, materials, triangles.subarray(6))).toBeUndefined();
});

it('werkt ook met Float32-posities in meters (zoals bij ons)', () => {
  const positions = Float32Array.from([0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 2, -4, 0]);
  const materials = new Uint8Array(positions.length);
  for (const i of [0, 1, 2, 3]) materials[i * 4 + 3] = 32;
  const n = roofNormals(positions, materials, new Uint32Array([0, 1, 2, 0, 2, 3]));
  expect(Array.from(n.slice(0, 4))).toEqual([0, 123, 31, 0]);
});
