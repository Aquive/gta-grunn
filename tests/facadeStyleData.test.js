import { describe, it, expect } from 'vitest';
import {
  encodeStyles, decodeStyles, applyFacadeStyles, calibrateWall, photoFacadeChoice, frameHex, accentHex, photoLayout, groundWithPhoto, scaleCode,
} from '../src/lib/facadeStyleData.js';
import { hexToLab } from '../src/lib/facadeStyle.js';
import { facadeChoice, assignFacades } from '../src/lib/facadePalette.js';
import { layoutPlane } from '../src/lib/facadeLayout.js';

const rec = { w: '#7f5846', m: 'brick', t: 'red', s: 'coarse', g: 0, c: 0.8, a: '#e8e4dc', f: 'green', fh: '#2a3f33', bays: 3, bw: 2.4, fl: 3.3, ar: 1.8, wc: 0.8, shop: 1, sc: 0.9 };

describe('facade-styles.json', () => {
  it('heen en terug, kapotte records vallen af', () => {
    const o = encodeStyles({ 1: rec, 2: { w: 'rood' } });
    const m = decodeStyles(JSON.parse(JSON.stringify(o)));
    expect(m.size).toBe(1);
    expect(m.get('1')).toEqual(rec);
    expect(decodeStyles({ v: 99, b: {} }).size).toBe(0);
    expect(decodeStyles(null).size).toBe(0);
  });
  it('koppelt records aan panden', () => {
    const b = [{ id: '1' }, { id: '3' }];
    expect(applyFacadeStyles(b, new Map([['1', rec]]))).toBe(1);
    expect(b[0].ps).toBe(rec);
    expect(b[1].ps).toBeUndefined();
  });
});

describe('afgeleide generatorparameters', () => {
  it('kalibratie maakt lichter en iets verzadigder, met behoud van toon', () => {
    const a = hexToLab('#7f5846'), b = hexToLab(calibrateWall('#7f5846'));
    expect(b[0]).toBeGreaterThan(a[0]);
    expect(Math.hypot(b[1], b[2])).toBeGreaterThan(Math.hypot(a[1], a[2]));
    expect(Math.abs(Math.atan2(b[2], b[1]) - Math.atan2(a[2], a[1]))).toBeLessThan(0.05);
  });
  it('fotokleur wint in facadeChoice en schuift niet bij buren; lage zekerheid → palet', () => {
    const fp = [[0, 0], [5, 0], [5, 5], [0, 5], [0, 0]];
    const a = { id: 'a', bouwjaar: 1900, footprint: fp, ps: rec }, b = { id: 'b', bouwjaar: 1900, footprint: fp.map(([x, z]) => [x + 5, z]), ps: rec };
    const ch = facadeChoice(a);
    expect(ch.source).toBe('photo');
    expect(ch.material).toBe('brick');
    const m = assignFacades([a, b]);
    expect(m.get('b').hex).toBe(m.get('a').hex);
    expect(facadeChoice({ id: 'a', bouwjaar: 1900, ps: { ...rec, c: 0.2 } }).source).not.toBe('photo');
    expect(photoFacadeChoice({ ...rec, m: 'plaster' }).material).toBe('plaster');
    expect(photoFacadeChoice({ ...rec, m: 'stone' }).material).toBe('plaster');
  });
  it('straatref-spec (sr/sa) en laag 1: kleur zoals bedoeld, niet kalibreren; gemeten fotokleur wel', () => {
    expect(photoFacadeChoice({ ...rec, sr: 1 }).hex).toBe(rec.w);
    expect(photoFacadeChoice({ ...rec, l1: 1 }).hex).toBe(rec.w);
    expect(photoFacadeChoice(rec).hex).not.toBe(rec.w);
    expect(accentHex({ ...rec, sa: 1 })).toBe(rec.a);
    expect(accentHex(rec)).not.toBe(rec.a);
    expect(accentHex({ ...rec, a: '#303030', sa: 1 })).toBeNull();
  });
  it('kozijn-, accent- en schaalcodes', () => {
    expect(frameHex(rec)).toBe('#2f4a3a');
    expect(frameHex({ ...rec, f: 'colour' })).toBeNull();
    expect(accentHex(rec)).toMatch(/^#/);
    expect(accentHex({ ...rec, a: '#303030' })).toBeNull();
    expect(scaleCode(rec)).toBe(2);
    expect(scaleCode({ ...rec, m: 'plaster' })).toBe(0);
  });
  it('indeling: aswijdte/verdieping alleen bij zekerheid en plausibele maat; pui bijsturen', () => {
    expect(photoLayout(rec)).toEqual({ bayW: 2.4, floorH: 3.3, shop: true });
    expect(photoLayout({ ...rec, wc: 0.3, sc: 0.3 })).toEqual({ bayW: null, floorH: null, shop: null });
    expect(photoLayout({ ...rec, c: 0.2 })).toEqual({ bayW: null, floorH: null, shop: null });
    expect(photoLayout({ ...rec, bw: 9, fl: 1.5 }).bayW).toBeNull();
    expect(photoLayout({ ...rec, shop: 0, sc: 0.9 }).shop).toBe(false);
    expect(groundWithPhoto(0, 'S03', true)).toBe(1);
    expect(groundWithPhoto(0, 'S08', true)).toBe(2);
    expect(groundWithPhoto(2, 'S08', false)).toBe(0);
    expect(groundWithPhoto(4, 'S08', false)).toBe(4);
    expect(groundWithPhoto(1, 'S03', null)).toBe(1);
  });
  it('layoutPlane gebruikt gemeten aswijdte en verdiepingshoogte', () => {
    const plane = { len: 12, eave: 14 };
    const base = layoutPlane(plane, { style: 'S03', gType: 0, id: 'x' });
    const ph = layoutPlane(plane, { style: 'S03', gType: 0, id: 'x', bayW: 2, floorH: 2.6 });
    expect(ph.nBays).toBe(6);
    expect(ph.floors).toBeGreaterThan(base.floors);
    expect(layoutPlane(plane, { style: 'S03', gType: 0, id: 'x', bayW: null, floorH: null })).toEqual(base);
  });
});

describe('kalibratie koele zweem', () => {
  it('blauwgrijs wordt neutraler, niet blauwer', () => {
    const a = hexToLab('#435861'), b = hexToLab(calibrateWall('#435861'));
    expect(Math.hypot(b[1], b[2])).toBeLessThan(Math.hypot(a[1], a[2]));
  });
});

describe('baksteen nooit grijs', () => {
  it('grijze/paarse baksteen krijgt een warme toon; rode blijft rood', async () => {
    const { warmBrick } = await import('../src/lib/facadeStyleData.js');
    const g = hexToLab(warmBrick('#585052'));
    expect(Math.hypot(g[1], g[2])).toBeGreaterThanOrEqual(8.5);
    expect(g[2]).toBeGreaterThan(0);
    expect(warmBrick('#a8523a')).toBe('#a8523a');
  });
});
