import { describe, it, expect } from 'vitest';
import {
  srgbToLab, labToSrgb, labToHex, hexToLab, deltaE, kmeansLab, toLab, wallAndAccent, windowMask, wallTexture,
  classifyMaterial, frameClass, windowLayout, runs, analyzeFacade, styleRecord, mergeRecords,
} from '../src/lib/facadeStyle.js';

const PPM = 20;
const hexRgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));

/** Rechtgetrokken testgevel: muur (met optionele voegen), raamrooster met kozijnen, optionele winkelpui. */
function facade({ w = 10, h = 12, wall = '#a8523a', joint = null, jointEvery = 3, glass = '#1c2228', frame = '#f2efe8', bays = 3, floors = 3,
  floorH = 3, groundH = 3.5, winW = 1.1, winH = 1.8, shop = false, sky = 0, noise = 0 } = {}) {
  const W = Math.round(w * PPM), H = Math.round(h * PPM);
  const rgba = new Uint8Array(W * H * 4);
  const put = (x, y, c) => { const i = (y * W + x) * 4; rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = 255; };
  const cw = hexRgb(wall), cj = joint && hexRgb(joint), cg = hexRgb(glass), cf = hexRgb(frame), sk = [150, 185, 225];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bay = w / bays;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ym = (H - y - 0.5) / PPM, xm = (x + 0.5) / PPM;
    let c = cj && y % jointEvery === 0 ? cj : cw;
    if (noise) c = c.map((v) => Math.max(0, Math.min(255, v + (rnd() - 0.5) * noise)));
    if (y < sky * PPM) c = sk;
    // ramen per verdieping
    for (let f = 0; f < floors; f++) {
      const y0 = groundH + f * floorH + (floorH - winH) / 2;
      if (ym < y0 - 0.1 || ym > y0 + winH + 0.1) continue;
      const k = Math.floor(xm / bay), cx = (k + 0.5) * bay;
      if (Math.abs(xm - cx) > winW / 2 + 0.1) continue;
      c = Math.abs(xm - cx) > winW / 2 || ym < y0 || ym > y0 + winH ? cf : cg;
    }
    if (shop && ym > 0.3 && ym < 3 && xm > 0.4 && xm < w - 0.4) c = cg;
    put(x, y, c);
  }
  return { rgba, W, H, ppm: PPM };
}

