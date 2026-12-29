import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { reliefPavingMaterial } from '../src/groundPaving.js';
import { applyGroundPbr } from '../src/groundPbr.js';
import { injectSnow } from '../src/lib/snow.js';
import { shareCoverSampler } from '../src/snow.js';

// bgt-bestrating moet in 16 textuureeenheden passen (WebGL2-minimum van veel GPU's). Vast door three/de rest van het spel:
// map, envMap, uCityLight (cityLight.js), directionalShadowMap[2], en bij BatchedMesh batchingTexture + batchingIdTexture.
const FIXED = 1 + 1 + 1 + 2; // map, envMap, uCityLight, directionalShadowMap[2]
const BATCHED = 2;

function fragmentOf(mat) {
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
  mat.onBeforeCompile(shader, {});
  const out = injectSnow(shader.vertexShader, shader.fragmentShader, 'ground') ?? shader;
  shader.fragmentShader = out.fragmentShader;
  shareCoverSampler(shader);
  return shader.fragmentShader;
}
// alleen samplers die ook gebruikt worden (de rest haalt de GLSL-compiler weg): de naam komt buiten de declaratie voor
const samplers = (fs) => [...new Set([...fs.matchAll(/uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?sampler\w+\s+(\w+)/g)].map((m) => m[1]))]
  .filter((n) => fs.split(new RegExp(`\\b${n}\\b`)).length > 2);

describe('textuureeenheden van bgt-bestrating', () => {
  it('standaardmateriaal: ≤ 16 met BatchedMesh, snow en regen delen het dekkingsveld', () => {
    const fs = fragmentOf(reliefPavingMaterial());
    const s = samplers(fs);
    expect(s).toContain('uCoverTex');
    expect(s).not.toContain('uSnowCoverTex');
    expect(s.length + FIXED + BATCHED).toBeLessThanOrEqual(16);
  });
  it('grond=2: ≤ 16 met BatchedMesh', () => {
    const fs = fragmentOf(applyGroundPbr(reliefPavingMaterial()));
    expect(samplers(fs).length + FIXED + BATCHED).toBeLessThanOrEqual(16);
  });
  it('shareCoverSampler laat shaders zonder regen-dekking met rust', () => {
    const shader = { uniforms: {}, fragmentShader: 'uniform highp sampler2D uSnowCoverTex;' };
    expect(shareCoverSampler(shader)).toBe(false);
    expect(shader.fragmentShader).toContain('sampler2D uSnowCoverTex');
  });
});
