import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { injectSnow, snowKindOf, snowSeason, snowWanted, parseSnowParam, nextSnowMode, validSnowMode, snowStep, SNOW_MARK } from '../src/lib/snow.js';
import { installSnowPatch, createSnow, SNOW } from '../src/snow.js';
import { layerMaterial } from '../src/layers.js';

const lambert = () => ({ vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader, uniforms: {} });

describe('sneeuw: instelling en periode', () => {
  it('URL-parameter', () => {
    expect(parseSnowParam('?sneeuw=1')).toBe(true);
    expect(parseSnowParam('?sneeuw=aan')).toBe(true);
    expect(parseSnowParam('?sneeuw=0')).toBe(false);
    expect(parseSnowParam('?x=1')).toBe(null);
    expect(parseSnowParam('?sneeuw=raar')).toBe(null);
  });
  it('periode 15 dec – 15 jan', () => {
    expect(snowSeason({ y: 2026, m: 12, d: 14 })).toBe(false);
    expect(snowSeason({ y: 2026, m: 12, d: 15 })).toBe(true);
    expect(snowSeason({ y: 2026, m: 12, d: 31 })).toBe(true);
    expect(snowSeason({ y: 2027, m: 1, d: 15 })).toBe(true);
    expect(snowSeason({ y: 2027, m: 1, d: 16 })).toBe(false);
    expect(snowSeason({ y: 2026, m: 7, d: 1 })).toBe(false);
    expect(snowSeason(null)).toBe(false);
  });
  it('URL gaat voor menu, auto volgt de periode', () => {
    const winter = { y: 2026, m: 12, d: 23 }, zomer = { y: 2026, m: 7, d: 1 };
    expect(snowWanted({ mode: 'auto', date: winter })).toBe(true);
    expect(snowWanted({ mode: 'auto', date: zomer })).toBe(false);
    expect(snowWanted({ mode: 'aan', date: zomer })).toBe(true);
    expect(snowWanted({ mode: 'uit', date: winter })).toBe(false);
    expect(snowWanted({ param: true, mode: 'uit' })).toBe(true);
    expect(snowWanted({ param: false, mode: 'aan' })).toBe(false);
  });
  it('menustanden rondgaan en geldig houden', () => {
    expect(nextSnowMode('auto')).toBe('aan');
    expect(nextSnowMode('aan')).toBe('uit');
    expect(nextSnowMode('uit')).toBe('auto');
    expect(validSnowMode('onzin')).toBe('auto');
    expect(validSnowMode(null)).toBe('auto');
  });
  it('zachte overgang komt aan', () => {
    let v = 0;
    for (let i = 0; i < 1800; i++) v = snowStep(v, 1, 1 / 60);
    expect(v).toBe(1);
    expect(snowStep(0, 1, 0.1)).toBeGreaterThan(0);
    expect(snowStep(0, 1, 0.1)).toBeLessThan(0.1);
  });
});

describe('sneeuw: soort per materiaal', () => {
  it('laagnamen en eigen keuze', () => {
    expect(snowKindOf(undefined)).toBe(0);
    expect(snowKindOf('GREEN')).toBe(1);
    expect(snowKindOf('PED')).toBe(1);
    expect(snowKindOf('ROAD')).toBe(2);
    expect(snowKindOf('CYCLE')).toBe(2);
    expect(snowKindOf('weg')).toBe(2);
    expect(snowKindOf(false)).toBe(-1);
  });
  it('layerMaterial zet de laagnaam, maar overschrijft geen eigen keuze', () => {
    expect(layerMaterial(new THREE.MeshLambertMaterial(), 'ROAD').userData.snow).toBe('ROAD');
    const m = new THREE.MeshLambertMaterial(); m.userData.snow = false;
    expect(layerMaterial(m, 'GREEN').userData.snow).toBe(false);
  });
});

describe('sneeuw: shaderpatch', () => {
  it('voegt de laag toe aan een belicht materiaal, één keer', () => {
    const s = lambert();
    const out = injectSnow(s.vertexShader, s.fragmentShader, 1);
    expect(out.fragmentShader).toContain(SNOW_MARK);
    expect(out.fragmentShader.indexOf(SNOW_MARK + ' > 0.001')).toBeLessThan(out.fragmentShader.indexOf('#include <emissivemap_fragment>'));
    expect(out.vertexShader).toContain('vSnowW = ');
    expect(injectSnow(out.vertexShader, out.fragmentShader, 1)).toBe(null);
  });
  it('slaat onbelichte en eigen shaders en soort -1 over', () => {
    const b = THREE.ShaderLib.basic;
    expect(injectSnow(b.vertexShader, b.fragmentShader, 0)).toBe(null);
    expect(injectSnow('void main(){}', 'void main(){}', 0)).toBe(null);
    const s = lambert();
    expect(injectSnow(s.vertexShader, s.fragmentShader, -1)).toBe(null);
  });
  it('alle drie de soorten geven geldige tekst', () => {
    const st = THREE.ShaderLib.standard;
    for (const k of [0, 1, 2]) {
      const out = injectSnow(st.vertexShader, st.fragmentShader, k);
      expect(out).not.toBe(null);
      expect(out.fragmentShader.split('{').length).toBe(out.fragmentShader.split('}').length);
    }
  });
});

