import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  STREET_SPANDOEKEN, WALL_SPANDOEKEN, planSpandoeken, resolveStreetSpan, rayToFacade, cableSegments, wallRails,
  assignSpandoekAssets, fallbackSpandoekCampaigns, spandoekSurfaceId, SPANDOEK_ASPECT, STREET_BOTTOM, STUDENT_CLEARANCE,
} from '../src/lib/spandoek.js';
import { createFootprintIndex } from '../src/lib/facadeLayout.js';
import { createCampaignRegistry, parseCampaigns } from '../src/lib/campaigns.js';
import { SOCIETIES } from '../src/lib/students.js';
import { FORMATS } from '../src/lib/adAtlas.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { unpackCity } from '../src/lib/cityPack.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
const campaigns = JSON.parse(readFileSync('public/campaigns.json', 'utf8'));
const index = createFootprintIndex(city.buildings);
const items = planSpandoeken(city.buildings, { index, avoid: SOCIETIES });

describe('spandoek: plekken', () => {
  it('formaat banner is 3:1', () => { expect(FORMATS.banner.aspect).toBe(SPANDOEK_ASPECT); });

  it('alle vaste plekken blijven over: 6-10 straat, 5-8 gevel, geen enkele vervalt door de gebouwdata', () => {
    const street = items.filter((i) => i.kind === 'street'), wall = items.filter((i) => i.kind === 'wall');
    expect(STREET_SPANDOEKEN.length).toBeGreaterThanOrEqual(6); expect(STREET_SPANDOEKEN.length).toBeLessThanOrEqual(10);
    expect(WALL_SPANDOEKEN.length).toBeGreaterThanOrEqual(5); expect(WALL_SPANDOEKEN.length).toBeLessThanOrEqual(8);
    expect(street.map((s) => s.id)).toEqual(STREET_SPANDOEKEN.map((s) => s.id));
    expect(wall.map((s) => s.id)).toEqual(WALL_SPANDOEKEN.map((s) => s.id));
  });

  it('surface-ids spandoek:<n>, doorlopend genummerd, vlak 3:1', () => {
    items.forEach((it, i) => {
      expect(it.n).toBe(i); expect(it.surfaceId).toBe(`spandoek:${i}`); expect(it.surfaceId).toBe(spandoekSurfaceId(i));
      expect(it.w / it.h).toBeCloseTo(3);
    });
  });

  it('straatspandoek: beide eindpunten raken een gevel, ~4 m hoog, doek past tussen de gevels', () => {
    for (const it of items.filter((i) => i.kind === 'street')) {
      const sp = it.span;
      expect(sp.gap).toBeGreaterThan(4.4); expect(sp.gap).toBeLessThan(14.1);
      expect(it.w).toBeLessThanOrEqual(sp.gap - 2);
      expect(it.y0).toBe(STREET_BOTTOM);
      // net voorbij het eindpunt ligt een pand, net ervoor niet
      const [dx, dz] = it.cross;
      for (const [p, s] of [[sp.a, -1], [sp.b, 1]]) {
        expect(index && rayToFacade(index, p[0] - dx * s * 0.2, p[1] - dz * s * 0.2, dx * s, dz * s, 0.5)).not.toBeNull();
        expect(rayToFacade(index, p[0] - dx * s * 0.3, p[1] - dz * s * 0.3, dx * s, dz * s, 0.25)).toBeNull();
      }
    }
  });

  it('plek zonder gevel of met te brede straat vervalt', () => {
    expect(resolveStreetSpan({ x: 0, z: 860, nx: 1, nz: 0 }, index)).toBeNull(); // open veld/weg
    expect(planSpandoeken(city.buildings, { index, wall: [], street: [{ id: 'leeg', x: 0, z: 860, nx: 1, nz: 0 }] })).toEqual([]);
  });

  it('gevelspandoek staat voor een muur van het genoemde pand, binnen speelgebied, met genoeg hoogte', () => {
    for (const it of items.filter((i) => i.kind === 'wall')) {
      const b = city.buildings.find((x) => String(x.id) === String(it.building));
      expect(b).toBeTruthy();
      expect(pointInPolygon([it.x - it.nx * 0.6, it.z - it.nz * 0.6], b.footprint)).toBe(true);
      expect(it.y0 + it.h).toBeLessThan(b.height);
    }
  });

  it('gevelplek met verkeerd pand vervalt', () => {
    const bad = [{ ...WALL_SPANDOEKEN[0], id: 'x', building: 'bestaat-niet' }];
    expect(planSpandoeken(city.buildings, { index, street: [], wall: bad })).toEqual([]);
  });

  it('studentenspandoeken: geen plek binnen de vrijhouding van een sociëteit', () => {
    for (const it of items) for (const s of SOCIETIES) expect(Math.hypot(it.x - s.x, it.z - s.z)).toBeGreaterThanOrEqual(STUDENT_CLEARANCE);
    const all = planSpandoeken(city.buildings, { index, street: [{ ...STREET_SPANDOEKEN[0], x: -201.9, z: 133.7 }], wall: [], avoid: [{ x: -201.9, z: 133.7 }] });
    expect(all).toEqual([]);
  });
});

