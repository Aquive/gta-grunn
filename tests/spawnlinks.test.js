import { describe, it, expect } from 'vitest';
import { extractSpawnUrls, dedupeSpawnUrls, runQuery, deviation } from '../scripts/lib/spawnlinks.mjs';

describe('spawnlinks', () => {
  it('vindt spawn-URL\'s met andere parameters en negeert rommel', () => {
    const t = 'Test `?x=276&z=30&h=0.3&fresh=1&debug=1`, ook http://localhost:5173/?date=2027-03-01&x=78&z=75&h=1.9. Geen: ?x=<n>&z=1 of ?cars=5';
    const r = extractSpawnUrls(t, 'a.md');
    expect(r.map((u) => [u.x, u.z, u.line, u.file])).toEqual([[276, 30, 1, 'a.md'], [78, 75, 1, 'a.md']]);
    expect(r[1].h).toBe(1.9);
  });
  it('ondubbelt op afgeronde x/z en bewaart de bron', () => {
    const a = extractSpawnUrls('?x=10.2&z=5.1\n?x=10.4&z=4.9&debug=1\n?x=10&z=5&date=2027-01-01', 'b.md');
    const d = dedupeSpawnUrls(a);
    expect(d).toHaveLength(2);
    expect(d[0].also).toEqual(['b.md:2']);
  });
  it('runQuery zet debug en fresh', () => {
    expect(new URLSearchParams(runQuery('x=1&z=2')).get('debug')).toBe('1');
    expect(new URLSearchParams(runQuery('x=1&z=2')).get('fresh')).toBe('1');
  });
  it('deviation', () => expect(deviation({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(5));
});
