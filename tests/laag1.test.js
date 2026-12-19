import { describe, it, expect } from 'vitest';
import {
  laag1Mode, inProef, zichtbareStijl, raamAssen, dakTop, gevelKleur, ensembles, autoSpec, LAAG1_PALETTEN, ASWIJDTE,
} from '../src/lib/laag1.js';
import { validateSpec } from '../src/lib/streetRef.js';

// fc = [B, S, G, top, dak, lagen, ornament] (lib/facadeClass.js encodeFc)
const fc = (S, top = 0, roof = 1) => [0, S - 1, 0, top, roof, 3, 1];
const sq = (x, z, w = 6, d = 10) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d], [x, z]];

describe('laag1Mode', () => {
  it('standaard uit, test en 1/stad', () => {
    expect(laag1Mode('')).toBe('uit');
    expect(laag1Mode('?laag1=0')).toBe('uit');
    expect(laag1Mode('?laag1=test')).toBe('test');
    expect(laag1Mode('?x=1&laag1=1')).toBe('stad');
  });
});

describe('inProef', () => {
  it('Oude Boteringestraat overal, Paterswoldseweg alleen het jaren-30-stuk', () => {
    expect(inProef('Oude Boteringestraat', [-150, -30])).toBe(true);
    expect(inProef('Paterswoldseweg', [-600, 1200])).toBe(true);
    expect(inProef('Paterswoldseweg', [-500, 2400])).toBe(false);
    expect(inProef('Herestraat', [0, 0])).toBe(false);
  });
});

describe('stijl per bouwjaar (zichtbareStijl)', () => {
  it('oude kern zonder topgevel in het register → latere lijstgevel S03/S04', () => {
    const out = new Set();
    for (let i = 0; i < 40; i++) {
      const r = zichtbareStijl({ id: `oud${i}`, bouwjaar: 1450, fc: fc(1) });
      expect(r.verbouwd).toBe(true);
      out.add(r.stijl);
    }
    expect([...out].sort()).toEqual(['S03', 'S04']);
  });
  it('register noemt een trapgevel → oude stijl blijft', () => {
    expect(zichtbareStijl({ id: 'a', bouwjaar: 1600, fc: fc(2), monument: { type: 'trapgevel' } })).toEqual({ stijl: 'S02', verbouwd: false });
  });
  it('19e eeuw en jaren 30 blijven hun bouwjaarstijl', () => {
    expect(zichtbareStijl({ id: 'b', bouwjaar: 1880, fc: fc(4) }).stijl).toBe('S04');
    expect(zichtbareStijl({ id: 'c', bouwjaar: 1933, fc: fc(6) }).stijl).toBe('S06');
  });
  it('deterministisch', () => {
    const b = { id: '0014100010906494', bouwjaar: 1450, fc: fc(1) };
    expect(zichtbareStijl(b)).toEqual(zichtbareStijl({ ...b }));
  });
});

describe('raamassen', () => {
  it('herenhuis van 6 m heeft 3 assen, jaren-30-woning van 5 m 2', () => {
    expect(raamAssen(6, 'S03')).toBe(3);
    expect(raamAssen(5.2, 'S06')).toBe(2);
  });
  it('smal pand minstens 1 as, breed hooguit 12', () => {
    expect(raamAssen(2.5, 'S04')).toBe(1);
    expect(raamAssen(80, 'S04')).toBe(12);
    expect(raamAssen(0, 'S04')).toBe(1);
  });
  it('aswijdte nauwer dan de generator-assen voor historische stijlen', () => {
    for (const s of ['S02', 'S03', 'S04', 'S05']) expect(ASWIJDTE[s]).toBeLessThanOrEqual(2.2);
  });
});

describe('daktype (dakTop)', () => {
  it('verbouwde oude kern en 19e eeuw: lijst', () => {
    expect(dakTop({ fc: fc(1, 1) }, 'S03', true)).toBe('lijst');
    expect(dakTop({ fc: fc(4) }, 'S04')).toBe('lijst');
  });
  it('oude stijl: topgevel uit register, anders uit de classificatie', () => {
    expect(dakTop({ fc: fc(2, 0), monument: { type: 'klokgevel' } }, 'S02')).toBe('klok');
    expect(dakTop({ fc: fc(2, 1) }, 'S02')).toBe('trap');
    expect(dakTop({ fc: fc(2, 2) }, 'S02')).toBe('punt');
  });
  it('jaren 30 en later: plat (geen topgevel, goot)', () => {
    expect(dakTop({ fc: fc(6) }, 'S06')).toBe('plat');
    expect(dakTop({ fc: fc(8) }, 'S08')).toBe('plat');
  });
  it('S05 met ornamentale top blijft orn', () => {
    expect(dakTop({ fc: fc(5, 4) }, 'S05')).toBe('orn');
  });
});

