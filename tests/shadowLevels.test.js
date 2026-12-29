import { describe, it, expect } from 'vitest';
import { ShaderChunk } from 'three';
import {
  schaduwLevelsOn, LEVELS, lightAxes, levelView, levelTarget, levelUrgency, levelUniforms, tileOf, afterStaticPlan,
  patchShadowParsChunkLevels, LEVELS_CALL, dirKey, LEVELS_COND, zonStepPlan, SLOTS, DYN_SLOT, DYN_LEVEL, PREP_MAX_FRAMES,
} from '../src/lib/shadowLevels.js';
import { patchLightsChunk, DYN_FADE } from '../src/lib/shadowCache.js';
import { shadowFrustum } from '../src/lib/shadowFrustum.js';

const OFF = { x: -180, y: 220, z: 140 };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// projectie zoals three (orthografisch + bias): uv en diepte van punt P in camera c
function project(c, axes, P, reversed) {
  const d = [P[0] - c.pos[0], P[1] - c.pos[1], P[2] - c.pos[2]];
  const u = (dot(d, axes.x) - c.left) / (c.right - c.left), v = (dot(d, axes.y) - c.bottom) / (c.top - c.bottom);
  const t = -dot(d, axes.z);
  const z = reversed ? (c.far - t) / (c.far - c.near) : (t - c.near) / (c.far - c.near);
  return [u, v, z];
}

describe('schaduwlagen: schakelaar', () => {
  it('alleen ?schaduw=2', () => {
    expect(schaduwLevelsOn('?schaduw=2')).toBe(true);
    expect(schaduwLevelsOn('')).toBe(false);
    expect(schaduwLevelsOn('?schaduw=1')).toBe(false);
  });
});

describe('schaduwlagen: stand en raster', () => {
  it('assen orthonormaal, z naar het licht', () => {
    const a = lightAxes(OFF);
    expect(dot(a.x, a.x)).toBeCloseTo(1); expect(dot(a.y, a.y)).toBeCloseTo(1);
    expect(dot(a.x, a.y)).toBeCloseTo(0); expect(dot(a.x, a.z)).toBeCloseTo(0);
    expect(a.x[1]).toBeCloseTo(0); // horizontaal (wereld-omhoog)
    expect(dot(a.z, [OFF.x, OFF.y, OFF.z])).toBeGreaterThan(0);
  });
  it('vast texelrooster: na verschuiven valt elke wereldpositie op dezelfde texelgrens', () => {
    const half = LEVELS[0].half, size = LEVELS[0].size;
    const a = levelView(OFF, 10.3, 20.7, half, size), b = levelView(OFF, 17.9, 26.1, half, size);
    const P = [14, 2, 23];
    const pa = project(a, a.axes, P, false), pb = project(b, b.axes, P, false);
    const fa = (pa[0] * size) % 1, fb = (pb[0] * size) % 1;
    expect(Math.abs(fa - fb) % 1).toBeLessThan(1e-4);
    const ga = (pa[1] * size) % 1, gb = (pb[1] * size) % 1;
    expect(Math.abs(ga - gb) % 1).toBeLessThan(1e-4);
  });
  it('frustum = shadowFrustum met de halve breedte van de laag (+ diepte-speling)', () => {
    const v = levelView(OFF, 0, 0, 40, 2048);
    const f = shadowFrustum(Math.atan2(OFF.y, Math.hypot(OFF.x, OFF.z)), Math.hypot(OFF.x, OFF.y, OFF.z), 2048, 40);
    expect(v.left).toBe(-40); expect(v.top).toBeCloseTo(f.top); expect(v.near).toBeLessThan(f.near);
    expect(v.texel).toBeCloseTo(80 / 2048);
  });
  it('doel vooruit in de rijrichting, hoogstens go·half', () => {
    const t = levelTarget(0, 0, { vx: 100, vz: 0 }, LEVELS[0]);
    expect(t.x).toBeCloseTo(LEVELS[0].go * LEVELS[0].half);
    expect(levelTarget(0, 0, { vx: 1, vz: 0 }, LEVELS[0]).x).toBeCloseTo(0.6);
  });
  it('urgentie > 1 na go·halve breedte', () => {
    const v = levelView(OFF, 0, 0, 40, 2048), go = LEVELS[0].go * LEVELS[0].half;
    expect(levelUrgency(v, go - 1, 0, LEVELS[0])).toBeLessThan(1);
    expect(levelUrgency(v, go + 1, 0, LEVELS[0])).toBeGreaterThan(1);
    expect(levelUrgency(null, 0, 0, LEVELS[0])).toBe(Infinity);
  });
  it('sleutel volgt lichtrichting', () => {
    expect(dirKey(OFF, 2048, 40)).toBe(dirKey({ ...OFF }, 2048, 40));
    expect(dirKey(OFF, 2048, 40)).not.toBe(dirKey({ ...OFF, x: -181 }, 2048, 40));
  });
});

