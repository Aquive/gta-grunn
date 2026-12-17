import { describe, expect, it } from 'vitest';
import { createTargetMarker } from '../src/arrow.js';
import { isArrived, createMission, RING_RADIUS } from '../src/lib/missions.js';

describe('createTargetMarker', () => {
  it('is alleen zichtbaar tijdens een missie', () => {
    const marker = createTargetMarker();
    expect(marker.mesh.visible).toBe(false);
    marker.update({ point: [10, 20] });
    expect(marker.mesh.visible).toBe(true);
    marker.update(undefined);
    expect(marker.mesh.visible).toBe(false);
  });
  it('de ring is precies het aankomstgebied van een bezorgmissie', () => {
    const target = { name: 'Forum', kind: 'deliver', point: [10, 20], radius: RING_RADIUS };
    const { mesh, update } = createTargetMarker();
    update(target);
    mesh.updateMatrixWorld();
    mesh.geometry.computeBoundingBox();
    const edge = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).max.x;
    const arrivedAt = (x) => isArrived(createMission(target, 0), { x, z: 20, speed: 0 }, 0);
    expect(arrivedAt(edge - 0.1)).toBe(true);
    expect(arrivedAt(edge + 0.1)).toBe(false);
  });
});
