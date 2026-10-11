import { describe, it, expect, vi } from 'vitest';
import { copingHeight, capChords, wallPieces, dedupeWallPieces, overlapsWater, COPING_MIN, COPING_MAX } from '../src/lib/quays.js';
import { buildCanals } from '../src/canals.js';
import { WATER, GROUND, ROAD, PED, DECK } from '../src/layers.js';
import { pointInPolygon, distToSegment } from '../src/lib/polygon.js';
import * as THREE from 'three';
import { createLiftField } from '../src/lib/ramps.js';
import { bankKinds, alongEdge, stairSpot, hash01, TALUD_W } from '../src/lib/quays.js';
import { quayEdges } from '../src/lib/bridges.js';

const pond = { id: 1, polygon: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]] };
const canal = { id: 3, line: [[0, 0], [100, 0]], width: 10 };
const bend = { id: 4, line: [[0, 0], [50, 0], [50, 50]], width: 10 };

describe('grachtniveau', () => {
  it('water ligt 1,5–2,5 m onder straat (gebruikerswens: lager), wegen erboven', () => {
    expect(GROUND - WATER).toBeGreaterThanOrEqual(1.5);
    expect(GROUND - WATER).toBeLessThanOrEqual(2.5);
    expect(ROAD).toBeGreaterThan(GROUND);
    expect(DECK).toBeLessThan(ROAD); // brugdek strikt tussen voetpad en rijbaan (niet coplanair)
    expect(DECK).toBeGreaterThan(PED);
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
    const H = createLiftField([br]).ramps[0].H; // bij de brug loopt de kade mee de oprit op
    expect(box(coping).max.y).toBeLessThanOrEqual(GROUND + H + COPING_MAX + 1e-6);
    expect(box(coping).min.y).toBeCloseTo(GROUND, 6);
  });
  it('bootjes drijven op de waterspiegel', () => {
    const misc = group.children[3];
    const b = box(misc);
    expect(b.min.y).toBeLessThan(WATER + 0.2);
    expect(b.min.y).toBeGreaterThan(WATER - 0.5);
  });
});

describe('oevertype en kadedetails', () => {
  const edges = quayEdges(canal);
  it('AHN-code wint, anders groen aan de landzijde → talud; nooit onder een weg of pand', () => {
    expect(bankKinds({ ...canal, banks: 'tw' }, edges)).toEqual(['talud', 'wall']);
    expect(bankKinds(canal, edges, { inGreen: () => true })).toEqual(['talud', 'talud']);
    expect(bankKinds(canal, edges, { inGreen: () => false })).toEqual(['wall', 'wall']);
    expect(bankKinds({ ...canal, banks: 'tt' }, edges, { nearPaved: (x, z) => z > 0 })).toEqual(['wall', 'talud'].map((k, i) => (edges[i].nz > 0 ? 'wall' : 'talud')));
    expect(bankKinds({ ...canal, banks: 'tt' }, edges, { inBuilding: () => true })).toEqual(['wall', 'wall']);
  });
  it('korte taludsnippers worden muur', () => {
    const poly = { polygon: [[0, 0], [100, 0], [100, 3], [100, 60], [0, 60], [0, 0]], banks: 'wtwww' };
    const k = bankKinds(poly, quayEdges(poly));
    expect(k[1]).toBe('wall'); // 3 m talud tussen muren
    expect(bankKinds({ ...poly, banks: 'wwtww' }, quayEdges(poly))[2]).toBe('talud'); // 57 m
  });
  it('alongEdge: vaste tussenafstand, deterministisch', () => {
    const e = { a: [0, 0], b: [100, 0] };
    const pts = alongEdge(e, 16, 3);
    expect(pts.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < pts.length; i++) expect(pts[i].x - pts[i - 1].x).toBeCloseTo(16, 6);
    expect(alongEdge(e, 16, 3)).toEqual(pts);
    expect(hash01(1, 2, 3)).toBe(hash01(1, 2, 3));
  });
  it('trappen: alleen op lange stroken, niet bij bruggen, ongeveer één per 90 m', () => {
    expect(stairSpot({ a: [0, 0], b: [5, 0] })).toBeNull();
    let n = 0, total = 0;
    for (let i = 0; i < 400; i++) { const e = { a: [i * 37.1, i * 3.3], b: [i * 37.1 + 30, i * 3.3] }; total += 30; if (stairSpot(e)) n++; }
    expect(n).toBeGreaterThan(total / 90 * 0.5);
    expect(n).toBeLessThan(total / 90 * 1.6);
    expect(stairSpot({ a: [0, 0], b: [500, 0] }, () => true)).toBeNull();
  });
});

