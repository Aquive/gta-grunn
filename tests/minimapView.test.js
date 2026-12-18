import { describe, it, expect } from 'vitest';
import { mapRotation, projectMinimap, insideDisc, cacheSize, cacheStale, cacheBox } from '../src/lib/minimapView.js';

const close = (a, b) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
describe('minimapView', () => {
  it('noord boven: geen draaiing, x = oost, z = zuid', () => {
    expect(mapRotation(1.2, true)).toBe(0);
    close(projectMinimap(10, -20, 1.2, true, 2), [20, -40]);
  });
  it('draaiend: wat recht vooruit ligt staat boven', () => {
    // heading 0 = noord (−z): vooruit is −z → boven
    close(projectMinimap(0, -10, 0, false, 1), [0, -10]);
    // heading π/2 = oost (+x): vooruit (+x) → boven
    close(projectMinimap(10, 0, Math.PI / 2, false, 1), [0, -10]);
    expect(mapRotation(0.5, false)).toBe(-0.5);
  });
  it('komt overeen met ctx.rotate(−heading) (zoals de oude minimap)', () => {
    const h = 0.7, dx = 13, dz = -4, c = Math.cos(h), s = Math.sin(h);
    close(projectMinimap(dx, dz, h, false, 1), [dx * c + dz * s, -dx * s + dz * c]);
  });
  it('insideDisc met rand', () => {
    expect(insideDisc(0, 99, 100)).toBe(true);
    expect(insideDisc(0, 99, 100, 5)).toBe(false);
  });
  it('cache: pas opnieuw buiten de marge of bij andere zoom/maat', () => {
    const size = 400, scale = 1;
    const c = { cx: 0, cz: 0, scale, size: cacheSize(size) };
    expect(cacheSize(400)).toBe(800);
    expect(cacheStale(null, 0, 0, scale, size)).toBe(true);
    expect(cacheStale(c, 150, -150, scale, size)).toBe(false);
    expect(cacheStale(c, 199, 0, scale, size)).toBe(true);
    expect(cacheStale(c, 0, 0, 2, size)).toBe(true);
    expect(cacheStale(c, 0, 0, scale, 300)).toBe(true);
    expect(cacheBox(c)).toEqual({ minX: -400, maxX: 400, minZ: -400, maxZ: 400 });
  });
});
