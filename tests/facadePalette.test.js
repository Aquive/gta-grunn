import { describe, it, expect } from 'vitest';
import {
  facadeChoice, assignFacades, periodOf, RED_CATEGORIES, FACADE_PALETTES, colorDistance, NEIGHBOUR_MIN_DISTANCE,
  roofChoice, ROOF_PALETTES, MONUMENT_MATERIAL_COLORS,
} from '../src/lib/facadePalette.js';

const YEARS = { p1700: 1620, p1850: 1760, p1915: 1890, p1945: 1928, p1975: 1962, modern: 1995 };
const synth = (period, n = 5000, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `${period}-${i}`, bouwjaar: YEARS[period], use: 'wonen', ...extra }));
function shares(blds) {
  const cat = {};
  let red = 0, plaster = 0;
  for (const b of blds) {
    const c = facadeChoice(b);
    cat[c.category] = (cat[c.category] ?? 0) + 1;
    if (RED_CATEGORIES.has(c.category)) red++;
    if (c.material === 'plaster') plaster++;
  }
  const n = blds.length;
  return { red: red / n, plaster: plaster / n, cat: Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, v / n])) };
}

describe('gevelpalet: verdeling per periode (5000 synthetische panden)', () => {
  it('paletten hebben 6–12 kleuren', () => {
    for (const p of Object.values(FACADE_PALETTES)) {
      expect(p.colors.length).toBeGreaterThanOrEqual(6);
      expect(p.colors.length).toBeLessThanOrEqual(12);
    }
  });
  it('historische perioden (tot 1945): rood/oranje 35–50 %, niet meer overheersend', () => {
    for (const p of ['p1700', 'p1850', 'p1915', 'p1945']) {
      const s = shares(synth(p));
      expect(s.red, p).toBeGreaterThanOrEqual(0.3); // 1700–1850 heeft veel pleister
      expect(s.red, p).toBeLessThanOrEqual(0.5);
    }
    for (const p of ['p1700', 'p1915']) expect(shares(synth(p)).red, p).toBeGreaterThanOrEqual(0.35);
  });
  it('totaal over een binnenstadsmix (aandelen per periode als in city.json) 35–50 % rood', () => {
    const mix = { p1700: 579, p1850: 167, p1915: 2260, p1945: 1728, p1975: 350, modern: 1405 };
    const total = Object.values(mix).reduce((a, b) => a + b, 0);
    const blds = Object.entries(mix).flatMap(([p, n]) => synth(p, Math.round((5000 * n) / total)));
    const s = shares(blds);
    expect(s.red).toBeGreaterThanOrEqual(0.35);
    expect(s.red).toBeLessThanOrEqual(0.5);
  });
  it('karakter per periode', () => {
    expect(shares(synth('p1850')).plaster).toBeGreaterThan(0.4); // lijstgevels gepleisterd
    const p1700 = shares(synth('p1700'));
    expect(p1700.cat.yellowBrown).toBeGreaterThan(0.12); // gele/geelbruine steen
    const p1945 = shares(synth('p1945')); // Amsterdamse School: paarsbruin grootste categorie
    expect(Math.max(...Object.values(p1945.cat))).toBe(p1945.cat.purpleBrown);
    const p1975 = shares(synth('p1975')); // wederopbouw: licht/beton, weinig rood
    expect(p1975.red).toBeLessThan(0.25);
    expect((p1975.cat.lightBrick ?? 0) + (p1975.cat.concrete ?? 0)).toBeGreaterThan(0.4);
  });
  it('winkels in historische panden vaker pleister dan woningen', () => {
    const wonen = shares(synth('p1915')).plaster;
    const winkel = shares(synth('p1915', 5000, { use: 'winkel' })).plaster;
    expect(winkel).toBeGreaterThan(wonen + 0.1);
  });
  it('periodes: grenzen 1700/1850/1915/1945/1975', () => {
    expect([1699, 1700, 1849, 1850, 1914, 1915, 1944, 1945, 1974, 1975, null].map(periodOf))
      .toEqual(['p1700', 'p1850', 'p1850', 'p1915', 'p1915', 'p1945', 'p1945', 'p1975', 'p1975', 'modern', 'unknown']);
  });
});

