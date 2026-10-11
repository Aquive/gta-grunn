import { describe, it, expect } from 'vitest';
import { houseboatType, fitHouseboat, buildHouseboats, HB_TYPES } from '../src/houseboats.js';

const water = (x, z) => x > 0 && x < 400 && z > 0 && z < 40; // grachtstrook
const mk = (i) => ({ x: 20 + i * 11.3, z: 20 + (i % 3) * 0.7, rot: 0, l: 8 + (i % 7) * 3, w: 3 + (i % 4) * 0.7 });
const ctx = { level: () => -2, inWater: water, nearBridge: () => false };

describe('woonboten', () => {
  it('typekeuze is deterministisch en gebruikt alle drie de typen', () => {
    const seen = new Set();
    for (let i = 0; i < 60; i++) { const t = houseboatType(mk(i)); expect(HB_TYPES).toContain(t); expect(houseboatType(mk(i))).toBe(t); seen.add(t); }
    expect(seen.size).toBe(3);
  });
  it('lange smalle boten zijn vaak schepen, korte nooit', () => {
    let schepen = 0;
    for (let i = 0; i < 40; i++) if (houseboatType({ x: i * 13.1, z: i * 2.9, rot: 0, l: 22, w: 4.4 }) === 'schip') schepen++;
    expect(schepen).toBeGreaterThan(15);
    for (let i = 0; i < 40; i++) expect(houseboatType({ x: i * 13.1, z: i * 2.9, rot: 0, l: 7, w: 3.5 })).not.toBe('schip');
  });
  it('past boten in het water, verkleint of laat weg wat over de kade of in een brug ligt', () => {
    expect(fitHouseboat({ x: 100, z: 20, rot: 0, l: 15, w: 5 }, water)).toMatchObject({ l: 15, w: 5 });
    const smaller = fitHouseboat({ x: 100, z: 20, rot: 0, l: 15, w: 44 }, water);
    expect(smaller === null || smaller.w < 44).toBe(true);
    expect(fitHouseboat({ x: 100, z: 20, rot: 0, l: 15, w: 5 }, water, () => true)).toBeNull();
    expect(fitHouseboat({ x: 100, z: 60, rot: 0, l: 15, w: 5 }, water)).toBeNull();
  });
  const list = Array.from({ length: 30 }, (_, i) => mk(i)).filter((b) => b.x < 380);
  const res = buildHouseboats(list, ctx);
  it('maximaal 3 meshes, deterministisch en drijft op het peil', () => {
    expect(res.meshes.length).toBeLessThanOrEqual(3);
    expect(res.count + res.skipped).toBe(list.length);
    const again = buildHouseboats(list, ctx);
    const a = res.meshes[0].geometry.attributes.position.array, b = again.meshes[0].geometry.attributes.position.array;
    expect(a.length).toBe(b.length);
    expect(Array.from(a.slice(0, 300))).toEqual(Array.from(b.slice(0, 300)));
    let lo = Infinity, hi = -Infinity;
    const pos = res.meshes[0].geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); }
    expect(lo).toBeGreaterThan(-2 - 0.7); expect(lo).toBeLessThan(-2.5);
    expect(hi).toBeLessThan(-2 + 8);
  });
  it('driehoeken per boot blijven redelijk', () => {
    const tris = res.meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
    expect(tris / res.count).toBeLessThan(900);
  });
  it('ramen: een deel verlicht, een deel niet', () => {
    expect(res.meshes.find((m) => m.name === 'woonboot-ramen-licht')).toBeTruthy();
    expect(res.meshes.find((m) => m.name === 'woonboot-ramen')).toBeTruthy();
    expect(res.glow.emissive.getHexString()).toBe('ffc46a');
  });
});
