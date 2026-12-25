import { describe, it, expect } from 'vitest';
import {
  toWorld, toUV, DOOR, INTERIOR, ENTRANCES, LEVELS, ESCALATORS, LIFT, TERRACE, ROOF_RING, ROOF_TERRACE, ROOF_TOP, GROUND_H,
  surfacesAt, pickSurface, fallStep, createForumBinnen, forumColliders, insetRing, escalatorH, holeSegments, forumBaseY,
  forumBinnenEnabled, ceilingAt, bollards, CAFE_TABLES, BAR_STOOLS, LOUNGES, TRIBUNE_SEAT, EXPO, SHELVES, FORUM_PEOPLE,
} from '../src/lib/forumBinnen.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { inBand, createGrid, resolveCollisions } from '../src/lib/collision.js';
import { createWalker, stepWalker } from '../src/lib/onFoot.js';
import { forumLod } from '../scripts/bake/forum-vorm.mjs';

const Y0 = 0.1;
const uvRing = (ring) => ring.map(([x, z]) => toUV(x, z));

describe('forumBinnen: plattegrond', () => {
  it('assenstelsel: toWorld en toUV zijn elkaars inverse', () => {
    for (const [u, v] of [[0, 0], [35, -4], [70, 7]]) {
      const [x, z] = toWorld(u, v), [u2, v2] = toUV(x, z);
      expect(u2).toBeCloseTo(u, 6); expect(v2).toBeCloseTo(v, 6);
    }
  });
  it('de binnenring ligt binnen de 3D BAG-footprint (met overhang) en binnen de dakrand', () => {
    const L = forumLod();
    const fp = uvRing(L.footprint);
    for (const p of INTERIOR) { expect(pointInPolygon(p, fp)).toBe(true); expect(pointInPolygon(p, ROOF_RING)).toBe(true); }
  });
  it('dakrand en dakterras komen overeen met 3D BAG (vlak 90 en 81, binnen 0,15 m)', () => {
    const L = forumLod();
    const near = (ring, s) => s.p.every((p) => { const [u, v] = toUV(p[0], p[2]); return ring.some((q) => Math.hypot(q[0] - u, q[1] - v) < 0.15); });
    expect(near(ROOF_RING, L.surfaces[90])).toBe(true);
    expect(near(TERRACE, L.surfaces[81])).toBe(true);
    expect(L.surfaces[81].p.every((p) => Math.abs(p[1] - ROOF_TERRACE) < 0.15)).toBe(true);
    expect(L.surfaces[90].p.every((p) => Math.abs(p[1] - ROOF_TOP) < 0.05)).toBe(true);
  });
  it('elke ingang begint buiten de footprint, gaat door de gevel en eindigt binnen', () => {
    const fp = uvRing(forumLod().footprint);
    for (const e of ENTRANCES) {
      expect(pointInPolygon(e.a, fp)).toBe(false);
      expect(pointInPolygon(e.b, INTERIOR)).toBe(true);
      const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz);
      const at = (s) => [e.a[0] + (dx / L) * s, e.a[1] + (dz / L) * s];
      expect(pointInPolygon(at(e.gevel - 0.2), fp)).toBe(false);
      expect(pointInPolygon(at(e.gevel + 0.2), fp)).toBe(true);
    }
  });
  it('insetRing schuift elke rand evenwijdig naar binnen', () => {
    const sq = insetRing([[0, 0], [10, 0], [10, 10], [0, 10]], 1);
    expect(sq).toEqual([[1, 1], [9, 1], [9, 9], [1, 9]]);
  });
  it('roltrappen: onderkant en bovenkant liggen op een vloer, beloopbare treden ≤ 31°', () => {
    for (const e of ESCALATORS) {
      const lo = LEVELS.find((L) => Math.abs(L.h - e.a[2]) < 0.01), hi = LEVELS.find((L) => Math.abs(L.h - e.b[2]) < 0.01);
      expect(lo && hi).toBeTruthy();
      const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      expect(Math.atan2(e.b[2] - e.a[2], L) * 180 / Math.PI).toBeLessThan(31);
      // bovenkant: net voorbij de top staat er vloer (bordes), niet het atriumgat
      const k = (L + 0.3) / L, top = [e.a[0] + (e.b[0] - e.a[0]) * k, e.a[1] + (e.b[1] - e.a[1]) * k];
      if (hi.hole) expect(pointInPolygon(top, hi.hole)).toBe(false);
      expect(escalatorH(e, (e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)).toBeCloseTo((e.a[2] + e.b[2]) / 2, 6);
    }
  });
  it('de lift staat buiten elk atriumgat en de deur komt op het dakterras uit', () => {
    const [u0, u1, v0, v1] = LIFT.box;
    for (const L of LEVELS) if (L.hole) for (const p of [[u0, v0], [u1, v1], LIFT.door]) expect(pointInPolygon(p, L.hole)).toBe(false);
    expect(pointInPolygon(LIFT.door, TERRACE)).toBe(true);
    expect(pointInPolygon(LIFT.door, INTERIOR)).toBe(true);
  });
});

