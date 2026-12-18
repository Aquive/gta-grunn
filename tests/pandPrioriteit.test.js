import { describe, it, expect } from 'vitest';
import {
  pandScore, isIcoon, heeftFoto, wijsStraten, isHoek, volgordeOpAs, bouwKetting, straatScore, knipPlakken, plakSlug, ringArea, GEWICHT, STRAAT,
} from '../src/lib/pandPrioriteit.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';

const basis = { landmark: false, rijks: false, gemeentelijk: false, naam: false, bouwjaar: null, wd: null, winkels: 0, horeca: 0, breedte: 5, hoogte: 6, hoek: false, aanPlein: false, tegenoverPlein: false, aanWater: false, voetgangers: false, bus: false, fiets: false, iconen: 0, mapillary: 0, commons: 0 };

describe('pandScore', () => {
  it('leeg pand = 0', () => { expect(pandScore(basis).score).toBe(0); });
  it('rijksmonument > gemeentelijk > niets', () => {
    const r = pandScore({ ...basis, rijks: true }).score, g = pandScore({ ...basis, gemeentelijk: true }).score;
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(0);
  });
  it('rijks en gemeentelijk tellen niet dubbel', () => {
    expect(pandScore({ ...basis, rijks: true, gemeentelijk: true }).delen.monument).toBe(GEWICHT.rijks);
  });
  it('landmark met rijksstatus telt niet dubbel', () => {
    expect(pandScore({ ...basis, landmark: true, rijks: true }).delen.monument).toBe(GEWICHT.landmark + GEWICHT.landmarkRijks);
  });
  it('zichtbaarheid: plein, hoek, water, breedte en hoogte tellen op en lopen tegen een plafond', () => {
    const z = pandScore({ ...basis, aanPlein: true, hoek: true, aanWater: true, breedte: 100, hoogte: 100 }).delen.zicht;
    expect(z).toBe(GEWICHT.aanPlein + GEWICHT.hoek + GEWICHT.aanWater + GEWICHT.breedteMax + GEWICHT.hoogteMax);
  });
  it('tegenover een plein telt minder dan aan een plein, en niet samen', () => {
    const aan = pandScore({ ...basis, aanPlein: true, tegenoverPlein: true }).delen.zicht;
    const tegen = pandScore({ ...basis, tegenoverPlein: true }).delen.zicht;
    expect(aan).toBe(GEWICHT.aanPlein);
    expect(tegen).toBe(GEWICHT.tegenoverPlein);
  });
  it('winkelpunten hebben een plafond', () => { expect(pandScore({ ...basis, winkels: 50 }).delen.winkels).toBe(GEWICHT.poiMax); });
  it('wikidata-gewicht en bouwjaar', () => {
    const oud = pandScore({ ...basis, bouwjaar: 1650, wd: { s: 2 } }).delen.cultuur;
    expect(oud).toBeCloseTo(GEWICHT.wikidata + 2 * GEWICHT.wikidataPerS + GEWICHT.jaar1700, 5);
    expect(pandScore({ ...basis, wd: { s: 99 } }).delen.cultuur).toBe(GEWICHT.wikidataMax);
  });
  it('nabijheid iconen wordt begrensd tot 0..1', () => {
    expect(pandScore({ ...basis, iconen: 5 }).delen.drukte).toBe(GEWICHT.iconen);
    expect(pandScore({ ...basis, iconen: -1 }).delen.drukte).toBe(0);
  });
  it('foto geeft een plafond', () => { expect(pandScore({ ...basis, mapillary: 99 }).delen.foto).toBe(GEWICHT.fotoMax); });
});

describe('isIcoon / heeftFoto', () => {
  it('landmark en zwaar wikidata-item zijn iconen', () => {
    expect(isIcoon({ ...basis, landmark: true })).toBe(true);
    expect(isIcoon({ ...basis, wd: { s: 15, c: 'kerk' } })).toBe(true);
    expect(isIcoon({ ...basis, rijks: true, wd: { s: 4, c: 'kerk' } })).toBe(true);
  });
  it('gewoon rijksmonument of hofje is geen icoon', () => {
    expect(isIcoon({ ...basis, rijks: true })).toBe(false);
    expect(isIcoon({ ...basis, rijks: true, wd: { s: 4, c: 'hofje' } })).toBe(false);
  });
  it('foto = Mapillary of Commons', () => {
    expect(heeftFoto(basis)).toBe(false);
    expect(heeftFoto({ ...basis, mapillary: 1 })).toBe(true);
    expect(heeftFoto({ ...basis, commons: 1 })).toBe(true);
  });
});

