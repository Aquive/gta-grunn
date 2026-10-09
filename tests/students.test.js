import { describe, it, expect } from 'vitest';
import {
  SOCIETIES, selectSocieties, frontEdge, wallInfo, wallTopOver, bannerLayout, groupLayout, nightFactor, visibleCount, BANNER_TEXTS, signSpansOnEdge,
} from '../src/lib/students.js';

// pand 12 × 10 op (0..12, 0..10); 'Teststraat' ligt ten zuiden (z = 16), een naamloze steeg ten noorden (z = -3)
const fp = [[0, 0], [12, 0], [12, 10], [0, 10], [0, 0]];
const roads = [
  { name: 'Teststraat', kind: 'residential', width: 6, points: [[-50, 16], [50, 16]] },
  { name: 'Achtergang', kind: 'footway', width: 2, points: [[-50, -3], [50, -3]] },
];

describe('SOCIETIES / selectSocieties', () => {
  it('elke vereniging heeft bron, zekerheid en straat', () => {
    for (const s of SOCIETIES) {
      expect(s.source).toMatch(/OSM/);
      expect(['zeker', 'waarschijnlijk', 'onzeker']).toContain(s.certainty);
      expect(typeof s.street).toBe('string');
      expect(s.size).toBeGreaterThanOrEqual(5);
      expect(s.size).toBeLessThanOrEqual(15);
    }
  });
  it('filtert op bbox en zekerheid; onzeker nooit', () => {
    const list = [
      { id: 'a', x: 0, z: 0, certainty: 'zeker' },
      { id: 'b', x: 0, z: 0, certainty: 'onzeker' },
      { id: 'c', x: 5000, z: 0, certainty: 'zeker' },
      { id: 'd', x: 1, z: 1, certainty: 'waarschijnlijk' },
    ];
    const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
    expect(selectSocieties(list, bounds).map((s) => s.id)).toEqual(['a', 'd']);
    expect(selectSocieties(list, bounds, { min: 'zeker' }).map((s) => s.id)).toEqual(['a']);
  });
  it('alle opgenomen verenigingen liggen binnen de stadsgrenzen', () => {
    const bounds = { minX: -699.1, maxX: 765.6, minZ: -511.5, maxZ: 1061.9 };
    expect(selectSocieties(SOCIETIES, bounds).length).toBe(SOCIETIES.filter((s) => s.certainty !== 'onzeker').length);
  });
});

describe('frontEdge', () => {
  it('kiest de gevel aan de genoemde straat, normaal naar buiten', () => {
    const e = frontEdge(fp, roads, 'Teststraat');
    expect(e.mid[1]).toBeCloseTo(10);
    expect(e.n[0]).toBeCloseTo(0); expect(e.n[1]).toBeCloseTo(1);
    expect(e.length).toBeCloseTo(12);
    // stoep: 6 m tot de as, rijbaan 3 m half → ~2,8 m ruimte
    expect(e.depth).toBeGreaterThan(2); expect(e.depth).toBeLessThan(3.2);
  });
  it('genoemde straat wint van een dichterbij gelegen steeg', () => {
    expect(frontEdge(fp, roads, 'Achtergang').mid[1]).toBeCloseTo(0);
    expect(frontEdge(fp, roads, 'Teststraat').mid[1]).toBeCloseTo(10);
  });
  it('onbekende straat: valt terug op de dichtstbijzijnde benoemde weg', () => {
    expect(frontEdge(fp, roads, 'Nergensstraat').mid[1]).toBeCloseTo(0);
  });
  it('voetgangersstraat geeft meer diepte', () => {
    const ped = [{ name: 'Plein', kind: 'pedestrian', width: 10, points: [[-50, 18], [50, 18]] }];
    expect(frontEdge(fp, ped, 'Plein').depth).toBeGreaterThanOrEqual(4);
  });
  it('bijna rechte knikken in de gevel tellen als één zijde', () => {
    const split = [[0, 0], [12, 0], [12, 10], [8, 10.15], [4, 10], [0, 10], [0, 0]];
    expect(frontEdge(split, roads, 'Teststraat').length).toBeGreaterThan(11.5);
  });
  it('smalle woonstraat: minstens 1,8 m om te staan', () => {
    const narrow = [{ name: 'Smal', kind: 'residential', width: 6, points: [[-50, 13.5], [50, 13.5]] }];
    expect(frontEdge(fp, narrow, 'Smal').depth).toBeGreaterThanOrEqual(1.8);
  });
  it('null zonder wegen in de buurt', () => {
    expect(frontEdge(fp, [{ name: 'Ver', width: 6, points: [[500, 500], [600, 500]] }], 'Ver')).toBeNull();
  });
});