describe('forumBinnen: vloerkeuze', () => {
  it('pickSurface: hoogste binnen een stap, anders de dichtstbijzijnde; zonder hint de laagste', () => {
    expect(pickSurface([0, 5.4, 10.2], 5.4)).toBe(5.4);
    expect(pickSurface([0, 5.4, 10.2], 4.8)).toBe(5.4); // traptrede op
    expect(pickSurface([0, 5.4], 3)).toBe(0);
    expect(pickSurface([5.4, 10.2], 0)).toBe(5.4);
    expect(pickSurface([0, 5.4])).toBe(0);
    expect(pickSurface([], 1)).toBe(null);
  });
  it('lopen over de roltrap van de begane grond naar de 1e verdieping', () => {
    const fb = createForumBinnen(Y0), e = ESCALATORS[0];
    let y = Y0 + GROUND_H;
    for (let t = -0.3; t <= 1.05; t += 0.02) {
      const u = e.a[0] + (e.b[0] - e.a[0]) * t, v = e.a[1];
      const [x, z] = toWorld(u, v);
      y = fb.floorY(x, z, y);
    }
    expect(y).toBeCloseTo(Y0 + 5.4, 6);
    // en dan het bordes af naar de verdieping (westkant van het atrium)
    const [x, z] = toWorld(21, -2.5);
    expect(fb.floorY(x, z, y)).toBeCloseTo(Y0 + 5.4, 6);
  });
  it('onder een verdieping blijf je op de begane grond; boven het atrium val je', () => {
    const fb = createForumBinnen(Y0);
    const [x, z] = toWorld(15, 0);
    expect(fb.floorY(x, z, Y0 + GROUND_H)).toBeCloseTo(Y0 + GROUND_H, 6);
    expect(fb.floorY(x, z, Y0 + 5.4)).toBeCloseTo(Y0 + 5.4, 6);
    const [ax, az] = toWorld(31, -4); // in het gat van de 1e verdieping
    expect(fb.floorY(ax, az, Y0 + 5.4)).toBeCloseTo(Y0 + GROUND_H, 6);
  });
  it('dak en interieur lopen niet door elkaar; dakterras, trap en bovendak', () => {
    const fb = createForumBinnen(Y0);
    const [tx, tz] = toWorld(35, 4);
    expect(fb.floorY(tx, tz, Y0 + 44)).toBeCloseTo(Y0 + 44, 6);
    expect(fb.floorY(tx, tz, Y0 + 10.2)).toBeCloseTo(Y0 + 10.2, 6);
    const [sx, sz] = toWorld(46, 2); // trap: tussen 44 en 48,4
    const h = fb.floorY(sx, sz, Y0 + 46) - Y0;
    expect(h).toBeGreaterThan(44); expect(h).toBeLessThan(48.4);
    const [rx, rz] = toWorld(60, 0);
    expect(fb.floorY(rx, rz, Y0 + 48.4)).toBeCloseTo(Y0 + 48.4, 6);
    expect(fb.floorY(rx, rz)).toBeCloseTo(Y0 + GROUND_H, 6); // zonder hint: begane grond
  });
  it('buiten het Forum: null (dan geldt surfaceY)', () => {
    const fb = createForumBinnen(Y0);
    const [x, z] = toWorld(-20, 0);
    expect(fb.floorY(x, z, 0)).toBe(null);
    expect(fb.floorY(0, 0, 0)).toBe(null);
    expect(surfacesAt(-20, 0)).toEqual([]);
  });
  it('fallStep: vallen met zwaartekracht, kleine stappen direct', () => {
    const s = { vy: 0 };
    expect(fallStep(s, 5.4, 5.0, 0.016)).toBe(5.0);
    let y = 5.4, n = 0;
    while (y > 0.06 && n < 200) { y = fallStep(s, y, 0.06, 1 / 60); n++; }
    expect(n).toBeGreaterThan(30); // ~1 s, niet in één frame
    expect(y).toBe(0.06);
    expect(s.vy).toBe(0);
  });
  it('plafond: onder de volgende vloer, in het atrium hoger', () => {
    expect(ceilingAt(10, 0, GROUND_H)).toBeCloseTo(5.4 - 0.45, 6);
    expect(ceilingAt(31, -4, GROUND_H)).toBeGreaterThan(14); // gat 1e en 2e verdieping
  });
});