describe('gevelKleur en bouwblokken', () => {
  it('kleur uit het palet; S07/S08 geen eigen kleur', () => {
    const k = gevelKleur('x', 'S03');
    expect(LAAG1_PALETTEN[k.palet].materiaal).toBe(k.materiaal);
    expect(k.kleur).toMatch(/^#[0-9a-f]{6}$/);
    expect(gevelKleur('x', 'S07')).toBeNull();
  });
  it('baksteen 19e eeuw krijgt een witte lijst', () => {
    for (let i = 0; i < 30; i++) {
      const k = gevelKleur(`p${i}`, 'S04');
      if (k.materiaal === 'baksteen') expect(k.accent).toBe('#e6e0d2');
    }
  });
  it('rijtje uit één bouwjaar = één blok, oud pand ernaast eigen sleutel', () => {
    const rij = [0, 1, 2, 3].map((i) => ({ id: `r${i}`, bouwjaar: 1933, height: 9, footprint: sq(i * 6, 0) }));
    const oud = { id: 'o', bouwjaar: 1700, height: 9, footprint: sq(24, 0) };
    const ander = { id: 'q', bouwjaar: 1960, height: 9, footprint: sq(-6, 0) };
    const m = ensembles([...rij, oud, ander]);
    expect(new Set(rij.map((b) => m.get(b.id))).size).toBe(1);
    expect(m.get('o')).toBe('o');
    expect(m.get('q')).toBe('q');
    // zelfde blok → zelfde palet en kozijn, kleur hooguit ±3 % anders
    const ks = rij.map((b) => gevelKleur(b.id, 'S06', m.get(b.id)));
    expect(new Set(ks.map((k) => k.palet)).size).toBe(1);
    expect(new Set(ks.map((k) => k.kozijn)).size).toBe(1);
  });
});

describe('autoSpec', () => {
  it('geldige straatref-spec (zonder de interne sleutel auto)', () => {
    const b = { id: '0014100010906494', bouwjaar: 1450, height: 11, use: 'wonen', fc: fc(1) };
    const s = autoSpec(b, { frontage: 6.5, straat: 'Oude Boteringestraat' });
    const { auto, ...rest } = s;
    expect(auto).toBe(true);
    expect(validateSpec(rest)).toEqual([]);
    expect(s.est).toEqual(expect.arrayContaining(['stijl', 'top', 'assen']));
  });
  it('gemeten kleur (foto, OSM, monument) gaat voor', () => {
    const b = { id: 'm', bouwjaar: 1880, fc: fc(4), ps: { w: '#aa0000', c: 0.9 } };
    expect(autoSpec(b, { frontage: 6 }).kleur).toBeUndefined();
    expect(autoSpec({ ...b, ps: null, monument: { materiaal: 'pleister' } }, { frontage: 6 }).materiaal).toBe('pleister');
  });
  it('geen spec voor handgemaakte specs, landmarks, panden zonder fc of zonder straatgevel', () => {
    expect(autoSpec({ id: 'a', fc: fc(3), sr: {} }, { frontage: 6 })).toBeNull();
    expect(autoSpec({ id: 'a', fc: fc(3), landmark: true }, { frontage: 6 })).toBeNull();
    expect(autoSpec({ id: 'a' }, { frontage: 6 })).toBeNull();
    expect(autoSpec({ id: 'a', fc: fc(3) }, { frontage: 2 })).toBeNull();
  });
  it('jaren-30-blok: erker voor alle woningen aan dezelfde kant of voor geen', () => {
    for (let k = 0; k < 6; k++) {
      const specs = [0, 1, 2].map((i) => autoSpec({ id: `w${k}-${i}`, bouwjaar: 1933, use: 'wonen', fc: fc(6) }, { frontage: 5.5, blok: `blok${k}` }));
      const pos = new Set(specs.map((s) => s.erker?.pos ?? 'geen'));
      expect(pos.size).toBe(1);
    }
  });
});