describe('wallInfo', () => {
  it('goot = laagste hoekhoogte, top = hoogste punt', () => {
    const e = frontEdge(fp, roads, 'Teststraat');
    const walls = [[0, 0, 10], [0, 8, 10], [12, 7, 10], [12, 0, 10], [6, 11, 10], [6, 30, 0]];
    const w = wallInfo(walls, e);
    expect(w.eave).toBeCloseTo(7);
    expect(w.top).toBeCloseTo(11);
  });
  it('profiel van de bovenrand en laagste rand over een stuk', () => {
    const e = frontEdge(fp, roads, 'Teststraat');
    // a ligt bij x = 12 of x = 0; maak een gevel met een trap: links 7 m, rechts 9 m
    const walls = [[0, 0, 10], [0, 7, 10], [6, 7, 10], [6, 9, 10], [12, 9, 10], [12, 0, 10]];
    const w = wallInfo(walls, e);
    expect(w.profile.length).toBe(3);
    const sOf = (x) => (x - e.a[0]) * e.u[0];
    const lo = Math.min(sOf(0), sOf(5)), hi = Math.max(sOf(0), sOf(5));
    expect(wallTopOver(w, lo, hi)).toBeCloseTo(7);
    const lo2 = Math.min(sOf(7), sOf(11)), hi2 = Math.max(sOf(7), sOf(11));
    expect(wallTopOver(w, lo2, hi2)).toBeGreaterThan(7.2); // trede telt veilig als de lage kant
    expect(wallTopOver(w, lo2, hi2)).toBeLessThan(9);
    expect(wallTopOver({ eave: 5 }, 0, 3)).toBe(5);
  });
  it('null zonder muurpunten', () => {
    expect(wallInfo([], frontEdge(fp, roads, 'Teststraat'))).toBeNull();
  });
});

describe('signSpansOnEdge', () => {
  it('neemt alleen borden op deze gevel mee, als s-interval', () => {
    const e = frontEdge(fp, roads, 'Teststraat');
    const spans = signSpansOnEdge(e, [{ cx: 3, cz: 10.05, nx: 0, nz: 1, width: 2 }, { cx: 3, cz: 0, nx: 0, nz: -1, width: 2 }]);
    expect(spans.length).toBe(1);
    const lo = Math.min(spans[0].s0, spans[0].s1), hi = Math.max(spans[0].s0, spans[0].s1);
    expect(hi - lo).toBeCloseTo(2);
  });
});

const overlap = (a0, a1, b0, b1) => Math.min(a1, b1) > Math.max(a0, b0);

