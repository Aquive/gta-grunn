import { describe, it, expect } from 'vitest';
import { createShopHours, shopOpenTexture, SHOP_SLOTS } from '../src/shopHours.js';

const data = shopOpenTexture.image.data;
const DATE = { y: 2026, m: 10, d: 13 }; // dinsdag

describe('createShopHours', () => {
  const sh = createShopHours({ openTable: ['Mo-Fr 09:00-18:00', 'Mo-Su 17:00-22:00', 'Fr,Sa 21:00-03:00'] });
  it('zet open/dicht per tabelindex (1-based)', () => {
    expect(sh.update(DATE, 12, 'wk')).toBe(true);
    expect([data[1], data[2], data[3]]).toEqual([255, 0, 0]);
    sh.update(DATE, 19.5, 'wk');
    expect([data[1], data[2], data[3]]).toEqual([0, 255, 0]);
  });
  it('rekent alleen opnieuw bij een nieuwe minuut of dag', () => {
    sh.update(DATE, 12, 'wk');
    expect(sh.update(DATE, 12 + 10 / 3600, 'wk')).toBe(false);
    expect(sh.update(DATE, 12 + 1 / 60, 'wk')).toBe(true);
    expect(sh.update({ ...DATE, d: 14 }, 12 + 1 / 60, 'wk')).toBe(true);
  });
  it('nacht na middernacht: vrijdag-regel loopt door op zaterdag 01:00', () => {
    sh.update({ y: 2026, m: 10, d: 17 }, 1, 'sa');
    expect(data[3]).toBe(255);
  });
  it('zonder tabel gebeurt er niets', () => {
    expect(createShopHours({}).update(DATE, 12, 'wk')).toBe(false);
    expect(SHOP_SLOTS).toBeGreaterThanOrEqual(1024);
  });
});