describe('schaduwlagen: afbeelding statisch → laag', () => {
  for (const reversed of [false, true]) {
    it(`uv en diepte kloppen met een directe projectie (reversed=${reversed})`, () => {
      const stat = levelView(OFF, 30, -40, 262, 2560); // statische kaart: zelfde assen, groter
      const lv = levelView(OFF, 12, 5, 40, 2048);
      const u = levelUniforms(stat, lv, reversed);
      for (const P of [[12, 0, 5], [30, 8, -10], [-5, 15, 20]]) {
        const s = project(stat, stat.axes, P, reversed), l = project(lv, lv.axes, P, reversed);
        expect(s[0] * u.map[0] + u.map[2]).toBeCloseTo(l[0], 6);
        expect(s[1] * u.map[1] + u.map[3]).toBeCloseTo(l[1], 6);
        expect(s[2] * u.z[0] + u.z[1]).toBeCloseTo(l[2], 6);
      }
      expect(u.k[0]).toBeCloseTo(1 / 80);
      expect(u.k[3]).toBeCloseTo(80 / 2048);
    });
  }
});

describe('schaduwlagen: tegels en plan', () => {
  it('K×K tegels dekken het frustum precies', () => {
    const v = levelView(OFF, 0, 0, 40, 2048);
    const t = tileOf(v, 1, 1, 2);
    expect(t.left).toBeCloseTo(0); expect(t.right).toBeCloseTo(40);
    expect(t.top).toBeCloseTo(v.top); expect(t.bottom).toBeCloseTo((v.top + v.bottom) / 2);
    expect(t.viewport).toEqual([0.5, 0.5, 0.5, 0.5]);
  });
  it('zon/start/beweging meteen, verschuiven van de statische kaart alleen afbeelding, stad over frames', () => {
    expect(afterStaticPlan('zon', false)).toBe('sync');
    expect(afterStaticPlan('start', false)).toBe('sync');
    expect(afterStaticPlan('beweegt', false)).toBe('sync');
    expect(afterStaticPlan('doel', false)).toBe('map');
    expect(afterStaticPlan('doel', true)).toBe('sync');
    expect(afterStaticPlan('stad', false)).toBe('spread');
  });
});

describe('schaduwlagen: shaderpatch', () => {
  it('gtaSunShadow(n, l) met de lagen, en de aanroep in lights_fragment_begin', () => {
    const pars = patchShadowParsChunkLevels(ShaderChunk.shadowmap_pars_fragment, DYN_FADE, true);
    expect(pars).toContain('float gtaSunShadow( vec3 n, vec3 l )');
    expect(pars).toContain('sampler2DArrayShadow gtaKept');
    expect(pars).toContain('dz = + K.z');
    expect(patchShadowParsChunkLevels('', DYN_FADE, false)).toContain('dz = - K.z');
    const lights = patchLightsChunk(ShaderChunk.lights_fragment_begin, LEVELS_CALL);
    expect(lights).toContain(LEVELS_CALL);
    expect(patchLightsChunk(ShaderChunk.lights_fragment_begin)).toContain('gtaSunShadow()');
  });
});

describe('schaduwlagen: dynamische laag en zonstap', () => {
  it('rijden: hooguit ~4 calls per frame bij 50 km/u en 60 fps (~65 calls per tegel)', () => {
    const v = 50 / 3.6, perTile = 65;
    const perS = LEVELS.reduce((a, l) => a + perTile * l.tiles * l.tiles * v / (l.go * l.half), 0);
    expect(perS / 60).toBeLessThanOrEqual(4);
  });
  it('lagen: per niveau getekend + klaargezet, dynamisch als laatste', () => {
    expect(SLOTS).toBe(LEVELS.length * 2 + 1);
    expect(DYN_SLOT).toBe(SLOTS - 1);
    expect(DYN_LEVEL.size).toBe(LEVELS[0].size); // één array: alle lagen even groot
  });
  it('shader: één schaduwzon, geen tweede schaduwkaart (één sampler minder), dynamische laag in de array', () => {
    const pars = patchShadowParsChunkLevels(ShaderChunk.shadowmap_pars_fragment, DYN_FADE, true);
    const own = pars.slice(ShaderChunk.shadowmap_pars_fragment.length);
    expect(own).toContain(`#if defined( USE_SHADOWMAP ) && ${LEVELS_COND}`);
    expect(own).not.toContain('directionalShadowMap[ 1 ]');
    expect(own).toContain('gtaKeptMap[ 3 ]');
    expect(own).toContain('gtaKeptLevel( 2,');
    const lights = patchLightsChunk(ShaderChunk.lights_fragment_begin, LEVELS_CALL, LEVELS_COND);
    expect(lights).toContain(`#if ${LEVELS_COND} && UNROLLED_LOOP_INDEX == 0`);
    expect(lights).not.toContain('NUM_DIR_LIGHTS == 2');
  });
  it('zonstap: wachten, klaarzetten over frames, dan wisselen; grote stap of te lang = meteen', () => {
    expect(zonStepPlan({ due: false, big: false, ready: false, frames: 0 })).toBe('wait');
    expect(zonStepPlan({ due: true, big: false, ready: false, frames: 3 })).toBe('prep');
    expect(zonStepPlan({ due: true, big: false, ready: true, frames: 8 })).toBe('apply');
    expect(zonStepPlan({ due: true, big: true, ready: true, frames: 0 })).toBe('now');
    expect(zonStepPlan({ due: true, big: false, ready: false, frames: PREP_MAX_FRAMES })).toBe('now');
  });
});
