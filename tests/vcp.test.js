import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sectorOf, findLeaks, RING_NAMES, SECTORS } from '../src/lib/vcp.js';
import { applyVcpOverrides, VCP_OVERRIDES } from '../src/lib/vcpOverrides.js';
import { inDiepenring } from '../src/lib/diepenring.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { ALLOWED_ACCESS } from '../src/lib/access.js';

const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));

// Bekende, bewust niet aangepaste kandidaat-lekken (bij twijfel rapporteren, niet aanpassen). Een NIEUW lek laat de test falen.
// Prinsenstraat (ZO, eenrichting) loopt in op de Herestraat-kruising (~166,562) waar Raamstraat (ZW, eenrichting uit) begint:
// rijdt een auto daar door, dan wisselt hij van sector zonder de ring; of dat in werkelijkheid zo is, is uit OSM niet te zeggen.
const OPEN_LEAKS = [['Prinsenstraat', 'Raamstraat']];

describe('sectorOf', () => {
  it('geeft vier sectoren en null in de kern', () => {
    expect(sectorOf(100, 80)).toBeNull();
    expect(new Set([sectorOf(400, -50), sectorOf(250, 400), sectorOf(-100, 600), sectorOf(-400, -200)])).toEqual(new Set(SECTORS));
  });
  it('geeft null op een sectorgrens', () => {
    expect(sectorOf(150, 480)).toBeNull(); // op de Herestraat-straal
  });
});

describe('applyVcpOverrides', () => {
  const mk = () => [{ id: 1, name: 'Teststraat', group: 'road', access: 'all', points: [[0, 0], [50, 0]] }];
  it('zet de toegang via naam + coördinaat', () => {
    const roads = mk();
    expect(applyVcpOverrides(roads, [{ name: 'Teststraat', near: [10, 3], access: 'psv', reason: 't', source: 't' }])).toBe(1);
    expect(roads[0].access).toBe('psv');
  });
  it('gooit zonder treffer (geen stille mislukking)', () => {
    expect(() => applyVcpOverrides(mk(), [{ name: 'Teststraat', near: [500, 500], access: 'none' }])).toThrow();
  });
  it('elke echte override heeft reden en bron', () => {
    for (const o of VCP_OVERRIDES) { expect(o.reason).toBeTruthy(); expect(o.source).toBeTruthy(); }
  });
});

describe('VCP op de echte data (public/city.json)', () => {
  it('geen autoroute tussen sectoren zonder ringweg, behalve de gedocumenteerde open kandidaten', () => {
    const leaks = findLeaks(city.roads, inDiepenring);
    const names = leaks.map((l) => [...new Set(l.roads.map((r) => r.name))]);
    const unknown = names.filter((n) => !OPEN_LEAKS.every((o) => o.every((s) => n.includes(s))) && !OPEN_LEAKS.some((o) => o.every((s) => n.includes(s))));
    expect(unknown).toEqual([]);
    expect(leaks.length).toBeLessThanOrEqual(OPEN_LEAKS.length);
  });
  it('de kern rond de Grote Markt is autovrij: geen auto-weg met access all binnen 40 m van het centrum', () => {
    const bad = city.roads.filter((r) => r.group === 'road' && r.access === 'all' && r.points.some(([x, z]) => Math.hypot(x - 100, z - 80) < 40));
    expect(bad.map((r) => r.name)).toEqual([]);
  });
  it('de ring bestaat in de data (ringwegen zijn voor auto open)', () => {
    const ring = city.roads.filter((r) => RING_NAMES.has(r.name) && r.access === 'all');
    expect(ring.length).toBeGreaterThan(30);
  });
  it('directe graaf: vanuit elke sector bereikt een auto zonder ring geen andere sector (auto = access all)', () => {
    const roads = city.roads.filter((r) => !RING_NAMES.has(r.name) && inDiepenring(...r.points[r.points.length >> 1]));
    const g = buildRoadGraph(roads);
    const open = (e) => e.kind === 'road' && e.access === 'all';
    const sec = g.nodes.map((n) => sectorOf(n.x, n.z));
    const seen = new Set(); const crossed = [];
    for (let s = 0; s < g.nodes.length; s++) {
      if (!sec[s] || seen.has(s)) continue;
      const stack = [s]; const reach = new Set([s]); const found = new Set([sec[s]]);
      while (stack.length) {
        const v = stack.pop();
        for (const ei of g.out[v]) { const e = g.edges[ei]; if (!open(e) || reach.has(e.to)) continue; reach.add(e.to); stack.push(e.to); if (sec[e.to]) found.add(sec[e.to]); }
      }
      for (const v of reach) seen.add(v);
      if (found.size > 1) crossed.push([...found].sort().join('-'));
    }
    // alleen de open kandidaat (ZO-ZW) mag voorkomen
    expect([...new Set(crossed)].filter((c) => c !== 'ZO-ZW')).toEqual([]);
  });
  it('busroutes blijven geldig: elk routepunt ligt binnen 12 m van een voor bussen toegestane weg', () => {
    const g = buildRoadGraph(city.roads);
    const ok = g.edges.filter((e) => e.kind === 'road' && ALLOWED_ACCESS.bus.has(e.access));
    const d = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
    expect(city.busRoutes.length).toBeGreaterThan(0);
    for (const r of city.busRoutes) {
      const bad = r.points.filter((p) => { let b = 1e9; for (const e of ok) for (let i = 1; i < e.points.length; i++) b = Math.min(b, d(p, e.points[i - 1], e.points[i])); return b > 12; });
      expect(bad.length, `bus ${r.ref}`).toBe(0);
    }
  });
});
