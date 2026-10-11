import { describe, it, expect } from 'vitest';
import { ign, lodThreshold, LOD_NEAR, LOD_FAR, patchTileFade } from '../src/lib/lodFade.js';

describe('lodFade', () => {
  it('drempel ligt altijd tussen near en far', () => {
    for (let x = 0; x < 50; x++) for (let y = 0; y < 50; y++) {
      const t = lodThreshold(ign(x, y));
      expect(t).toBeGreaterThanOrEqual(LOD_NEAR); expect(t).toBeLessThanOrEqual(LOD_FAR);
    }
  });
  it('ruis is gelijkmatig verdeeld (gemiddelde ~0,5)', () => {
    let s = 0; for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y++) s += ign(x, y);
    expect(s / 4096).toBeGreaterThan(0.4); expect(s / 4096).toBeLessThan(0.6);
  });
  it('patchTileFade ketent onBeforeCompile, past de sleutel aan en is idempotent', () => {
    let called = 0;
    const mat = { userData: {}, onBeforeCompile: () => { called++; }, customProgramCacheKey: () => 'basis' };
    patchTileFade(mat); patchTileFade(mat);
    expect(mat.customProgramCacheKey()).toBe('basis|lodfade');
    const sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\nvoid main() {\n}' };
    mat.onBeforeCompile(sh, {});
    expect(called).toBe(1);
    expect(sh.fragmentShader).toContain('lodThreshold()');
    expect(sh.vertexShader).toContain('vLodW');
  });
});

describe('tileDepthMaterial / patchTileGroup (schaduwdither)', () => {
  it('geeft schaduwwerpende tegelmeshes een gedeeld dieptemateriaal met dezelfde drempel', async () => {
    const THREE = await import('three');
    const { patchTileGroup, tileDepthMaterial, lodCamera } = await import('../src/lib/lodFade.js');
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial()); a.castShadow = true;
    const b = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial()); // werpt geen schaduw
    g.add(a, b);
    patchTileGroup(g);
    expect(a.customDepthMaterial).toBe(tileDepthMaterial());
    expect(b.customDepthMaterial).toBeUndefined();
    expect(lodCamera.value.isVector3).toBe(true);
    const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '#include <common>\nvoid main() {' };
    tileDepthMaterial().onBeforeCompile(sh);
    expect(sh.fragmentShader).toContain('lodThreshold()');
    expect(sh.uniforms.uLodCam.value).toBe(lodCamera.value);
  });
});
