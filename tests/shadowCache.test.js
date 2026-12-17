import { describe, it, expect } from 'vitest';
import { ShaderChunk } from 'three';
import {
  shadowCacheEnabled, nextCentre, shadowParamsKey, redrawDecision, dynEdgeFade, dynRadius,
  patchLightsChunk, patchShadowParsChunk, proxyMapping, RECENTRE_M, CENTRE_SNAP, STATIC_PAD, DYN_R, DYN_MAP,
} from '../src/lib/shadowCache.js';
import { shadowFrustum, GROUND_R } from '../src/lib/shadowFrustum.js';

// three's eigen ontrolling (WebGLProgram.unrollLoops), om de gepatchte lus te controleren zoals de GPU hem krijgt
const unroll = (src) => src.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,
  (m, a, b, body) => { let s = ''; for (let i = +a; i < +b; i++) s += body.replace(/\[\s*i\s*\]/g, `[ ${i} ]`).replace(/UNROLLED_LOOP_INDEX/g, i); return s; });

describe('schaduwcache: schakelaar', () => {
  it('?shadowcache=0 zet hem uit, standaard aan', () => {
    expect(shadowCacheEnabled('')).toBe(true);
    expect(shadowCacheEnabled('?shadowcache=0')).toBe(false);
    expect(shadowCacheEnabled('?shadowcache=1&x=3')).toBe(true);
  });
});

describe('schaduwcache: midden van de statische kaart', () => {
  it('eerste keer: op het raster rond de speler', () => {
    expect(nextCentre(null, 13.1, -6.9)).toEqual({ x: 14, z: -6, moved: true });
  });
  it('blijft staan binnen RECENTRE_M per as, springt daarbuiten', () => {
    const c = { x: 100, z: 50 };
    expect(nextCentre(c, 100 + RECENTRE_M, 50 - RECENTRE_M).moved).toBe(false);
    const n = nextCentre(c, 100 + RECENTRE_M + 0.5, 50);
    expect(n.moved).toBe(true);
    expect(n.x % CENTRE_SNAP).toBe(0);
    expect(Math.abs(n.x - (100 + RECENTRE_M + 0.5))).toBeLessThanOrEqual(CENTRE_SNAP / 2);
  });
  it('rijden langs een lijn: één hertekening per ~RECENTRE_M', () => {
    let c = null, n = 0;
    for (let x = 0; x <= 1000; x += 0.5) { const r = nextCentre(c, x, 0); if (r.moved) n++; c = r; }
    expect(n).toBeGreaterThan(1000 / (RECENTRE_M + CENTRE_SNAP) - 1);
    expect(n).toBeLessThan(1000 / (RECENTRE_M - CENTRE_SNAP) + 2);
  });
  it('rand blijft ver genoeg weg: frustum is STATIC_PAD groter, speler hooguit RECENTRE_M uit het midden', () => {
    expect(GROUND_R + STATIC_PAD - RECENTRE_M).toBeGreaterThanOrEqual(GROUND_R - 10);
    // grondtexels hooguit ~5 % grover dan zonder cache
    const a = shadowFrustum(0.8, 320, 2048), b = shadowFrustum(0.8, 320, 2048, GROUND_R + STATIC_PAD);
    expect(b.texelGround / a.texelGround).toBeLessThan(1.06);
    expect(b.right).toBe(GROUND_R + STATIC_PAD);
  });
});

describe('schaduwcache: wanneer hertekenen', () => {
  const cam = { left: -262, right: 262, top: 120, bottom: -90, near: 10, far: 700 };
  it('parametersleutel negeert floatruis, ziet een lichtstap', () => {
    const k = shadowParamsKey({ x: -180, y: 220, z: 140 }, cam, -0.0004, 0.04, 2048);
    expect(shadowParamsKey({ x: -180 + 1e-7, y: 220, z: 140 }, cam, -0.0004, 0.04, 2048)).toBe(k);
    expect(shadowParamsKey({ x: -181, y: 220, z: 140 }, cam, -0.0004, 0.04, 2048)).not.toBe(k);
    expect(shadowParamsKey({ x: -180, y: 220, z: 140 }, { ...cam, near: 11 }, -0.0004, 0.04, 2048)).not.toBe(k);
    expect(shadowParamsKey({ x: -180, y: 220, z: 140 }, cam, -0.0005, 0.04, 2048)).not.toBe(k);
    expect(shadowParamsKey({ x: -180, y: 220, z: 140 }, cam, -0.0004, 0.04, 1024)).not.toBe(k);
  });
  it('reden met prioriteit; niets = niet hertekenen', () => {
    expect(redrawDecision({})).toEqual({ redraw: false, reason: null });
    expect(redrawDecision({ moved: true }).reason).toBe('doel');
    expect(redrawDecision({ moved: true, paramsChanged: true }).reason).toBe('zon');
    expect(redrawDecision({ contentChanged: true }).reason).toBe('stad');
    expect(redrawDecision({ enabledChanged: true, moved: true }).reason).toBe('kwaliteit');
    expect(redrawDecision({ dirty: 'impostors', moved: true }).reason).toBe('impostors');
  });
});

