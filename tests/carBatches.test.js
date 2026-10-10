import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createCarBatches } from '../src/traffic.js';
import { createCarMesh } from '../src/car-mesh.js';

describe('createCarBatches', () => {
  it('knipt de hele BatchedMesh niet weg op een verouderde omhullende bol (rijdende auto’s bleven onzichtbaar)', () => {
    const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true });
    const batches = createCarBatches(createCarMesh, ['hatchback'], 2, [mat(), mat(), mat()]);
    for (const { mesh } of batches) {
      expect(mesh.frustumCulled).toBe(false);
      expect(mesh.perObjectFrustumCulled).toBe(true);
    }
  });
});
