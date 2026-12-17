import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildSpandoeken } from '../src/spandoek.js';
import { createAdAtlas } from '../src/adAtlas.js';
import { unpackCity } from '../src/lib/cityPack.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));

describe('spandoek bouw', () => {
  const ads = createAdAtlas({ dom: false });
  const scene = new THREE.Scene();
  const sp = buildSpandoeken(city, { ads });
  scene.add(sp.group);
  ads.build(scene);

  it('surfaces spandoek:<n> met formaat banner, 3:1, verwijzing naar het wereldvlak', () => {
    const list = sp.surfaces.list();
    expect(list.length).toBe(sp.items.length);
    expect(list.length).toBeGreaterThanOrEqual(11);
    for (const s of list) {
      expect(s.id).toMatch(/^spandoek:\d+$/); expect(s.format).toBe('banner');
      expect(s.width / s.height).toBeCloseTo(3, 1);
      expect(s.normal).toHaveLength(3); expect(s.position[1]).toBeGreaterThan(3);
    }
  });

  it('doeken in de gedeelde brede atlas (straat: 2 vlakken, gevel: 1), eigen mesh opgegaan', () => {
    expect(sp.group.getObjectByName('spandoeken')).toBeUndefined();
    const street = sp.items.filter((i) => i.kind === 'street').length, wall = sp.items.length - street;
    const src = ads.sources.find((s) => s.name === 'spandoek');
    expect(src.group).toBe('wide'); expect(src.quads).toBe(street * 2 + wall);
    expect(scene.getObjectByName('reclame-billboards').geometry.attributes.position.count).toBe(src.quads * 4);
  });

  it('kabels en roedes in reclame-frames (geen eigen mesh in de scène)', () => {
    expect(ads.frames ?? scene.getObjectByName('reclame-frames')).toBeTruthy();
  });

  it('wereldhoogte: onderkant straatdoek ~4 m, lifted gezet', () => {
    const it = sp.items.find((i) => i.kind === 'street');
    expect(it.y0).toBe(4);
    expect(scene.getObjectByName('reclame-billboards').geometry.userData.lifted).toBe(true);
  });
});
