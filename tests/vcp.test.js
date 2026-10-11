import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sectorOf, findLeaks, RING_NAMES, SECTORS } from '../src/lib/vcp.js';
import { applyVcpOverrides, VCP_OVERRIDES } from '../src/lib/vcpOverrides.js';
import { inDiepenring } from '../src/lib/diepenring.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { ALLOWED_ACCESS } from '../src/lib/access.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';
import { turnAllowed } from '../src/lib/turnRestrictions.js';

const city = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));

// findLeaks kijkt ongericht naar wegen (zonder afslagverboden). Prinsenstraat (ZO, eenrichting) en Raamstraat (ZW,
// eenrichting uit) raken elkaar op de Herestraat-kruising (~166,562); dat lek is gedicht met het VCP-afslagverbod
// Prinsenstraat -> Raamstraat (VCP_TURN_OVERRIDES), zie de gerichte test hieronder. Een NIEUW lek laat de test falen.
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
  it('gerichte graaf met afslagverboden: vanuit elke sector bereikt een auto zonder ring geen andere sector (auto = access all)', () => {
    const roads = city.roads.filter((r) => !RING_NAMES.has(r.name) && inDiepenring(...r.points[r.points.length >> 1]));
    const g = buildRoadGraph(roads, { turns: city.turnRestrictions });
    const open = (e) => e.kind === 'road' && e.access === 'all';
    const sec = g.nodes.map((n) => sectorOf(n.x, n.z));
    const crossed = [];
    // per startkant: alle kanten die een auto vandaar kan bereiken (lijngraaf, dus met afslagverboden)
    for (let s = 0; s < g.edges.length; s++) {
      if (!open(g.edges[s]) || !sec[g.edges[s].from]) continue;
      const seen = new Set([s]); const stack = [s]; const found = new Set([sec[g.edges[s].from]]);
      while (stack.length) {
        const a = stack.pop();
        for (const b of g.out[g.edges[a].to]) {
          if (seen.has(b) || !open(g.edges[b]) || !turnAllowed(g, 'car', a, b)) continue;
          seen.add(b); stack.push(b);
          const sc = sec[g.edges[b].to]; if (sc) found.add(sc);
        }
      }
      if (found.size > 1) crossed.push(`${[...found].sort().join('-')} vanaf ${roads[g.edges[s].ri].name}`);
    }
    expect([...new Set(crossed)]).toEqual([]);
  });
  it('het VCP-afslagverbod Prinsenstraat -> Raamstraat staat in city.json en ligt op de graaf', () => {
    const t = city.turnRestrictions.find((r) => r.vcp === 'Prinsenstraat -> Raamstraat');
    expect(t).toBeTruthy();
    const g = buildRoadGraph(city.roads, { turns: [t] });
    expect(g.turns.resolved).toBe(1);
    const from = g.edges.findIndex((e) => city.roads[e.ri].name === 'Prinsenstraat' && Math.hypot(g.nodes[e.to].x - 166, g.nodes[e.to].z - 561.6) < 1);
    const to = g.edges.findIndex((e) => city.roads[e.ri].name === 'Raamstraat' && Math.hypot(g.nodes[e.from].x - 166, g.nodes[e.from].z - 561.6) < 1);
    const south = g.edges.findIndex((e) => city.roads[e.ri].name === 'Herestraat' && e.access === 'all' && Math.hypot(g.nodes[e.from].x - 166, g.nodes[e.from].z - 561.6) < 1);
    expect(turnAllowed(g, 'car', from, to)).toBe(false);
    expect(turnAllowed(g, 'taxi', from, to)).toBe(false);
    expect(turnAllowed(g, 'car', from, south)).toBe(true); // linksaf de Herestraat in, naar de Herebinnensingel
  });
  it('busroutes blijven geldig: elk routepunt ligt binnen 12 m van een voor bussen toegestane weg', () => {
    // routes lopen ook door de Hoogkerk-tegels (speelgebied-polygoon): dus kern + tegels
    const full = JSON.parse(readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
    mergeCityTiles(full, full.tiles.map((t) => JSON.parse(readFileSync(new URL(`../public/${t.file}`, import.meta.url), 'utf8'))));
    const g = buildRoadGraph(full.roads);
    const ok = g.edges.filter((e) => e.kind === 'road' && ALLOWED_ACCESS.bus.has(e.access));
    const d = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
    expect(city.busRoutes.length).toBeGreaterThan(0);
    for (const r of city.busRoutes) {
      const bad = r.points.filter((p) => { for (const e of ok) for (let i = 1; i < e.points.length; i++) if (d(p, e.points[i - 1], e.points[i]) <= 12) return false; return true; }); // vroeg stoppen zodra een weg dichtbij genoeg is
      expect(bad.length, `bus ${r.ref}`).toBe(0);
    }
  });
});
