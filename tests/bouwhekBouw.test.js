import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildBouwhek, panelGeometry } from '../src/bouwhek.js';
import { createAdAtlas } from '../src/adAtlas.js';
import { BOUWHEK_SITES } from '../src/lib/bouwhek.js';

const city = JSON.parse(readFileSync('public/city.json', 'utf8'));
const okSite = { classAt: () => 'verhard', inBuilding: () => false, inWater: () => false };

describe('bouwhek bouw', () => {
  const ads = createAdAtlas({ dom: false });
  const scene = new THREE.Scene();
  const bh = buildBouwhek(city, { ads, site: okSite });
  scene.add(bh.group);
  ads.build(scene);

  it('surfaces bouwhek:<n>:<k>, type bouwhek_doek, formaat en verhouding kloppen', () => {
    const list = [...bh.surfaces.banner.list(), ...bh.surfaces.billboard.list()];
    expect(list.length).toBe(bh.count);
    expect(bh.count).toBeGreaterThanOrEqual(BOUWHEK_SITES.length * 2);
    for (const s of list) {
      expect(s.id).toMatch(/^bouwhek:\d+:\d$/); expect(s.type).toBe('bouwhek_doek');
      expect(s.width / s.height).toBeCloseTo(s.format === 'banner' ? 3 : 16 / 9, 1);
      expect(s.position[1]).toBeGreaterThan(0.5); expect(s.position[1]).toBeLessThan(2);
    }
    expect(ads.surfaces().filter((s) => s.id.startsWith('bouwhek:')).length).toBe(bh.count);
  });

  it('doeken op de gedeelde brede atlas; eigen doekmeshes opgegaan, lifted gezet', () => {
    expect(bh.group.getObjectByName('bouwhek-doeken-banner')).toBeUndefined();
    const quads = ads.sources.filter((s) => s.name.startsWith('bouwhek-')).reduce((a, s) => a + s.quads, 0);
    expect(quads).toBe(bh.count);
    expect(ads.sources.find((s) => s.name === 'bouwhek-banner').group).toBe('wide');
    expect(scene.getObjectByName('reclame-billboards').geometry.userData.lifted).toBe(true);
  });

  it('panelen: één botsingsring per paneel; paneelgeometrie is 3,5 x 2 m', () => {
    const panels = bh.plan.sites.reduce((a, s) => a + s.panels.length, 0);
    expect(bh.collisionPolygons.length).toBe(panels);
    const bb = new THREE.Box3().setFromBufferAttribute(panelGeometry().attributes.position);
    expect(bb.max.x - bb.min.x).toBeCloseTo(3.5, 2); expect(bb.max.y).toBeCloseTo(2, 2);
  });
});
