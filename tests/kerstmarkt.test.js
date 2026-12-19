// Pure delen van de Winterstad/kerstmarkt (src/lib/kerstmarkt.js); geport uit leuven.site (MIT) shared/kerstmarkt.ts tests.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { unpackCity } from '../src/lib/cityPack.js';
import { createObstacles, isClear } from '../src/market.js';
import {
  centre, firs, stalls, wheel, WheelMotion, angularSpeed, frameOf, fitLayout, footprints, winterWalks, loopPath,
  kerstmarktSeason, kerstmarktOpen, stallSpots, marketPoint, marketLocal, STALL_TITLES, marketCorridors, inCorridor, BIG_MARGIN, clearOfFountains,
} from '../src/lib/kerstmarkt.js';
import { findMouths } from '../src/lib/marketMouths.js';
import { pointInPolygon } from '../src/lib/polygon.js';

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

describe('layout (Grote Markt: 50 kramen in banen, 22 dennen)', () => {
  it('heeft kramen, dennen en zes opschriften', () => {
    expect(stalls).toHaveLength(50);
    expect(firs).toHaveLength(22);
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
  it('wandellussen lopen door de gangpaden, niet door kramen, rad, toren, ijsbaan of dennen', () => {
    const fp = footprints();
    const solid = [fp.wheel, fp.pyramid, fp.rink, ...fp.stalls, ...fp.firs];
    for (const loop of winterWalks()) {
      const path = loopPath(loop);
      for (let s = 0; s < path.length; s += 0.5) {
        const q = path.at(s);
        expect(solid.some((r) => pointInPolygon([q.x, q.z], r))).toBe(false);
      }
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
  const corridors = marketCorridors(city);
  const fit = fitLayout(frameOf(), (ring) => isClear(ring, ob, 1.5) && clearOfFountains(ring, city), { corridors });
  it('rad, lichttunnel, kersttoren en ijsbaan liggen vrij van gebouwen, wegen, bomen en mondingen', () => {
    expect(fit.ok).toEqual({ wheel: true, tunnel: true, pyramid: true });
    expect(fit.required).toBe(true);
    expect(fit.rink).toBe(true);
  });
  it('alle kramen en dennen passen', () => {
    expect(fit.stalls.length).toBe(stalls.length);
    expect(fit.firs.length).toBe(firs.length);
    expect(footprints().stalls).toHaveLength(stalls.length);
  });
  it('ligt op de Grote Markt (oostelijk deel, niet in het Stadhuis)', () => {
    expect(centre.x).toBeGreaterThan(60);
    expect(centre.x).toBeLessThan(160);
  });
});

describe('mondingen blijven vrij (melding: kerstmarkt blokkeerde de uitvalswegen)', () => {
  const city = unpackCity(JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url))));
  const corridors = marketCorridors(city);
  const near = (x, z, r) => corridors.filter((m) => Math.hypot(m.at[0] - x, m.at[1] - z) < r);
  it('vindt de straten rond de Grote Markt uit de wegendata', () => {
    const named = new Set(corridors.flatMap((m) => m.streets));
    for (const s of ['Gelkingestraat', 'Naberstraat', 'Oude Ebbingestraat', 'Kreupelstraat', 'Martinikerkhof']) expect(named, s).toContain(s);
    // Oosterstraat en Poelestraat komen samen in de zuidoosthoek op het plein (162, 118): corridor bij de hoek
    expect(near(150, 113, 15).length).toBeGreaterThan(0);
    // Herestraat/Koude Gat- en Waagstraat-zijde: langs de zuidgevel naar het zuidwesten
    expect(near(35, 150, 20).length).toBeGreaterThan(0);
    // elke corridor loopt ~24 m (6 m de straat in, 18 m het plein op) en is minstens 7 m breed
    for (const m of corridors) {
      let len = 0;
      for (let i = 1; i < m.line.length; i++) len += Math.hypot(m.line[i][0] - m.line[i - 1][0], m.line[i][1] - m.line[i - 1][1]);
      expect(len).toBeGreaterThan(20);
      expect(m.half).toBeGreaterThanOrEqual(3.5);
    }
  });
  it('geen kraam, rad, kersttoren, tunnel, ijsbaan of den raakt een corridor', () => {
    const fp = footprints();
    for (const [name, ring] of [['rad', fp.wheel], ['tunnel', fp.tunnel], ['kersttoren', fp.pyramid], ['ijsbaan', fp.rink]]) {
      expect(inCorridor(ring, corridors, BIG_MARGIN), name).toBe(false);
    }
    fp.stalls.forEach((ring, i) => expect(inCorridor(ring, corridors), `kraam ${i}`).toBe(false));
    fp.firs.forEach((ring, i) => expect(inCorridor(ring, corridors), `den ${i}`).toBe(false));
  });
  it('de oude ligging (midden 105, 98) blokkeerde wel een monding', () => {
    const old = frameOf({ x: 105, z: 98, yaw: Math.PI / 2 });
    const fp = footprints(old);
    expect([fp.wheel, fp.tunnel, fp.pyramid, ...fp.stalls].some((r) => inCorridor(r, corridors))).toBe(true);
  });
  it('fitLayout laat weg wat in een corridor staat', () => {
    const ob = createObstacles(city);
    const fit = fitLayout(frameOf({ x: 105, z: 98, yaw: Math.PI / 2 }), (ring) => isClear(ring, ob, 1.5), { corridors });
    const fp = footprints(frameOf({ x: 105, z: 98, yaw: Math.PI / 2 }));
    for (const st of fit.stalls) expect(inCorridor(fp.stalls[stalls.indexOf(st)], corridors)).toBe(false);
  });
  it('findMouths: een doodlopende straat op een open plein geeft één corridor die het plein op loopt', () => {
    // twee panden vormen een straat van 10 m breed langs z; daarboven (z < 0) is het plein
    const city2 = {
      buildings: [
        { footprint: [[-30, 0], [-5, 0], [-5, 90], [-30, 90]] },
        { footprint: [[5, 0], [30, 0], [30, 90], [5, 90]] },
      ],
      roads: [{ id: 1, group: 'road', name: 'Teststraat', width: 6, points: [[0, 70], [0, 0], [0, -30]] }],
    };
    const ms = findMouths(city2, { centre: { x: 0, z: 0 }, radius: 60 });
    expect(ms).toHaveLength(1);
    expect(ms[0].streets).toEqual(['Teststraat']);
    expect(Math.abs(ms[0].at[1])).toBeLessThan(4); // net voorbij de rooilijn
    expect(ms[0].dir[1]).toBeLessThan(-0.9);
    expect(ms[0].line.at(-1)[1]).toBeLessThan(-15);
    expect(ms[0].half).toBeGreaterThanOrEqual(6);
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