describe('kleurconversie', () => {
  it('sRGB ↔ Lab heen en terug', () => {
    for (const hex of ['#a8523a', '#f2efe8', '#2f4a3a', '#000000', '#ffffff']) {
      const lab = hexToLab(hex);
      expect(deltaE(labToSrgb(...lab), hexRgb(hex))).toBeLessThan(2);
    }
    expect(srgbToLab(255, 255, 255)[0]).toBeCloseTo(100, 0);
    expect(labToHex([50, 0, 0])).toMatch(/^#7[45-9]7[45-9]7[45-9]$/);
  });
  it('k-means splitst twee duidelijke kleuren', () => {
    const s = new Float32Array([20, 0, 0, 21, 1, 0, 80, 5, 5, 81, 4, 6, 79, 5, 5]);
    const km = kmeansLab(s, 2);
    expect(km.counts.sort()).toEqual([2, 3]);
  });
  it('runs dicht korte gaten en laat korte runs vallen', () => {
    const on = [1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1];
    expect(runs(on.length, (i) => on[i] === 1, { gap: 2, min: 2 })).toEqual([[0, 5], [12, 15]]);
  });
});

describe('muurkleur en accent', () => {
  it('mediaan van de muur, niet van ramen/kozijnen/lucht', () => {
    const f = facade({ wall: '#a8523a', sky: 0.8, noise: 18 });
    const img = toLab(f.rgba, f.W, f.H);
    const { wall } = wallAndAccent(img);
    expect(deltaE(wall, hexToLab('#a8523a'))).toBeLessThan(4);
  });
  it('witte kozijnen worden accent', () => {
    const f = facade({ wall: '#8e3f2f', frame: '#f2efe8', winW: 1.6, winH: 2.2 });
    const r = wallAndAccent(toLab(f.rgba, f.W, f.H));
    expect(r.accent).not.toBeNull();
    expect(r.accent[0]).toBeGreaterThan(85);
  });
  it('gevel met meer glas dan muur: muur blijft de muur', () => {
    const f = facade({ wall: '#efebe2', bays: 4, winW: 2.0, winH: 2.4, floors: 3 });
    const { wall } = wallAndAccent(toLab(f.rgba, f.W, f.H));
    expect(wall[0]).toBeGreaterThan(85);
  });
});

describe('materiaalclassificatie', () => {
  it('kleur + textuur → klasse', () => {
    expect(classifyMaterial(hexToLab('#a8523a'), { hf: 0.2 })).toMatchObject({ mat: 'brick', tone: 'red' });
    expect(classifyMaterial(hexToLab('#5e3b31'), { hf: 0.2 })).toMatchObject({ mat: 'brick', tone: 'brown' });
    expect(classifyMaterial(hexToLab('#b89a6a'), { hf: 0.2 })).toMatchObject({ mat: 'brick', tone: 'yellow' });
    expect(classifyMaterial(hexToLab('#3a3836'), { hf: 0.2 })).toMatchObject({ mat: 'brick', tone: 'dark' });
    expect(classifyMaterial(hexToLab('#f0ece4'), { hf: 0.04 })).toMatchObject({ mat: 'plaster', tone: 'white' });
    expect(classifyMaterial(hexToLab('#e6dcc4'), { hf: 0.04 })).toMatchObject({ mat: 'plaster', tone: 'cream' });
    expect(classifyMaterial(hexToLab('#c9d1d3'), { hf: 0.04 })).toMatchObject({ mat: 'plaster' });
    expect(classifyMaterial(hexToLab('#8f8f8a'), { hf: 0.1 })).toMatchObject({ mat: 'stone', tone: 'grey' });
    expect(classifyMaterial(hexToLab('#7a7d7f'), { hf: 0.1, glassFrac: 0.8 })).toMatchObject({ mat: 'glass' });
  });
  it('steenschaal uit de hoogfrequente energie', () => {
    expect(classifyMaterial(hexToLab('#a8523a'), { hf: 0.05 }).scale).toBe('fine');
    expect(classifyMaterial(hexToLab('#a8523a'), { hf: 0.18 }).scale).toBe('normal');
    expect(classifyMaterial(hexToLab('#a8523a'), { hf: 0.4 }).scale).toBe('coarse');
  });
  it('voegen geven meer textuur dan effen pleister, liggend (anisotropie > 1)', () => {
    const brick = facade({ wall: '#a8523a', joint: '#c08870', jointEvery: 2 });
    const plaster = facade({ wall: '#efebe2', noise: 4 });
    const lb = toLab(brick.rgba, brick.W, brick.H), lp = toLab(plaster.rgba, plaster.W, plaster.H);
    const tb = wallTexture(lb, wallAndAccent(lb).wall), tp = wallTexture(lp, wallAndAccent(lp).wall);
    expect(tb.hf).toBeGreaterThan(tp.hf * 3);
    expect(tb.aniso).toBeGreaterThan(2);
  });
  it('kozijnklassen', () => {
    expect(frameClass(hexToLab('#f2efe8'))).toBe('white');
    expect(frameClass(hexToLab('#2f4a3a'))).toBe('green');
    expect(frameClass(hexToLab('#202124'))).toBe('dark');
    expect(frameClass(hexToLab('#e2d6b4'))).toBe('cream');
  });
});

describe('raamtelling', () => {
  it('telt raamassen, verdiepingen, aswijdte en raamverhouding', () => {
    const f = facade({ w: 12, h: 13, bays: 4, floors: 3, floorH: 3.2, winW: 1.2, winH: 2.0 });
    const img = toLab(f.rgba, f.W, f.H);
    const wall = wallAndAccent(img).wall;
    const w = windowLayout(windowMask(img, wall), img.ok, f.W, f.H, PPM);
    expect(w.bays).toBe(4);
    expect(w.floors).toBe(3);
    expect(w.bayW).toBeCloseTo(3, 0);
    expect(w.floorH).toBeCloseTo(3.2, 0);
    expect(w.ar).toBeGreaterThan(1.3);
    expect(w.ar).toBeLessThan(2.1);
    expect(w.conf).toBeGreaterThan(0.7);
    expect(w.shop).toBe(false);
  });
  it('herkent een winkelpui op de begane grond', () => {
    const f = facade({ w: 9, h: 12, shop: true, bays: 3 });
    const img = toLab(f.rgba, f.W, f.H);
    const w = windowLayout(windowMask(img, wallAndAccent(img).wall), img.ok, f.W, f.H, PPM);
    expect(w.shop).toBe(true);
    expect(w.bays).toBe(3);
  });
  it('blinde muur: geen ramen, zekerheid 0', () => {
    const f = facade({ floors: 0, noise: 10 });
    const img = toLab(f.rgba, f.W, f.H);
    const w = windowLayout(windowMask(img, wallAndAccent(img).wall), img.ok, f.W, f.H, PPM);
    expect(w.bays).toBe(0);
    expect(w.conf).toBe(0);
  });
});

describe('analyse → record', () => {
  it('rode baksteen met witte kozijnen en 3 assen', () => {
    const f = facade({ wall: '#a8523a', joint: '#c08870', jointEvery: 3, noise: 10, bays: 3, floors: 2, h: 10, winW: 1.2, winH: 2 });
    const r = analyzeFacade(f);
    const rec = styleRecord(r);
    expect(rec.m).toBe('brick');
    expect(rec.t).toBe('red');
    expect(rec.f).toBe('white');
    expect(rec.bays).toBe(3);
    expect(rec.c).toBeGreaterThan(0.5);
    expect(Object.values(rec).every((v) => typeof v === 'number' || typeof v === 'string')).toBe(true);
  });
  it('ongedekte pixels tellen niet mee', () => {
    const f = facade({ wall: '#efebe2', noise: 4 });
    const valid = new Uint8Array(f.W * f.H).fill(1);
    for (let i = 0; i < f.W * f.H; i++) if (i % f.W < f.W / 2) { valid[i] = 0; f.rgba[i * 4] = 0; f.rgba[i * 4 + 1] = 0; f.rgba[i * 4 + 2] = 255; }
    const r = analyzeFacade({ ...f, valid });
    expect(r.mat).toBe('plaster');
  });
  it('samenvoegen: kleur van de zekerste, ritme van de beste raammeting', () => {
    const m = mergeRecords([
      { w: '#111111', c: 0.3, _area: 50, bays: 2, wc: 0.9, shop: 0, sc: 0.2 },
      { w: '#a8523a', c: 0.9, _area: 60, bays: 5, wc: 0.5, shop: 1, sc: 0.8 },
    ]);
    expect(m).toMatchObject({ w: '#a8523a', bays: 2, wc: 0.9, shop: 1, sc: 0.8 });
    expect(m._area).toBeUndefined();
  });
});

describe('twee panden in één beeld', () => {
  it('links wit, rechts rode baksteen: grote splitsing en lage kleurzekerheid', async () => {
    const { halfSplit } = await import('../src/lib/facadeStyle.js');
    const a = facade({ w: 6, wall: '#f0ece4', bays: 2 }), b = facade({ w: 6, wall: '#a8523a', bays: 2 });
    const W = a.W + b.W, H = a.H, rgba = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) { rgba.set(a.rgba.subarray(y * a.W * 4, (y + 1) * a.W * 4), y * W * 4); rgba.set(b.rgba.subarray(y * b.W * 4, (y + 1) * b.W * 4), (y * W + a.W) * 4); }
    expect(halfSplit(toLab(rgba, W, H))).toBeGreaterThan(25);
    const one = facade({ w: 12, wall: '#a8523a', bays: 4 });
    expect(halfSplit(toLab(one.rgba, one.W, one.H))).toBeLessThan(5);
    expect(analyzeFacade({ rgba, W, H, ppm: PPM }).colorConf).toBeLessThan(analyzeFacade(one).colorConf * 0.5);
  });
});

describe('schaduwcorrectie', () => {
  it('donkere blauwe zweem met witreferentie wordt lichter en warmer', async () => {
    const { shadeCorrect } = await import('../src/lib/facadeStyle.js');
    const r = shadeCorrect([25, 4, -8], [60, -1, -7]);
    expect(r.applied).toBe(true);
    expect(r.wall[0]).toBeGreaterThan(30);
    expect(r.wall[2]).toBeGreaterThan(-2);
    expect(shadeCorrect([50, 20, 20], [92, 0, 6]).applied).toBe(false); // zon, crème referentie: niets doen
    expect(shadeCorrect([50, 20, 20], null).applied).toBe(false);
  });
  it('rode baksteen in de schaduw (donker, blauw) met witte kozijnen → weer rood', () => {
    const f = facade({ wall: '#4a3036', frame: '#9aa0ac', glass: '#101418', bays: 3, floors: 2, h: 10, winW: 1.3, winH: 2.1, noise: 6 });
    const r = analyzeFacade(f);
    expect(r.shaded).toBe(true);
    expect(r.wall[0]).toBeGreaterThan(r.measured[0]);
    expect(r.frame.cls).toBe('white');
  });
});
