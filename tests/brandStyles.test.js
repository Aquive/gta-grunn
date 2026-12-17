import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  BRANDS, FONTS, SHAPES, ACCENTS, CASES, MOUNTS, MIN_H, MAX_H, BLADE_SHARE, OLD_BEFORE,
  normalizeName, matchBrand, resolveStyle, signMount, signSize, styleGroup, applyCase, initialOf, luminance,
} from '../src/lib/brandStyles.js';
import { cellFor, createShelfPacker } from '../src/lib/signAtlas.js';
import { placeSign } from '../src/lib/signPlacement.js';
import { unpackCity } from '../src/lib/cityPack.js';

const HEX = /^#[0-9a-f]{6}$/;
const brandOf = (n) => matchBrand(n)?.name ?? null;

describe('normalizeName', () => {
  it('kleine letters, accenten weg, & en leestekens worden spaties', () => {
    expect(normalizeName('Simon Lévelt')).toBe('simon levelt');
    expect(normalizeName('Søstrene Grene')).toBe('sostrene grene');
    expect(normalizeName('Gall & Gall')).toBe('gall gall');
    expect(normalizeName("  McDonald's ")).toBe('mcdonald s');
    expect(normalizeName('Hunkemöller')).toBe('hunkemoller');
  });
});

describe('matchBrand', () => {
  it('herkent ketens ongeacht hoofdletters en accenten', () => {
    expect(brandOf('Albert Heijn')).toBe('Albert Heijn');
    expect(brandOf('ALBERT HEIJN')).toBe('Albert Heijn');
    expect(brandOf('albert heijn')).toBe('Albert Heijn');
    expect(brandOf('Simon Levelt')).toBe('Simon Lévelt');
    expect(brandOf('SIMON LÉVELT')).toBe('Simon Lévelt');
    expect(brandOf('Sostrene Grene')).toBe('Søstrene Grene');
    expect(brandOf('hema')).toBe('HEMA');
  });
  it('varianten: AH to go, Albert Heijn XL, HEMA Restaurant, ONLY & SONS', () => {
    expect(brandOf('AH to go')).toBe('Albert Heijn');
    expect(brandOf('AH')).toBe('Albert Heijn');
    expect(brandOf('Albert Heijn XL')).toBe('Albert Heijn');
    expect(brandOf('Albert Heijn to go')).toBe('Albert Heijn');
    expect(brandOf('HEMA Restaurant')).toBe('HEMA');
    expect(brandOf('ONLY & SONS')).toBe('ONLY');
    expect(brandOf('ABN AMRO MeesPierson')).toBe('ABN AMRO');
    expect(brandOf('Flying Tiger Copenhagen')).toBe('Flying Tiger Copenhagen');
    expect(brandOf('Sissy-Boy')).toBe('Sissy-Boy');
    expect(brandOf('Sissy Boy')).toBe('Sissy-Boy');
    expect(brandOf('H&M')).toBe('H&M');
    expect(brandOf("McDonald's")).toBe("McDonald's");
    expect(brandOf('Intertoys XL')).toBe('Intertoys');
  });
  it('geen valse treffers midden in of aan het begin van andere namen', () => {
    expect(brandOf('Albert Hoogeveen')).toBeNull();
    expect(brandOf('Café Albert')).toBeNull();
    expect(brandOf('Cue Action')).toBeNull();
    expect(brandOf('Ahoy Bar')).toBeNull();
    expect(brandOf('Hemalaya')).toBeNull();
    expect(brandOf('Kruidenier Wolters')).toBeNull();
    expect(brandOf('')).toBeNull();
  });
  it('minstens 40 merken, en de ketens uit city.json worden herkend', () => {
    expect(BRANDS.length).toBeGreaterThanOrEqual(40);
    const pois = unpackCity(JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url)))).pois;
    const names = new Set(pois.map((p) => p.name));
    for (const n of ['Albert Heijn', 'Jumbo', 'HEMA', 'Kruidvat', 'Etos', 'Gall & Gall', 'JD Sports', 'Omoda', 'Holland & Barrett',
      'Sissy-Boy', 'Bagels & Beans', 'Simon Lévelt', 'Søstrene Grene', 'ABN AMRO', 'La Place', 'Flying Tiger Copenhagen', 'Hoppe', 'Normal']) {
      expect(names.has(n), n).toBe(true);
      expect(brandOf(n), n).not.toBeNull();
    }
    const matched = [...names].filter((n) => matchBrand(n));
    expect(matched.length).toBeGreaterThanOrEqual(40);
  });
  it('huiskleuren', () => {
    expect(resolveStyle('Albert Heijn', 'shop').fg).toBe('#00a0e2');
    expect(resolveStyle('Albert Heijn', 'shop').accent.type).toBe('block');
    expect(resolveStyle('HEMA', 'shop')).toMatchObject({ bg: '#e30613', fg: '#ffffff' });
    expect(resolveStyle('Jumbo', 'shop')).toMatchObject({ bg: '#ffd200', fg: '#111111' });
    expect(resolveStyle('Zara', 'shop')).toMatchObject({ bg: null, shape: 'letters' });
    expect(resolveStyle('ABN AMRO', 'bank').bg).toBe('#00857a');
  });
});

