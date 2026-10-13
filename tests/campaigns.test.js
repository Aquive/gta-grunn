import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseCampaigns, createCampaignRegistry, placeholderCampaigns } from '../src/lib/campaigns.js';
import { PLACEHOLDERS } from '../src/lib/abriPosters.js';

const SRC = { author: 'test', license: 'CC0', origin: 'eigen ontwerp' };
const camp = (id, extra = {}) => ({ id, name: id.toUpperCase(), category: 'test', assets: { poster_abri: `ads/${id}.webp` }, source: SRC, ...extra });

describe('parseCampaigns', () => {
  it('leest {campaigns: [...]}, een array en een JSON-string', () => {
    expect(parseCampaigns({ campaigns: [camp('a')] }).campaigns.map((c) => c.id)).toEqual(['a']);
    expect(parseCampaigns([camp('a'), camp('b')]).campaigns.length).toBe(2);
    expect(parseCampaigns(JSON.stringify([camp('a')])).campaigns.length).toBe(1);
    expect(parseCampaigns('kapot').campaigns).toEqual([]);
  });
  it('zonder source/licentie geen campagne (§6.1); per asset mag een eigen source', () => {
    const r = parseCampaigns([camp('a', { source: { author: 'x' } }), camp('b', { source: undefined, assets: { poster_abri: { path: 'ads/b.webp', source: SRC } } })]);
    expect(r.campaigns.map((c) => c.id)).toEqual(['b']);
    expect(r.errors.some((e) => e.includes('a'))).toBe(true);
  });
  it('weigert absolute paden, .. , onbekende formaten en extensies; dubbele ids', () => {
    const r = parseCampaigns([camp('a', { assets: { poster_abri: '/abs.webp', billboard: 'ads/../x.webp', zeppelin: 'ads/z.webp', banner: 'ads/b.gif', square: 'ads/ok.png' } }), camp('a')]);
    expect(r.campaigns.length).toBe(1);
    expect(Object.keys(r.campaigns[0].assets)).toEqual(['square']);
    expect(r.errors.length).toBeGreaterThanOrEqual(5);
  });
  it('weight standaard 1, negatief → 0', () => {
    const r = parseCampaigns([camp('a'), camp('b', { weight: -2 }), camp('c', { weight: 3 })]);
    expect(r.campaigns.map((c) => c.weight)).toEqual([1, 0, 3]);
  });
});

describe('CampaignRegistry.pickFor', () => {
  const R = createCampaignRegistry([camp('a'), camp('b'), camp('c'), camp('d', { assets: { billboard: 'ads/d.webp' } })]);
  it('assets(format) = alle assets van dat formaat, in volgorde', () => {
    expect(R.assets('poster_abri').map((a) => a.path)).toEqual(['ads/a.webp', 'ads/b.webp', 'ads/c.webp']);
    expect(R.assets('billboard').map((a) => a.campaignId)).toEqual(['d']);
  });
  it('deterministisch per surface, filtert op formaat', () => {
    const p = R.pickFor('abri:x', { format: 'poster_abri' });
    expect(R.pickFor('abri:x', { format: 'poster_abri' })).toEqual(p);
    expect(p.length).toBe(1); expect(['a', 'b', 'c']).toContain(p[0].campaignId);
    expect(R.pickFor('abri:x', { format: 'billboard' })[0].campaignId).toBe('d');
    expect(R.pickFor('abri:x', { format: 'banner' })).toEqual([]);
  });
  it('count: verschillende assets zolang er genoeg zijn, daarna herhalen', () => {
    for (let i = 0; i < 100; i++) {
      const [f, b] = R.pickFor(`s${i}`, { format: 'poster_abri', count: 2 });
      expect(f.path).not.toBe(b.path);
    }
    const one = createCampaignRegistry([camp('a')]);
    const [f, b] = one.pickFor('x', { format: 'poster_abri', count: 2 });
    expect(f.path).toBe('ads/a.webp'); expect(b.path).toBe('ads/a.webp');
  });
  it('gewogen: weight 0 nooit, zwaar vaker; spreidt over alle', () => {
    const W = createCampaignRegistry([camp('a', { weight: 0 }), camp('b', { weight: 1 }), camp('c', { weight: 4 })]);
    const n = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 2000; i++) n[W.pickFor(`k${i}`, { format: 'poster_abri' })[0].campaignId]++;
    expect(n.a).toBe(0); expect(n.c).toBeGreaterThan(n.b * 2.5); expect(n.b).toBeGreaterThan(0);
  });
  it('seed verandert de keuze, maar blijft deterministisch', () => {
    let diff = 0;
    for (let i = 0; i < 50; i++) if (R.pickFor(`k${i}`, { format: 'poster_abri', seed: 1 })[0].path !== R.pickFor(`k${i}`, { format: 'poster_abri', seed: 2 })[0].path) diff++;
    expect(diff).toBeGreaterThan(10);
  });
  it('geldigheidsperiode op datum (inclusief grenzen)', () => {
    const V = createCampaignRegistry([camp('oud', { valid: { to: '2026-01-31' } }), camp('nu', { valid: { from: '2026-10-01', to: '2026-10-31' } })]);
    expect(V.pickFor('x', { format: 'poster_abri', date: '2026-10-31' })[0].campaignId).toBe('nu');
    expect(V.pickFor('x', { format: 'poster_abri', date: new Date(2026, 0, 31, 12) })[0].campaignId).toBe('oud');
    expect(V.pickFor('x', { format: 'poster_abri', date: '2026-06-01' })).toEqual([]);
    expect(V.pickFor('x', { format: 'poster_abri' }).length).toBe(1); // zonder datum geen filter
  });
  it('filter op een subset (bijv. alleen geladen assets)', () => {
    const p = R.pickFor('y', { format: 'poster_abri', count: 3, filter: (a) => a.path !== 'ads/b.webp' });
    expect(p.length).toBe(3);
    expect(new Set(p.slice(0, 2).map((a) => a.path))).toEqual(new Set(['ads/a.webp', 'ads/c.webp']));
    expect(p.some((a) => a.path === 'ads/b.webp')).toBe(false);
  });
});

describe('placeholders', () => {
  it('zonder campagnes: de procedurele placeholders als campagnes zonder pad', () => {
    const P = createCampaignRegistry(placeholderCampaigns(PLACEHOLDERS, 'poster_abri'));
    const a = P.assets('poster_abri');
    expect(a.length).toBe(PLACEHOLDERS.length);
    expect(a[0].path).toBe(null); expect(a[0].placeholder).toBe(PLACEHOLDERS[0]);
    expect(P.pickFor('abri:z', { format: 'poster_abri', count: 2 }).length).toBe(2);
  });
});

describe('public/campaigns.json', () => {
  const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
  const r = parseCampaigns(json);
  it('is geldig en heeft de PTT-abriposter met herkomst', () => {
    expect(r.errors).toEqual([]);
    const ptt = r.campaigns.find((c) => c.id === 'ptt');
    expect(ptt.assets.poster_abri.path).toBe('abri/ptt-tegenwind.webp');
    expect(ptt.assets.poster_abri.source.license).toBeTruthy();
  });
  it('acceptatie Fase A: één campagne op twee verschillende abri\'s, zonder code per campagne', () => {
    const R = createCampaignRegistry(r.campaigns);
    const a = R.pickFor('abri:Vismarkt@10,20', { format: 'poster_abri', count: 2 });
    const b = R.pickFor('abri:Grote Markt@300,-40', { format: 'poster_abri', count: 2 });
    expect(a[0].campaignId).toBe('ptt'); expect(b[0].campaignId).toBe('ptt');
  });
});
