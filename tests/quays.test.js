import { describe, it, expect, vi } from 'vitest';
import { copingHeight, capChords, wallPieces, overlapsWater, COPING_MIN, COPING_MAX } from '../src/lib/quays.js';
import { buildCanals } from '../src/canals.js';
import { WATER, GROUND, ROAD, MARKING, BRIDGE_DECK, SURFACE_PRIORITY, surfaceLayer } from '../src/layers.js';
import { pointInPolygon, distToSegment } from '../src/lib/polygon.js';
import * as THREE from 'three';

const pond = { id: 1, polygon: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]] };
const canal = { id: 3, line: [[0, 0], [100, 0]], width: 10 };
const bend = { id: 4, line: [[0, 0], [50, 0], [50, 50]], width: 10 };

describe('grachtniveau', () => {
  it('water ligt 1,5–2,5 m onder straat (gebruikerswens: lager), wegen erboven', () => {
    expect(GROUND - WATER).toBeGreaterThanOrEqual(1.5);
    expect(GROUND - WATER).toBeLessThanOrEqual(2.5);
    expect(ROAD).toBeGreaterThan(GROUND);
    expect(BRIDGE_DECK).toBeLessThan(ROAD);
    expect(surfaceLayer(ROAD, SURFACE_PRIORITY.textured)).toBeLessThan(MARKING);
    expect(surfaceLayer(ROAD, SURFACE_PRIORITY.accent)).toBeLessThan(MARKING);
  });
});

describe('copingHeight', () => {
  it('deterministisch en tussen 0,05 en 0,2 m', () => {
    const hs = [];
    for (let i = 0; i < 200; i++) {
      const e = { a: [i * 3.7, -i * 1.3], b: [i * 3.7 + 5, 0] };
      const h = copingHeight(e);
      expect(h).toBe(copingHeight({ ...e }));
      expect(h).toBeGreaterThanOrEqual(COPING_MIN);
      expect(h).toBeLessThanOrEqual(COPING_MAX);
      hs.push(h);
    }
    expect(Math.max(...hs) - Math.min(...hs)).toBeGreaterThan(0.1); // varieert echt
  });
});

describe('capChords', () => {
  it('rechte lijn: alleen de halve kappen aan de uiteinden', () => {
    const ch = capChords(canal);
    for (const c of ch) {
      const mx = (c.a[0] + c.b[0]) / 2;
      expect(mx <= 0.01 || mx >= 99.99).toBe(true);
    }
    expect(ch.length).toBeGreaterThan(0);
  });
  it('bocht: koorden aan de buitenkant, niet aan de binnenkant', () => {
    const ch = capChords(bend).filter((c) => Math.hypot((c.a[0] + c.b[0]) / 2 - 50, (c.a[1] + c.b[1]) / 2) < 6);
    expect(ch.length).toBeGreaterThan(0);
    // buitenkant van de bocht (0,0)→(50,0)→(50,50) ligt rechtsboven: x > 50, z < 0
    for (const c of ch) expect(c.nx > 0 || c.nz < 0).toBe(true);
  });
  it('polygoon heeft geen kappen', () => expect(capChords(pond)).toEqual([]));
});

describe('wallPieces', () => {
  it('stukken ≤ 2 m, normaal naar het land, alle randen bedekt', () => {
    const ps = wallPieces(pond, [pond]);
    let total = 0;
    for (const p of ps) {
      const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
      expect(len).toBeLessThanOrEqual(2 + 1e-9);
      total += len;
      const m = [(p.a[0] + p.b[0]) / 2 + p.nx * 0.3, (p.a[1] + p.b[1]) / 2 + p.nz * 0.3];
      expect(pointInPolygon(m, pond.polygon)).toBe(false);
      expect(p.bridge).toBe(false);
    }
    expect(total).toBeCloseTo(60, 6);
  });
  it('geen muren waar de landzijde ander water is (kruising)', () => {
    const cross = { id: 5, line: [[50, -40], [50, 40]], width: 10 };
    const ps = wallPieces(canal, [canal, cross]);
    for (const p of ps) {
      const mx = (p.a[0] + p.b[0]) / 2;
      expect(Math.abs(mx - 50) < 4).toBe(false);
    }
  });
  it('binnenbocht: muurstukken die in de andere strook steken vallen weg', () => {
    for (const p of wallPieces(bend, [bend])) {
      const probe = [(p.a[0] + p.b[0]) / 2 + p.nx * 0.3, (p.a[1] + p.b[1]) / 2 + p.nz * 0.3];
      const d = Math.min(distToSegment(probe, [0, 0], [50, 0]), distToSegment(probe, [50, 0], [50, 50]));
      expect(d).toBeGreaterThan(5);
    }
  });
  it('stukken onder een brug krijgen bridge = true', () => {
    const br = { x: 50, z: 0, rot: Math.PI / 2, length: 14, width: 6 };
    const ps = wallPieces(canal, [canal], [br]);
    expect(ps.some((p) => p.bridge)).toBe(true);
    expect(ps.some((p) => !p.bridge)).toBe(true);
  });
});

describe('overlapsWater', () => {
  it('gebouw met hoek in het water', () => {
    expect(overlapsWater([[18, 5], [25, 5], [25, 8], [18, 5]], [pond])).toBe(true);
    expect(overlapsWater([[30, 5], [35, 5], [35, 8], [30, 5]], [pond])).toBe(false);
  });
});

describe('buildCanals in de verdiepte gracht', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  const lake = { id: 9, polygon: [[0, 0], [200, 0], [200, 100], [0, 100], [0, 0]] };
  const road = { id: 1, group: 'road', width: 6, name: 'B', points: [[100, -20], [100, 120]] };
  const br = { x: 100, z: 50, rot: Math.PI / 2, length: 104, width: 6 };
  const { group } = buildCanals({ water: [lake], roads: [road], bridges: [br] });
  vi.unstubAllGlobals();
  const box = (m) => new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position);
  it('muren reiken tot onder het water, deksteen ≤ 0,2 m boven straat', () => {
    const [wall, coping] = group.children;
    expect(box(wall).min.y).toBeLessThan(WATER - 0.5);
    expect(box(coping).max.y).toBeLessThanOrEqual(GROUND + COPING_MAX + 1e-6);
    expect(box(coping).min.y).toBeCloseTo(GROUND, 6);
  });
  it('bootjes drijven op de waterspiegel', () => {
    const misc = group.children[3];
    const b = box(misc);
    expect(b.min.y).toBeLessThan(WATER + 0.2);
    expect(b.min.y).toBeGreaterThan(WATER - 0.5);
  });
});
