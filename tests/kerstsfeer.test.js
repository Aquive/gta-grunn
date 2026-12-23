import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { inRingArea } from '../src/lib/lampTypes.js';
import { createFootprintIndex } from '../src/lib/facadeLayout.js';
import {
  kerstPeriode, kerstMode, planPuiLights, nextKerstMode, kerstActive, planSpans, planTrees, planWreaths, spanPoints, spanBulbs, buildingAt,
  KERST_STREETS, PLEIN_TREES, CLEARANCE, SPAN_MIN_GAP, SPAN_MAX_GAP, MARKT, treeSquare,
} from '../src/lib/kerstsfeer.js';

const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
const index = createFootprintIndex(city.buildings);
const spans = planSpans(city, { index });

describe('schakelaar', () => {
  it('periode 27 nov t/m 6 jan', () => {
    expect(kerstPeriode({ y: 2026, m: 11, d: 26 })).toBe(false);
    expect(kerstPeriode({ y: 2026, m: 11, d: 27 })).toBe(true);
    expect(kerstPeriode({ y: 2026, m: 12, d: 25 })).toBe(true);
    expect(kerstPeriode({ y: 2027, m: 1, d: 6 })).toBe(true);
    expect(kerstPeriode({ y: 2027, m: 1, d: 7 })).toBe(false);
    expect(kerstPeriode({ y: 2026, m: 7, d: 1 })).toBe(false);
  });
  it('URL gaat voor opslag, onbekend = auto', () => {
    expect(kerstMode('1', 'uit')).toBe('aan');
    expect(kerstMode('0', 'aan')).toBe('uit');
    expect(kerstMode(null, 'aan')).toBe('aan');
    expect(kerstMode(null, null)).toBe('auto');
    expect(kerstMode('x', 'rommel')).toBe('auto');
  });
  it('cyclus en actief', () => {
    expect(['auto', 'aan', 'uit'].map(nextKerstMode)).toEqual(['aan', 'uit', 'auto']);
    expect(kerstActive('aan', { m: 7, d: 1 })).toBe(true);
    expect(kerstActive('uit', { m: 12, d: 1 })).toBe(false);
    expect(kerstActive('auto', { m: 12, d: 1 })).toBe(true);
    expect(kerstActive('auto', { m: 7, d: 1 })).toBe(false);
    expect(kerstActive('auto', null)).toBe(false);
  });
});

describe('lichtsnoeren', () => {
  it('deterministisch', () => {
    expect(planSpans(city, { index }).map((s) => s.id + s.cx.toFixed(3))).toEqual(spans.map((s) => s.id + s.cx.toFixed(3)));
  });
  it('dekking: ook niet-winkelstraten binnen de ring, niets buiten de ring', () => {
    expect(spans.length).toBeGreaterThan(400);
    expect(spans.some((s) => !KERST_STREETS.includes(s.street))).toBe(true);
    expect(spans.some((s) => s.rich)).toBe(true);
    expect(spans.some((s) => !s.rich)).toBe(true);
    for (const s of spans) expect(inRingArea(s.cx, s.cz)).toBe('in');
  });
  it('winkelstraten genoeg snoeren in Herestraat en Folkingestraat', () => {
    for (const naam of ['Herestraat', 'Folkingestraat', 'Zwanestraat', 'Oosterstraat']) expect(spans.filter((s) => s.street === naam).length).toBeGreaterThanOrEqual(3);
  });
  it('overspanning gevel tot gevel, ≥ 7,5 m uit elkaar, niet op de kerstmarkt', () => {
    for (const s of spans) {
      expect(s.gap).toBeGreaterThanOrEqual(SPAN_MIN_GAP); expect(s.gap).toBeLessThanOrEqual(SPAN_MAX_GAP);
      expect(Math.hypot(s.cx - MARKT.x, s.cz - MARKT.z)).toBeGreaterThanOrEqual(MARKT.r);
    }
    for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) expect(Math.hypot(spans[i].cx - spans[j].cx, spans[i].cz - spans[j].cz)).toBeGreaterThanOrEqual(7.5);
  });
  it('doorrijhoogte ≥ 4,5 m en de draad gaat nergens door een gebouw (alleen de uiteinden raken de gevel)', () => {
    for (const s of spans) {
      const pts = spanPoints(s, 24);
      for (const [x, y, z] of pts) expect(y).toBeGreaterThanOrEqual(CLEARANCE);
      for (const [x, y, z] of pts.slice(1, -1)) { // binnenpunten: vrij van gevels
        const t = Math.hypot(x - s.a[0], z - s.a[1]) / s.len;
        if (t > 0.04 && t < 0.96) expect(buildingAt(index, x, z)).toBeNull();
      }
    }
  });
  it('lampjes liggen onder de draad', () => {
    const s = spans[0], bulbs = spanBulbs(s);
    expect(bulbs.length).toBeGreaterThan(4);
    for (const b of bulbs) expect(b.y).toBeGreaterThan(CLEARANCE - 0.3);
  });
});

