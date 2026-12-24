// Afstands- en frustumculling van de kerstsfeer: één draw call per mesh, maar alleen de driehoeken van zichtbare cellen.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { unpackCity } from '../src/lib/cityPack.js';
import { createKerstsfeer } from '../src/kerstsfeer.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
const cam = (x, z, yaw) => {
  const c = new THREE.PerspectiveCamera(60, 16 / 9, 1, 1500);
  c.position.set(x, 3, z); c.rotation.set(0, yaw, 0); c.updateMatrixWorld();
  return c;
};

describe('kerstsfeer culling', () => {
  const scene = new THREE.Group();
  const k = createKerstsfeer({ scene, city, search: '?kerst=1', groundAt: () => 0 });
  const date = { y: 2026, m: 12, d: 18 };
  it('zonder camera alles, met camera in de Herestraat veel minder; kerst-decor blijft één mesh', () => {
    k.update({ date, night: 1 });
    const all = k.stats();
    const decorAll = all['kerst-decor'].drawn;
    expect(decorAll).toBe(all['kerst-decor'].total);
    expect(decorAll).toBeGreaterThan(50000);
    k.update({ date, night: 1, camera: cam(20, 150, Math.PI) });
    const near = k.stats();
    expect(near['kerst-decor'].drawn).toBeGreaterThan(0);
    expect(near['kerst-decor'].drawn).toBeLessThan(decorAll * 0.4);
    expect(near['kerst-lampjes'].drawn).toBeLessThan(all['kerst-lampjes'].total);
    expect(scene.getObjectByName('kerst-decor').geometry.drawRange.count).toBe(near['kerst-decor'].drawn * 3);
  });
  it('ver buiten de stad: niets (en geen draw)', () => {
    k.update({ date, night: 1, camera: cam(-3000, -3000, 0) });
    expect(k.stats()['kerst-decor'].drawn).toBe(0);
    expect(scene.getObjectByName('kerst-decor').visible).toBe(false);
  });
});
