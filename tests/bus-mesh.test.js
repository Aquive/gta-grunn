import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBusGeometries, createBusWheelGeometry, busLightsMaterial, BUS_MATERIAL_KEYS, BUS } from '../src/bus-mesh.js';

describe('bus-mesh', () => {
  const geos = createBusGeometries();
  it('heeft maximaal 5 materialen (draw calls)', () => {
    expect(Object.keys(geos)).toEqual(BUS_MATERIAL_KEYS);
    expect(Object.keys(geos).length).toBeLessThanOrEqual(5);
  });
  it('is ongeveer 12 x 2,6 x 3,1 m (voorkant -z)', () => {
    const box = new THREE.Box3();
    for (const g of Object.values(geos)) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const s = box.getSize(new THREE.Vector3());
    expect(s.z).toBeGreaterThan(11.95); expect(s.z).toBeLessThan(12.45); // spiegels steken ~0,3 m naar voren uit
    expect(s.x).toBeGreaterThan(2.5); expect(s.x).toBeLessThan(2.9); // incl. spiegels op armen
    expect(s.y).toBeGreaterThan(3.0); expect(s.y).toBeLessThan(3.25);
    expect(box.min.y).toBeGreaterThan(-1e-6);
  });
  it('heeft uv voor display/livery en vertexkleur voor de rest', () => {
    for (const k of ['display', 'livery']) expect(geos[k].attributes.uv).toBeDefined();
    for (const k of ['body', 'glass', 'lights']) expect(geos[k].attributes.color).toBeDefined();
  });
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  it('houdt de driehoeken per bus onder het budget', () => {
    const total = Object.values(geos).reduce((n, g) => n + tris(g), 0);
    expect(total).toBeLessThan(6500); // incl. interieur (~1700, alleen dichtbij getekend)
    expect(tris(createBusWheelGeometry()) * 4).toBeLessThan(1500);
  });
  it('lichtunits hebben vertexkleur met alpha (altijd = 1, nachtlicht = 0)', () => {
    const c = geos.lights.attributes.color;
    expect(c.itemSize).toBe(4);
    const alphas = new Set(); for (let i = 0; i < c.count; i++) alphas.add(c.getW(i));
    expect([...alphas].sort()).toEqual([0, 1]);
  });
  it('lights-materiaal heeft een nacht-uniform', () => {
    const m = busLightsMaterial();
    expect(m.userData.night.value).toBe(0);
    expect(m.vertexColors).toBe(true);
  });
  it('wiel: om de x-as, straal = BUS.wheelR, velg aan +x', () => {
    const g = createBusWheelGeometry(); g.computeBoundingBox();
    const b = g.boundingBox;
    expect(b.max.y).toBeCloseTo(BUS.wheelR, 1); expect(b.min.y).toBeCloseTo(-BUS.wheelR, 1);
    expect(b.max.x).toBeGreaterThan(-b.min.x);
  });
  it('deuren rechts (+x) en ruiten links zijn gevuld', () => {
    const pos = geos.glass.attributes.position; let right = 0, left = 0;
    for (let i = 0; i < pos.count; i++) { if (pos.getX(i) > 1.25) right++; if (pos.getX(i) < -1.25) left++; }
    expect(right).toBeGreaterThan(100); expect(left).toBeGreaterThan(100);
  });
});

describe('bus-mesh deurstanden', () => {
  it('heeft per deur een dicht-vlak (10+d) en een open-binnenkant (20+d)', () => {
    const geos = createBusGeometries(), seen = new Set();
    for (const k of ['body', 'glass', 'lights']) { const a = geos[k].attributes.dleaf; for (let i = 0; i < a.count; i++) seen.add(a.getX(i)); }
    for (const v of [10, 11, 20, 21]) expect(seen.has(v)).toBe(true);
  });
});
