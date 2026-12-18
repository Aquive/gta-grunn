import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createWaterGrid, findWaterPath, nearestNavigable, simplifyLine, smoothLine, lineLength, cumulative, pointOnLoop, cellOf } from '../src/lib/boatRoute.js';
import { createFleet, projectOnLoop, STOP_BEFORE } from '../src/lib/boatFleet.js';
import { openLeft, PHASE_S } from '../src/lib/bridgeOpenings.js';
import { createWaterIndex } from '../src/lib/rampGround.js';
import { unpackCity } from '../src/lib/cityPack.js';
import { createSiteIndex } from '../src/lib/abriGround.js';
import { ROUTE, BERTHS, LANES } from '../src/lib/boatRouteData.js';
import { Practice } from '../src/lib/rowing.js';
import { afloat, castOff, nearBank } from '../src/lib/boating.js';
import { createVessel } from '../src/lib/mooring.js';

// kunstmatige gracht: een L-vorm van 12 m breed met een eiland
const inL = (x, z) => (z > -6 && z < 6 && x > 0 && x < 200) || (x > 188 && x < 200 && z > -6 && z < 150);
const bounds = { minX: -10, maxX: 210, minZ: -20, maxZ: 160 };

describe('wateraster en padzoeken', () => {
  const g = createWaterGrid(inL, bounds, 2);
  it('meet de afstand tot de oever', () => {
    const [i, j] = cellOf(g, 100, 0);
    expect(g.clear[j * g.nx + i]).toBeGreaterThan(4.5);
    expect(g.clear[j * g.nx + i]).toBeLessThan(7);
    const [a, b] = cellOf(g, 100, 40);
    expect(g.clear[b * g.nx + a]).toBe(0);
  });
  it('vindt een route om de hoek langs het midden', () => {
    const p = findWaterPath(g, nearestNavigable(g, 10, 0, 3), nearestNavigable(g, 194, 140, 3), { minClear: 3, comfort: 6 });
    expect(p).not.toBeNull();
    expect(lineLength(p)).toBeGreaterThan(300);
    for (const [x, z] of p) expect(inL(x, z)).toBe(true);
    const s = smoothLine(simplifyLine(p, 1), 2);
    expect(s.length).toBeLessThan(p.length * 4);
    expect(s[0]).toEqual(p[0]);
  });
  it('geeft null zonder verbinding', () => {
    expect(findWaterPath(g, [100, 0], [100, 100], { minClear: 3 })).toBeNull();
  });
  it('vloeiend afronden wordt geweigerd waar de oever in de weg zit', () => {
    const line = [[0, 0], [10, 0], [10, 10]];
    const rounded = smoothLine(line, 1, () => false);
    expect(rounded).toEqual(line);
    expect(smoothLine(line, 1).length).toBe(4);
  });
});

describe('route op een lus', () => {
  const loop = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];
  const cum = cumulative(loop);
  it('geeft positie en koers op booglengte', () => {
    expect(cum[cum.length - 1]).toBe(400);
    const a = pointOnLoop(cum, loop, 50), b = pointOnLoop(cum, loop, 150), c = pointOnLoop(cum, loop, 450);
    expect([a.x, a.z]).toEqual([50, 0]);
    expect(a.heading).toBeCloseTo(0);
    expect(b.heading).toBeCloseTo(Math.PI / 2);
    expect([c.x, c.z]).toEqual([50, 0]); // rond
    expect(projectOnLoop(loop, cum, 100, 40).s).toBeCloseTo(140);
  });
});

describe('rondvaartvloot', () => {
  const loop = [[0, 0], [400, 0], [400, 300], [0, 300], [0, 0]];
  it('houdt afstand, wacht voor een gesloten brug en vaart door als hij open is', () => {
    let open = false, requests = 0;
    const gate = { s: 600, ready: () => open, request: () => { requests++; } };
    const fleet = createFleet(loop, { count: 3, gates: [gate] });
    for (let i = 0; i < 3000; i++) {
      fleet.update(0.1);
      const ss = fleet.boats.map((b) => b.s).sort((p, q) => p - q);
      for (let k = 0; k < ss.length; k++) expect((ss[(k + 1) % ss.length] - ss[k] + fleet.total) % fleet.total).toBeGreaterThan(12); // geen botsing
    }
    // iedereen staat nu in de rij voor de brug, de voorste voor de wachtlijn
    const stop = 600 - STOP_BEFORE - 7.5;
    const lead = fleet.boats.reduce((m, b) => ((stop - b.s + fleet.total) % fleet.total < (stop - m.s + fleet.total) % fleet.total ? b : m));
    expect(lead.v).toBeLessThan(0.05);
    expect(lead.waiting || (stop - lead.s + fleet.total) % fleet.total < 3).toBe(true);
    expect(requests).toBeGreaterThan(0);
    open = true;
    for (let i = 0; i < 400; i++) fleet.update(0.1);
    expect(fleet.boats.every((b) => b.v > 0.5)).toBe(true);
  });
  it('wacht ook achter een obstakel (het bootje van de speler)', () => {
    const fleet = createFleet(loop, { count: 1 });
    const b = fleet.boats[0];
    const bow = fleet.at(b.s + 7.5 + 3);
    for (let i = 0; i < 200; i++) fleet.update(0.1, [{ u: bow.x + 1, d: bow.z }]);
    expect(b.v).toBeLessThan(0.1);
  });
});