describe('bannerLayout', () => {
  const edge = { length: 12 };
  it('1–3 spandoeken, deterministisch, binnen de gevel en onder de goot', () => {
    for (const id of ['vindicat', 'albertus', 'dizkartes', 'x1', 'x2', 'x3']) {
      const L = bannerLayout(id, edge, { eave: 12 }, []);
      expect(L.banners.length).toBeGreaterThanOrEqual(1);
      expect(L.banners.length).toBeLessThanOrEqual(3);
      expect(bannerLayout(id, edge, { eave: 12 }, [])).toEqual(L);
      for (const b of L.banners) {
        expect(b.s - b.w / 2).toBeGreaterThanOrEqual(0.2);
        expect(b.s + b.w / 2).toBeLessThanOrEqual(11.8);
        expect(b.yTop).toBeLessThanOrEqual(12 - 0.3);
        expect(b.yTop - b.h).toBeGreaterThan(2.3); // boven de deur
        expect(BANNER_TEXTS).toContain(b.text);
      }
    }
  });
  it('spandoeken overlappen elkaar niet', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      const bs = bannerLayout(id, { length: 18 }, { eave: 14 }, []).banners;
      for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
        const p = bs[i], q = bs[j];
        const hor = overlap(p.s - p.w / 2, p.s + p.w / 2, q.s - q.w / 2, q.s + q.w / 2);
        const ver = overlap(p.yTop - p.h - p.sag, p.yTop, q.yTop - q.h - q.sag, q.yTop);
        expect(hor && ver).toBe(false);
      }
    }
  });
  it('niet over winkelborden (3,3–4,6 m)', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e']) {
      const spans = [{ s0: 1, s1: 11 }];
      for (const b of bannerLayout(id, edge, { eave: 6 }, spans).banners) {
        const inSignBand = overlap(b.yTop - b.h - b.sag, b.yTop, 3.3, 4.6);
        expect(inSignBand && overlap(b.s - b.w / 2, b.s + b.w / 2, 1 - 0.3, 11 + 0.3)).toBe(false);
      }
    }
  });
  it('laag pand: spandoek net onder de goot', () => {
    const L = bannerLayout('bernlef', { length: 10 }, { eave: 4.3 }, []);
    expect(L.banners.length).toBeGreaterThanOrEqual(1);
    for (const b of L.banners) expect(b.yTop).toBeLessThanOrEqual(4.3 - 0.2);
  });
  it('met winkelbord en lage goot: kleiner spandoek naast het bord', () => {
    const L = bannerLayout('cleopatra', { length: 8.4 }, { eave: 5.5 }, [{ s0: 2, s1: 6.4 }]);
    expect(L.banners.length).toBe(1);
    const b = L.banners[0];
    expect(b.w).toBeGreaterThanOrEqual(1.3);
    expect(overlap(b.s - b.w / 2, b.s + b.w / 2, 1.7, 6.7)).toBe(false);
  });
  it('teksten per pand verschillen (ook in het eerste woord)', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'mesacosa']) {
      const ws = bannerLayout(id, { length: 7.1 }, { eave: 14 }, []).banners.map((b) => b.text.split(/[ !?-]/)[0].toLowerCase());
      expect(new Set(ws).size).toBe(ws.length);
    }
  });
  it('lange teksten alleen op brede doeken', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
      for (const b of bannerLayout(id, { length: 3 }, { eave: 12 }, []).banners) expect(b.text.length).toBeLessThanOrEqual(Math.max(9, b.w * 4.5));
    }
  });
  it('volgt de lokale gevelrand: lage hoek met winkelbord, hoger midden', () => {
    const wall = { eave: 5.5, profile: [[0, 7.0], [1.6, 7.1], [3.0, 7.6], [7.1, 7.4], [8.3, 5.5]] };
    const L = bannerLayout('cleopatra', { length: 8.4 }, wall, [{ s0: 1.5, s1: 6.9 }]);
    expect(L.banners.length).toBeGreaterThanOrEqual(1);
    for (const b of L.banners) {
      expect(b.yTop).toBeLessThanOrEqual(wallTopOver(wall, b.s - b.w / 2, b.s + b.w / 2) - 0.4 + 1e-9);
      expect(b.yTop - b.h - b.sag).toBeGreaterThanOrEqual(2.6);
    }
  });
  it('te kleine gevel: geen spandoeken', () => {
    expect(bannerLayout('x', { length: 1.5 }, { eave: 10 }, []).banners.length).toBe(0);
  });
  it('vlag hangt naast de spandoeken, niet erover', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']) {
      const L = bannerLayout(id, { length: 14 }, { eave: 12 }, []);
      for (const f of L.flags) {
        expect(f.s).toBeGreaterThan(0); expect(f.s).toBeLessThan(14);
        for (const b of L.banners) {
          const hor = overlap(b.s - b.w / 2, b.s + b.w / 2, f.s - 0.3, f.s + 0.3);
          const ver = overlap(b.yTop - b.h - b.sag, b.yTop, f.y - 1.0, f.y + 1.6);
          expect(hor && ver).toBe(false);
        }
      }
    }
  });
});