describe('gevelpalet: determinisme en voorrang', () => {
  it('zelfde id → zelfde keuze, ook via assignFacades', () => {
    const b = { id: 12345, bouwjaar: 1880, use: 'winkel' };
    expect(facadeChoice(b)).toEqual(facadeChoice({ ...b }));
    const blds = synth('p1915', 50).map((x, i) => ({ ...x, footprint: [[i * 6, 0], [i * 6 + 6, 0], [i * 6 + 6, 10], [i * 6, 10]] }));
    expect([...assignFacades(blds)]).toEqual([...assignFacades(blds.map((x) => ({ ...x })))]);
  });
  it('OSM building:colour en building:material gaan voor', () => {
    expect(facadeChoice({ id: 1, bouwjaar: 1600, colour: '#123456' })).toMatchObject({ hex: '#123456', source: 'osm', material: 'brick' });
    expect(facadeChoice({ id: 1, bouwjaar: 1600, colour: '#ffffff' }).material).toBe('plaster');
    expect(facadeChoice({ id: 1, bouwjaar: 1600, colour: '#f0f0f0', material: 'brick' }).material).toBe('brick');
    for (let i = 0; i < 200; i++) {
      expect(facadeChoice({ id: i, bouwjaar: 1760, material: 'brick' }).material).toBe('brick');
      expect(facadeChoice({ id: i, bouwjaar: 1890, material: 'plaster' }).material).toBe('plaster');
    }
    expect(facadeChoice({ id: 3, bouwjaar: 1890, material: 'sandstone' }).hex).toBe('#d8c69a');
  });
  it('monument-materiaalhint wordt gebruikt (OSM gaat nog steeds voor)', () => {
    for (let i = 0; i < 100; i++) {
      expect(facadeChoice({ id: i, bouwjaar: 1890, monument: { type: 'rijksmonument', materiaal: 'gepleisterd' } }).material).toBe('plaster');
      expect(facadeChoice({ id: i, bouwjaar: 1650, monument: { type: 'rijksmonument', materiaal: 'gele baksteen' } }).category).toBe('yellowBrown');
      expect(facadeChoice({ id: i, bouwjaar: 1760, monument: { materiaal: 'baksteen' } }).material).toBe('brick');
    }
    expect(facadeChoice({ id: 1, colour: '#7a2a24', monument: { materiaal: 'gepleisterd' } }).hex).toBe('#7a2a24');
    // fase1-monumentdata: vaste kleur, gelijk aan de geveltop (facades.js MATERIAL_COLORS)
    expect(facadeChoice({ id: 5, bouwjaar: 1650, monument: { materiaal: 'zandsteen' } })).toMatchObject({ hex: MONUMENT_MATERIAL_COLORS.zandsteen, material: 'brick' });
    expect(facadeChoice({ id: 5, bouwjaar: 1650, monument: { materiaal: 'pleister' } })).toMatchObject({ hex: MONUMENT_MATERIAL_COLORS.pleister, material: 'plaster' });
    expect(facadeChoice({ id: 5, bouwjaar: 1650, monument: { materiaal: 'natuursteen' } }).hex).toBe(MONUMENT_MATERIAL_COLORS.natuursteen);
  });
});

