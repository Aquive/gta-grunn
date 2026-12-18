// Pure delen van de Winterstad/kerstmarkt (src/lib/kerstmarkt.js); geport uit leuven.site (MIT) shared/kerstmarkt.ts tests.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { createObstacles, isClear } from '../src/market.js';
import {
  centre, firs, stalls, wheel, WheelMotion, angularSpeed, frameOf, fitLayout, footprints, winterWalks, loopPath,
  kerstmarktSeason, kerstmarktOpen, stallSpots, marketPoint, marketLocal, STALL_TITLES,
} from '../src/lib/kerstmarkt.js';

describe('seizoen en openingstijden', () => {
  it('27 november t/m 3 januari (Winterstad Grote Markt)', () => {
    expect(kerstmarktSeason({ y: 2026, m: 11, d: 26 })).toBe(false);
    expect(kerstmarktSeason({ y: 2026, m: 11, d: 27 })).toBe(true);
    expect(kerstmarktSeason({ y: 2026, m: 12, d: 18 })).toBe(true);
    expect(kerstmarktSeason({ y: 2027, m: 1, d: 3 })).toBe(true);
    expect(kerstmarktSeason({ y: 2027, m: 1, d: 4 })).toBe(false);
    expect(kerstmarktSeason({ y: 2026, m: 7, d: 1 })).toBe(false);
    expect(kerstmarktSeason(null)).toBe(false);
  });
  it('open 11:00-21:00', () => {
    expect(kerstmarktOpen(10.9)).toBe(false);
    expect(kerstmarktOpen(11)).toBe(true);
    expect(kerstmarktOpen(20.99)).toBe(true);
    expect(kerstmarktOpen(21)).toBe(false);
  });
});

describe('layout (origineel: 51 kramen, 23 dennen)', () => {
  it('heeft de aantallen uit leuven.site en zes opschriften', () => {
    expect(stalls).toHaveLength(51);
    expect(firs).toHaveLength(23);
    expect(STALL_TITLES).toHaveLength(6);
    expect(new Set(stalls.map((s) => s.kind)).size).toBe(6);
  });
  it('marketPoint en marketLocal zijn elkaars inverse', () => {
    const p = marketPoint(7.3, -12.1);
    const l = marketLocal(p);
    expect(l.u).toBeCloseTo(7.3, 6);
    expect(l.d).toBeCloseTo(-12.1, 6);
  });
  it('wandellussen zijn gesloten en liggen in wereldcoördinaten', () => {
    for (const loop of winterWalks()) {
      expect(loop[0]).toEqual(loop.at(-1));
      const path = loopPath(loop);
      expect(path.length).toBeGreaterThan(30);
      const a = path.at(0), b = path.at(path.length);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
    }
  });
  it('verkopers en klanten staan bij een kraam', () => {
    const spots = stallSpots();
    expect(spots.length).toBeGreaterThan(stalls.length);
    expect(new Set(spots.map((s) => s.seed)).size).toBe(spots.length);
  });
});

describe('ligging op de Grote Markt', () => {
  const city = unpackCity(JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url))));
  const ob = createObstacles(city);
  const fit = fitLayout(frameOf(), (ring) => isClear(ring, ob, 1.5));
  it('rad, lichttunnel en kersttoren liggen vrij van gebouwen, wegen en bomen', () => {
    expect(fit.ok).toEqual({ wheel: true, tunnel: true, pyramid: true });
    expect(fit.required).toBe(true);
  });
  it('bijna alle kramen en dennen passen', () => {
    expect(fit.stalls.length).toBeGreaterThanOrEqual(40);
    expect(fit.firs.length).toBeGreaterThanOrEqual(15);
    expect(footprints().stalls).toHaveLength(stalls.length);
  });
  it('ligt op de Grote Markt (oostelijk deel, niet in het Stadhuis)', () => {
    expect(centre.x).toBeGreaterThan(60);
    expect(centre.x).toBeLessThan(160);
  });
});

describe('reuzenrad', () => {
  it('gondels hangen recht: 16 stoelen op 20,2 m verschil boven/onder', () => {
    const ride = new WheelMotion();
    expect(ride.cabins).toHaveLength(wheel.seats);
    expect(ride.cabins[8].y - ride.cabins[0].y).toBeCloseTo(20.2);
  });
  it('draait een volle ronde in 40 s met kleine slinger en blijft boven de grond', () => {
    const ride = new WheelMotion();
    ride.update(12, true);
    expect(ride.speed).toBeCloseTo(angularSpeed, 6);
    let minY = Infinity;
    for (let i = 0; i <= 720; i++) {
      ride.update(40 / 720, true);
      expect(Math.abs(ride.cabins[0].roll)).toBeLessThan(0.05);
      minY = Math.min(minY, ride.cabins[0].y);
    }
    expect(minY).toBeGreaterThan(0.5);
  });
  it('stopt zacht en blijft stilstaan', () => {
    const ride = new WheelMotion();
    ride.update(20, true);
    ride.update(20, false);
    expect(ride.speed).toBe(0);
  });
});