describe('wijsStraten', () => {
  const roads = [{ id: 1, name: 'Herestraat', group: 'road', points: [[0, 0], [100, 0]] }, { id: 2, name: 'Zijstraat', group: 'road', points: [[0, 0], [0, 100]] }];
  const roadIndex = createRoadIndex(roads);
  // pand A: lange gevel aan Herestraat (noordzijde, normaal naar z-), korte aan Zijstraat
  const facades = [
    { id: 'A', len: 12, mid: [50, -3], normal: [0, 1], a: [44, -3], b: [56, -3] },
    { id: 'A', len: 5, mid: [-3, 20], normal: [1, 0], a: [-3, 17], b: [-3, 23] },
  ];
  it('langste gevel bepaalt de straat (voorgevel)', () => {
    const m = wijsStraten(facades.map((f) => ({ ...f, mid: f.id === 'A' && f.len === 12 ? [50, 2] : [3, 20], normal: f.len === 12 ? [0, -1] : [-1, 0] })), { roadIndex });
    expect(m.get('A').straat).toBe('Herestraat');
    expect(m.get('A').gevels.length).toBe(2);
  });
  it('pleingevel hoort bij het plein', () => {
    const plein = [{ name: 'Testplein', polygon: [[40, -20], [60, -20], [60, -4], [40, -4], [40, -20]] }];
    const m = wijsStraten([{ id: 'B', len: 10, mid: [50, -2], normal: [0, -1], a: [45, -2], b: [55, -2] }], { roadIndex, plazas: plein });
    expect(m.get('B').straat).toBe('Testplein');
    expect(m.get('B').plein).toBe(true);
  });
  it('forced gaat voor', () => {
    const m = wijsStraten([{ id: 'C', len: 10, mid: [50, 2], normal: [0, -1], a: [45, 2], b: [55, 2] }], { roadIndex, forced: new Map([['C', 'Grote Markt']]) });
    expect(m.get('C').straat).toBe('Grote Markt');
  });
  it('korte gevels worden genegeerd', () => {
    expect(wijsStraten([{ id: 'D', len: 1, mid: [50, 2], normal: [0, -1] }], { roadIndex }).size).toBe(0);
  });
});

describe('isHoek', () => {
  it('twee gevels in rechte hoek', () => { expect(isHoek([{ len: 8, normal: [0, 1] }, { len: 6, normal: [1, 0] }])).toBe(true); });
  it('evenwijdige gevels of korte gevel is geen hoek', () => {
    expect(isHoek([{ len: 8, normal: [0, 1] }, { len: 6, normal: [0, -1] }])).toBe(false);
    expect(isHoek([{ len: 8, normal: [0, 1] }, { len: 2, normal: [1, 0] }])).toBe(false);
  });
});

describe('volgorde langs de straat', () => {
  it('rijgt wegstukken aan elkaar, ook omgekeerd', () => {
    const k = bouwKetting([[[0, 0], [50, 0]], [[100, 0], [50, 3]]]);
    expect(k.length).toBe(4);
    const xs = k.map((p) => p[0]);
    expect(xs[0] === 0 || xs[0] === 100).toBe(true);
  });
  it('ketting breekt niet bij verre stukken', () => {
    expect(bouwKetting([[[0, 0], [10, 0]], [[500, 500], [510, 500]]]).length).toBe(2);
  });
  it('positie volgt de booglengte langs een bocht', () => {
    const lijn = [[[0, 0], [100, 0], [100, 100]]];
    const t = volgordeOpAs([[10, 5], [90, -5], [105, 40], [95, 95]], lijn);
    expect(t[0]).toBeLessThan(t[1]);
    expect(t[1]).toBeLessThan(t[2]);
    expect(t[2]).toBeLessThan(t[3]);
  });
  it('zonder weg: hoofdas (PCA)', () => {
    const t = volgordeOpAs([[0, 0], [50, 50], [100, 100], [25, 25]], []);
    const orde = t.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    expect(orde).toEqual([0, 3, 1, 2]);
  });
  it('plein: hoek rond het midden', () => {
    const t = volgordeOpAs([[10, 0], [0, 10], [-10, 0], [0, -10]], [], { plein: true });
    expect(new Set(t).size).toBe(4);
  });
  it('leeg', () => { expect(volgordeOpAs([], [])).toEqual([]); });
});

describe('straatScore', () => {
  it('som van de top-N, lange straten winnen niet vanzelf', () => {
    const lang = Array(100).fill(10), kort = [90, 80, 70];
    expect(straatScore(lang, {})).toBe(STRAAT.topN * 10);
    expect(straatScore(kort, {})).toBe(240);
  });
  it('bonus voor plein, gracht, voetgangers, winkel', () => {
    const s = [50];
    expect(straatScore(s, { plein: true })).toBe(50 + STRAAT.plein);
    expect(straatScore(s, { plein: true, gracht: true, voetgangers: true, winkel: true })).toBe(50 + STRAAT.plein + STRAAT.gracht + STRAAT.voetgangers + STRAAT.winkel);
  });
  it('geen bakbare panden = 0, ook met bonus', () => { expect(straatScore([], { plein: true })).toBe(0); });
});

describe('knipPlakken', () => {
  const lijst = (n) => Array.from({ length: n }, (_, i) => i);
  it('alles komt precies één keer voor, in volgorde', () => {
    for (const n of [1, 5, 6, 7, 9, 13, 20, 47]) {
      const p = knipPlakken(lijst(n));
      expect(p.flat()).toEqual(lijst(n));
    }
  });
  it('plakken zijn ~6 groot (4..9) en geen minuscuul staartje', () => {
    for (const n of [7, 10, 13, 20, 47, 100]) for (const p of knipPlakken(lijst(n))) { expect(p.length).toBeGreaterThanOrEqual(4); expect(p.length).toBeLessThanOrEqual(9); }
  });
  it('kleine straat = één plak; leeg = geen', () => {
    expect(knipPlakken(lijst(3)).length).toBe(1);
    expect(knipPlakken([])).toEqual([]);
  });
});

describe('hulpjes', () => {
  it('plakSlug', () => { expect(plakSlug("Oude Kijk in 't Jatstraat")).toBe('oude-kijk-in-t-jatstraat'); expect(plakSlug('Ébbingestraat')).toBe('ebbingestraat'); });
  it('ringArea', () => { expect(ringArea([[0, 0], [10, 0], [10, 5], [0, 5], [0, 0]])).toBe(50); });
});