describe('schaduwcache: dynamische kaart', () => {
  it('rand dooft zacht uit, midden volledig', () => {
    expect(dynEdgeFade(0.5, 0.5)).toBe(1);
    expect(dynEdgeFade(0, 0.5)).toBe(0);
    expect(dynEdgeFade(1.2, 0.5)).toBe(0);
    const a = dynEdgeFade(0.02, 0.5), b = dynEdgeFade(0.05, 0.5);
    expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(1);
  });
  it('blurstraal zo dat de halfschaduw in meters gelijk blijft', () => {
    const st = (2 * (GROUND_R + STATIC_PAD)) / 2048, dy = (2 * DYN_R) / DYN_MAP;
    expect(dynRadius(2, st, dy) * dy).toBeCloseTo(2 * st, 6);
  });
  it('dynamisch frustum: zelfde dieptebereik-logica, kleiner gebied, fijnere texels', () => {
    const s = shadowFrustum(0.6, 320, 2048, GROUND_R + STATIC_PAD), d = shadowFrustum(0.6, 320, DYN_MAP, DYN_R);
    expect(d.right).toBe(DYN_R);
    expect(d.texelGround).toBeLessThan(s.texelGround);
    expect(d.far - d.near).toBeLessThan(s.far - s.near);
  });
});

describe('schaduwcache: shaderpatch op three r186', () => {
  const lights = patchLightsChunk(ShaderChunk.lights_fragment_begin);
  const pars = patchShadowParsChunk(ShaderChunk.shadowmap_pars_fragment);
  it('patcht alleen de directionele lus en houdt het origineel als terugval', () => {
    expect(lights).toContain('gtaSunShadow()');
    expect(lights.split('getShadow( directionalShadowMap[ i ]').length).toBe(2); // origineel staat er nog (cache uit)
    expect(pars).toContain('float gtaSunShadow()');
    expect(() => patchLightsChunk('void main() {}')).toThrow();
  });
  it('na ontrollen: zon 0 met gtaSunShadow, lus 1 (hulpzon) uitgeschakeld, gelijke #if/#endif', () => {
    const dir = lights.slice(lights.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'));
    const u = unroll(dir.replace(/NUM_DIR_LIGHTS(?= \))/, 'NUM_DIR_LIGHTS').replace('i < NUM_DIR_LIGHTS', 'i < 2'));
    expect(u).toContain('directionalLights[ 0 ]');
    expect(u).toContain('directionalLights[ 1 ]');
    expect(u).toMatch(/#if !\( NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2 && 1 == 1 \)/);
    expect(u).toMatch(/#if NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2 && 0 == 0\s+directLight\.color \*= .*gtaSunShadow\(\)/);
    const ifs = (lights.match(/#if/g) ?? []).length, ends = (lights.match(/#endif/g) ?? []).length;
    const ifs0 = (ShaderChunk.lights_fragment_begin.match(/#if/g) ?? []).length, ends0 = (ShaderChunk.lights_fragment_begin.match(/#endif/g) ?? []).length;
    expect(ifs - ifs0).toBe(2); // #ifdef telt mee in beide
    expect(ends - ends0).toBe(2);
  });
});

describe('schaduwcache: grondproxy (dynamische → statische kaart)', () => {
  // licht schuin van boven; camera-assen orthonormaal: x = rechts, y = boven, dir = kijkrichting
  const dir = [0, -Math.SQRT1_2, -Math.SQRT1_2], x = [1, 0, 0], y = [0, Math.SQRT1_2, -Math.SQRT1_2];
  const S = { pos: [0, 200, 200], left: -262, right: 262, top: 150, bottom: -150, near: 50, far: 600 };
  const D = { pos: [30, 200, 220], left: -80, right: 80, top: 60, bottom: -60, near: 100, far: 400 };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const project = (c, P, rev) => { const r = [P[0] - c.pos[0], P[1] - c.pos[1], P[2] - c.pos[2]]; const t = dot(r, dir);
    return [(dot(r, x) - c.left) / (c.right - c.left), (dot(r, y) - c.bottom) / (c.top - c.bottom), rev ? (c.far - t) / (c.far - c.near) : (t - c.near) / (c.far - c.near)]; };
  for (const rev of [true, false]) {
    it(`een wereldpunt landt in beide kaarten op dezelfde plek (${rev ? 'omgekeerde' : 'gewone'} diepte)`, () => {
      const m = proxyMapping(S, D, x, y, dir, rev);
      for (const P of [[30, 0, 20], [10, 5, 40], [70, 0, -10]]) {
        const s = project(S, P, rev), d = project(D, P, rev);
        expect(d[0] * m.scale[0] + m.offset[0]).toBeCloseTo(s[0], 9);
        expect(d[1] * m.scale[1] + m.offset[1]).toBeCloseTo(s[1], 9);
        expect(m.a * s[2] + m.b).toBeCloseTo(d[2], 9);
      }
    });
  }
});
