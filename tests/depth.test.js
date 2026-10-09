import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { REVISION, PCFShadowMap, VSMShadowMap } from 'three';
import { fixReversedPolygonOffset, UNITS_BUG_REVISIONS, shadowBiasFor, SUN_SHADOW_BIAS } from '../src/depth.js';

const stateSrc = readFileSync(new URL('../node_modules/three/src/renderers/webgl/WebGLState.js', import.meta.url), 'utf8');
const body = stateSrc.slice(stateSrc.indexOf('function setPolygonOffset('), stateSrc.indexOf('function setPolygonOffset(') + 900);

function mockRenderer(reversed) {
  const calls = [];
  let rev = reversed;
  const gl = { polygonOffset: (f, u) => calls.push([f, u]) };
  return { calls, setReversed: (v) => { rev = v; }, getContext: () => gl, state: { buffers: { depth: { getReversed: () => rev } } }, gl };
}

describe('three polygonOffset-units-bug (bewaakt de patch in depth.js)', () => {
  it('three keert bij omgekeerde diepte de factor om maar niet de units; anders moet de patch weg', () => {
    expect(body).toMatch(/getReversed\(\)/);
    expect(body).toMatch(/factor\s*=\s*-\s*factor/);
    // Faalt zodra three het zelf oplost: haal dan de revisie uit UNITS_BUG_REVISIONS (anders klapt het weer om).
    expect(body).not.toMatch(/units\s*=\s*-\s*units/);
    expect(UNITS_BUG_REVISIONS.has(REVISION)).toBe(true);
  });

  it('draait units om per aanroep, alleen als de buffer op dat moment omgekeerd staat', () => {
    const r = mockRenderer(true);
    expect(fixReversedPolygonOffset(r, '186')).toBe(true);
    r.gl.polygonOffset(-1, -4);
    r.setReversed(false); // bv. na renderer.resetState()
    r.gl.polygonOffset(-1, -4);
    expect(r.calls).toEqual([[-1, 4], [-1, -4]]);
  });

  it('patcht maar één keer per context', () => {
    const r = mockRenderer(true);
    fixReversedPolygonOffset(r, '186'); fixReversedPolygonOffset(r, '186');
    r.gl.polygonOffset(0, -2);
    expect(r.calls).toEqual([[0, 2]]);
  });

  it('patcht niet bij een niet-gecontroleerde three-revisie', () => {
    const r = mockRenderer(true), orig = r.gl.polygonOffset;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(fixReversedPolygonOffset(r, '999')).toBe(false);
    expect(r.gl.polygonOffset).toBe(orig);
    warn.mockRestore();
  });
});

describe('schaduw-bias-teken', () => {
  it('positief bij omgekeerde diepte + PCF (three telt de bias daar zonder omkering op), anders negatief', () => {
    expect(shadowBiasFor(true, PCFShadowMap)).toBe(SUN_SHADOW_BIAS);
    expect(shadowBiasFor(false, PCFShadowMap)).toBe(-SUN_SHADOW_BIAS);
    expect(shadowBiasFor(true, VSMShadowMap)).toBe(-SUN_SHADOW_BIAS);
  });

  it('three PCF-pad heeft (nog) geen omkering voor omgekeerde diepte', () => {
    const src = readFileSync(new URL('../node_modules/three/src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js', import.meta.url), 'utf8');
    const pcf = src.slice(src.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'));
    expect(pcf).toMatch(/shadowCoord\.z \+= shadowBias/);
    expect(pcf).not.toMatch(/shadowCoord\.z -= shadowBias/);
  });
});
