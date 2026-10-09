import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { withDepthPriority } from '../src/renderDepth.js';

describe('withDepthPriority', () => {
  it('vertaalt een hogere globale prioriteit naar een sterkere depth-bias', () => {
    const base = withDepthPriority(new THREE.MeshBasicMaterial(), 0);
    const decal = withDepthPriority(new THREE.MeshBasicMaterial(), 4);
    expect(base.polygonOffset).toBe(false);
    expect(decal.polygonOffset).toBe(true);
    expect(decal.polygonOffsetFactor).toBe(-4);
    expect(decal.userData.depthPriority).toBe(4);
  });
});
