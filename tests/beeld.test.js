import { describe, it, expect } from 'vitest';
import { parseBeeld, film, beeldLook, BEELD_TIMES, pickSky, skyWarp, packTexel, unpackTexel, heldSky, liftedShade, eyeWant, eyeStep, photoGain, lum, FILM_GLSL, SKY_IDS } from '../src/lib/beeld.js';

const g = (x) => film([x, x, x])[1];

describe('beeld: vlag', () => {
  it('alleen ?beeld=2', () => {
    expect(parseBeeld('?beeld=2')).toBe(true);
    expect(parseBeeld('?beeld=1')).toBe(false);
    expect(parseBeeld('')).toBe(false);
  });
});

describe('camera-curve (film)', () => {
  it('zwart blijft zwart, grijs 0,25 in het midden, zonnige steen 0,85–0,95', () => {
    expect(g(0)).toBeLessThan(0.002);
    expect(g(0.25)).toBeGreaterThan(0.38); expect(g(0.25)).toBeLessThan(0.52);
    expect(g(1.5)).toBeGreaterThan(0.85); expect(g(2.5)).toBeLessThan(0.95);
  });
  it('stijgt monotoon en blijft in 0..1', () => {
    let prev = -1;
    for (let x = 0; x < 20; x += 0.05) { const v = g(x); expect(v).toBeGreaterThanOrEqual(prev); expect(v).toBeLessThanOrEqual(1); prev = v; }
  });
  it('fel rood bleekt naar wit (AgX), niet naar zuiver rood', () => {
    const c = film([40, 2, 2]);
    expect(c[1]).toBeGreaterThan(0.5);
  });
  it('meer contrast = donkerder schaduw', () => {
    expect(film([0.05, 0.05, 0.05], 1.8)[0]).toBeLessThan(film([0.05, 0.05, 0.05], 1.5)[0]);
  });
  it('GLSL-tweeling gebruikt dezelfde formule', () => {
    expect(FILM_GLSL).toContain('pow(.25, p)*5.774');
  });
});

describe('knoppen per uur', () => {
  it('nacht, schemer en middag uit de tabel; daartussen lineair', () => {
    expect(beeldLook(-30).key).toBeCloseTo(BEELD_TIMES[0].key);
    expect(beeldLook(80).con).toBeCloseTo(BEELD_TIMES.at(-1).con);
    const mid = beeldLook((BEELD_TIMES[2].el + BEELD_TIMES[3].el) / 2);
    expect(mid.warm).toBeCloseTo((BEELD_TIMES[2].warm + BEELD_TIMES[3].warm) / 2);
  });
  it('regen: vlakker, minder kleur, helderder oog', () => {
    const dry = beeldLook(40), wet = beeldLook(40, 1);
    expect(wet.con).toBeLessThan(dry.con); expect(wet.sat).toBeLessThan(dry.sat); expect(wet.key).toBeGreaterThan(dry.key);
  });
  it('korrel alleen in het donker', () => {
    expect(beeldLook(40).grain).toBe(0); expect(beeldLook(-20).grain).toBeGreaterThan(0.5);
  });
});

describe('lucht inhouden / schaduw openen / oog', () => {
  it('lucht hooguit ~1,6× ingehouden', () => {
    expect(1 / heldSky(10)).toBeCloseTo(3.4 ** 0.4, 3);
    expect(1 / heldSky(10)).toBeLessThan(1.7);
  });
  it('diepe schaduw overdag tot 3× open, niet bij open = 0, weinig bij nacht', () => {
    expect(liftedShade(0.001, 1, 0)).toBeCloseTo(3);
    expect(liftedShade(0.001, 0, 0)).toBeCloseTo(1);
    expect(liftedShade(0.001, 1, 1)).toBeLessThan(1.5);
    expect(liftedShade(1, 1, 0)).toBeCloseTo(1);
  });
  it('oog: donkere straat → meer open, begrensd; traag', () => {
    expect(eyeWant(0.35, Math.log(0.05))).toBeCloseTo(2.3);
    expect(eyeWant(0.35, Math.log(0.35))).toBeCloseTo(1);
    expect(eyeWant(0.35, Math.log(50))).toBeCloseTo(0.6);
    expect(eyeStep(1 / 60)).toBeLessThan(0.03); expect(eyeStep(5)).toBeLessThan(0.2); // grote sprongen begrensd
  });
});

describe('luchtfoto kiezen', () => {
  it('per stand een van de vijf', () => {
    expect(pickSky(40, 0.1)).toBe('helder');
    expect(pickSky(40, 0.6)).toBe('half');
    expect(pickSky(40, 0.6, 0.8)).toBe('grijs');
    expect(pickSky(40, 0.6, 0, 0.6)).toBe('grijs');
    expect(pickSky(3, 0.3)).toBe('avond');
    expect(pickSky(-20, 0.3)).toBe('nacht');
    expect(pickSky(-20, 0.3, 1)).toBe('grijs');
    for (const e of [-30, -5, 5, 20, 60]) expect(SKY_IDS).toContain(pickSky(e, 0.5));
  });
});

describe('hoogtevervorming', () => {
  const R = Math.PI / 180;
  it('horizon en zenit blijven, de fotozon komt op de spelzon', () => {
    expect(skyWarp(0, 15 * R, 45 * R)).toBe(0);
    expect(skyWarp(90 * R, 15 * R, 45 * R)).toBeCloseTo(90 * R);
    expect(skyWarp(15 * R, 15 * R, 45 * R)).toBeCloseTo(45 * R);
  });
  it('monotoon', () => {
    let p = -1; for (let e = 0; e <= 90; e += 1) { const v = skyWarp(e * R, 20 * R, 48 * R); expect(v).toBeGreaterThan(p); p = v; }
  });
});

describe('in-/uitpakken', () => {
  it('8-bit kleur + helderheid geeft het licht terug (ook boven 1)', () => {
    for (const c of [[0.2, 0.3, 0.5], [3, 2.5, 2], [40, 35, 30], [0.01, 0.01, 0.012]]) {
      const p = packTexel(c), d = unpackTexel(p.rgb, p.g);
      expect(Math.abs(lum(d) - lum(c)) / lum(c)).toBeLessThan(0.08);
      expect(d[2] / d[0]).toBeCloseTo(c[2] / c[0], 0); // kleur blijft
    }
  });
});

describe('fotohelderheid', () => {
  it('foto-gemiddelde → luminantie van onze lucht', () => {
    const k = photoGain(0.5, [0.2, 0.4, 0.8], [0.6, 0.7, 0.8]);
    const sky = [0.45 * 0.2 + 0.55 * 0.6, 0.45 * 0.4 + 0.55 * 0.7, 0.45 * 0.8 + 0.55 * 0.8];
    expect(lum(k) * 0.5).toBeCloseTo(lum(sky), 1);
  });
});
