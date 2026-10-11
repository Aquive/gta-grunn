import { describe, it, expect } from 'vitest';
import { drawSignsAtlas } from '../src/lib/signDraw.js';

describe('drawSignsAtlas', () => {
  it('vult het ijzervlak en tekent borden via de 2D-context', () => {
    const calls = [];
    const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push([k, a]); return { width: 10, actualBoundingBoxAscent: 5, actualBoundingBoxDescent: 0 }; }), set: (t, k, v) => { t[k] = v; return true; } });
    drawSignsAtlas(g, { iron: { x: 1, y: 2, size: 32, color: '#1b1b1b' }, items: [{ x: 0, y: 64, cw: 128, ch: 40, text: 'Test', style: { shape: 'rect', bg: '#fff', fg: '#000', weight: 600, fontFamily: 'sans-serif', tracking: 0, caps: 'none' }, wM: 2, hM: 0.6 }] });
    expect(calls[0]).toEqual(['fillRect', [1, 2, 32, 32]]);
    expect(calls.some((c) => c[0] === 'fillText' && c[1][0] === 'Test')).toBe(true);
  });
});
