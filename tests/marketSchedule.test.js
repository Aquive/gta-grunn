import { describe, it, expect } from 'vitest';
import { isMarketDay, marketStandsAt } from '../src/lib/marketSchedule.js';

describe('marktdagen', () => {
  it('dinsdag, vrijdag en zaterdag zijn marktdagen', () => {
    expect(isMarketDay({ y: 2026, m: 10, d: 13 })).toBe(true);  // di
    expect(isMarketDay({ y: 2026, m: 10, d: 16 })).toBe(true);  // vr
    expect(isMarketDay({ y: 2026, m: 10, d: 17 })).toBe(true);  // za
  });
  it('andere dagen niet', () => {
    for (const d of [12, 14, 15, 18]) expect(isMarketDay({ y: 2026, m: 10, d })).toBe(false); // ma, wo, do, zo
  });
  it('feestdag op marktdag: geen markt (Kerst 2026 = vrijdag)', () => {
    expect(isMarketDay({ y: 2026, m: 12, d: 25 })).toBe(false);
  });
  it('kramen staan van opbouw (6:00) tot afbouw (18:30)', () => {
    const di = { y: 2026, m: 10, d: 13 };
    expect(marketStandsAt(di, 5.9)).toBe(false);
    expect(marketStandsAt(di, 6)).toBe(true);
    expect(marketStandsAt(di, 12)).toBe(true);
    expect(marketStandsAt(di, 18.4)).toBe(true);
    expect(marketStandsAt(di, 18.5)).toBe(false);
    expect(marketStandsAt({ y: 2026, m: 10, d: 14 }, 12)).toBe(false);
    expect(marketStandsAt(null, 12)).toBe(false);
  });
});