describe('forumBinnen: botsing en lift', () => {
  const walkTo = (grid, w, u, v, steps = 400) => {
    const [tx, tz] = toWorld(u, v);
    for (let i = 0; i < steps; i++) {
      w.heading = Math.atan2(tx - w.x, -(tz - w.z));
      stepWalker(w, { throttle: 1 }, 1 / 30);
      resolveCollisions(w, grid);
      if (Math.hypot(tx - w.x, tz - w.z) < 0.3) break;
    }
    return Math.hypot(tx - w.x, tz - w.z);
  };
  const setup = () => {
    const fb = createForumBinnen(Y0);
    const ring = forumLod().footprint.map(([x, z]) => [x, z]);
    ring.open = fb.open;
    return { fb, grid: createGrid([ring, ...fb.colliders()], 50) };
  };
  it('open: de buitenring botst niet voor wie binnen of op een verdieping staat', () => {
    const fb = createForumBinnen(Y0);
    const [ix, iz] = toWorld(20, 0), [ox, oz] = toWorld(20, -30);
    const ring = []; ring.open = fb.open;
    expect(inBand(ring, { x: ix, z: iz, surfY: Y0 })).toBe(false);
    expect(inBand(ring, { x: ox, z: oz, surfY: 0 })).toBe(true);
    expect(inBand(ring, { x: ox + 1, z: oz, surfY: Y0 + 44 })).toBe(false);
  });
  const doorWalk = (grid, e, o, after = 2) => {
    const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    const [sx, sz] = toWorld(e.a[0] - (dx / L) * 3 + nx * o, e.a[1] - (dz / L) * 3 + nz * o);
    const w = createWalker({ x: sx, z: sz }); w.surfY = Y0;
    return walkTo(grid, w, e.b[0] + (dx / L) * after + nx * o, e.b[1] + (dz / L) * after + nz * o);
  };
  it('te voet door de deur van elke ingang naar binnen', () => {
    const { grid } = setup();
    for (const e of ENTRANCES) expect(doorWalk(grid, e, 0)).toBeLessThan(0.5);
  });
  it('naast de deur is de glaswand dicht: je loopt er niet doorheen, ook niet vlak naast de opening', () => {
    const { grid } = setup();
    for (const e of ENTRANCES) {
      for (const sg of [-1, 1]) {
        expect(doorWalk(grid, e, sg * (DOOR.w / 2 + 0.3))).toBeGreaterThan(1);
        expect(doorWalk(grid, e, sg * (DOOR.w / 2 + 0.9))).toBeGreaterThan(1);
      }
      expect(DOOR.w).toBeGreaterThanOrEqual(2.2);
      expect(DOOR.w).toBeLessThan(e.w - 1);
    }
  });
  it('door de gevel naast een ingang kom je niet', () => {
    const { grid } = setup();
    const [sx, sz] = toWorld(20, -25);
    const w = createWalker({ x: sx, z: sz }); w.surfY = 0;
    expect(walkTo(grid, w, 20, 0)).toBeGreaterThan(5);
  });
  it('paaltjes: een auto past niet tussen de paaltjes en de zijwanden', () => {
    for (const e of ENTRANCES) {
      const ps = bollards(e).map(([u, v]) => toUV(...toWorld(u, v)));
      const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
      const offs = [-e.w / 2, ...ps.map(([u, v]) => (u - e.a[0]) * nx + (v - e.a[1]) * nz), e.w / 2].sort((a, b) => a - b);
      for (let i = 0; i + 1 < offs.length; i++) { const gap = offs[i + 1] - offs[i] - 0.24; expect(gap).toBeLessThan(1.7); expect(gap).toBeGreaterThan(0.9); }
    }
  });
  it('op de 1e verdieping houdt de balustrade je uit het atrium, behalve bij de roltrap', () => {
    const { grid } = setup();
    const [sx, sz] = toWorld(31, -6.3);
    const w = createWalker({ x: sx, z: sz }); w.surfY = Y0 + 5.4;
    expect(walkTo(grid, w, 31, 0)).toBeGreaterThan(3);
    const segs = holeSegments(LEVELS[1]);
    expect(segs.length).toBeGreaterThan(LEVELS[1].hole.length - 1); // pad-eind opgeknipt rond de twee roltrappen
  });
  it('de lift: prompt bij de deur, naar het dakterras en terug', () => {
    const fb = createForumBinnen(Y0);
    const [dx, dz] = toWorld(...LIFT.door);
    const up = fb.liftAction(dx, dz, Y0 + GROUND_H);
    expect(up.up).toBe(true);
    expect(up.to.y).toBeCloseTo(Y0 + 44, 6);
    expect(fb.floorY(up.to.x, up.to.z, up.to.y)).toBeCloseTo(Y0 + 44, 6);
    const down = fb.liftAction(up.to.x, up.to.z, up.to.y);
    expect(down.up).toBe(false);
    expect(fb.liftAction(dx + 5, dz, Y0)).toBe(null);
    expect(fb.liftAction(dx, dz, Y0 + 2.7)).toBe(null); // tussen twee stops
  });
  it('alle botsvlakken hebben een geldige ring en banden binnen het gebouw', () => {
    const polys = forumColliders(Y0);
    expect(polys.length).toBeGreaterThan(30);
    for (const p of polys) {
      expect(p.length).toBeGreaterThanOrEqual(3);
      expect(p.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z))).toBe(true);
      if (p.minY !== undefined && p.maxY !== undefined) expect(p.maxY).toBeGreaterThan(p.minY);
    }
  });
});