describe('openLeft (brugopening)', () => {
  it('0 vóór en na, positief als het val openligt', () => {
    expect(openLeft(2, 90)).toBe(0);
    const open = PHASE_S.warn + PHASE_S.raise;
    expect(openLeft(open, 90)).toBeGreaterThan(30);
    expect(openLeft(open, 90)).toBeGreaterThan(openLeft(open + 20, 90));
    expect(openLeft(89.9, 90)).toBe(0);
    expect(openLeft(-1, 90)).toBe(0);
  });
});

// de gebakken route moet echt water zijn (public/city.json)
describe('gebakken vaardata (lib/boatRouteData.js)', () => {
  const city = unpackCity(JSON.parse(readFileSync('public/city.json', 'utf8')));
  const wi = createWaterIndex(city.water);
  const site = createSiteIndex({ buildings: city.buildings });
  it('de rondvaartroute is een gesloten lus door vrij water', () => {
    expect(ROUTE[0]).toEqual(ROUTE[ROUTE.length - 1]);
    expect(lineLength(ROUTE)).toBeGreaterThan(3000);
    let bad = 0;
    for (let i = 0; i + 1 < ROUTE.length; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot(ROUTE[i + 1][0] - ROUTE[i][0], ROUTE[i + 1][1] - ROUTE[i][1]) / 2));
      for (let k = 0; k < n; k++) {
        const x = ROUTE[i][0] + ((ROUTE[i + 1][0] - ROUTE[i][0]) * k) / n, z = ROUTE[i][1] + ((ROUTE[i + 1][1] - ROUTE[i][1]) * k) / n;
        if (!wi.inWater(x, z) || nearBank(wi.inWater, x, z, 1.3)) bad++;
      }
    }
    expect(bad).toBe(0);
  });
  it('de aanlegplekken liggen aan het water en de steiger aan wal (niet in een gebouw)', () => {
    expect(BERTHS.length).toBeGreaterThanOrEqual(5);
    expect(BERTHS[0].name).toMatch(/Hoofdstation/);
    const env = { wet: wi.inWater, bank: (x, z, r) => nearBank(wi.inWater, x, z, r), others: () => [] };
    const vessel = createVessel('Test', BERTHS[0]);
    for (const b of BERTHS) {
      expect(afloat(b.berth.u, b.berth.d, b.berth.heading, env)).toBe(true);
      expect(afloat(b.approach.u, b.approach.d, b.approach.heading, env)).toBe(true);
      expect(wi.inWater(b.step.x, b.step.z)).toBe(false);
      expect(site.inBuilding(b.step.x, b.step.z, 0)).toBe(false);
      expect(Math.hypot(b.step.x - b.berth.u, b.step.z - b.berth.d)).toBeLessThan(4);
      expect(castOff({ ...vessel, ...b }).heading).toBe(b.berth.heading);
    }
  });
  it('de roeibanen liggen in breed water, uit de buurt van de route', () => {
    expect(LANES.length).toBeGreaterThanOrEqual(2);
    for (const l of LANES) {
      const row = new Practice(l);
      for (let u = l.from; u <= l.to; u += 5) {
        const x = l.x + Math.cos(l.angle) * u, z = l.z + Math.sin(l.angle) * u;
        expect(wi.inWater(x, z)).toBe(true);
        expect(nearBank(wi.inWater, x, z, 4.5)).toBe(false);
        expect(ROUTE.every(([rx, rz]) => Math.hypot(rx - x, rz - z) > 8)).toBe(true);
      }
      expect(row.pose().x).toBeCloseTo(l.x + Math.cos(l.angle) * (l.from + l.to) / 2, 5);
    }
  });
});
