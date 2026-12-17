import { describe, it, expect } from 'vitest';
import {
  RAIL_VIADUCTS, CLEARANCE, VIADUCT_SLAB, monotoneSlopes, viaductProfile, viaductUnderpasses, viaductAbutments,
  viaductParapets, viaductGroundWalls, viaductCollision, segmentRect, railViaductsFor,
} from '../src/lib/railViaducts.js';
import { createLiftField, maxGrade, viaductUnderRoads } from '../src/lib/ramps.js';
import { inBand } from '../src/lib/collision.js';

const byId = Object.fromEntries(RAIL_VIADUCTS.map((v) => [v.id, v]));
const PLAY_MAX_Z = 1062; // zuidrand speelgebied (city.bounds.maxZ)

/** Punten langs de hartlijn van een viaduct, per `step` m: [x, z]. */
function alongLine(v, step = 1) {
  const out = [];
  for (let i = 0; i < v.line.length - 1; i++) {
    const a = v.line[i], b = v.line[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  const e = v.line[v.line.length - 1];
  out.push([e[0], e[1]]);
  return out;
}

describe('monotoneSlopes', () => {
  it('0 aan de uiteinden en in een top, teken volgt de helling, geen overshoot', () => {
    const s = [0, 100, 150, 250], h = [0, 5, 5, 0];
    const m = monotoneSlopes(s, h);
    expect(m[0]).toBe(0); expect(m[3]).toBe(0);
    expect(m[1]).toBe(0); expect(m[2]).toBe(0); // plateau
    const m2 = monotoneSlopes([0, 50, 120, 200], [0, 2, 4, 6]);
    expect(m2[1]).toBeGreaterThan(0); expect(m2[2]).toBeGreaterThan(0);
  });
});

describe('viaductProfile', () => {
  for (const v of RAIL_VIADUCTS) {
    it(`${v.id}: op de hartlijn de tabelhoogte in de punten, buiten de dijk 0`, () => {
      const p = viaductProfile(v);
      for (const [x, z, h] of v.line) expect(p.lift(x, z)).toBeCloseTo(h, 5);
      const [x0, z0] = v.line[1], [x1, z1] = v.line[2];
      const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
      const far = Math.max(...v.line.map((q) => q[3])) + v.side + 1;
      expect(p.lift((x0 + x1) / 2 + nx * far, (z0 + z1) / 2 + nz * far)).toBe(0);
      expect(p.H).toBeCloseTo(Math.max(...v.line.map((q) => q[2])), 5);
    });

    it(`${v.id}: continu (ook in de knikken en dwars), geen sprongen`, () => {
      const p = viaductProfile(v);
      // dwarslijnen op 0, ±hw/2, ±(hw+3) langs de hele hartlijn: buurpunten verschillen weinig
      for (const off of [0, -6, 6, -12, 12, -18, 18]) {
        let prev = null;
        for (const [x, z] of alongLine(v, 0.5)) {
          // verschuif dwars t.o.v. het eerste lijnstuk (grof, maar genoeg om de knikken te raken)
          const y = p.lift(x + off * 0.7, z + off * 0.7);
          if (prev !== null) expect(Math.abs(y - prev)).toBeLessThan(0.5);
          prev = y;
        }
      }
    });

    it(`${v.id}: hartlijn rijdbaar (≤ ${v.over === 'rail' ? 5 : 9} % binnen het speelgebied)`, () => {
      const p = viaductProfile(v), pts = alongLine(v, 2).filter(([, z]) => z < PLAY_MAX_Z);
      let worst = 0;
      for (let i = 1; i < pts.length; i++) worst = Math.max(worst, maxGrade(p.lift, pts[i - 1], pts[i], 0.5));
      expect(worst).toBeLessThan(v.over === 'rail' ? 0.05 : 0.09);
    });
  }
});

describe('createLiftField met spoorviaducten', () => {
  const field = createLiftField([], { roads: [], viaducts: RAIL_VIADUCTS });

  it('Emmaviaduct: weg op 6,7 m over het spoor, het spoor zelf op maaiveld (railLift)', () => {
    expect(field.lift(-363, 980)).toBeCloseTo(6.7, 1);
    expect(field.railLift(-363, 980)).toBe(0);
    expect(field.liftLow(-363, 980)).toBe(0);
    expect(field.twoLevel(-363, 980)).toBe(true);
    // kopsporen tot x −343 (z 1018 en 1035) ook op maaiveld
    expect(field.railLift(-345, 1017.6)).toBe(0);
    expect(field.railLift(-345, 1035.4)).toBe(0);
  });

  it('Hereweg: weg op 5,3 m, sporen eronder op maaiveld; ventwegen naast de oprit op maaiveld', () => {
    expect(field.lift(318, 957)).toBeCloseTo(5.3, 1);
    for (const z of [952.5, 957.2, 961.5, 965.9]) expect(field.railLift(318, z)).toBe(0);
    expect(field.lift(318.4, 926)).toBe(0); // Hereweg-ventweg (oost)
    expect(field.lift(328, 1013)).toBeLessThan(0.05); // Hereweg-zuid (west)
    expect(field.lift(309, 926)).toBeGreaterThan(4); // de oprit zelf
  });

  it('Paterswoldseweg: spoor op het dek (5 m), de weg eronder op maaiveld; fietsbrug ernaast begaanbaar', () => {
    for (const z of [989.1, 994.2]) expect(field.railLift(-660, z)).toBeCloseTo(5, 1);
    expect(field.liftLow(-661, 991)).toBe(0);
    // spoordek is 'doorzichtig' voor grond en verkeer: geen tweede oppervlak, wegdek blijft onder
    expect(field.lift(-661, 991)).toBe(0);
    expect(field.twoLevel(-661, 991)).toBe(false);
    // fietsbrug (z 981): wel een dek
    expect(field.lift(-662, 981.2)).toBeCloseTo(5, 1);
    expect(field.twoLevel(-662, 981.2)).toBe(true);
    // langs de weg (koers ~N) de onderdoorgang, dwars erop niet
    expect(field.underAlong(-661, 991, 0.2)).toBe(true);
    expect(field.underAlong(-661, 991, Math.PI / 2)).toBe(false);
    // spoor buiten de dijk op maaiveld, op de oprit ertussen
    expect(field.railLift(-420, 978)).toBe(0);
    const mid = field.railLift(-540, 984);
    expect(mid).toBeGreaterThan(1); expect(mid).toBeLessThan(5);
  });

  it('vrije hoogte onder elk dek: trein onder een wegviaduct, auto onder het spoorviaduct', () => {
    const { decks } = viaductUnderpasses();
    for (const d of decks) {
      const v = byId[d.viaduct], need = v.over === 'rail' ? CLEARANCE.road : CLEARANCE.train;
      const top = d.rail ? field.railLift : field.lift;
      let n = 0;
      for (let t = 0; t <= 1; t += 0.05) {
        const x = d.a[0] + (d.b[0] - d.a[0]) * t, z = d.a[1] + (d.b[1] - d.a[1]) * t;
        // in de doorgang zelf (niet op de wand van het landhoofd)
        if (top(x, z) - field.liftLow(x, z) > 0.3 && field.liftLow(x, z) < 0.05) { n++; expect(top(x, z) - VIADUCT_SLAB).toBeGreaterThanOrEqual(need - 1e-9); }
      }
      expect(n).toBeGreaterThan(0);
    }
  });

  it('zonder viaducten verandert het veld niet', () => {
    const plain = createLiftField([], { roads: [] });
    expect(plain.lift(-363, 980)).toBe(0);
    expect(plain.railLift(-363, 980)).toBe(0);
  });
});

describe('viaductUnderRoads', () => {
  it('weg op maaiveld in de uitsparing onder het dek telt, de brugweg zelf niet', () => {
    const vu = viaductUnderpasses([byId.paterswoldseweg]);
    const roads = [
      { id: 1, group: 'road', points: [[-661.5, 978.1], [-657.2, 999.5]] },
      { id: 2, group: 'cycleway', bridge: true, layer: 1, points: [[-651.1, 980.7], [-673.4, 981.9]] },
      { id: 3, group: 'road', points: [[-600, 900], [-590, 910]] },
    ];
    expect([...viaductUnderRoads(roads, vu)]).toEqual([1]);
  });
});

describe('landhoofden, borstweringen, keermuren, botsvlakken', () => {
  const field = createLiftField([], { roads: [], viaducts: RAIL_VIADUCTS });

  it('twee landhoofden per viaduct, onder het dek (bovenkant = dek − dekplaat)', () => {
    const ab = viaductAbutments(RAIL_VIADUCTS, field.rawLift);
    for (const v of RAIL_VIADUCTS) {
      const mine = ab.filter((a) => a.viaduct === v.id);
      expect(mine.length).toBe(2 * v.decks.length);
      const H = Math.max(...v.line.map((p) => p[2]));
      for (const a of mine) expect(a.top).toBeCloseTo(H - VIADUCT_SLAB + 0.02, 1);
    }
  });

  it('borstweringen alleen waar het hoog is, aan beide kanten', () => {
    for (const v of RAIL_VIADUCTS) {
      const ps = viaductParapets(v);
      expect(ps.length).toBeGreaterThan(0);
      for (const p of ps) expect(Math.min(p.a[2], p.b[2])).toBeGreaterThanOrEqual(v.parapetMin - 1e-9);
      expect(ps.filter((p) => p.side < 0).length).toBe(ps.filter((p) => p.side > 0).length);
    }
  });

  it('keermuren alleen langs de Hereweg-ventwegen', () => {
    const w = viaductGroundWalls(RAIL_VIADUCTS, field.rawLift);
    expect(w.length).toBeGreaterThan(10);
    expect(new Set(w.map((x) => x.viaduct))).toEqual(new Set(['hereweg']));
  });

  it('botsvlakken: borstwering alleen bovenop, pijler en landhoofd alleen eronder', () => {
    const polys = viaductCollision(RAIL_VIADUCTS, field.rawLift);
    const top = polys.filter((p) => p.minY !== undefined), low = polys.filter((p) => p.maxY !== undefined);
    expect(top.length).toBeGreaterThan(0); expect(low.length).toBeGreaterThan(0);
    const onDeck = { surfY: 6.8 }, below = { surfY: 0.14 };
    expect(top.every((p) => inBand(p, onDeck) || p.minY > 6.8)).toBe(true);
    expect(top.every((p) => !inBand(p, below))).toBe(true);
    expect(low.every((p) => inBand(p, below) && !inBand(p, onDeck))).toBe(true);
    expect(inBand(segmentRect([0, 0], [1, 0], 1), below)).toBe(true); // zonder band: altijd
    expect(inBand(segmentRect([0, 0], [1, 0], 1), {})).toBe(true);
  });

  it('railViaductsFor: alleen met spoor in de stad', () => {
    expect(railViaductsFor({})).toEqual([]);
    expect(railViaductsFor({ railways: [{ kind: 'rail', points: [[0, 0], [1, 0]] }] })).toBe(RAIL_VIADUCTS);
  });
});
