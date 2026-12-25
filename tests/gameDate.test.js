import { describe, it, expect } from 'vitest';
import { gameDateAtLoad } from '../src/lib/gameDate.js';
import { RESUME_KEY } from '../src/lib/devResume.js';

const store = (v) => ({ getItem: (k) => (k === RESUME_KEY && v ? JSON.stringify(v) : null) });
const now = Date.UTC(2026, 11, 25, 12);
const saved = { x: 1, z: 2, h: 0, hours: 10, t: now - 1000, date: '2026-12-27' }; // zondag

describe('gameDateAtLoad', () => {
  it('?date= gaat voor, dagtype uit die datum', () => {
    const r = gameDateAtLoad(new URLSearchParams('?date=2026-06-20'), { dev: true, storage: store(saved), now });
    expect(r.gameDate).toBe('2026-06-20');
    expect(r.dayType).toBe('sa');
    expect(r.resume).toEqual(saved); // dev-stand wordt wel gelezen (positie), datum uit de URL
  });
  it('dev: datum van de vorige sessie', () => {
    const r = gameDateAtLoad(new URLSearchParams(''), { dev: true, storage: store(saved), now });
    expect(r.gameDate).toBe('2026-12-27');
    expect(r.dayType).toBe('su');
  });
  it('geen dev of ?fresh=1 / ?x=&z=: geen bewaarde stand', () => {
    for (const [s, dev] of [['', false], ['?fresh=1', true], ['?x=1&z=2', true]]) {
      const r = gameDateAtLoad(new URLSearchParams(s), { dev, storage: store(saved), now });
      expect(r.resume).toBe(null);
      expect(r.gameDate).toBe(null);
    }
  });
  it('zonder storage: geen fout', () => {
    expect(gameDateAtLoad(new URLSearchParams(''), { dev: true }).resume).toBe(null);
  });
});