describe('groupLayout', () => {
  const edge = frontEdge(fp, roads, 'Teststraat');
  it('aantal = size, deterministisch, rangen 0..n-1 uniek', () => {
    const g = groupLayout('vindicat', edge, { size: 12 });
    expect(g.people.length).toBe(12);
    expect(groupLayout('vindicat', edge, { size: 12 })).toEqual(g);
    expect(new Set(g.people.map((p) => p.rank)).size).toBe(12);
    expect(Math.max(...g.people.map((p) => p.rank))).toBe(11);
  });
  it('iedereen staat vóór de gevel, binnen de stoepdiepte', () => {
    const g = groupLayout('x', edge, { size: 15 });
    for (const p of g.people) {
      const d = (p.x - edge.a[0]) * edge.n[0] + (p.z - edge.a[1]) * edge.n[1];
      expect(d).toBeGreaterThanOrEqual(0.35);
      expect(d).toBeLessThanOrEqual(edge.depth + 1e-6);
    }
  });
  it('geen twee mensen op elkaar (≥ 0,45 m)', () => {
    for (const id of ['a', 'b', 'c', 'd']) {
      const ps = groupLayout(id, edge, { size: 15 }).people;
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        expect(Math.hypot(ps[i].x - ps[j].x, ps[i].z - ps[j].z)).toBeGreaterThanOrEqual(0.45);
      }
    }
  });
  it('meeste studenten hebben een biertje; rollen zijn bekend', () => {
    const ps = groupLayout('a', edge, { size: 15 }).people;
    expect(ps.filter((p) => p.beer).length).toBeGreaterThanOrEqual(9);
    for (const p of ps) expect(['drink', 'talk', 'cheer', 'lean']).toContain(p.role);
  });
  it('geblokkeerde plekken (ander pand) worden vermeden', () => {
    const blocked = (x) => x > 8;
    const ps = groupLayout('a', edge, { size: 15, blocked }).people;
    for (const p of ps) expect(p.x).toBeLessThanOrEqual(8);
  });
  it('rekwisieten: kratjes en fietsen tegen de gevel, niet voor de deur', () => {
    const g = groupLayout('b', edge, { size: 10 });
    expect(g.props.some((p) => p.kind === 'crate')).toBe(true);
    expect(g.props.some((p) => p.kind === 'bike')).toBe(true);
    for (const p of g.props.filter((q) => q.kind === 'bike' || q.kind === 'crate')) {
      expect(Math.abs(p.s - g.doorS)).toBeGreaterThan(0.7);
    }
  });
  it('rekwisieten staan niet in obstakels (marktkramen, bomen)', () => {
    const e = { ...edge, depth: 6, length: 16 };
    const free = groupLayout('c', e, { size: 10 });
    const t = free.props.find((p) => p.kind === 'table');
    const blocked = (x, z) => Math.hypot(x - t.x, z - t.z) < 1.2;
    const g = groupLayout('c', e, { size: 10, blocked });
    for (const p of g.props) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(1.2);
  });
  it('biertafel alleen bij genoeg ruimte', () => {
    const narrow = groupLayout('c', { ...edge, depth: 1.6 }, { size: 10 });
    expect(narrow.props.some((p) => p.kind === 'table')).toBe(false);
    const wide = groupLayout('c', { ...edge, depth: 6, length: 16 }, { size: 10 });
    expect(wide.props.some((p) => p.kind === 'table')).toBe(true);
  });
});

describe('dag/nacht-dichtheid', () => {
  it('nightFactor uit dayMode.windows (dag 0, nacht 1)', () => {
    expect(nightFactor(undefined)).toBe(0);
    expect(nightFactor({ windows: 0 })).toBe(0);
    expect(nightFactor({ windows: 0.8 })).toBe(1);
    expect(nightFactor({ windows: 0.35 })).toBeCloseTo(0.4375);
  });
  it('overdag rustig, nachts iedereen', () => {
    expect(visibleCount(15, 0)).toBeLessThanOrEqual(5);
    expect(visibleCount(15, 0)).toBeGreaterThanOrEqual(3);
    expect(visibleCount(15, 1)).toBe(15);
    expect(visibleCount(15, 0.5)).toBeGreaterThan(visibleCount(15, 0));
    expect(visibleCount(5, 0)).toBeGreaterThanOrEqual(3);
  });
});
