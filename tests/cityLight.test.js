import { describe, it, expect } from 'vitest';
import { parseLicht, CITY_LIGHT, citySources, windowAt, needsRecentre, sourcesIn, poolAt, heightScale, patchCityLightChunks, LIT_POI } from '../src/lib/cityLight.js';

describe('stadslichtkaart (lib/cityLight.js)', () => {
  it('?licht=0 zet hem uit, standaard aan', () => {
    expect(parseLicht('')).toBe(true);
    expect(parseLicht('?x=1&licht=0')).toBe(false);
    expect(parseLicht('?licht=1')).toBe(true);
  });
  it('bronnen: lantaarnkop aan het eind van de arm, op maaiveld + kophoogte', () => {
    const s = citySources({ lamps: [{ x: 10, z: 20, style: 'modern', rot: 0 }, { x: 0, z: 0, style: 'classic' }], groundAt: () => 1 });
    expect(s[0]).toMatchObject({ x: 11.2, z: 20, kind: 'modern', lamp: 0 });
    expect(s[0].y).toBeCloseTo(6.9);
    expect(s[1]).toMatchObject({ x: 0, z: 0, kind: 'classic', lamp: 1 });
    const r = citySources({ lamps: [{ x: 0, z: 0, style: 'modern', rot: Math.PI / 2 }] });
    expect(r[0].x).toBeCloseTo(0); expect(r[0].z).toBeCloseTo(-1.2); // three: draaien om y → lokale +x naar −z
  });
  it('bronnen: gevel- en overspanningslampen en alleen verlichte zaken', () => {
    const s = citySources({
      props: [{ kind: 'walllamp', x: 0, z: 0, nx: 1, nz: 0, hy: 4 }, { kind: 'spanlamp', x: 5, z: 5 }, { kind: 'bench', x: 1, z: 1 }],
      pois: [{ kind: 'shop', x: 2, z: 2 }, { kind: 'school', x: 3, z: 3 }, { kind: 'cafe', x: NaN, z: 0 }],
    });
    expect(s.map((p) => p.kind)).toEqual(['wall', 'span', 'shop']);
    expect(s[0]).toMatchObject({ x: 0.5, y: 4 });
    expect(LIT_POI.has('restaurant')).toBe(true);
  });
  it('venster klikt vast op het texelrooster en schuift pas na `recentre` m', () => {
    const w = windowAt(100.4, -37.7);
    expect(w.size).toBe(CITY_LIGHT.size);
    expect(Number.isInteger(w.minX / w.texel)).toBe(true);
    expect(Number.isInteger(w.minZ / w.texel)).toBe(true);
    expect(Math.abs(w.minX + w.size / 2 - 100.4)).toBeLessThanOrEqual(w.texel);
    expect(needsRecentre(null, 0, 0)).toBe(true);
    expect(needsRecentre(w, 100.4 + CITY_LIGHT.recentre - 1, -37.7)).toBe(false);
    expect(needsRecentre(w, 100.4 + CITY_LIGHT.recentre + 2, -37.7)).toBe(true);
    // zelfde wereldpunt in twee vensters valt op dezelfde texelfase → geen kruipen na het verschuiven
    const w2 = windowAt(300.9, 12.2);
    expect(((w.minX - w2.minX) / w.texel) % 1).toBeCloseTo(0);
  });
  it('bronnen buiten het venster (met bereik) vallen weg, uitgezette ook', () => {
    const w = { minX: 0, minZ: 0, size: 100 };
    const s = [{ x: -10, z: 50, power: 1, reach: 12 }, { x: -20, z: 50, power: 1, reach: 12 }, { x: 50, z: 50, power: 0, reach: 12 }];
    expect(sourcesIn(s, w)).toEqual([s[0]]);
  });
  it('valfunctie: vol onder de lamp, nul op het bereik, monotoon dalend', () => {
    expect(poolAt(0, 1.5, 14)).toBeCloseTo(1.5);
    expect(poolAt(14 * 14, 1, 14)).toBe(0);
    let prev = Infinity;
    for (let r = 0; r < 14; r += 0.5) { const v = poolAt(r * r, 1, 14); expect(v).toBeLessThanOrEqual(prev); prev = v; }
  });
  it('hoogteschaal: boven de lampkap geen licht, langs een gevel omhoog meer', () => {
    expect(heightScale(4, -6)).toBe(0);
    expect(heightScale(4, 1)).toBeGreaterThan(heightScale(4, 6));
    expect(heightScale(0, 0)).toBeLessThanOrEqual(2.6);
  });
  it('chunkpatch is idempotent en hangt achter de bestaande code', () => {
    const c = { lights_pars_begin: 'PARS', lights_fragment_begin: 'BEGIN' };
    patchCityLightChunks(c); patchCityLightChunks(c);
    expect(c.lights_pars_begin.match(/GTA_CITY_LIGHT/g).length).toBe(2); // #ifndef + #define, één keer
    expect(c.lights_fragment_begin.startsWith('BEGIN')).toBe(true);
    expect(c.lights_fragment_begin.match(/RE_Direct\( cityLamp/g).length).toBe(1);
  });
});
