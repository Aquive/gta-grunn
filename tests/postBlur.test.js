import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { parseBlurParam, blurAmount, blurFpsGate, blurScale, createBlurState, BLUR_TUNING as T } from '../src/lib/post.js';

describe('blur: schakelaar en sterkte', () => {
  it('?blur=1 aan, al het andere uit (standaard uit)', () => {
    expect(parseBlurParam('1')).toBe(true);
    expect(parseBlurParam('aan')).toBe(true);
    expect(parseBlurParam(null)).toBe(false);
    expect(parseBlurParam('0')).toBe(false);
    expect(parseBlurParam('')).toBe(false);
  });
  it('geen veeg bij stilstand en onder ~45 km/u, vol vanaf ~95 km/u, niets bij een sprong', () => {
    expect(blurAmount(0)).toBe(0);
    expect(blurAmount(30 / 3.6)).toBe(0);
    expect(blurAmount(70 / 3.6)).toBeGreaterThan(0.3);
    expect(blurAmount(70 / 3.6)).toBeLessThan(0.7);
    expect(blurAmount(120 / 3.6)).toBe(1);
    expect(blurAmount(T.teleport + 1)).toBe(0);
  });
  it('fps-poort met hysterese rond 40', () => {
    expect(blurFpsGate(60, true)).toBe(true);
    expect(blurFpsGate(35, true)).toBe(false);
    expect(blurFpsGate(41, false)).toBe(false);
    expect(blurFpsGate(41, true)).toBe(true);
    expect(blurFpsGate(45, false)).toBe(true);
  });
  it('veeglengte onafhankelijk van de framerate (per frame × 1/60 ÷ dt)', () => {
    expect(blurScale(1, 1 / 60)).toBeCloseTo(0.5);
    expect(blurScale(1, 1 / 30)).toBeCloseTo(0.25);
    expect(blurScale(0, 1 / 60)).toBe(0);
  });
});

describe('blur: toestand per frame', () => {
  it('rijden boven 50 km/u geeft een veeg, stilstaan niet; lage fps zet hem uit', () => {
    const s = createBlurState();
    let x = 0, r;
    for (let i = 0; i < 120; i++) { x += (100 / 3.6) / 60; r = s.step(1 / 60, { x, y: 2, z: 0 }); }
    expect(r.scale).toBeGreaterThan(0.4);
    for (let i = 0; i < 120; i++) r = s.step(1 / 60, { x, y: 2, z: 0 });
    expect(r.scale).toBe(0);
    for (let i = 0; i < 200; i++) { x += (100 / 3.6) / 25; r = s.step(1 / 25, { x, y: 2, z: 0 }); }
    expect(s.gate).toBe(false);
    expect(r.scale).toBe(0);
  });
  it('sprong (respawn) geeft dat frame niets', () => {
    const s = createBlurState();
    s.step(1 / 60, { x: 0, y: 0, z: 0 });
    expect(s.step(1 / 60, { x: 500, y: 0, z: 0 }).jump).toBe(true);
  });
});

describe('blur: herprojectie (zelfde som als de grade-shader)', () => {
  // omgekeerde diepte zoals de renderer: ndc z = dieptewaarde d
  const cam = (z) => { const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 1500); c._reversedDepth = true; c.updateProjectionMatrix(); c.position.set(0, 1.5, z); c.updateMatrixWorld(); return c; };
  const vp = (c) => new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  it('stilstaand punt recht vooruit beweegt niet; een punt opzij schuift naar buiten bij vooruitrijden', () => {
    const a = cam(0), b = cam(-0.5); // 0,5 m vooruit (−z)
    const M = new THREE.Matrix4().multiplyMatrices(vp(a), vp(b).invert());
    const reproj = (P) => { // wereldpunt → uv nu, uv vorig frame
      const n = P.clone().applyMatrix4(vp(b)); const q = new THREE.Vector4(n.x, n.y, n.z, 1).applyMatrix4(M);
      return { now: [n.x * 0.5 + 0.5, n.y * 0.5 + 0.5], prev: [q.x / q.w * 0.5 + 0.5, q.y / q.w * 0.5 + 0.5], d: n.z };
    };
    const c = reproj(new THREE.Vector3(0, 1.5, -40));
    expect(c.d).toBeGreaterThan(0); expect(c.d).toBeLessThan(1);
    expect(Math.abs(c.now[0] - c.prev[0]) + Math.abs(c.now[1] - c.prev[1])).toBeLessThan(1e-6);
    const side = reproj(new THREE.Vector3(5, 1.5, -10));
    expect(side.now[0]).toBeGreaterThan(side.prev[0]); // naar rechts weg
  });
});