describe('gevelpalet: buren verschillen', () => {
  it('aaneengesloten rij van 400 panden: geen twee buren bijna gelijk', () => {
    const blds = [];
    for (const p of ['p1700', 'p1915', 'p1945', 'modern']) {
      for (let i = 0; i < 100; i++) {
        const x = blds.length * 6;
        blds.push({ id: `${p}-${i}`, bouwjaar: YEARS[p], use: 'wonen', footprint: [[x, 0], [x + 6, 0], [x + 6, 12], [x, 12]] });
      }
    }
    const m = assignFacades(blds);
    for (let i = 1; i < blds.length; i++) {
      const a = m.get(blds[i - 1].id), b = m.get(blds[i].id);
      if (a.material !== b.material) continue;
      expect(colorDistance(a.hex, b.hex), `${blds[i - 1].id}/${blds[i].id}`).toBeGreaterThanOrEqual(NEIGHBOUR_MIN_DISTANCE);
    }
  });
  it('panden die niet raken worden niet verschoven', () => {
    const far = [{ id: 'a', bouwjaar: 1890, footprint: [[0, 0], [5, 0], [5, 5]] }, { id: 'b', bouwjaar: 1890, footprint: [[500, 500], [505, 500], [505, 505]] }];
    const m = assignFacades(far);
    expect(m.get('b')).toEqual(facadeChoice(far[1]));
  });
});

describe('dakpalet', () => {
  it('deterministisch, schuin uit pannen/leien, plat uit grijs/bitumen, gevarieerd', () => {
    const kinds = new Set();
    for (let i = 0; i < 2000; i++) {
      const r = roofChoice({ id: i, bouwjaar: 1900 });
      expect(r).toEqual(roofChoice({ id: i, bouwjaar: 1900 }));
      kinds.add(r.kind);
      expect(r.pitched).toMatch(/^#[0-9a-f]{6}$/);
      expect(r.flat).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect([...kinds].sort()).toEqual(['anthracite', 'blackGlazed', 'blueGrey', 'orange', 'red', 'slate']);
    expect(Object.keys(ROOF_PALETTES)).toEqual(expect.arrayContaining(['flatGrey', 'bitumen']));
  });
});

import { roofClassFromAerial, aerialFeatures, AERIAL_WB } from '../src/lib/facadePalette.js';
describe('dak: luchtfotokleur als classificatiesignaal', () => {
  it('witbalans haalt de groene zweem weg: het datagemiddelde wordt neutraal grijs', () => {
    const f = aerialFeatures('#717a70'); // ≈ AERIAL_MEAN
    expect(Math.abs(f.G)).toBeLessThan(0.01);
    expect(Math.abs(f.W)).toBeLessThan(0.01);
    expect(AERIAL_WB[1]).toBeLessThan(1);
  });
  it('mintgrijze luchtfotokleuren zijn geen groen dak', () => {
    for (const hex of ['#6b756e', '#757f77', '#768179', '#7e867c', '#bccec7', '#afbdb3']) expect(roofClassFromAerial(hex), hex).not.toBe('green');
  });
  it('rode/oranje luchtfotokleur → pannenklasse; donker → dark; licht → light; echt groen → green', () => {
    expect(roofClassFromAerial('#8a5a48')).toBe('red');
    expect(roofClassFromAerial('#9a6a50')).toBe('red');
    expect(roofClassFromAerial('#4a5050')).toBe('dark');
    expect(roofClassFromAerial('#b4bcb6')).toBe('light');
    expect(roofClassFromAerial('#4f7a3a')).toBe('green');
  });
  it('roofHex: OSM roof:colour > luchtfoto-klasse > roof:material; deterministisch, kleur uit het palet', () => {
    const red = { id: 7, bouwjaar: 1700, roofColor: '#8a5a48', roofMaterial: 'slate' };
    const r = roofChoice(red);
    expect(r.cls).toBe('red');
    expect(['red', 'orange']).toContain(r.kind);
    expect(roofChoice({ ...red })).toEqual(r);
    const mint = roofChoice({ id: 8, roofColor: '#6b756e' });
    expect(mint.pitched).not.toBe('#6b756e');
    const g = parseInt(mint.pitched.slice(3, 5), 16), rr = parseInt(mint.pitched.slice(1, 3), 16);
    expect(g - rr).toBeLessThan(12); // geen mint: groen niet duidelijk boven rood
  });
});
