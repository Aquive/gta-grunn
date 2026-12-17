import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  waterMode, reflectionSize, obliqueReversed, obliqueStandard, planeToView, mirrorPose, waterCells, pickWaterPlane,
  reflectionDue, lightThreshold, daylight, shoreBox, matchesSkip,
} from '../src/lib/waterReflection.js';

// camera boven het water die schuin omlaag kijkt; gespiegeld onder het water kijkt hij schuin omhoog
function mirrorCam(reversed, h = -2) {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 1, 1500);
  cam._reversedDepth = reversed;
  const p = mirrorPose([0, 3, 10], [0, -1, -20], [0, 1, 0], h);
  cam.position.set(...p.pos); cam.up.set(...p.up); cam.lookAt(...p.target);
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam;
}
const clip = (cam, x, y, z) => new THREE.Vector4(x, y, z, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);

describe('waterReflection (puur)', () => {
  it('waterMode leest ?water=', () => {
    expect(waterMode('')).toBe('mirror');
    expect(waterMode('?water=0')).toBe('off');
    expect(waterMode('?water=sky')).toBe('sky');
    expect(waterMode('?x=1&water=1')).toBe('mirror');
  });

  it('reflectionSize: helft, minimum 64', () => {
    expect(reflectionSize(1920, 1080)).toEqual([960, 540]);
    expect(reflectionSize(100, 80, 0.25)).toEqual([64, 64]);
    expect(reflectionSize(1000, 500, NaN)).toEqual([500, 250]);
  });

  it('mirrorPose spiegelt in y = h', () => {
    const m = mirrorPose([1, 3, 2], [5, -1, 0], [0, 1, 0], -2);
    expect(m.pos).toEqual([1, -7, 2]);
    expect(m.target).toEqual([5, -3, 0]);
    expect(m.up).toEqual([0, -1, 0]);
  });

  it('planeToView zet een wereldvlak om naar cameraruimte', () => {
    const cam = mirrorCam(true);
    const C = planeToView([0, 1, 0, 2], cam.matrixWorld.elements); // y = −2
    const p = new THREE.Vector3(3, -2, -5).applyMatrix4(cam.matrixWorldInverse); // punt op het vlak
    expect(C[0] * p.x + C[1] * p.y + C[2] * p.z + C[3]).toBeCloseTo(0, 6);
    const q = new THREE.Vector3(3, 5, -5).applyMatrix4(cam.matrixWorldInverse); // erboven
    expect(C[0] * q.x + C[1] * q.y + C[2] * q.z + C[3]).toBeGreaterThan(0);
  });

  for (const reversed of [true, false]) {
    it(`schuin nabij-vlak knipt alles onder het water weg (${reversed ? 'omgekeerde' : 'gewone'} diepte)`, () => {
      const cam = mirrorCam(reversed);
      const C = planeToView([0, 1, 0, 2], cam.matrixWorld.elements);
      (reversed ? obliqueReversed : obliqueStandard)(cam.projectionMatrix.elements, C);
      const lo = reversed ? 0 : -1;
      const inside = (v) => v.z >= lo * v.w - 1e-6 && v.z <= v.w + 1e-6;
      // boven het water, in beeld: zichtbaar
      for (const [x, y, z] of [[0, 4, -30], [2, 10, -80], [-3, 0, -15], [0, 30, -300]]) expect(inside(clip(cam, x, y, z))).toBe(true);
      // onder het water (tussen gespiegelde camera en vlak): weggeknipt
      for (const [x, y, z] of [[0, -3, -10], [0, -4, -25], [1, -2.5, -40]]) expect(inside(clip(cam, x, y, z))).toBe(false);
      // op het vlak: nabije diepte (omgekeerd: z = w; gewoon: z = −w)
      const v = clip(cam, 0, -2, -30);
      expect(v.z / v.w).toBeCloseTo(reversed ? 1 : -1, 4);
      // xy ongewijzigd
      const ref = mirrorCam(reversed), a = clip(ref, 2, 6, -50), b = clip(cam, 2, 6, -50);
      expect(b.x / b.w).toBeCloseTo(a.x / a.w, 6);
    });
  }

  it('waterCells: dozen per cel, ook voor lange driehoeken', () => {
    const pos = new Float32Array([0, -2, 0, 200, -2, 0, 0, -1.8, 10]);
    const cells = waterCells(pos, 64);
    expect(cells.length).toBe(4); // x 0..200 → cellen 0..3
    for (const b of cells) { expect(b[1]).toBeCloseTo(-2); expect(b[4]).toBeCloseTo(-1.8); expect(b[3] - b[0]).toBeLessThanOrEqual(64); }
  });

  it('pickWaterPlane: dichtstbijzijnde zichtbare cel', () => {
    const cells = [[100, -2, 0, 164, -2, 64], [10, -1, 0, 74, -1, 64], [-500, -3, 0, -436, -3, 64]];
    expect(pickWaterPlane(cells, () => true, 0, 30)).toEqual({ y: -1, dist: 10 });
    expect(pickWaterPlane(cells, (b) => b[1] !== -1, 0, 30).y).toBe(-2);
    expect(pickWaterPlane(cells, () => false, 0, 30)).toBeNull();
    expect(pickWaterPlane(cells, (b) => b[1] === -3, 0, 30, 300)).toBeNull(); // te ver
  });

  it('reflectionDue: om de andere frame, meteen bij een oud beeld', () => {
    expect(reflectionDue(10, -1)).toBe(true);
    expect(reflectionDue(11, 10)).toBe(false);
    expect(reflectionDue(12, 10)).toBe(true);
    expect(reflectionDue(30, 10)).toBe(true);
    expect(reflectionDue(11, 10, 1)).toBe(true);
  });

  it('lichtdrempel en daglicht', () => {
    expect(lightThreshold(0)).toBeLessThan(1);
    expect(lightThreshold(1)).toBeGreaterThan(2.5);
    expect(daylight(2.4, 0.8)).toBe(1);
    expect(daylight(0, 0.8)).toBe(0);
    expect(daylight(2.4, -0.2)).toBe(0);
  });

  it('shoreBox: omhullende met marge en strook-breedte', () => {
    const b = shoreBox([{ polygon: [[0, 0], [100, 0], [100, 50]] }, { line: [[200, 0], [300, 0]], width: 10 }], 2, 10);
    expect(b[0]).toBe(-10); expect(b[1]).toBe(-15);
    expect(b[0] + b[2]).toBeGreaterThanOrEqual(310);
    expect(b[4]).toBe(Math.ceil(325 / 2)); // x −10 … 315
    expect(shoreBox([])).toBeNull();
    expect(shoreBox([{ polygon: [[0, 0], [100000, 0], [0, 10]] }], 2, 0, 4096)[2] / 4096).toBeGreaterThan(24);
  });
});

describe('REFL_SKIP', () => {
  it('slaat platte en kleine dingen over, houdt gevels en kades', () => {
    for (const n of ['trottoirbanden', 'osm-vul-bestrat', 'bgt-effen', 'bank-modern', 'parkeervakken-markering', 'people']) expect(matchesSkip(n)).toBe(true);
    for (const n of ['gevel3d', 'kademuren', 'deksloof', 'leuningen', 'boom-schors', 'gevelverlichting', 'lantaarns-classic', 'woonboten', '', undefined]) expect(matchesSkip(n)).toBe(false);
  });
});
