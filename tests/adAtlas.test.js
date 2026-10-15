import { describe, it, expect } from 'vitest';
import { FORMATS, ATLAS_GROUPS, atlasGroupOf, gridLayout, packAtlas, fitRect, coverCrop } from '../src/lib/adAtlas.js';
import { atlasLayout, POSTER_ASPECT } from '../src/lib/abriPosters.js';

const overlap = (a, b) => !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);

describe('FORMATS (§4)', () => {
  it('slotmaten en verhoudingen', () => {
    expect(FORMATS.poster_abri.slot).toEqual([512, 756]);
    expect(FORMATS.poster_abri.aspect).toBeCloseTo(1185 / 1750, 6);
    expect(FORMATS.billboard.slot).toEqual([1024, 576]);
    expect(FORMATS.banner.aspect).toBeCloseTo(3, 6);
    for (const [k, f] of Object.entries(FORMATS)) expect(f.slot[0] / f.slot[1], k).toBeCloseTo(f.aspect, 2);
  });
  it('elk formaat valt in precies één van hooguit twee atlasgroepen (§13.1)', () => {
    expect(Object.keys(ATLAS_GROUPS).length).toBeLessThanOrEqual(2);
    for (const k of Object.keys(FORMATS)) {
      const hits = Object.values(ATLAS_GROUPS).filter((g) => g.includes(k));
      expect(hits.length, k).toBe(1);
      expect(ATLAS_GROUPS[atlasGroupOf(k)]).toContain(k);
    }
    expect(atlasGroupOf('bestaat-niet')).toBe(null);
  });
});

describe('gridLayout', () => {
  it('is gelijk aan de oude abri-atlasLayout', () => {
    for (const [n, slotW] of [[2, 1024], [11, 384], [64, 1024]]) {
      const a = gridLayout(n, { aspect: POSTER_ASPECT, slotW }), b = atlasLayout(n, { slotW });
      expect([a.cols, a.rows, a.width, a.height]).toEqual([b.cols, b.rows, b.width, b.height]);
      expect(a.uv(n - 1)).toEqual(b.uv(n - 1));
    }
  });
});

describe('packAtlas', () => {
  it('één formaat = één raster, zoals gridLayout', () => {
    const P = packAtlas([{ format: 'poster_abri', count: 2 }], { scale: 2 });
    const G = gridLayout(2, { aspect: FORMATS.poster_abri.aspect, slotW: 1024 });
    expect([P.width, P.height]).toEqual([G.width, G.height]);
    expect(P.rect('poster_abri', 1)).toEqual(G.rect(1));
  });
  it('meerdere formaten onder elkaar, zonder overlap, binnen 4096²', () => {
    const P = packAtlas([{ format: 'poster_abri', count: 7 }, { format: 'poster_small', count: 12 }, { format: 'flag', count: 3 }]);
    const rects = [];
    for (const [f, n] of [['poster_abri', 7], ['poster_small', 12], ['flag', 3]]) for (let i = 0; i < n; i++) rects.push(P.rect(f, i));
    for (const r of rects) { expect(r.x + r.w).toBeLessThanOrEqual(P.width); expect(r.y + r.h).toBeLessThanOrEqual(P.height); }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) expect(overlap(rects[i], rects[j])).toBe(false);
    expect(P.width).toBeLessThanOrEqual(4096); expect(P.height).toBeLessThanOrEqual(4096);
    const s = P.slot('poster_small'); expect(s.w / s.h).toBeCloseTo(2 / 3, 1);
  });
  it('verkleint de slots als het niet past', () => {
    const P = packAtlas([{ format: 'billboard', count: 40 }], { maxSize: 4096 });
    expect(P.width).toBeLessThanOrEqual(4096); expect(P.height).toBeLessThanOrEqual(4096);
    expect(P.slot('billboard').w).toBeLessThan(1024);
  });
  it('uv: v = 0 onderaan, binnen [0,1]', () => {
    const P = packAtlas([{ format: 'banner', count: 3 }]);
    const uv = P.uv('banner', 0);
    expect(uv.u0).toBeGreaterThan(0); expect(uv.u1).toBeLessThanOrEqual(1); expect(uv.v1).toBeGreaterThan(uv.v0); expect(uv.v1).toBeLessThan(1);
  });
  it('eigen key/slotW/aspect: zelfde formaat in twee rasters, vrije kopstrook, planken naast elkaar', () => {
    const P = packAtlas([
      { key: 'abri', format: 'poster_abri', count: 2, slotW: 1024 },
      { key: 'party', format: 'poster_small', count: 8, slotW: 384 },
      { key: 'lp', format: 'poster_small', count: 8, slotW: 192 },
      { key: 'band', format: 'poster_small', count: 1, slotW: 1152, aspect: 11 },
    ]);
    expect(P.slot('party').w).toBe(384); expect(P.slot('lp').w).toBe(192); // niet verkleind
    expect(P.slot('band').w / P.slot('band').h).toBeCloseTo(11, 0);
    const rects = [];
    for (const [k, n] of [['abri', 2], ['party', 8], ['lp', 8], ['band', 1]]) for (let i = 0; i < n; i++) rects.push(P.rect(k, i));
    for (const r of rects) { expect(r.x + r.w).toBeLessThanOrEqual(P.width); expect(r.y + r.h).toBeLessThanOrEqual(P.height); }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) expect(overlap(rects[i], rects[j])).toBe(false);
    expect(P.width * P.height).toBeLessThan(4096 * 4096 / 2); // planken: niet alles onder elkaar in een hoge strook
  });
  it('onbekend formaat of index buiten bereik → null', () => {
    const P = packAtlas([{ format: 'square', count: 1 }]);
    expect(P.rect('banner', 0)).toBe(null); expect(P.rect('square', 1)).toBe(null);
  });
});

describe('fitRect', () => {
  it('cover vult het vak en snijdt gecentreerd bij (= coverCrop)', () => {
    const f = fitRect(2000, 1000, 100, 150, 'cover');
    expect({ sx: f.sx, sy: f.sy, sw: f.sw, sh: f.sh }).toEqual(coverCrop(2000, 1000, 100, 150));
    expect([f.dx, f.dy, f.dw, f.dh]).toEqual([0, 0, 100, 150]);
  });
  it('contain toont het hele beeld, gecentreerd met randen', () => {
    const f = fitRect(2000, 1000, 100, 150, 'contain');
    expect([f.sx, f.sy, f.sw, f.sh]).toEqual([0, 0, 2000, 1000]);
    expect(f.dw).toBe(100); expect(f.dh).toBe(50); expect(f.dy).toBe(50);
  });
  it('stretch rekt uit; onbekende fit valt terug op contain', () => {
    expect(fitRect(10, 20, 30, 30, 'stretch')).toEqual({ sx: 0, sy: 0, sw: 10, sh: 20, dx: 0, dy: 0, dw: 30, dh: 30 });
    expect(fitRect(10, 20, 30, 30, 'raar')).toEqual(fitRect(10, 20, 30, 30, 'contain'));
  });
});
