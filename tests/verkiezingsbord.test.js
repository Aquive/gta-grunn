import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ELECTIONS, electionWindow, BORD_LOCATIONS, BORD, BORD_SLOTS, slotRect, toWorld, bordSurfaceId, bordPicks, dateKey, dayNumber } from '../src/lib/verkiezingsbord.js';
import { createCampaignRegistry, parseCampaigns } from '../src/lib/campaigns.js';
import { createSurfaceRegistry } from '../src/lib/surfaces.js';

const real = JSON.parse(readFileSync(new URL('../public/campaigns.json', import.meta.url), 'utf8'));

describe('electionWindow', () => {
  const e = '2027-03-17';
  it('actief vanaf 35 dagen ervoor tot en met 7 dagen erna', () => {
    expect(electionWindow('2027-02-10').active).toBe(true); // 35 dagen vooraf
    expect(electionWindow('2027-02-09').active).toBe(false);
    expect(electionWindow(e).phase).toBe('election');
    expect(electionWindow('2027-03-24').active).toBe(true); // 7 dagen erna
    expect(electionWindow('2027-03-25').active).toBe(false);
  });
  it('geeft fase, dagen tot de stemdag en de verkiezing', () => {
    const w = electionWindow({ y: 2027, m: 3, d: 1 });
    expect(w).toMatchObject({ active: true, phase: 'before', daysTo: 16 });
    expect(w.election.kind).toBe('provinciale staten');
    expect(electionWindow(new Date(2027, 2, 20))).toMatchObject({ phase: 'after', daysTo: -3 });
  });
  it('buiten de ramen geen bord (zomer, en vandaag 2026-10-13)', () => {
    expect(electionWindow('2026-10-13').active).toBe(false);
    expect(electionWindow('2027-07-01')).toEqual({ active: false, election: null, daysTo: null, phase: null });
    expect(electionWindow(null).active).toBe(false);
  });
  it('kalender is gesorteerd, vanaf 2026, geldige datums', () => {
    const days = ELECTIONS.map((x) => dayNumber(x.date));
    expect(days.every(Number.isFinite)).toBe(true);
    expect([...days].sort((a, b) => a - b)).toEqual(days);
    expect(ELECTIONS[0].date >= '2026-01-01').toBe(true);
    expect(ELECTIONS.filter((x) => !x.sure).every((x) => x.note)).toBe(true);
  });
  it('dateKey normaliseert {y,m,d}, Date en string', () => {
    expect(dateKey({ y: 2027, m: 3, d: 1 })).toBe('2027-03-01');
    expect(dateKey(new Date(2027, 2, 1))).toBe('2027-03-01');
    expect(dateKey('2027-03-01T10:00')).toBe('2027-03-01');
  });
});

describe('locaties en indeling', () => {
  it('6-10 unieke plekken met naam en facing', () => {
    expect(BORD_LOCATIONS.length).toBeGreaterThanOrEqual(6);
    expect(BORD_LOCATIONS.length).toBeLessThanOrEqual(10);
    expect(new Set(BORD_LOCATIONS.map((l) => l.name)).size).toBe(BORD_LOCATIONS.length);
    expect(BORD_LOCATIONS.map((l) => l.n)).toEqual(BORD_LOCATIONS.map((_, i) => i));
  });
  it('6-8 posterplaatsen die binnen de plaat passen en elkaar niet raken', () => {
    expect(BORD_SLOTS).toBeGreaterThanOrEqual(6);
    expect(BORD_SLOTS).toBeLessThanOrEqual(8);
    const rects = Array.from({ length: BORD_SLOTS }, (_, i) => slotRect(i));
    for (const r of rects) {
      expect(Math.abs(r.x) + r.w / 2).toBeLessThanOrEqual(BORD.plateW / 2);
      expect(r.y - r.h / 2).toBeGreaterThanOrEqual(BORD.plateBottom);
      expect(r.y + r.h / 2).toBeLessThanOrEqual(BORD.header.y0);
      expect(r.w / r.h).toBeCloseTo(2 / 3, 2); // poster_small
    }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const overlap = Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
      expect(overlap).toBe(false);
    }
  });
  it('toWorld: voorkant (+z) wijst naar (sin θ, cos θ)', () => {
    const loc = { x: 10, z: 20, facing: Math.PI / 2 };
    const [x, z] = toWorld(loc, 0, 1);
    expect(x).toBeCloseTo(11); expect(z).toBeCloseTo(20);
    const [x2, z2] = toWorld(loc, 1, 0); // lokale +x
    expect(x2).toBeCloseTo(10); expect(z2).toBeCloseTo(19);
  });
  it('surface-ids verkiezing:<n>:<slot> zijn uniek en registreerbaar', () => {
    const reg = createSurfaceRegistry();
    for (const l of BORD_LOCATIONS) for (let s = 0; s < BORD_SLOTS; s++) {
      const r = slotRect(s);
      reg.register({ id: bordSurfaceId(l.n, s), type: 'verkiezing_poster', format: BORD.format, fit: 'cover', width: r.w, height: r.h });
    }
    expect(reg.size).toBe(BORD_LOCATIONS.length * BORD_SLOTS);
    expect(bordSurfaceId(3, 5)).toBe('verkiezing:3:5');
  });
});

describe('campagnes en posterkeuze', () => {
  const parsed = parseCampaigns(real);
  const registry = createCampaignRegistry(real);
  it('campaigns.json parseert zonder fouten, met PTT en genoeg fictieve partijen voor één bord', () => {
    expect(parsed.errors).toEqual([]);
    const small = registry.assets(BORD.format);
    expect(small.length).toBeGreaterThanOrEqual(BORD_SLOTS);
    expect(small.some((a) => a.campaignId === 'ptt')).toBe(true);
    expect(small.every((a) => a.placeholder || a.path)).toBe(true);
  });
  it('elk bord: een andere partij per plaats, deterministisch', () => {
    for (const l of BORD_LOCATIONS) {
      const p = bordPicks(registry, l.n);
      expect(p.length).toBe(BORD_SLOTS);
      expect(new Set(p.map((a) => a.campaignId)).size).toBe(BORD_SLOTS);
      expect(bordPicks(registry, l.n).map((a) => a.campaignId)).toEqual(p.map((a) => a.campaignId));
    }
  });
  it('volgorde verschilt tussen borden', () => {
    const orders = new Set(BORD_LOCATIONS.map((l) => bordPicks(registry, l.n).map((a) => a.campaignId).join()));
    expect(orders.size).toBeGreaterThan(1);
  });
  it('geldigheid per datum: een campagne buiten zijn periode valt weg', () => {
    const reg = createCampaignRegistry([...real.campaigns, { ...real.campaigns.find((c) => c.placements?.includes('verkiezingsbord')), id: 'later', valid: { from: '2028-01-01' } }]);
    expect(bordPicks(reg, 0, { date: { y: 2027, m: 3, d: 1 }, slots: 20 }).some((a) => a.campaignId === 'later')).toBe(false);
    expect(bordPicks(reg, 0, { date: { y: 2028, m: 3, d: 1 }, slots: 20 }).some((a) => a.campaignId === 'later')).toBe(true);
  });
});