describe('forumBinnen: overig', () => {
  it('forumBaseY rekent zoals buildPanden (0,4 m voor de gevel)', () => {
    const calls = [];
    const y = forumBaseY({ anker: [255.5, 49.5], richting: 180, breedte: 87 }, (...a) => { calls.push(a); return 0.42; });
    expect(y).toBe(0.42);
    expect(calls[0][0]).toBeCloseTo(255.5, 6); expect(calls[0][1]).toBeCloseTo(49.9, 6); expect(calls[0][3]).toBe(43.5);
    expect(forumBaseY({ y: 1.5 }, () => 0)).toBe(1.5);
  });
  it('?forumbinnen=0 zet het uit', () => {
    expect(forumBinnenEnabled('?forumbinnen=0')).toBe(false);
    expect(forumBinnenEnabled('')).toBe(true);
  });
  it('camera: buiten de binnenring en door het plafond wordt teruggezet', () => {
    const fb = createForumBinnen(Y0);
    const [px, pz] = toWorld(10, 0), [cx, cz] = toWorld(10, -20);
    const cam = { x: cx, y: Y0 + 8, z: cz };
    expect(fb.clampCamera(cam, px, pz, Y0 + GROUND_H)).toBe(true);
    const [cu, cv] = toUV(cam.x, cam.z);
    expect(pointInPolygon([cu, cv], INTERIOR)).toBe(true);
    expect(cam.y).toBeLessThan(Y0 + 5);
    expect(cu).toBeCloseTo(10, 3);
  });
});

describe('forumBinnen: inrichting (ronde 2)', () => {
  const hoek = ([u0, u1, v0, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const inside = (ring) => ring.every((p) => pointInPolygon(p, INTERIOR));
  it('alle meubels staan binnen de binnenring', () => {
    for (const [u, v] of CAFE_TABLES) expect(inside(hoek([u - 0.45, u + 0.45, v - 1.05, v + 1.05]))).toBe(true);
    for (const [u, v] of BAR_STOOLS) expect(pointInPolygon([u, v], INTERIOR)).toBe(true);
    for (const [u0, u1, v0, v1] of LOUNGES) expect(inside(hoek([u0, u1, v0, v1]))).toBe(true);
    const T = TRIBUNE_SEAT; expect(inside(hoek([T.u[0], T.u[1], T.v0, T.v0 + T.rows * T.depth]))).toBe(true);
    for (const [u, v] of EXPO) expect(inside(hoek([u - 1.25, u + 1.25, v - 0.15, v + 0.15]))).toBe(true);
    for (const [u0, u1, v0, v1] of SHELVES) expect(inside(hoek([u0, u1, v0, v1]))).toBe(true);
  });
  it('de begane grond-meubels staan niet in het atriumgat of op de ingangsroutes', () => {
    for (const e of ENTRANCES) {
      for (const [u, v] of [...CAFE_TABLES, ...EXPO.map(([a, b]) => [a, b])]) {
        const t = ((u - e.a[0]) * (e.b[0] - e.a[0]) + (v - e.a[1]) * (e.b[1] - e.a[1])) / Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) ** 2;
        const px = e.a[0] + (e.b[0] - e.a[0]) * t, pz = e.a[1] + (e.b[1] - e.a[1]) * t;
        if (t > 0 && t < 1.6) expect(Math.hypot(u - px, v - pz)).toBeGreaterThan(e.w / 2 - 0.2);
      }
    }
  });
  it('tafels, bank en kasten zijn botsvlakken; mensen staan op een vloer binnen het gebouw, niet in meubels', () => {
    const fb = createForumBinnen(0.1);
    const polys = fb.colliders();
    const hit = (u, v, y) => polys.some((r) => pointInPolygon(toWorld(u, v), r) && !(r.minY > y) && !(r.maxY < y));
    for (const [u, v] of CAFE_TABLES) expect(hit(u, v, 1)).toBe(true);
    for (const [u0, u1, v0, v1, h] of SHELVES) expect(hit((u0 + u1) / 2, (v0 + v1) / 2, h + 0.1 + 0.1)).toBe(true);
    for (const [u, v, h] of FORUM_PEOPLE) {
      expect(pointInPolygon([u, v], INTERIOR)).toBe(true);
      expect(hit(u, v, 0.1 + h + 0.3)).toBe(false);
    }
  });
});
