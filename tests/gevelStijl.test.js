import { describe, it, expect } from 'vitest';
import { stijlMode, plotOf, kiesStijl, stijlSpec, built, H, STIJLEN, STIJL_BY_ID, BAG_ONBEKEND_OUD } from '../src/lib/gevelStijl.js';
import {
  makeFront, sills, cornice, speklagen, panelen, pui, boxesToWorld, bucketInstances, nearCells, dressDepth, atlasColor, lin,
  spekBands, floorFrames, INST, DRESS_FADE, DRESS_FAR, recordStijlFront, achtergang,
} from '../src/lib/stijlDress.js';
import { windowRects } from '../src/lib/facade3d.js';
import { layoutPlane } from '../src/lib/facadeLayout.js';
import { fcWithSpec } from '../src/lib/streetRef.js';
import { createFootprintIndex } from '../src/lib/facadeLayout.js';

const pand = (o = {}) => ({ id: '0014100010000001', bouwjaar: 1890, height: 10, use: 'wonen', fc: [1, 3, 0, 0, 0, 3, 1], ...o });
const plot = (o = {}, ctx = {}) => plotOf(pand(o), { frontage: 7, street: 'Teststraat', ...ctx });

describe('stijlMode', () => {
  it('standaard uit, 1/stad = stad, proef', () => {
    expect(stijlMode('')).toBe('uit');
    expect(stijlMode('?stijl=0')).toBe('uit');
    expect(stijlMode('?stijl=1')).toBe('stad');
    expect(stijlMode('?x=1&stijl=proef')).toBe('proef');
  });
});

describe('stijlkeuze op bouwjaar, hoogte en ligging', () => {
  const kies = (o, ctx) => kiesStijl(plot(o, ctx))?.meta.id;
  it('koopmanshuis binnen de ring vóór 1850', () => {
    expect(kies({ bouwjaar: 1650 }, { ring: 'in' })).toBe('grn_koopmanshuis');
    expect(kies({ bouwjaar: 1780 }, { ring: 'in' })).toBe('grn_koopmanshuis');
  });
  it('neorenaissance 1860–1910', () => { expect(kies({ bouwjaar: 1885 })).toBe('grn_neorenaissance'); });
  it("Amsterdamse School jaren '20–'30", () => { expect(kies({ bouwjaar: 1928 })).toBe('grn_amsterdamse_school'); });
  it('wederopbouw 1945–1965', () => { expect(kies({ bouwjaar: 1955 })).toBe('grn_wederopbouw'); });
  it("systeembouw jaren '60–'80", () => { expect(kies({ bouwjaar: 1975, height: 14 })).toBe('grn_systeembouw'); });
  it('modern na 1990', () => { expect(kies({ bouwjaar: 2005 })).toBe('grn_modern'); });
  it('BAG 1915 = onbekend-oud: geen jaren-10-stijl, wel 19e eeuw', () => {
    const p = plot({ bouwjaar: BAG_ONBEKEND_OUD });
    expect(p.old).toBe(true);
    expect(p.year).toBe(0);
    expect(['grn_neorenaissance', 'grn_koopmanshuis', 'grn_amsterdamse_school']).toContain(kiesStijl(p).meta.id);
    expect(built(p, 1990, 2030)).toBe(0);
  });
  it('te hoog of te breed: geen koopmanshuis', () => {
    expect(STIJL_BY_ID.grn_koopmanshuis.fits(plot({ bouwjaar: 1650, height: 30 }, { ring: 'in' }))).toBe(0);
  });
  it('deterministisch per pand', () => {
    const ids = Array.from({ length: 40 }, (_, i) => String(14100010900000 + i));
    const a = ids.map((id) => kiesStijl(plot({ id, bouwjaar: 1912 }))?.meta.id);
    const b = ids.map((id) => kiesStijl(plot({ id, bouwjaar: 1912 }))?.meta.id);
    expect(a).toEqual(b);
  });
});