describe('buildCanals: taluds, details, woonboten', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) });
  const lake = { id: 9, polygon: [[0, 0], [200, 0], [200, 60], [0, 60], [0, 0]], banks: 'wtww' };
  const res = buildCanals({ water: [lake], roads: [], bridges: [], houseboats: [{ x: 100, z: 30, rot: 0, l: 15, w: 5 }], quayDrop: [[100, 0, 2.6], [100, 60, 2.6]] });
  vi.unstubAllGlobals();
  it('talud op de AHN-strook, muren elders, plus bolders/ringen', () => {
    expect(res.stats.talud).toBeGreaterThanOrEqual(25);
    expect(res.stats.wall).toBeGreaterThan(100);
    expect(res.stats.bollards).toBeGreaterThan(10);
    expect(res.stats.rings).toBeGreaterThan(10);
    expect(res.group.getObjectByName('talud-uitsparing')).toBeTruthy();
    expect(res.group.children.length).toBeLessThanOrEqual(9); // + 1 woonboten-LOD
  });
  it('woonboot drijft op het (AHN-)peil', () => {
    expect(res.stats.houseboats).toBe(1);
    const hbm = res.group.getObjectByName('woonboten'), ox = hbm.parent.parent.position.x, oz = hbm.parent.parent.position.z, pos = hbm.geometry.attributes.position;
    let lo = Infinity; // laagste vertex bij de woonboot (x 92–108, z 27–33)
    for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) + ox - 100) < 8 && Math.abs(pos.getZ(i) + oz - 30) < 3) lo = Math.min(lo, pos.getY(i));
    expect(lo).toBeLessThan(-2.6);
    expect(lo).toBeGreaterThan(-2.6 - 1);
  });
  it('botsing van een talud ligt bovenaan de oever', () => {
    const edges = quayEdges(lake);
    const ti = [...lake.banks].indexOf('t'), e = edges[ti];
    const mid = [(e.a[0] + e.b[0]) / 2 + e.nx * (TALUD_W + 0.25), (e.a[1] + e.b[1]) / 2 + e.nz * (TALUD_W + 0.25)];
    expect(res.collisionPolygons.some((p) => pointInPolygon(mid, p))).toBe(true);
  });
});

describe('dedupeWallPieces: dubbele muren van overlappende wateren', () => {
  const mk = (w, x0, x1, z = 0, nz = 1, bank = 'wall') => ({ w, a: [x0, z], b: [x1, z], nx: 0, nz, h: 0.1, bridge: false, bank, edge: 0 });
  it('laat een los stuk ongemoeid', () => {
    expect(dedupeWallPieces([mk('A', 0, 2)])).toHaveLength(1);
  });
  it('laat het tweede stuk weg als het hetzelfde vlak deelt (ook 1 cm ernaast)', () => {
    const r = dedupeWallPieces([mk('A', 0, 2), mk('B', 0, 2, 0.01)]);
    expect(r).toHaveLength(1);
    expect(r[0].w).toBe('A');
  });
  it('kort een gedeeltelijk overlappend stuk in tot het ongedekte deel', () => {
    const r = dedupeWallPieces([mk('A', 0, 2), mk('B', 1, 3)]);
    expect(r).toHaveLength(2);
    expect(r[1].a[0]).toBeCloseTo(2, 5);
    expect(r[1].b[0]).toBeCloseTo(3, 5);
  });
  it('houdt muren van hetzelfde water, tegenovergestelde normaal, andere oever en grote afstand', () => {
    expect(dedupeWallPieces([mk('A', 0, 2), mk('A', 0, 2)])).toHaveLength(2);
    expect(dedupeWallPieces([mk('A', 0, 2), mk('B', 0, 2, 0, -1)])).toHaveLength(2);
    expect(dedupeWallPieces([mk('A', 0, 2), mk('B', 0, 2, 0, 1, 'talud')])).toHaveLength(2);
    expect(dedupeWallPieces([mk('A', 0, 2), mk('B', 0, 2, 3)])).toHaveLength(2);
  });
  it('ontdubbelt twee overlappende waterpolygonen met een gedeelde rand over de hele stad', () => {
    const A = { id: 1, polygon: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]] };
    const B = { id: 2, polygon: [[0, 0.01], [20, 0.01], [20, 12], [0, 12], [0, 0.01]] };
    const all = [A, B].flatMap((w) => wallPieces(w, [A, B], [], 2, null, () => false));
    const after = dedupeWallPieces(all);
    expect(after.length).toBeLessThan(all.length);
    // de onderrand (z = 0 / 0,01) is nog maar één keer aanwezig
    expect(after.filter((p) => p.nz < -0.9 && Math.abs(p.a[1]) < 0.1)).toHaveLength(10);
  });
});