describe('sneeuw: centrale haak op Material.prototype', () => {
  installSnowPatch();
  it('eigen onBeforeCompile blijft werken en krijgt daarna sneeuw', () => {
    const m = new THREE.MeshLambertMaterial();
    let called = 0;
    m.onBeforeCompile = (sh) => { called++; sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n// eigen'); };
    const sh = lambert();
    m.onBeforeCompile(sh, null);
    expect(called).toBe(1);
    expect(sh.fragmentShader).toContain('// eigen');
    expect(sh.fragmentShader).toContain(SNOW_MARK);
    expect(sh.uniforms.uSnowAmt).toBe(SNOW.uSnowAmt);
  });
  it('genest omwikkelen (prev = mat.onBeforeCompile) patcht één keer', () => {
    const m = new THREE.MeshStandardMaterial();
    m.onBeforeCompile = () => {};
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { prev(sh, r); };
    const sh = { ...lambert() };
    m.onBeforeCompile(sh, null);
    const once = injectSnow(lambert().vertexShader, lambert().fragmentShader, 0).fragmentShader;
    expect(sh.fragmentShader).toBe(once);
  });
  it('geen sneeuw op water of bij userData.snow = false', () => {
    const w = new THREE.MeshStandardMaterial(); w.userData.waterPatched = true;
    const sh = lambert(); w.onBeforeCompile(sh, null);
    expect(sh.fragmentShader).not.toContain(SNOW_MARK);
    const n = new THREE.MeshLambertMaterial(); n.userData.snow = false;
    const sh2 = lambert(); n.onBeforeCompile(sh2, null);
    expect(sh2.fragmentShader).not.toContain(SNOW_MARK);
  });
  it('programmasleutel: per eigen hook en per soort verschillend, standaard gelijk', () => {
    const a = new THREE.MeshLambertMaterial(), b = new THREE.MeshLambertMaterial();
    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    b.userData.snow = 'ROAD';
    expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey());
    const c = new THREE.MeshLambertMaterial(); c.onBeforeCompile = () => { /* anders */ };
    expect(c.customProgramCacheKey()).not.toBe(a.customProgramCacheKey());
    const d = new THREE.MeshLambertMaterial(); d.customProgramCacheKey = () => 'eigen';
    expect(d.customProgramCacheKey()).toMatch(/^eigen\|snow/);
    expect(THREE.Material.prototype.onBeforeCompile).toBe(new THREE.MeshBasicMaterial().onBeforeCompile); // grass.js hasPrev-test
  });
  it('createSnow: menu rondgaan en onthouden', () => {
    const store = new Map();
    const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const scene = new THREE.Scene();
    const snow = createSnow({ scene, date: () => ({ y: 2026, m: 7, d: 1 }), storage, count: 10 });
    expect(snow.mode).toBe('auto');
    expect(snow.on).toBe(false);
    expect(snow.cycle()).toBe('aan');
    expect(store.get('gta-grun.sneeuw')).toBe('aan');
    expect(snow.on).toBe(true);
    snow.update(10);
    expect(snow.amount).toBeGreaterThan(0.9);
    expect(snow.mesh.visible).toBe(true);
    expect(snow.label()).toBe('Sneeuw: aan');
  });
});

import { injectSnow as injectSnow2 } from '../src/lib/snow.js';
describe('sneeuw onder dekking', () => {
  it('de sneeuwlaag leest het dekkingsveld (geen sneeuw onder bruggen/luifels)', () => {
    const v = '#include <common>\n#include <worldpos_vertex>\n', f = '#include <common>\n#include <normal_fragment_begin>\n#include <emissivemap_fragment>\n';
    const out = injectSnow2(v, f, 1);
    expect(out.fragmentShader).toContain('uSnowCoverTex');
    expect(out.fragmentShader).toMatch(/snowSheltered\( vSnowW \) \? 0\.0/);
  });
});
