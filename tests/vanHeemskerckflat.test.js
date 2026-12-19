import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { bagStaat } from '../src/lib/bag.js';

// Van Heemskerckflat, Van Heemskerckstraat 1 (1966, ~30 m): BAG-status 'Verbouwing pand' viel weg in build-city.
const FLAT = '0014100010946372';

describe('bagStaat', () => {
  it('houdt panden die er staan, ook in verbouwing', () => {
    expect(bagStaat('Pand in gebruik')).toBe(true);
    expect(bagStaat('Pand in gebruik (niet ingemeten)')).toBe(true);
    expect(bagStaat('Verbouwing pand')).toBe(true);
  });
  it('laat bouw, sloop en onbekend weg', () => {
    for (const s of ['Bouw gestart', 'Sloopvergunning verleend', 'Pand gesloopt', 'Bouwvergunning verleend', null, undefined]) {
      expect(bagStaat(s)).toBe(false);
    }
  });
});

describe('Van Heemskerckflat in de stadsdata', () => {
  const w0 = unpackCity(JSON.parse(readFileSync('public/city-w0.json', 'utf8')));
  const flat = w0.buildings.find((b) => b.id === FLAT);
  it('staat in tegel w0 met flathoogte', () => {
    expect(flat).toBeTruthy();
    expect(flat.height).toBeGreaterThan(25);
    expect(flat.height).toBeLessThan(35);
  });
  it('ligt op Van Heemskerckstraat 1 (OSM-adrespunt -1002, 581 en 1a -1002, 609)', () => {
    const xs = flat.footprint.map((p) => p[0]), zs = flat.footprint.map((p) => p[1]);
    for (const [x, z] of [[-1002, 581], [-1002, 609]]) {
      expect(x).toBeGreaterThan(Math.min(...xs) - 3);
      expect(x).toBeLessThan(Math.max(...xs) + 3);
      expect(z).toBeGreaterThan(Math.min(...zs) - 3);
      expect(z).toBeLessThan(Math.max(...zs) + 3);
    }
  });
});

describe('Poeleplein (tussen 30 en 34), ook "Verbouwing pand"', () => {
  it('BAG 0014100010937252 staat in city.json', () => {
    const core = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
    const b = core.buildings.find((x) => x.id === '0014100010937252');
    expect(b).toBeTruthy();
    expect(b.height).toBeGreaterThan(5);
  });
});