describe('stijlSpec', () => {
  it('geeft een straatref-spec met atlasstijl, assen en gs', () => {
    const p = plot({ bouwjaar: 1885 });
    const s = stijlSpec(p, STIJL_BY_ID.grn_neorenaissance);
    expect(s).toMatchObject({ stijl: 'S04', top: 'lijst', auto: true, gs: 'grn_neorenaissance', materiaal: 'baksteen' });
    expect(s.assen).toBeGreaterThanOrEqual(2);
    expect(s.kleur).toMatch(/^#[0-9a-f]{6}$/);
    expect(fcWithSpec(pand().fc, s)[1]).toBe(3); // S04
  });
  it('gemeten kleur gaat voor de stijlkleur', () => {
    const p = plot({ bouwjaar: 1885, colour: '#ff0000' });
    expect(stijlSpec(p, STIJL_BY_ID.grn_neorenaissance).kleur).toBeUndefined();
  });
  it('winkelplint: pui bij winkelgebruik, historisch onder oude atlas, modern onder nieuwe', () => {
    expect(stijlSpec(plot({ bouwjaar: 1885, use: 'winkel' }), STIJL_BY_ID.grn_neorenaissance)).toMatchObject({ pui: 'etalage', gsPlint: 'grn_winkelplint' });
    expect(stijlSpec(plot({ bouwjaar: 1960, use: 'winkel' }), STIJL_BY_ID.grn_wederopbouw).pui).toBe('modern');
    expect(stijlSpec(plot({ bouwjaar: 1960, use: 'horeca' }), STIJL_BY_ID.grn_wederopbouw).pui).toBe('horeca');
    expect(stijlSpec(plot({ bouwjaar: 1960, use: 'kantoor' }, { shopStreet: true, ring: 'in' }), STIJL_BY_ID.grn_wederopbouw).pui).toBeUndefined();
  });
  it('winkelplint alleen bij een zaak: woonpand in een winkelstraat niet, OSM-winkel in de footprint wel', () => {
    for (let i = 0; i < 40; i++) { // vroeger 55 % kans per woonpand in een winkelstraat binnen de ring
      const p = plotOf(pand({ id: `w${i}`, bouwjaar: 1885, use: 'wonen' }), { frontage: 7, shopStreet: true, ring: 'in' });
      expect(stijlSpec(p, STIJL_BY_ID.grn_neorenaissance).gsPlint).toBeUndefined();
    }
    expect(stijlSpec(plot({ bouwjaar: 1885, use: 'wonen' }, { shop: 'winkel' }), STIJL_BY_ID.grn_neorenaissance).pui).toBe('etalage');
    expect(stijlSpec(plot({ bouwjaar: 1885, use: 'wonen' }, { shop: 'horeca' }), STIJL_BY_ID.grn_neorenaissance).pui).toBe('horeca');
  });
  it('generatorwinkelpui zonder zaak wordt een woonbegane grond', () => {
    const s = stijlSpec(plot({ bouwjaar: 1885, use: 'wonen', fc: [1, 3, 1, 0, 0, 3, 1] }), STIJL_BY_ID.grn_neorenaissance);
    expect(s.pui).toBe('woon');
    expect(fcWithSpec([1, 3, 1, 0, 0, 3, 1], s)[2]).toBe(0);
    expect(stijlSpec(plot({ bouwjaar: 1885, use: 'wonen' }), STIJL_BY_ID.grn_neorenaissance).pui).toBeUndefined(); // G01 blijft
  });
  it('neutraal (geschat jaar): geen speklagen, erker of klokgevel', () => {
    for (let i = 0; i < 30; i++) {
      const p = plotOf(pand({ id: `n${i}`, bouwjaar: 1979, height: 7 }), { frontage: 6, jaar: { year: 1906, old: false, neutraal: true, bron: 'buurt' } });
      expect(p.year).toBe(1906);
      const st = kiesStijl(p);
      expect(st.meta.id).toBe('grn_neorenaissance');
      const L = st.layout(p, H);
      expect(L.band).toBeNull();
      expect(L.erker).toBeNull();
    }
  });
  it('bouwblok (Amsterdamse School) deelt kleur en kozijn', () => {
    const a = stijlSpec(plotOf(pand({ id: 'a1', bouwjaar: 1928 }), { frontage: 6, blok: 'blok7' }), STIJL_BY_ID.grn_amsterdamse_school);
    const b = stijlSpec(plotOf(pand({ id: 'b2', bouwjaar: 1928 }), { frontage: 6, blok: 'blok7' }), STIJL_BY_ID.grn_amsterdamse_school);
    expect(a.kozijn).toBe(b.kozijn);
    expect(a.gsBand).toEqual(b.gsBand);
  });
  it('elke stijl levert een geldige layout', () => {
    for (const s of STIJLEN) {
      const L = s.layout(plot({ bouwjaar: s.meta.years[0] + 5 }), H);
      expect(['S03', 'S04', 'S06', 'S07', 'S08']).toContain(L.atlas);
      expect(L.aswijdte).toBeGreaterThan(1.5);
    }
  });
});

// --- dress op de shaderindeling ----------------------------------------------------------------------------------------
const plane = { dx: 1, dz: 0, nx: 0, nz: -1, d: 5, u0: 10, len: 8, eave: 11, top: 11, mid: [14, -5] };
function front(style, gType = 0, look = {}) {
  const L = layoutPlane(plane, { style, gType, id: 'x1' });
  return makeFront({ plane, L, style, gType }, { wall: '#8e4a36', frame: null, seed: 'x1', ...look });
}

describe('dress', () => {
  it('dorpels liggen precies onder de shaderramen (windowRects)', () => {
    const f = front('S04');
    sills(f, { ground: false });
    const rects = windowRects('S04', f.L);
    expect(f.out.length / 9).toBe(rects.length);
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i], o = i * 9;
      expect((f.out[o] + f.out[o + 1]) / 2).toBeCloseTo(r.cx, 5);
      expect(f.out[o + 3]).toBeCloseTo(r.y0 + 0.01 * floorFrames(f)[0].sy, 5);
      expect(f.out[o + 1] - f.out[o]).toBeGreaterThan(r.w);
    }
  });
  it('kroonlijst ligt in de lijstzone (goot − lijsthoogte … goot)', () => {
    const f = front('S03');
    cornice(f);
    for (let o = 0; o < f.out.length; o += 9) { expect(f.out[o + 2]).toBeGreaterThanOrEqual(f.eave - f.cornH - 1e-6); expect(f.out[o + 3]).toBeLessThanOrEqual(f.eave + 1e-6); }
  });
  it('speklagen = de shaderbanden (spekBands), aanzetband om de ramen heen', () => {
    const f = front('S04');
    speklagen(f, '#e8e2d2');
    const fr = floorFrames(f)[1], [low] = spekBands(false);
    expect(f.out.some((v, i) => i % 9 === 2 && Math.abs(v - (fr.base + low[0] * fr.sy)) < 1e-6)).toBe(true);
    const rects = windowRects('S04', f.L);
    for (let o = 0; o < f.out.length; o += 9) for (const r of rects) {
      const overlapX = Math.min(f.out[o + 1], r.cx + r.w / 2) - Math.max(f.out[o], r.cx - r.w / 2);
      const overlapY = Math.min(f.out[o + 3], r.y0 + r.h) - Math.max(f.out[o + 2], r.y0);
      expect(overlapX > 0.02 && overlapY > 0.02).toBe(false); // nooit vóór het glas
    }
  });
  it('panelen alleen tussen de stijlen (S07)', () => {
    const f = front('S07');
    panelen(f, '#5b6b73');
    expect(f.out.length).toBeGreaterThan(0);
    for (let o = 0; o < f.out.length; o += 9) expect(f.out[o + 5] - f.out[o + 4]).toBeLessThan(0.03);
  });
  it('pui: puilijst over de hele breedte (G02)', () => {
    const f = front('S04', 1);
    pui(f);
    expect(f.out[1] - f.out[0]).toBeGreaterThan(f.W);
  });
  it('kozijnkleur kleurt lichte atlaspixels mee, zoals de shader', () => {
    expect(atlasColor('#efe7d2', null)).toEqual(lin('#efe7d2'));
    const g = atlasColor('#efe7d2', '#2e4a3a');
    expect(g[1]).toBeGreaterThan(g[0]); // groen kozijn
    expect(atlasColor('#7b7871', '#2e4a3a')).toEqual(lin('#7b7871')); // donkere plint blijft
  });
  it('naar de wereld: doos op het muurvlak, kolommen u·sx, y·sy, n·sz', () => {
    const w = boxesToWorld(plane, [1, 3, 2, 2.5, 0, 0.1, 0.5, 0.5, 0.5]);
    expect(w.length).toBe(INST);
    expect(w[0]).toBeCloseTo(2); expect(w[4]).toBeCloseTo(0.5); expect(w[8]).toBeCloseTo(-0.1);
    expect(w[9]).toBeCloseTo(12); expect(w[10]).toBeCloseTo(2.25); expect(w[11]).toBeCloseTo(-5);
  });
  it('cellen en dichtstbijzijnde eerst', () => {
    const g = bucketInstances([boxesToWorld(plane, [1, 3, 2, 2.5, 0, 0.1, 0.5, 0.5, 0.5])]);
    expect([...g.keys()]).toEqual(['0,-1']);
    const c = nearCells(10, -5, 40);
    expect(c[0]).toBe('0,-1');
  });
  it('diepte vloeit weg tussen DRESS_FADE en DRESS_FAR', () => {
    expect(dressDepth(10)).toBe(1);
    expect(dressDepth(DRESS_FAR + 5)).toBe(0);
    expect(dressDepth((DRESS_FADE + DRESS_FAR) / 2)).toBeCloseTo(0.5);
  });
  it('recordStijlFront: elke straatzijde één keer (hoekpanden), kleine stukjes niet', () => {
    const b = {};
    recordStijlFront(b, plane, { nBays: 3 }, 'S04', 0);
    recordStijlFront(b, plane, { nBays: 3 }, 'S04', 0); // zelfde vlak opnieuw
    recordStijlFront(b, { ...plane, nx: 1, nz: 0, dx: 0, dz: -1, u0: 3, d: 9, len: 4 }, { nBays: 1 }, 'S04', 0); // zijgevel
    recordStijlFront(b, { ...plane, nx: 0.7, nz: 0.7, u0: 1, d: 2, len: 1.2 }, { nBays: 0 }, 'S04', 0); // afgeschuinde hoek
    expect(b.stF.length).toBe(2);
    expect(b.stF.map((r) => r.L.nBays)).toEqual([3, 1]);
  });
  it('achtergang: buurpand binnen 4 m vóór het vlak, een straat niet', () => {
    const sq = (x0, z0, x1, z1, id) => ({ id, footprint: [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] });
    const self = sq(0, 0, 6, 10, 'a');
    const steeg = createFootprintIndex([self, sq(-2, 12.3, 8, 20, 'b')]); // 2,3 m erachter (Boterdiep)
    const straat = createFootprintIndex([self, sq(-2, 19, 8, 28, 'c')]); // 9 m: straat
    expect(achtergang(steeg, self, [3, 10], [0, 1])).toBe(true);
    expect(achtergang(straat, self, [3, 10], [0, 1])).toBe(false);
    expect(achtergang(null, self, [3, 10], [0, 1])).toBe(false);
  });
  it('elke stijl kleedt een gevel zonder fouten en binnen de muur', () => {
    for (const s of STIJLEN) {
      const f = front(s.layout(plot({ bouwjaar: s.meta.years[0] + 5 }), H).atlas, 0, { band: { code: 1, kleur: '#e8e2d2' } });
      s.dress(f, H);
      for (let o = 0; o < f.out.length; o += 9) {
        expect(f.out[o]).toBeGreaterThanOrEqual(-0.11); expect(f.out[o + 1]).toBeLessThanOrEqual(f.W + 0.11);
        expect(f.out[o + 5] - f.out[o + 4]).toBeLessThanOrEqual(0.4);
      }
    }
  });
});