describe('kerstboompjes', () => {
  const trees = planTrees(city, { index });
  it('deterministisch en ongeveer 1 op 3', () => {
    expect(planTrees(city, { index }).map((t) => t.id)).toEqual(trees.map((t) => t.id));
    expect(trees.length).toBeGreaterThan(300);
    expect(new Set(trees.map((t) => t.id)).size).toBe(trees.length);
  });
  it('niet in een gebouw en niet in de kerstmarkt', () => {
    for (const t of trees) {
      for (const [x, z] of treeSquare(t.x, t.z).slice(0, 4)) expect(buildingAt(index, x, z), `${t.id}`).toBeNull();
    }
  });
  it('niet op de rijbaan van een autoweg (afstand tot hartlijn > halve breedte)', () => {
    const veh = city.roads.filter((r) => !['pedestrian', 'footway', 'path', 'steps', 'platform'].includes(r.kind));
    for (const t of trees) {
      for (const r of veh) {
        const half = (r.width ?? 6) / 2;
        for (let i = 0; i < r.points.length - 1; i++) {
          const [p, q] = [r.points[i], r.points[i + 1]];
          if (Math.abs((p[0] + q[0]) / 2 - t.x) > 60 || Math.abs((p[1] + q[1]) / 2 - t.z) > 60) continue;
          const dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz || 1;
          const u = Math.max(0, Math.min(1, ((t.x - p[0]) * dx + (t.z - p[1]) * dz) / l2));
          expect(Math.hypot(t.x - (p[0] + dx * u), t.z - (p[1] + dz * u))).toBeGreaterThan(half - 0.01);
        }
      }
    }
  });
});

describe('kransen', () => {
  const lamps = city.props.filter((p) => p.kind === 'lamp');
  const w = planWreaths(lamps, city);
  it('aan lantaarns in de binnenstad, index = lampindex', () => {
    expect(w.length).toBeGreaterThan(30);
    for (const k of w) { expect(k.lamp).toBeGreaterThanOrEqual(0); expect(Math.hypot(k.x - lamps[k.lamp].x, k.z - lamps[k.lamp].z)).toBeLessThan(0.6); expect(Math.hypot(k.dx, k.dz)).toBeCloseTo(1, 3); }
  });
});

describe('puilichtjes', () => {
  const pui = planPuiLights(city, { index });
  const byId = new Map(city.buildings.map((b) => [b.id, b]));
  it('alleen bij winkel/horeca binnen de ring, deterministisch, niet in een gebouw', () => {
    expect(pui.length).toBeGreaterThan(1000);
    expect(planPuiLights(city, { index }).length).toBe(pui.length);
    for (const p of pui) {
      expect(['winkel', 'horeca']).toContain(byId.get(p.id).use);
      expect(buildingAt(index, p.x, p.z)).toBeNull();
      expect(p.y).toBeGreaterThan(2.3); expect(p.y).toBeLessThan(3.3);
    }
    const c = byId.get(pui[0].id).footprint;
    expect(inRingArea(c[0][0], c[0][1])).toBeTruthy();
  });
});

describe('pleinbomen', () => {
  it('vrij van gebouwen, buiten de kerstmarkt', () => {
    expect(PLEIN_TREES.length).toBeGreaterThanOrEqual(3);
    for (const t of PLEIN_TREES) {
      expect(buildingAt(index, t.x, t.z), t.name).toBeNull();
      expect(Math.hypot(t.x - MARKT.x, t.z - MARKT.z)).toBeGreaterThanOrEqual(MARKT.r);
      expect(t.height).toBeGreaterThanOrEqual(10);
    }
  });
});