describe('spandoek: geometrie', () => {
  it('kabels: 2 kabels × 2 zijden × 3 stukken, beginnend in de gevel en eindigend bij de doekrand', () => {
    const it = items.find((i) => i.kind === 'street');
    const { segments, eyes } = cableSegments(it, 10);
    expect(segments).toHaveLength(12); expect(eyes).toHaveLength(4);
    const lowest = Math.min(...segments.flat().map((p) => p[1]));
    expect(lowest).toBeGreaterThan(10 + STREET_BOTTOM - 0.3); // doek + kabel ruim boven de straat
    for (const [a, b] of segments) expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeLessThan(it.span.gap);
    // de ogen liggen op de gevellijn (afstand tot het spanmidden = halve straatbreedte)
    for (const e of eyes) expect(Math.hypot(e[0] - it.span.cx, e[2] - it.span.cz)).toBeCloseTo(it.span.gap / 2, 1);
  });

  it('roedes van het gevelspandoek: 2, ter breedte van het doek', () => {
    const it = items.find((i) => i.kind === 'wall');
    const r = wallRails(it, 0);
    expect(r).toHaveLength(2); expect(r[0].sx).toBeGreaterThan(it.w);
  });
});

describe('spandoek: campagnekeuze', () => {
  it('campaigns.json is geldig en heeft banner-assets voor spandoeken (KEI, Eierbal Festival, GrunnFit)', () => {
    const { campaigns: cs, errors } = parseCampaigns(campaigns);
    expect(errors ?? []).toEqual([]);
    const banners = cs.filter((c) => c.assets.banner);
    expect(banners.length).toBeGreaterThanOrEqual(4);
    expect(banners.filter((c) => c.placements.includes('spandoek')).map((c) => c.id)).toEqual(expect.arrayContaining(['kei-chaos', 'eierbal-festival']));
  });

  it('assignSpandoekAssets: elk spandoek een banner-asset, deterministisch', () => {
    const reg = createCampaignRegistry(campaigns);
    const a = assignSpandoekAssets(reg, items), b = assignSpandoekAssets(reg, items);
    expect(a.size).toBe(items.length);
    for (const it of items) { expect(a.get(it.n)).toBe(b.get(it.n)); expect(a.get(it.n).format ?? 'banner').toBe('banner'); }
  });

  it('speldatum: een campagne met valid doet alleen mee binnen de periode', () => {
    const src = { author: 'a', license: 'l', origin: 'o' };
    const mk = (id, valid) => ({ id, name: id, category: 'event', source: src, valid, assets: { banner: { placeholder: { kind: 'banner', lines: [id] } } } });
    const reg = createCampaignRegistry({ version: 1, campaigns: [mk('zomer', { from: '2027-06-01', to: '2027-06-30' })] });
    expect(assignSpandoekAssets(reg, items, { date: { y: 2027, m: 6, d: 10 } }).size).toBe(items.length);
    expect(assignSpandoekAssets(reg, items, { date: { y: 2027, m: 3, d: 10 } }).size).toBe(0);
  });

  it('terugval: eigen banner-campagnes', () => {
    const reg = createCampaignRegistry({ version: 1, campaigns: fallbackSpandoekCampaigns() });
    expect(assignSpandoekAssets(reg, items).size).toBe(items.length);
  });
});
