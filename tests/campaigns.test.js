import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { parseCampaigns, createCampaignRegistry, placeholderCampaigns, PLACEMENTS, PLACEMENT_FORMATS, allowsPlacement, campaignsFor, placementFilter, placementRegistry, sloganOf } from '../src/lib/campaigns.js';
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

describe('placements', () => {
  const list = [camp('a', { placements: ['abri'] }), camp('b', { placements: ['zuil', 'abri'] }), camp('c'), camp('d', { placements: [] })];
  it('allowsPlacement: zonder placements overal, lege lijst nergens', () => {
    expect(allowsPlacement(list[0], 'abri')).toBe(true); expect(allowsPlacement(list[0], 'zuil')).toBe(false);
    expect(allowsPlacement(list[2], 'vlag')).toBe(true); expect(allowsPlacement(list[3], 'abri')).toBe(false);
  });
  it('campaignsFor en placementRegistry filteren de campagnes per object', () => {
    expect(campaignsFor({ campaigns: list }, 'abri').map((c) => c.id)).toEqual(['a', 'b', 'c']);
    expect(campaignsFor(list, 'zuil').map((c) => c.id)).toEqual(['b', 'c']);
    expect(placementRegistry(list, 'zuil').assets('poster_abri').map((a) => a.campaignId)).toEqual(['b', 'c']);
  });
  it('placementFilter werkt op assets (pickFor)', () => {
    const R = createCampaignRegistry(list);
    const p = R.pickFor('x', { format: 'poster_abri', count: 4, filter: placementFilter('zuil') });
    expect(new Set(p.map((a) => a.campaignId))).toEqual(new Set(['b', 'c']));
  });
  it('normaliseert placements/areas/brand en meldt onbekende placements', () => {
    const r = parseCampaigns([camp('a', { placements: ['abri', 'zeppelin'], areas: ['vismarkt'], brand: 'merk' })]);
    expect(r.campaigns[0].placements).toEqual(['abri', 'zeppelin']);
    expect(r.campaigns[0].areas).toEqual(['vismarkt']); expect(r.campaigns[0].brand).toBe('merk');
    expect(r.errors.some((e) => e.includes('zeppelin'))).toBe(true);
    expect(parseCampaigns([camp('b')]).campaigns[0].brand).toBe('b');
  });
  it('slogan per asset gaat voor de campagneslogan', () => {
    const R = createCampaignRegistry([camp('a', { slogan: 'campagne', assets: { poster_abri: 'ads/a.webp', billboard: { path: 'ads/a-bb.webp', slogan: 'eigen' } } })]);
    expect(sloganOf(R.assets('poster_abri')[0])).toBe('campagne');
    expect(sloganOf(R.assets('billboard')[0])).toBe('eigen');
  });
});

describe('public/campaigns.json (gegenereerd door scripts/build-ads.mjs)', () => {
  const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));
  const r = parseCampaigns(json);
  it('is geldig: elke campagne heeft placements, herkomst (CC0, eigen ontwerp) en alleen webp-paden die bestaan', () => {
    expect(r.errors).toEqual([]);
    expect(r.campaigns.length).toBe(json.campaigns.length);
    for (const c of json.campaigns) {
      expect(c.placements?.length, c.id).toBeGreaterThan(0);
      expect(c.source.license).toBe('CC0'); expect(c.source.origin).toMatch(/build-ads/);
      for (const a of Object.values(c.assets)) {
        const path = typeof a === 'string' ? a : a.path;
        expect(path, c.id).toMatch(/^ads\/[a-z0-9-]+\/[a-z_]+\.webp$/);
        expect(existsSync(new URL(`../public/${path}`, import.meta.url)), path).toBe(true);
        expect(a.placeholder).toBeUndefined();
      }
    }
  });
  it('elke placement heeft het formaat van zijn object, en elk asset hangt ergens', () => {
    for (const c of r.campaigns) {
      for (const p of c.placements) expect(PLACEMENT_FORMATS[p].some((f) => c.assets[f]), `${c.id} → ${p}`).toBe(true);
      for (const f of Object.keys(c.assets)) expect(c.placements.some((p) => PLACEMENT_FORMATS[p].includes(f)), `${c.id}.${f}`).toBe(true);
    }
  });
  it('elk object heeft campagnes; de 15 campagnes uit het contentplan zijn er', () => {
    for (const p of PLACEMENTS) expect(campaignsFor(json, p).length, p).toBeGreaterThan(0);
    const brands = new Set(r.campaigns.map((c) => c.brand));
    for (const b of ['ptt', 'kamerkrap', 'eierbal-express', 'fiets-m-drin', 'ome-loeks', 'grunnfit', 'noordelijk-licht', 'eem-pay', 'grunn-fm', 'gemeente-grunn', 'kei', 'eierbal-festival', 'privacy-plus', 'ai-academy', 'fiets-vermist']) expect(brands.has(b), b).toBe(true);
  });
  it('lantaarn: minstens 10 merken, PTT is niet dominant; winkel-krijtborden: minstens 8 passen bij winkels', () => {
    const lantaarn = campaignsFor(json, 'lantaarn');
    expect(new Set(lantaarn.map((c) => c.brand)).size).toBeGreaterThanOrEqual(10);
    for (const c of lantaarn) expect(c.assets.poster_small, c.id).toBeTruthy();
    const winkelKrijt = campaignsFor(json, 'stoepbord').filter((c) => c.category === 'shop' && (!c.shops?.length || c.shops.includes('winkel')));
    expect(winkelKrijt.length).toBeGreaterThanOrEqual(8);
    const horecaKrijt = campaignsFor(json, 'stoepbord').filter((c) => c.category === 'shop' && c.shops?.includes('horeca'));
    expect(horecaKrijt.length).toBeGreaterThanOrEqual(7);
  });
  it('§18: abri = PTT, KamerKrap, Eierbal Express, Ome Loeks, GrunnFit, EemPay; bouwhek = Gemeente Grunn', () => {
    expect(new Set(campaignsFor(json, 'abri').map((c) => c.brand))).toEqual(new Set(['ptt', 'kamerkrap', 'eierbal-express', 'ome-loeks', 'grunnfit', 'eem-pay']));
    expect(new Set(campaignsFor(json, 'bouwhek').map((c) => c.brand))).toEqual(new Set(['gemeente-grunn']));
    expect(campaignsFor(json, 'verkiezingsbord').length).toBe(8);
  });
  it('acceptatie Fase A: één campagne op meerdere abri\'s, zonder code per campagne', () => {
    const R = placementRegistry(json, 'abri');
    const ptt = Array.from({ length: 40 }, (_, i) => R.pickFor(`abri:halte-${i}`, { format: 'poster_abri', count: 2 })).flat().filter((a) => a.campaignId === 'ptt');
    expect(ptt.length).toBeGreaterThanOrEqual(2);
    expect(ptt[0].path).toBe('ads/ptt/poster_abri.webp');
  });
});
