import { describe, it, expect } from 'vitest';
import { schatJaren, BAG_ONBEKEND } from '../src/lib/gevelJaar.js';

// rij van smalle panden langs x (5 m breed, 8 m diep), aaneen; `z0` verschuift de rij
const rij = (n, year, { x0 = 0, z0 = 0, H = 8, W = 5, blok = null, pre = 'p' } = {}) => Array.from({ length: n }, (_, i) => {
  const x = x0 + i * W;
  return { id: `${pre}${i}`, year: typeof year === 'function' ? year(i) : year, H, W, c: [x + W / 2, z0 + 4], box: [x, z0, x + W, z0 + 8], blok: blok ?? `${pre}-blok` };
});

describe('schatJaren (zichtbaar bouwjaar)', () => {
  it('bekend jaar zonder bijzonderheden blijft het BAG-jaar', () => {
    const r = schatJaren(rij(6, 1885));
    expect(r.get('p2')).toMatchObject({ year: 1885, old: false, neutraal: false, bron: 'bag' });
  });
  it('BAG 1915 naast een bekende rij van vóór 1940 krijgt het jaar van de rij', () => {
    const items = rij(5, (i) => (i === 2 ? BAG_ONBEKEND : 1898), { blok: null }).map((it, i) => ({ ...it, blok: `b${i}` }));
    expect(schatJaren(items).get('p2')).toMatchObject({ year: 1898, old: false, bron: 'rij' });
  });
  it('BAG 1915 zonder bekende buren blijft onbekend-oud', () => {
    const r = schatJaren(rij(4, BAG_ONBEKEND));
    expect(r.get('p1')).toMatchObject({ year: 0, old: true, bron: 'onbekend' });
  });
  it('één afwijker (renovatiejaar) in een gelijke rij oudere panden: jaar van de rij, neutraal', () => {
    const items = rij(5, (i) => (i === 2 ? 1979 : 1905)).map((it, i) => ({ ...it, blok: `b${i}` }));
    expect(schatJaren(items).get('p2')).toMatchObject({ year: 1905, bron: 'rij', neutraal: true });
  });
  it('lage smalle rij uit 1979 tussen oude bebouwing (Oosterpoort): oude periode, neutraal; het hele blok gelijk', () => {
    const nieuw = rij(10, 1979, { pre: 'n', blok: 'stadsvernieuwing' });
    const oud = rij(10, (i) => 1900 + (i % 4), { pre: 'o', z0: 20 }).map((it, i) => ({ ...it, blok: `o${i}` }));
    const r = schatJaren([...nieuw, ...oud]);
    for (let i = 0; i < 10; i++) expect(r.get(`n${i}`)).toMatchObject({ bron: 'buurt', neutraal: true });
    expect(r.get('n0').year).toBeGreaterThanOrEqual(1900);
    expect(r.get('n0').year).toBeLessThan(1940);
    expect(new Set(nieuw.map((it) => r.get(it.id).year)).size).toBe(1);
  });
  it('flat uit 1975 of een nieuwe wijk zonder oude bebouwing blijft 1975 (systeembouw)', () => {
    const oud = rij(10, 1900, { pre: 'o', z0: 20 }).map((it, i) => ({ ...it, blok: `o${i}` }));
    const flat = [{ id: 'f', year: 1975, H: 14, W: 30, c: [15, 4], box: [0, 0, 30, 8], blok: 'f' }];
    expect(schatJaren([...flat, ...oud]).get('f')).toMatchObject({ year: 1975, bron: 'bag' });
    const wijk = rij(12, 1975, { pre: 'w', blok: 'w' }).concat(rij(12, 1972, { pre: 'v', z0: 20, blok: 'v' }));
    expect(schatJaren(wijk).get('w3')).toMatchObject({ year: 1975, bron: 'bag', neutraal: false });
  });
});
