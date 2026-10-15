import { describe, it, expect } from 'vitest';
import { assignCampaigns, mixStats, areaWeight, mixKey } from '../src/lib/adMix.js';
import { createAreaIndex, canonicalAreas, BINNENSTAD } from '../src/lib/adAreas.js';
import { assignShopAds, shopRole, shopTint, fitsUse, isShopAsset, SHOP_TINTS } from '../src/lib/shopAds.js';

const c = (id, extra = {}) => ({ id, weight: 1, areas: [], ...extra });
const row = (n, step = 20, street = null) => Array.from({ length: n }, (_, i) => ({ key: `s${i}`, x: i * step, z: 0, street }));
const keyOf = (x) => x.id;

describe('adAreas', () => {
  const roads = [
    { name: 'Herestraat', kind: 'pedestrian', points: [[20, 150], [40, 400]] },
    { name: 'Poelestraat', kind: 'pedestrian', points: [[162, 110], [398, 120]] },
    { name: 'Emmasingel', kind: 'secondary', points: [[-400, 700], [0, 760]] },
  ];
  const idx = createAreaIndex({ roads });
  it('Grote Markt ligt in binnenstad en op de Grote Markt, het station erbuiten', () => {
    expect(idx.areasAt(45, 68)).toEqual(expect.arrayContaining(['hele_stad', 'binnenstad', 'grote_markt']));
    const st = idx.areasAt(-200, 890);
    expect(st).toContain('station');
    expect(st).not.toContain('binnenstad');
  });
  it('straatbuffers: winkelstraten, uitgaansstraten, hoofdroute; straatnaam', () => {
    expect(idx.areasAt(30, 250)).toContain('winkelstraten');
    expect(idx.areasAt(250, 115)).toEqual(expect.arrayContaining(['uitgaansstraten', 'poelestraat']));
    expect(idx.areasAt(-200, 735)).toContain('hoofdroute');
    expect(idx.areasAt(-200, 600)).not.toContain('hoofdroute');
    expect(idx.streetAt(31, 260)).toBe('Herestraat');
    expect(idx.streetAt(600, 600)).toBeNull();
  });
  it('zonder wegen alleen polygoon en cirkels', () => {
    expect(createAreaIndex().areasAt(30, 250)).not.toContain('winkelstraten');
    expect(BINNENSTAD.length).toBeGreaterThan(5);
  });
  it('aliassen en onbekende gebieden', () => {
    expect(canonicalAreas(['centrum', 'binnenstad', 'bouwplaatsen', 'fietsroutes'])).toEqual(['binnenstad', 'hoofdroute']);
  });
});

describe('areaWeight', () => {
  it('stadsbreed = 1; specifiek gebied sterk, binnenstad mild', () => {
    expect(areaWeight([], new Set())).toBe(1);
    expect(areaWeight(['bouwplaatsen'], new Set())).toBe(1); // onbekend = stadsbreed
    expect(areaWeight(['vismarkt'], new Set(['vismarkt']))).toBe(4);
    expect(areaWeight(['vismarkt'], new Set(['binnenstad']))).toBe(0.5);
    expect(areaWeight(['binnenstad'], new Set(['binnenstad']))).toBe(1);
    expect(areaWeight(['binnenstad', 'grote_markt'], new Set(['binnenstad', 'grote_markt']))).toBe(4);
  });
});

