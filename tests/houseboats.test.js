import { describe, it, expect } from 'vitest';
import { houseboatType, fitHouseboat, buildHouseboats, fitCabinHeight, roofRise, HB_TYPES } from '../src/houseboats.js';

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
  it('drie meshes per cel, deterministisch en drijft op het peil', () => {
    expect(res.meshes.length).toBeLessThanOrEqual(3 * new Set(res.meshes.map((m) => m.userData.cell)).size);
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
  it('boten zijn verdeeld over cellen zodat frustum culling werkt', () => {
    const wide = Array.from({ length: 12 }, (_, i) => ({ x: 20 + i * 30, z: 20, rot: 0, l: 10, w: 3.5 }));
    const r = buildHouseboats(wide, { ...ctx, inWater: (x, z) => x > 0 && x < 600 && z > 0 && z < 40, cell: 100 });
    const cellsUsed = new Set(r.meshes.map((m) => m.userData.cell));
    expect(cellsUsed.size).toBeGreaterThanOrEqual(3);
    for (const m of r.meshes) {
      m.geometry.computeBoundingBox();
      expect(m.geometry.boundingBox.max.x - m.geometry.boundingBox.min.x).toBeLessThan(160);
    }
  });
  it('dak blijft onder de kade bij hoog boezempeil', () => {
    expect(fitCabinHeight(2.8, 0.7, roofRise('flat', 2), 2.5)).toBeCloseTo(1.9);
    expect(fitCabinHeight(2.8, 0.7, roofRise('flat', 2), 6)).toBeCloseTo(2.8);
    expect(fitCabinHeight(2.8, 0.7, 0.19, null)).toBe(2.8);
    const top = (c) => { const r = buildHouseboats([{ x: 100, z: 20, rot: 0, l: 14, w: 4 }], { ...ctx, level: () => -1, quayTop: () => c });
      let hi = -Infinity; for (const m of r.meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 3) hi = Math.max(hi, p.getY(i)); } return hi; };
    expect(top(0)).toBeLessThan(top(2.5));
  });
  it('per cel een LOD: detail dichtbij, dozen verder weg, niets voorbij de mist', () => {
    expect(res.lods.length).toBeGreaterThan(0);
    const lod = res.lods[0];
    expect(lod.levels.map((l) => l.distance)).toEqual([0, 300, 800]);
    const tris = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += m.geometry.attributes.position.count / 3; }); return n; };
    expect(tris(lod.levels[1].object)).toBeLessThan(tris(lod.levels[0].object) / 8);
    expect(tris(lod.levels[2].object)).toBe(0);
  });
  it('loopplank eindigt op de kadebovenkant, niet in de muur', () => {
    const hb = [{ x: 100, z: 20, rot: 0, l: 12, w: 4 }];
    const quay = 3, wallAt = 40; // water tot z = 40
    const r = buildHouseboats(hb, { level: () => -2, inWater: (x, z) => z > 0 && z < wallAt && x > 0 && x < 300, nearBridge: () => false, quayTop: () => quay });
    expect(r.count).toBe(1);
    // geen enkele vertex ligt dieper in de grond dan de kade onder y = quay binnen z > wallAt
    let bad = 0;
    for (const m of r.meshes) { const p = m.geometry.attributes.position, o = r.lods[0].position; for (let i = 0; i < p.count; i++) if (p.getZ(i) + o.z > wallAt + 0.02 && p.getY(i) < quay - 0.1 && p.getY(i) > -2.5 + 0) bad++; }
    expect(bad).toBe(0);
  });
  it('ramen: een deel verlicht, een deel niet', () => {
    const g = res.meshes.find((m) => m.name === 'woonboten').geometry.attributes.glow;
    const sum = g.array.reduce((a, b) => a + b, 0);
    expect(sum).toBeGreaterThan(0); expect(sum).toBeLessThan(g.count);
    expect(res.meshes.find((m) => m.name === 'woonboten')).toBeTruthy(); // donker glas zit in de romp-mesh
    expect(res.glow.emissive.getHexString()).toBe('ffc46a');
  });
});
