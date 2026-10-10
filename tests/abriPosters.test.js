import { describe, it, expect } from 'vitest';
import { parseManifest, pickPosters, atlasLayout, coverCrop, stopId, PLACEHOLDERS, POSTER_ASPECT } from '../src/lib/abriPosters.js';

describe('parseManifest', () => {
  it('leest een array en {posters}, filtert extensies, paden en dubbelen', () => {
    expect(parseManifest(['a.jpg', 'b.PNG', 'c.webp', 'd.gif', 'a.jpg', '../x.jpg', 'sub/y.png', '.verborgen.jpg', 'e.jpeg'])).toEqual(['a.jpg', 'b.PNG', 'c.webp', 'e.jpeg']);
    expect(parseManifest({ posters: ['x.jpg', { file: 'y.png' }, 3, null] })).toEqual(['x.jpg', 'y.png']);
    expect(parseManifest('["z.webp"]')).toEqual(['z.webp']);
  });
  it('geeft [] bij ongeldige invoer', () => {
    expect(parseManifest('geen json')).toEqual([]);
    expect(parseManifest(null)).toEqual([]);
    expect(parseManifest({ foo: 1 })).toEqual([]);
  });
});

describe('pickPosters', () => {
  it('is deterministisch per halte en binnen bereik', () => {
    const a = pickPosters('Grote Markt@0,0', 7);
    expect(pickPosters('Grote Markt@0,0', 7)).toEqual(a);
    expect(a.front).toBeGreaterThanOrEqual(0); expect(a.front).toBeLessThan(7);
    expect(a.back).toBeGreaterThanOrEqual(0); expect(a.back).toBeLessThan(7);
  });
  it('voor en achter verschillen bij n >= 2; n = 1 en n = 0', () => {
    for (let i = 0; i < 200; i++) {
      const p = pickPosters(`halte${i}`, 2 + (i % 5));
      expect(p.front).not.toBe(p.back);
    }
    expect(pickPosters('x', 1)).toEqual({ front: 0, back: 0 });
    expect(pickPosters('x', 0)).toEqual({ front: -1, back: -1 });
  });
  it('spreidt over alle posters', () => {
    const seen = new Set();
    for (let i = 0; i < 300; i++) seen.add(pickPosters(`s${i}`, 6).front);
    expect(seen.size).toBe(6);
  });
  it('stopId is stabiel en afgerond', () => {
    expect(stopId({ name: 'Vismarkt', x: 10.4, z: -3.6 })).toBe('Vismarkt@10,-4');
  });
});

describe('atlasLayout', () => {
  it('vakken in posterverhouding, binnen de atlas, zonder overlap', () => {
    const L = atlasLayout(11);
    expect(L.cols * L.rows).toBeGreaterThanOrEqual(11);
    expect(L.slotW / L.slotH).toBeCloseTo(POSTER_ASPECT, 2);
    const rects = Array.from({ length: 11 }, (_, i) => L.rect(i));
    for (const r of rects) { expect(r.x + r.w).toBeLessThanOrEqual(L.width); expect(r.y + r.h).toBeLessThanOrEqual(L.height); }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
  });
  it('uv: v = 0 onderaan (flipY), eerste vak linksboven', () => {
    const L = atlasLayout(4);
    const uv = L.uv(0);
    expect(uv.u0).toBeGreaterThan(0); expect(uv.v1).toBeLessThan(1); expect(uv.v1).toBeGreaterThan(uv.v0);
    expect(L.uv(L.cols).v1).toBeLessThan(uv.v0 + 1e-9); // tweede rij ligt lager
  });
  it('verkleint om binnen maxSize te blijven', () => {
    const L = atlasLayout(64, { slotW: 1024, maxSize: 4096 });
    expect(L.width).toBeLessThanOrEqual(4096); expect(L.height).toBeLessThanOrEqual(4096);
  });
  it('vierkant-achtig', () => {
    const L = atlasLayout(16);
    expect(L.width / L.height).toBeGreaterThan(0.6); expect(L.width / L.height).toBeLessThan(1.7);
  });
});

describe('coverCrop', () => {
  it('snijdt een liggend beeld bij tot portret, gecentreerd', () => {
    const c = coverCrop(2000, 1000, 118.5, 175);
    expect(c.sh).toBe(1000); expect(c.sw / c.sh).toBeCloseTo(118.5 / 175, 5); expect(c.sx).toBeCloseTo((2000 - c.sw) / 2, 5);
  });
  it('snijdt een te hoog beeld boven en onder bij', () => {
    const c = coverCrop(100, 400, 1, 1);
    expect(c).toEqual({ sx: 0, sy: 150, sw: 100, sh: 100 });
  });
});

it('placeholders hebben tekst en kleuren', () => {
  expect(PLACEHOLDERS.length).toBeGreaterThanOrEqual(8);
  for (const p of PLACEHOLDERS) { expect(p.big).toBeTruthy(); expect(p.bg).toMatch(/^#/); }
});

import { manifestFromFiles } from '../src/lib/abriPosters.js';
describe('manifestFromFiles', () => {
  it('kiest webp boven jpg boven png bij dezelfde naam, sorteert, negeert index.json', () => {
    expect(manifestFromFiles(['b.png', 'a.png', 'a.webp', 'index.json', 'c.jpg', 'c.png', 'leesmij.txt'])).toEqual({ posters: ['a.webp', 'b.png', 'c.jpg'] });
  });
});
