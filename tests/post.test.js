import { describe, it, expect } from 'vitest';
import { parsePostParam, postConfig, postSizes, linearDepthReversed, postStrengths, postPassCount, nextQuality, aoRotationIndex, aoSampleWeight, POST_TUNING, POST_LEVELS } from '../src/lib/post.js';

describe('post: niveaus en URL', () => {
  it('volgt de kwaliteit zonder ?post', () => {
    expect(postConfig('hoog', parsePostParam(null))).toEqual(POST_LEVELS.hoog);
    expect(postConfig('standaard', parsePostParam(''))).toEqual({ ao: true, bloom: false, agx: true, cas: true, msaa: 0 });
    expect(postConfig('laag', null)).toBeNull();
    expect(postConfig('onbekend', null)).toEqual(POST_LEVELS.hoog);
  });
  it('?post=0 is de oude directe render, ook op hoog', () => {
    expect(postConfig('hoog', parsePostParam('0'))).toBeNull();
    expect(postConfig('hoog', parsePostParam('off'))).toBeNull();
  });
  it('?post=<lijst> zet alleen de genoemde stappen aan, ook op laag', () => {
    expect(postConfig('laag', parsePostParam('ao,cas'))).toEqual({ ao: true, bloom: false, agx: false, cas: true, msaa: 0 });
    expect(parsePostParam('ao,bloom,agx,cas,msaa')).toEqual(POST_LEVELS.hoog);
    expect(parsePostParam('onzin')).toEqual({ off: true });
    expect(parsePostParam('standaard')).toEqual(POST_LEVELS.standaard);
  });
  it('kwaliteit loopt rond: hoog → standaard → laag → hoog', () => {
    expect(nextQuality('hoog')).toBe('standaard');
    expect(nextQuality('standaard')).toBe('laag');
    expect(nextQuality('laag')).toBe('hoog');
  });
  it('telt de volledige-schermpasses (begroting ≤ 6)', () => {
    expect(postPassCount(null)).toBe(0);
    expect(postPassCount(POST_LEVELS.standaard)).toBe(4);
    expect(postPassCount(POST_LEVELS.hoog)).toBe(6);
  });
});

describe('post: maten en diepte', () => {
  it('canvas op volle basisratio, scène op dynRes-schaal', () => {
    expect(postSizes(1280, 720, 2, 1)).toEqual({ ow: 2560, oh: 1440, w: 2560, h: 1440 });
    expect(postSizes(1280, 720, 2, 0.7)).toEqual({ ow: 2560, oh: 1440, w: 1792, h: 1008 });
    expect(postSizes(0, 0, 1, 0.01)).toEqual({ ow: 1, oh: 1, w: 1, h: 1 });
  });
  it('omgekeerde diepte: 1 = near, 0 = far', () => {
    expect(linearDepthReversed(1, 1, 1500)).toBeCloseTo(1);
    expect(linearDepthReversed(0, 1, 1500)).toBeCloseTo(1500);
    // klopt met three's reversed projectie: d = near·(far − z)/(z·(far − near))
    const z = 37, d = (1 * (1500 - z)) / (z * (1500 - 1));
    expect(linearDepthReversed(d, 1, 1500)).toBeCloseTo(z, 6);
  });
  it('AO zwakker en bloom sterker bij nacht', () => {
    const day = postStrengths(0), night = postStrengths(1);
    expect(night.ao).toBeLessThan(day.ao);
    expect(night.bloom).toBeGreaterThan(day.bloom * 5);
    expect(postStrengths(7).ao).toBe(night.ao);
  });
});

describe('AO-ruispatroon', () => {
  it('elk 4×4-venster (de blur) bevat alle 16 draaiingen precies één keer', () => {
    for (const [ox, oy] of [[0, 0], [1, 2], [3, 3], [17, 6]]) {
      const seen = new Set();
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) seen.add(aoRotationIndex(ox + x, oy + y));
      expect([...seen].sort((a, b) => a - b)).toEqual([...Array(16).keys()]);
    }
  });
});

describe('AO-monstergewicht (geen vegen rond kozijnen)', () => {
  const R = POST_TUNING.aoRadius;
  it('een kozijn of lijst van 8 cm op 40 cm afstand geeft geen AO', () => {
    expect(aoSampleWeight(0.08, Math.hypot(0.4, 0.08), R)).toBe(0);
  });
  it('vlakke gevel (monster in het vlak) geeft geen AO', () => {
    expect(aoSampleWeight(0, 0.5, R)).toBe(0);
  });
  it('een uitsteeksel geeft alleen dichtbij AO (halo ≲ 3× de hoogte)', () => {
    const h = 0.3;
    expect(aoSampleWeight(h, Math.hypot(0.3, h), R)).toBeGreaterThan(0.2);
    expect(aoSampleWeight(h, Math.hypot(1.0, h), R)).toBe(0);
  });
  it('echte hoek (muur haaks op de grond) blijft donker', () => {
    expect(aoSampleWeight(0.5, Math.hypot(0.2, 0.5), R)).toBeGreaterThan(0.4);
  });
});
