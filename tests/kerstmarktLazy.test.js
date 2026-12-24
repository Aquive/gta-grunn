// Het plan van de kerstmarkt (findMouths, layout, botsing, mensen) wordt pas bij de eerste activering gemaakt.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const findMouths = vi.fn(() => []);
vi.mock('../src/lib/marketMouths.js', () => ({ findMouths: (...a) => findMouths(...a) }));
vi.mock('../src/people.js', () => ({ getPeople: () => ({ addSource: vi.fn() }) }));

const { createKerstmarkt } = await import('../src/kerstmarkt.js');
const city = { roads: [], buildings: [], props: [], trees: [] };
const dec = { y: 2026, m: 12, d: 18 }, zomer = { y: 2026, m: 7, d: 1 };
const upd = (km, date) => km.update({ date, hours: 12, player: { x: 5000, z: 5000 }, dt: 0.016 });

describe('kerstmarkt: lazy plan', () => {
  beforeEach(() => findMouths.mockClear());
  it('maakt niets bij het aanmaken', () => {
    createKerstmarkt({ scene: { add() {} }, city, floor: () => 0, search: '' });
    expect(findMouths).not.toHaveBeenCalled();
  });
  it('buiten het seizoen en bij ?kerstmarkt=0 nooit; zone is dan een ruwe rechthoek', () => {
    const km = createKerstmarkt({ scene: { add() {} }, city, floor: () => 0, search: '' });
    upd(km, zomer);
    const z = km.zone;
    expect(z.maxX).toBeGreaterThan(z.minX);
    const uit = createKerstmarkt({ scene: { add() {} }, city, floor: () => 0, search: '?kerstmarkt=0' });
    upd(uit, dec);
    expect(findMouths).not.toHaveBeenCalled();
  });
  it('bij de eerste activering: één keer, botsing aan en in het grid', () => {
    const polys = [];
    const km = createKerstmarkt({ scene: { add() {} }, city, floor: () => 0, search: '', collisionPolygons: polys });
    const grid = { cells: new Map(), ncells: new Map(), cellSize: 50 };
    km.attachGrid(grid);
    upd(km, zomer);
    expect(polys.length).toBe(0);
    upd(km, dec); upd(km, dec);
    expect(findMouths).toHaveBeenCalledTimes(1);
    expect(polys.length).toBeGreaterThan(0);
    expect(polys.every((p) => p.broken === false)).toBe(true);
    expect(grid.cells.size).toBeGreaterThan(0);
    upd(km, zomer);
    expect(polys.every((p) => p.broken === true)).toBe(true);
  });
});