describe('assignCampaigns', () => {
  const cands = ['a', 'b', 'c', 'd'].map((id) => c(id));
  it('deterministisch en dezelfde campagne niet binnen minDist', () => {
    const sites = row(80, 15);
    const p = assignCampaigns(sites, cands, { keyOf });
    expect(assignCampaigns(sites, cands, { keyOf })).toEqual(p);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length && (j - i) * 15 < 60; j++) expect(p[i].id).not.toBe(p[j].id);
  });
  it('te weinig campagnes: kiest de verst weg hangende', () => {
    const p = assignCampaigns(row(6, 10), [c('a'), c('b')], { keyOf });
    expect(p.every(Boolean)).toBe(true);
    for (let i = 1; i < p.length; i++) expect(p[i].id).not.toBe(p[i - 1].id);
  });
  it('§8: niet vijf keer op rij langs dezelfde straat (ook buiten minDist)', () => {
    const sites = row(200, 100, 'Herestraat');
    const p = assignCampaigns(sites, [c('a', { weight: 50 }), c('b')], { keyOf, minDist: 0 });
    for (let i = 4; i < p.length; i++) expect(new Set(p.slice(i - 4, i + 1).map((x) => x.id)).size).toBeGreaterThan(1);
  });
  it('voorkeursgebied: vaker in het gebied, zelden erbuiten', () => {
    const sites = row(400, 70);
    const areasAt = (x) => (x < 14000 ? ['hele_stad', 'vismarkt'] : ['hele_stad']);
    const p = assignCampaigns(sites, [c('vis', { areas: ['vismarkt'] }), c('x'), c('y')], { keyOf, areasAt, minDist: 0 });
    const inA = p.filter((x, i) => sites[i].x < 14000 && x.id === 'vis').length, outA = p.filter((x, i) => sites[i].x >= 14000 && x.id === 'vis').length;
    expect(inA).toBeGreaterThan(2 * outA);
  });
  it('allow per plek en gewicht 0 = nooit', () => {
    const p = assignCampaigns(row(20, 100), [c('a'), c('b', { weight: 0 }), c('c')], { keyOf, minDist: 0 });
    expect(p.some((x) => x.id === 'b')).toBe(false);
    const q = assignCampaigns(row(5, 100).map((s) => ({ ...s, allow: (x) => x.id === 'c' })), [c('a'), c('c')], { keyOf, minDist: 0, runLen: 0 });
    expect(q.every((x) => x.id === 'c')).toBe(true);
    expect(assignCampaigns(row(2), [], { keyOf })).toEqual([null, null]);
  });
  it('merken met meerdere assets wegen samen als één campagne; mixKey = merk', () => {
    const a = (id, brand) => ({ campaignId: id, weight: 1, campaign: { brand, areas: [] } });
    const cands2 = [a('fv-a', 'fv'), a('fv-b', 'fv'), a('fv-c', 'fv'), a('ptt', 'ptt')];
    const p = assignCampaigns(row(600, 100), cands2, { minDist: 0, runLen: 0 });
    const fv = p.filter((x) => mixKey(x) === 'fv').length;
    expect(fv / p.length).toBeGreaterThan(0.4);
    expect(fv / p.length).toBeLessThan(0.6);
  });
});

describe('mixStats', () => {
  it('telt per drager en campagne en vindt de grootste groep binnen 60 m', () => {
    const items = [
      { carrier: 'raam', campaign: 'k', x: 0, z: 0 }, { carrier: 'raam', campaign: 'k', x: 50, z: 0 }, { carrier: 'raam', campaign: 'k', x: 100, z: 0 },
      { carrier: 'raam', campaign: 'k', x: 500, z: 0 }, { carrier: 'stoep', campaign: 'k', x: 20, z: 0 }, { carrier: 'stoep', campaign: 'e', x: 0, z: 0 },
    ];
    const s = mixStats(items);
    expect(s.total).toBe(6);
    expect(s.carriers.raam.count).toBe(4);
    expect(s.carriers.raam.campaigns.k).toBe(4);
    expect(s.campaigns.k).toBe(5);
    expect(s.maxCluster).toEqual({ carrier: 'raam', campaign: 'k', size: 3 });
    expect(s.carriers.stoep.maxCluster.size).toBe(1);
  });
});

describe('shopAds', () => {
  const asset = (id, category, shops = [], brand = id) => ({ campaignId: id, weight: 1, campaign: { category, shops, brand, areas: [] } });
  const cands = [asset('shop-menu', 'shop', ['horeca']), asset('shop-sale', 'shop', ['winkel']), asset('shop-open', 'shop'), asset('shop-tijden', 'shop'), asset('eierbal', 'fictional_brand', ['horeca']), asset('fit', 'fictional_brand', ['winkel'])];
  const sites = Array.from({ length: 300 }, (_, n) => ({ key: `k${n}`, x: (n % 30) * 12, z: Math.floor(n / 30) * 12, use: n % 2 ? 'horeca' : 'winkel', role: shopRole(`p${n}`, 'test') }));
  const p = assignShopAds(sites, cands);
  it('rol: ≈ 18 % campagne, deterministisch per pand', () => {
    const share = sites.filter((s) => s.role === 'campaign').length / sites.length;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.26);
    expect(shopRole('x1', 'stoep')).toBe(shopRole('x1', 'stoep'));
  });
  it('campagnes alleen op campagneplekken, alles passend bij de zaak', () => {
    p.forEach((a, n) => {
      expect(fitsUse(a, sites[n].use)).toBe(true);
      if (!isShopAsset(a)) expect(sites[n].role).toBe('campaign');
    });
    expect(p.filter((a) => !isShopAsset(a)).length).toBeGreaterThan(10);
  });
  it('zonder eigen ontwerpen vallen de campagnes in', () => {
    const q = assignShopAds(sites.slice(0, 10), cands.filter((a) => !isShopAsset(a)));
    expect(q.every(Boolean)).toBe(true);
  });
  it('tint uit de vaste lijst, deterministisch', () => {
    expect(SHOP_TINTS.krijt).toContain(shopTint('p1', 'krijt'));
    expect(shopTint('p1', 'papier')).toBe(shopTint('p1', 'papier'));
    expect(new Set(Array.from({ length: 40 }, (_, i) => shopTint(`p${i}`))).size).toBeGreaterThan(4);
  });
});