// veel namen voor statistiek en geldigheid
const pois = unpackCity(JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url)))).pois;
const synthetic = Array.from({ length: 2000 }, (_, i) => `Zaak ${i} ${['de Gouden', 'Het Witte', 'Bij', 'Van'][i % 4]} ${['Leeuw', 'Paard', 'Jan', 'Os'][(i >> 2) % 4]}`);
const KINDS = ['shop', 'cafe', 'bar', 'pub', 'restaurant', 'fast_food', 'bank', 'pharmacy', 'cinema', 'theatre', 'onbekend'];

describe('resolveStyle', () => {
  it('is deterministisch per naam', () => {
    for (const n of ['De Drie Gezusters', 'Kaaswinkel van der Ley', 'Jumbo', 'Café de Hoop']) {
      expect(resolveStyle(n, 'cafe', 1700)).toEqual(resolveStyle(n, 'cafe', 1700));
    }
  });
  it('alle stijlen hebben geldige velden', () => {
    const all = [...pois.map((p) => [p.name, p.kind]), ...synthetic.map((n, i) => [n, KINDS[i % KINDS.length]]),
      ...BRANDS.map((b) => [b.name, 'shop'])];
    // Eén expect aan het eind met een lijst schendingen: ~20 expect()-aanroepen per stijl x 15k stijlen was
    // onder machinebelasting de grootste tijdvreter (40 s+).
    const fonts = new Set(Object.keys(FONTS));
    const bad = [];
    for (const [name, kind] of all) {
      for (const year of [1600, 1950, null]) {
        const s = resolveStyle(name, kind, year);
        const fail = (what) => bad.push(`${name} (${kind}, ${year}): ${what}`);
        if (!(s.bg === null || HEX.test(s.bg))) fail(`bg ${s.bg}`);
        if (!HEX.test(s.fg)) fail('fg');
        if (!fonts.has(s.font)) fail(`font ${s.font}`);
        if (!/(serif|sans-serif|cursive|monospace)$/.test(s.fontFamily)) fail(`fontFamily ${s.fontFamily}`);
        if (![400, 600, 700, 900].includes(s.weight)) fail(`weight ${s.weight}`);
        if (!CASES.includes(s.caps)) fail(`caps ${s.caps}`);
        if (!(s.tracking >= 0 && s.tracking <= 0.4)) fail(`tracking ${s.tracking}`);
        if (!SHAPES.includes(s.shape)) fail(`shape ${s.shape}`);
        if (!MOUNTS.includes(s.mount)) fail(`mount ${s.mount}`);
        if (!(s.height >= MIN_H && s.height <= MAX_H)) fail(`height ${s.height}`);
        if (s.shape === 'letters' ? s.bg !== null : s.bg === null) fail('bg/shape');
        if (s.accent && !(ACCENTS.includes(s.accent.type) && HEX.test(s.accent.color))) fail('accent');
        if (s.mount === 'blade' && s.shape === 'letters') fail('blade + letters');
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
  });
  it('variatie: zelfstandige zaken krijgen verschillende fonts, vormen, maten en kleuren', () => {
    const own = pois.filter((p) => !matchBrand(p.name)).map((p) => resolveStyle(p.name, p.kind, 1950));
    expect(new Set(own.map((s) => s.font)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(own.map((s) => s.shape)).size).toBe(4);
    expect(new Set(own.map((s) => s.height)).size).toBeGreaterThanOrEqual(10);
    expect(new Set(own.map((s) => s.bg)).size).toBeGreaterThanOrEqual(15);
    expect(new Set(own.map((s) => s.caps)).size).toBeGreaterThanOrEqual(2);
  });
  it('palet per soort: horeca warm, mode zwart/wit', () => {
    expect(styleGroup('Café de Hoop', 'cafe')).toBe('horeca');
    expect(styleGroup('De Jurkenwinkel', 'shop')).toBe('overig');
    expect(styleGroup('Wam Denim', 'shop')).toBe('mode');
    const warm = new Set(['#1f4d36', '#6e1423', '#111111', '#2c1a10', '#0f2e4a', '#f3e9d2', '#2f3d2b', '#4a1c2c']);
    for (const n of synthetic.slice(0, 200)) {
      const s = resolveStyle(n, 'restaurant', 1950);
      if (s.bg && s.mount === 'flat') expect(warm.has(s.bg), s.bg).toBe(true);
    }
  });
});

describe('uithangborden', () => {
  it('~15 % van horeca en oude panden, nooit nieuwe winkels', () => {
    const horeca = synthetic.filter((n, i) => signMount(n, ['cafe', 'bar', 'pub', 'restaurant'][i % 4], 1990) === 'blade').length;
    expect(horeca / synthetic.length).toBeGreaterThan(BLADE_SHARE - 0.03);
    expect(horeca / synthetic.length).toBeLessThan(BLADE_SHARE + 0.03);
    const old = synthetic.filter((n) => signMount(n, 'shop', OLD_BEFORE - 100) === 'blade').length;
    expect(old / synthetic.length).toBeGreaterThan(BLADE_SHARE - 0.03);
    expect(old / synthetic.length).toBeLessThan(BLADE_SHARE + 0.03);
    expect(synthetic.filter((n) => signMount(n, 'shop', 1990) === 'blade')).toHaveLength(0);
    expect(synthetic.filter((n) => signMount(n, 'shop', null) === 'blade')).toHaveLength(0);
  });
  it('ketens volgen hun eigen montage', () => {
    expect(signMount('Albert Heijn', 'shop', 1600)).toBe('flat');
    expect(signMount('Hoppe', 'pub', 1990)).toBe('blade');
  });
});

describe('signSize', () => {
  const st = (o) => ({ height: 0.8, shape: 'rect', accent: null, mount: 'flat', ...o });
  it('breedte volgt de tekst, binnen de gevel (≤ 8 m, ≤ 90 %)', () => {
    expect(signSize(st({}), 8, 20).w).toBeCloseTo(8 * 0.8 * 0.58 + 0.6 * 0.8);
    expect(signSize(st({}), 40, 20).w).toBe(8);
    expect(signSize(st({}), 40, 5).w).toBeCloseTo(4.5);
    expect(signSize(st({}), 0.5, 20).w).toBeCloseTo(2.4);
    expect(signSize(st({ shape: 'letters' }), 0.5, 20).w).toBeCloseTo(0.8);
    expect(signSize(st({ height: 1.2 }), 5, 20).h).toBe(1.2);
  });
  it('uithangbord 0,7..1,4 m breed', () => {
    expect(signSize(st({ mount: 'blade' }), 30, 20).w).toBe(1.4);
    expect(signSize(st({ mount: 'blade' }), 0.2, 20).w).toBe(0.7);
  });
});

describe('hulpjes', () => {
  it('applyCase, initialOf, luminance', () => {
    expect(applyCase('Café de Hoop', 'upper')).toBe('CAFÉ DE HOOP');
    expect(applyCase('Café de Hoop', 'lower')).toBe('café de hoop');
    expect(applyCase('Café de Hoop', 'none')).toBe('Café de Hoop');
    expect(initialOf('de Prins')).toBe('P');
    expect(initialOf("'t Pakhuis")).toBe('P');
    expect(luminance('#ffffff')).toBeCloseTo(1);
    expect(luminance('#000000')).toBe(0);
  });
});

describe('signAtlas', () => {
  it('celmaat volgt de bordmaat (hoger bord → hogere cel)', () => {
    expect(cellFor(4, 0.5).h).toBe(32);
    expect(cellFor(4, 1.2).h).toBeGreaterThan(cellFor(4, 0.6).h);
    expect(cellFor(4, 1.2).h).toBeLessThanOrEqual(72);
    expect(cellFor(4, 1).w / cellFor(4, 1).h).toBeCloseTo(4, 0);
    expect(cellFor(8, 0.5).w).toBe(512);
  });
  it('shelf-packer: geen overlap, null als vol', () => {
    const p = createShelfPacker(256, 128);
    const rects = [];
    for (let i = 0; i < 20; i++) {
      const w = [64, 128, 96][i % 3], h = [32, 48][i % 2];
      const r = p.alloc(w, h);
      if (!r) break;
      expect(r.x + w).toBeLessThanOrEqual(256);
      expect(r.y + h).toBeLessThanOrEqual(128);
      for (const q of rects) expect(r.x >= q.x + q.w || q.x >= r.x + w || r.y >= q.y + q.h || q.y >= r.y + h).toBe(true);
      rects.push({ ...r, w, h });
    }
    expect(createShelfPacker(64, 32).alloc(64, 48)).toBeNull();
  });
  it('alle borden van city.json passen in de atlas van 2048×4096 (geschatte tekstbreedte, 20 % marge)', () => {
    const city = unpackCity(JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url))));
    const roads = city.roads.filter((r) => r.group === 'road' || r.group === 'pedestrian');
    const pk = createShelfPacker(2048, Math.floor(4096 * 0.8));
    pk.alloc(32, 32);
    for (const p of city.pois) {
      const s = placeSign(p, city.buildings, roads);
      if (!s) continue;
      const st = resolveStyle(p.name, p.kind, s.bouwjaar);
      const em = [...p.name].length * (0.6 + st.tracking) * (st.caps === 'upper' ? 1.15 : 1);
      const { w, h } = signSize(st, em, s.edgeLen);
      const c = cellFor(w, h);
      expect(pk.alloc(c.w, c.h), p.name).not.toBeNull();
    }
  });
});
