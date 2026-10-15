import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';
import { FORMATS } from '../src/lib/adAtlas.js';
import {
  LP_FORMAT, LP_POSTER_W, LP_POSTER_H, lpSurfaceId, lpSurfaceDesc, selectPosterLamps, posterYaw, lanternPosterSites, lpRegistry, pickLanternPoster, assignLanternPosters, lampShare, LP_MIN_GAP, LP_SHARE_AREA,
} from '../src/lib/lantaarnposter.js';

const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url)));
const json = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url)));
const lamps = city.props.filter((p) => p.kind === 'lamp');

describe('selectie', () => {
  it('ongeveer 1 op 10 binnen de ring, deterministisch, zonder highway en niet te dicht op elkaar', () => {
    const a = selectPosterLamps(lamps), b = selectPosterLamps(lamps);
    expect(a).toEqual(b);
    const inRing = lamps.filter((l) => l.style !== 'highway' && Math.hypot(l.x, l.z) <= 1100).length;
    expect(inRing).toBeGreaterThan(50);
    expect(a.length / inRing).toBeGreaterThan(0.06);
    expect(a.length / inRing).toBeLessThan(0.14);
    for (const i of a) expect(lamps[i].style).not.toBe('highway');
    for (const i of a) for (const j of a) if (i < j) expect(Math.hypot(lamps[i].x - lamps[j].x, lamps[i].z - lamps[j].z)).toBeGreaterThanOrEqual(LP_MIN_GAP);
  });
  it('skip sluit palen uit; lantaarns ver weg doen niet mee', () => {
    const all = selectPosterLamps(lamps);
    expect(selectPosterLamps(lamps, { skip: () => true })).toEqual([]);
    expect(selectPosterLamps([{ x: 5000, z: 0, style: 'classic' }], { share: 1 })).toEqual([]);
    expect(all.length).toBeGreaterThan(0);
  });
  it('stabiel bij verschuiven van de lijst (hash op positie)', () => {
    const sel = new Set(selectPosterLamps(lamps).map((i) => `${lamps[i].x},${lamps[i].z}`));
    const rev = [...lamps].reverse();
    expect(new Set(selectPosterLamps(rev).map((i) => `${rev[i].x},${rev[i].z}`))).toEqual(sel);
  });
});

describe('oriëntatie', () => {
  it('mast met arm: yaw = rot (breedte langs de arm)', () => {
    expect(posterYaw([{ x: 0, z: 0, rot: 1.2, style: 'modern' }], 0)).toBe(1.2);
  });
  it('klassieke mast: voorzijde langs de straat naar de buur', () => {
    const ls = [{ x: 0, z: 0, rot: 0 }, { x: 0, z: 20, rot: 0 }];
    const yaw = posterYaw(ls, 0);
    expect(Math.abs(Math.sin(yaw))).toBeLessThan(1e-9); // normaal (sin, cos) langs z
  });
  it('sites hebben lamp, x, z, yaw', () => {
    const s = lanternPosterSites(lamps);
    expect(s.length).toBeGreaterThan(0);
    expect(Number.isFinite(s[0].yaw)).toBe(true);
    expect(s[0].x).toBe(lamps[s[0].lamp].x);
  });
});

describe('surfaces en posters', () => {
  it('id en beschrijving passen in de surface-registry', () => {
    expect(lpSurfaceId(7, 'front')).toBe('lantaarn:7:front');
    const reg = createSurfaceRegistry();
    reg.register(lpSurfaceDesc(7, 'front', [1, 2, 3])); reg.register(lpSurfaceDesc(7, 'back'));
    expect(reg.debugList().length).toBe(2);
    expect(reg.debugList()[0].format).toBe(LP_FORMAT);
    expect(Math.abs(LP_POSTER_W / LP_POSTER_H - FORMATS[LP_FORMAT].aspect)).toBeLessThan(0.01);
  });
  it('campagnes: alleen placement lantaarn (PTT, KEI, Eierbal Festival, Fiets Vermist), >= 4 echte posters', () => {
    const reg = lpRegistry(json);
    expect(reg.assets(LP_FORMAT).length).toBeGreaterThanOrEqual(4);
    expect(reg.assets(LP_FORMAT).every((a) => a.path && a.campaign.placements.includes('lantaarn'))).toBe(true);
    expect(reg.assets(LP_FORMAT).some((a) => a.campaignId === 'ptt')).toBe(true);
    expect(reg.assets(LP_FORMAT).some((a) => a.campaignId === 'ptt-verkiezing')).toBe(false); // die hangt op het verkiezingsbord
  });
  it('posterkeuze: deterministisch, een asset per lantaarn, variatie tussen lantaarns', () => {
    const reg = lpRegistry(json);
    expect(pickLanternPoster(reg, 3)).toBe(pickLanternPoster(reg, 3));
    const kinds = new Set(Array.from({ length: 30 }, (_, i) => pickLanternPoster(reg, i).campaignId));
    expect(kinds.size).toBeGreaterThan(1);
    expect(pickLanternPoster(reg, 3, { filter: () => false })).toBeNull();
  });
});

describe('verdeling', () => {
  it('meer palen met poster in de binnenstad dan erbuiten', () => {
    const areasAt = (x) => (x < 0 ? ['hele_stad', 'binnenstad'] : ['hele_stad']);
    expect(lampShare(-5, 0, { areasAt })).toBe(LP_SHARE_AREA.binnenstad);
    expect(lampShare(5, 0, { areasAt })).toBe(LP_SHARE_AREA.elders);
    const row = Array.from({ length: 2000 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (5 + (i >> 1) * 0.5), z: (i % 7) * 40, style: 'classic' }));
    const sel = selectPosterLamps(row, { areasAt, minGap: 0, maxDist: 1e9 });
    const west = sel.filter((i) => row[i].x < 0).length;
    expect(west).toBeGreaterThan(3 * (sel.length - west));
  });
  it('geen zelfde campagne binnen 60 m, deterministisch', () => {
    const reg = lpRegistry(json);
    const sites = Array.from({ length: 60 }, (_, k) => ({ lamp: k, x: k * 25, z: 0 }));
    const p = assignLanternPosters(reg, sites);
    expect(assignLanternPosters(reg, sites)).toEqual(p);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length && (j - i) * 25 < 60; j++) expect(p[i].campaign.brand).not.toBe(p[j].campaign.brand);
  });
});
