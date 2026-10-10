// Aansluitingen binnenstad ↔ Hoendiep-corridor: op de gebouwde kaart (public/city*.json) moet elke aansluitende
// weg vanaf de binnenstad-rechthoek richting corridor binnen het speelgebied liggen, en moet je over de weg
// zonder de rijgrens te raken van de binnenstad tot de Kerkstraat in Hoogkerk kunnen rijden.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { insideRing, nearestOnRing } from '../src/lib/playArea.js';
import { mergeCityTiles } from '../src/lib/cityTiles.js';

const city = JSON.parse(fs.readFileSync('public/city.json', 'utf8'));
mergeCityTiles(city, city.tiles.map((t) => ({ id: t.id, ...JSON.parse(fs.readFileSync(`public/${t.file}`, 'utf8')) })));
const ring = city.playArea, core = city.core;
const MARGIN = 2.5; // wegen worden 2 m buiten de rand geknipt
const inPlay = (x, z) => insideRing(ring, x, z) || nearestOnRing(ring, x, z).d <= MARGIN;
const samples = (pts, step = 2) => {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
};
const DRIVE = new Set(['secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service', 'primary']);

describe('aansluitingen binnenstad → Hoendiep-corridor', () => {
  // Paterswoldseweg loopt ten zuiden van z ≈ 700 langs de westrand naar het zuiden (niet naar de corridor) en
  // stak al vóór de uitbreiding een paar meter buiten de oude rechthoek; alleen het stuk tot de Eendrachtskade telt.
  const LINKS = {
    Aweg: () => true, Hoendiepskade: () => true, Westerhaven: () => true, Eendrachtskade: () => true,
    Friesestraatweg: () => true, Paterswoldseweg: (x, z) => z < 700,
  };
  for (const [name, applies] of Object.entries(LINKS)) {
    it(`${name}: elk punt west van de binnenstad-rechthoek ligt in het speelgebied`, () => {
      const roads = city.roads.filter((r) => r.name === name);
      expect(roads.length).toBeGreaterThan(0);
      const bad = [];
      for (const r of roads) for (const [x, z] of samples(r.points)) {
        if (x < core.minX && applies(x, z) && !inPlay(x, z)) bad.push([Math.round(x), Math.round(z)]);
      }
      expect(bad.slice(0, 5)).toEqual([]);
    });
  }

  it('Aweg en Hoendiepskade lopen zonder gat door van de binnenstad tot het Hoendiep (x < −1000)', () => {
    for (const name of ['Aweg', 'Hoendiepskade']) {
      const xs = city.roads.filter((r) => r.name === name && DRIVE.has(r.kind)).flatMap((r) => samples(r.points, 1)).map(([x]) => x)
        .filter((x) => x < core.minX + 50 && x > -1000).sort((a, b) => b - a);
      expect(xs[0]).toBeGreaterThan(core.minX);
      let gap = 0;
      for (let i = 1; i < xs.length; i++) gap = Math.max(gap, xs[i - 1] - xs[i]);
      expect(gap, name).toBeLessThan(5);
      expect(xs.at(-1)).toBeLessThan(-940);
    }
  });

  it('over de weg rijden van de Aweg (binnenstad) tot de Kerkstraat in Hoogkerk blijft binnen het speelgebied', () => {
    const key = ([x, z]) => `${Math.round(x * 2)},${Math.round(z * 2)}`;
    const adj = new Map(), pos = new Map();
    const link = (a, b) => { (adj.get(a) ?? adj.set(a, []).get(a)).push(b); };
    for (const r of city.roads) {
      if (!DRIVE.has(r.kind)) continue;
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i];
        if (!samples([a, b], 2).every(([x, z]) => inPlay(x, z))) continue;
        const ka = key(a), kb = key(b);
        pos.set(ka, a); pos.set(kb, b);
        link(ka, kb); if (!r.oneway) link(kb, ka);
      }
    }
    const nearest = (x, z) => [...pos].reduce((m, [k, p]) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < m.d ? { k, d } : m; }, { d: Infinity });
    const start = nearest(-650, 358), goal = nearest(-4392, 373); // Aweg bij de Westerhaven, Kerkstraat-zuid
    expect(start.d).toBeLessThan(10); expect(goal.d).toBeLessThan(15);
    const seen = new Set([start.k]), queue = [start.k];
    while (queue.length) for (const n of adj.get(queue.shift()) ?? []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
    expect(seen.has(goal.k)).toBe(true);
  });
});
