import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import { tileBbox, tileCount, tileTouchesPolygon, parseBbox, normalizeRecord, request, fetchTile, collect, missingIds, coverageStats, ACCEPTANCE_IDS, TokenError } from '../src/lib/mapillaryFetch.js';
import { DIEPENRING, inDiepenring, diepenringLonLat } from '../src/lib/diepenring.js';
import { project } from '../src/lib/coords.js';

const fx = JSON.parse(fs.readFileSync(new URL('./fixtures/mapillary-sample.json', import.meta.url), 'utf8'));
const res = (body, status = 200) => ({ status, ok: status < 400, json: async () => body });
const fast = { token: 'MLY|x|secret', backoffMs: 0 };
// fetch-mock die de fixture-pagina's teruggeeft; geeft ook de header terug om de auth te checken
const fixtureFetch = () => vi.fn(async (url) => res(String(url).includes('page=2') ? fx.pages[1] : fx.pages[0]));

describe('tileBbox', () => {
  it('dekt de bbox met 0,002-tegels', () => {
    const t = tileBbox(parseBbox('6.565,53.218,6.569,53.220'), 0.002);
    expect(t).toHaveLength(2 * 1);
    expect(Math.max(...t.map((x) => x.maxLon))).toBeCloseTo(6.569);
  });
  it('knipt de laatste tegel af', () => {
    const t = tileBbox({ minLon: 0, minLat: 0, maxLon: 0.003, maxLat: 0.001 }, 0.002);
    expect(t).toHaveLength(2);
    expect(t[1].maxLon).toBeCloseTo(0.003);
  });
  it('telt een groot raster zonder tegelobjecten te maken', () => {
    expect(tileCount({ minLon: 1, minLat: 2, maxLon: 3, maxLat: 4 }, 0.0005)).toBe(16_000_000);
  });
  it('weigert ongeldige bbox', () => {
    expect(() => parseBbox('1,2,3')).toThrow();
    expect(() => parseBbox('5,2,3,4')).toThrow();
  });
});

describe('request', () => {
  it('stuurt het token als Authorization-header, niet in de URL', async () => {
    const f = vi.fn(async () => res({ data: [] }));
    await request('https://graph.mapillary.com/images?bbox=1', { ...fast, fetchFn: f });
    expect(f.mock.calls[0][0]).not.toContain('secret');
    expect(f.mock.calls[0][1].headers.Authorization).toBe('OAuth MLY|x|secret');
  });
  it('probeert 429/5xx opnieuw en geeft uiteindelijk op', async () => {
    const f = vi.fn().mockResolvedValueOnce(res({}, 429)).mockResolvedValueOnce(res({}, 503)).mockResolvedValue(res({ ok: 1 }));
    expect(await request('u', { ...fast, fetchFn: f })).toEqual({ ok: 1 });
    const g = vi.fn(async () => res({}, 500));
    await expect(request('u', { ...fast, fetchFn: g })).rejects.toThrow(/3 retries/);
    expect(g).toHaveBeenCalledTimes(4);
  });
  it('geeft een duidelijke TokenError bij code 190', async () => {
    const f = vi.fn(async () => res({ error: { code: 190, message: 'Invalid OAuth 2.0 Access Token' } }, 400));
    await expect(request('u', { ...fast, fetchFn: f })).rejects.toBeInstanceOf(TokenError);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('probeert opnieuw na netwerkfout/timeout', async () => {
    const f = vi.fn().mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(res({ a: 1 }));
    expect(await request('u', { ...fast, fetchFn: f })).toEqual({ a: 1 });
  });
});

describe('fetchTile / collect', () => {
  it('volgt paging.next', async () => {
    const f = fixtureFetch();
    const raws = await fetchTile({ minLon: 6.565, minLat: 53.218, maxLon: 6.567, maxLat: 53.22 }, { ...fast, fetchFn: f });
    expect(raws).toHaveLength(5);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it('splitst een volle pagina zonder vervolg', async () => {
    const full = Array.from({ length: 2000 }, (_, i) => ({ id: 'x' + i }));
    const f = vi.fn()
      .mockResolvedValueOnce(res({ data: full }))
      .mockResolvedValue(res({ data: [{ id: 'sub' }] }));
    const raws = await fetchTile({ minLon: 0, minLat: 0, maxLon: 0.002, maxLat: 0.002 }, { ...fast, fetchFn: f });
    expect(f).toHaveBeenCalledTimes(5);
    expect(raws).toHaveLength(4);
  });
  it('ontdubbelt op id en bevat de 5 acceptatie-id\'s, licentie en bron', async () => {
    const f = fixtureFetch();
    // twee tegels met dezelfde fixture: dubbele id's verdwijnen
    const imgs = await collect({ bbox: parseBbox('6.565,53.218,6.569,53.220'), opts: { ...fast, fetchFn: f } });
    expect(imgs).toHaveLength(5);
    expect(missingIds(imgs)).toEqual([]);
    expect(imgs[0].license).toBe('CC BY-SA 4.0');
    expect(imgs[0].source).toContain('pKey=');
    expect(imgs.every((i) => i.thumb_2048_url && i.creator?.username)).toBe(true);
  });
  it('weigert een absurd groot gebied', async () => {
    await expect(collect({ bbox: parseBbox('1,2,3,4'), opts: fast })).rejects.toThrow(/Te groot/);
  });
  it('missingIds meldt ontbrekende id\'s', () => {
    expect(missingIds([{ id: ACCEPTANCE_IDS[0] }])).toHaveLength(4);
  });
  it('coverageStats', () => {
    const s = coverageStats(fx.pages.flatMap((p) => p.data).map(normalizeRecord));
    expect(s.count).toBe(5);
    expect(s.panoPct).toBe(20);
    expect(s.creators).toBe(5);
    expect(s.from).toBe('2020-04-11');
  });

  it('neemt quality_score mee als het een geldig getal is', () => {
    expect(normalizeRecord({ id: 1, quality_score: 0.73 }).quality_score).toBe(0.73);
    expect(normalizeRecord({ id: 2, quality_score: null }).quality_score).toBeNull();
  });
});

describe('diepenring', () => {
  it('bevat het stadhuis en de Grote Markt, niet de Hereplein of ver weg', () => {
    expect(inDiepenring(50, 94)).toBe(true);
    expect(inDiepenring(118, 9)).toBe(true);
    expect(inDiepenring(208, 650)).toBe(false);
    expect(inDiepenring(-2000, 0)).toBe(false);
  });
  it('is gesloten en heeft een lon/lat-versie', () => {
    expect(DIEPENRING[0]).toEqual(DIEPENRING.at(-1));
    const ll = diepenringLonLat();
    const p = project(ll[3][1], ll[3][0]);
    expect(p.x).toBeCloseTo(DIEPENRING[3][0], 3);
  });
  it('tileTouchesPolygon', () => {
    const ring = diepenringLonLat();
    expect(tileTouchesPolygon({ minLon: 6.566, minLat: 53.2185, maxLon: 6.568, maxLat: 53.2195 }, ring)).toBe(true);
    expect(tileTouchesPolygon({ minLon: 7, minLat: 54, maxLon: 7.002, maxLat: 54.002 }, ring)).toBe(false);
  });
});
