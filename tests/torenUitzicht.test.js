import { describe, it, expect } from 'vitest';
import { createTorenUitzicht, galleryCamera, frameOf, onGalleryUV, clampGalleryUV, signPlacements, fmtDist, torenEnabled, NEAR_GALLERY, CORE, RAIL, GALLERY_H, REAL_H, UW, SIGN_TARGETS } from '../src/lib/torenUitzicht.js';
import { combineWalkables } from '../src/lib/walkables.js';
import { pointInPolygon } from '../src/lib/polygon.js';
import { project } from '../src/lib/coords.js';
import placements from '../public/models/placements.json' with { type: 'json' };

const deel = placements.panden.find((p) => p.naam === 'martinitoren').delen[0];
const Y0 = 0.4;
const tu = createTorenUitzicht(deel, Y0);

describe('frame', () => {
  it('midden van de toren uit het anker (bakscript: 113,78; 2,13)', () => {
    const { CEN, U, V } = frameOf(deel);
    expect(CEN[0]).toBeCloseTo(113.775, 1);
    expect(CEN[1]).toBeCloseTo(2.125, 1);
    expect(Math.hypot(...U)).toBeCloseTo(1, 6);
    expect(U[0] * V[0] + U[1] * V[1]).toBeCloseTo(0, 6);
    expect(U[0]).toBeGreaterThan(0.9); // oost langs de kerkas
  });
  it('anker ligt op de westgevel', () => {
    const [u, v] = tu.toUV(...deel.anker);
    expect(u).toBeCloseTo(UW, 2); expect(v).toBeCloseTo(0, 2);
  });
  it('hoogte: model 40 m, echt 39 m', () => {
    expect(GALLERY_H).toBe(40); expect(REAL_H).toBe(39);
    expect(tu.top).toBeCloseTo(Y0 + 40, 6);
  });
});

describe('omloop', () => {
  it('rand: tussen kern en balustrade', () => {
    expect(onGalleryUV(7.1, 0)).toBe(true);
    expect(onGalleryUV(0, 7.4)).toBe(true);
    expect(onGalleryUV(7.1, 7.4)).toBe(true); // hoek
    expect(onGalleryUV(6.0, 0)).toBe(false); // in de toren
    expect(onGalleryUV(8.2, 0)).toBe(false); // over de balustrade
    expect(RAIL[0] - CORE[0]).toBeGreaterThan(1.0); // breed genoeg voor de botsrechthoek (0,65 m)
  });
  it('klem houdt je op de omloop', () => {
    for (const [u, v] of [[9, 0], [0, -9], [3, 1], [-0.5, 6.9], [10, 10]]) {
      const [cu, cv] = clampGalleryUV(u, v, 0.3);
      expect(onGalleryUV(cu, cv, 0.29)).toBe(true);
    }
  });
  it('vloer alleen voor wie boven staat; ruim rond de toren (niet vallen)', () => {
    const [x, z] = tu.toWorld(7.1, 0);
    expect(tu.floorY(x, z, tu.top)).toBeCloseTo(tu.top, 6);
    expect(tu.floorY(x, z, Y0)).toBeNull();
    const [ox, oz] = tu.toWorld(RAIL[0] + 0.8, 0);
    expect(tu.floorY(ox, oz, tu.top)).toBeCloseTo(tu.top, 6);
    expect(tu.footY(x, z, tu.top + 0.5, 0.016)).toBeLessThan(tu.top + 0.5);
  });
  it('botsvlakken: kern en strook buiten de balustrade, alleen boven', () => {
    const cs = tu.colliders();
    expect(cs.every((r) => r.minY > Y0 + 20 && r.minY < tu.top)).toBe(true);
    const hit = (u, v) => cs.some((r) => pointInPolygon(tu.toWorld(u, v), r));
    expect(hit(0, 0)).toBe(true);
    expect(hit(RAIL[0] + 0.5, 0)).toBe(true);
    expect(hit(0, -RAIL[1] - 0.5)).toBe(true);
    expect(hit(RAIL[0] + 0.5, RAIL[1] + 0.5)).toBe(true); // hoek dicht
    expect(hit(7.1, 0)).toBe(false);
    expect(hit(-7.1, 3)).toBe(false);
  });
  it('open: footprint van toren/kerk geldt alleen boven niet', () => {
    const [x, z] = tu.toWorld(-7.1, 0);
    expect(tu.open({ x, z, surfY: tu.top })).toBe(true);
    expect(tu.open({ x, z, surfY: Y0 })).toBe(false);
  });
});

describe('E-acties', () => {
  it('beneden bij het portaal: beklimmen naar de omloop', () => {
    const [x, z] = tu.toWorld(UW - 1.5, 0.3);
    const a = tu.action(x, z, Y0);
    expect(a.label).toMatch(/Beklim de Martinitoren \(± 260 treden\)/);
    expect(a.up).toBe(true);
    expect(a.to.y).toBeCloseTo(tu.top, 6);
    const [u, v] = tu.toUV(a.to.x, a.to.z);
    expect(onGalleryUV(u, v, 0.3)).toBe(true);
  });
  it('boven bij de trapdeur: naar beneden, buiten de toren', () => {
    const a0 = tu.action(...tu.toWorld(-7.1, 0.5), tu.top);
    const s = tu.doorSpot();
    const a = tu.action(s.x, s.z, tu.top);
    expect(a?.up).toBe(false);
    expect(a.to.y).toBeCloseTo(Y0, 6);
    const [u] = tu.toUV(a.to.x, a.to.z);
    expect(u).toBeLessThan(UW); // vóór de westgevel
    expect(a0 === null || a0.up === false).toBe(true);
  });
  it('ver weg of aan de oostkant: niets', () => {
    expect(tu.action(...tu.toWorld(UW - 15, 0), Y0)).toBeNull();
    expect(tu.action(...tu.toWorld(7.1, 0), tu.top)).toBeNull();
  });
  it('spawn op de omloop ligt op de omloop', () => {
    const s = tu.gallerySpot();
    expect(onGalleryUV(...tu.toUV(s.x, s.z), 0.3)).toBe(true);
  });
  it('spawn ligt buiten bereik van de trapdeur (E = paragliden, niet de trap af)', () => {
    const s = tu.gallerySpot();
    expect(tu.action(s.x, s.z, tu.top)).toBeNull();
  });
});

describe('camera', () => {
  it('niet in de kern', () => {
    const [px, pz] = tu.toWorld(-7.2, 0);
    const [cx, cz] = tu.toWorld(-2, 0);
    const cam = { x: cx, y: tu.top + 2, z: cz };
    expect(tu.clampCamera(cam, px, pz, tu.top)).toBe(true);
    const [cu] = tu.toUV(cam.x, cam.z);
    expect(Math.abs(cu)).toBeGreaterThanOrEqual(CORE[0]);
  });
  it('over-de-schoudercamera blijft buiten de kern en kijkt vooruit', () => {
    for (const [u, v, h] of [[-7.1, 0, -Math.PI / 2], [-7.1, 0, Math.PI / 2], [0, -7.3, 0], [7.1, 7.4, 2.4]]) {
      const [x, z] = tu.toWorld(u, v);
      const head = h + Math.atan2(tu.U[0], -tu.U[1]) - Math.PI / 2; // relatief aan de toren
      const c = galleryCamera(tu, x, z, tu.top, head);
      const [cu, cv] = tu.toUV(c.pos[0], c.pos[2]);
      expect(Math.abs(cu) >= CORE[0] + 0.29 || Math.abs(cv) >= CORE[1] + 0.29).toBe(true);
      expect(c.pos[1]).toBeGreaterThan(tu.top + 1.5);
      const fwd = (c.look[0] - x) * Math.sin(head) - (c.look[2] - z) * Math.cos(head);
      expect(fwd).toBeGreaterThan(20);
    }
  });
  it('beneden ongemoeid', () => {
    const cam = { x: 0, y: 3, z: 0 };
    expect(tu.clampCamera(cam, ...tu.toWorld(UW - 3, 0), Y0)).toBe(false);
  });
});

describe('bordjes', () => {
  const targets = SIGN_TARGETS.map(([naam, lat, lon]) => ({ naam, ...project(lat, lon) }));
  const list = signPlacements(targets, tu.toUV, tu.CEN);
  it('elk doel een bordje aan de juiste kant', () => {
    expect(list.length).toBe(SIGN_TARGETS.length);
    const by = Object.fromEntries(list.map((s) => [s.naam, s]));
    expect(by['Noorderplantsoen'].side).toMatch(/n|w/);
    expect(by['Hoofdstation'].side).toBe('z');
    expect(by['Forum'].side).toMatch(/z|o/);
    for (const s of list) expect(Math.abs(s.u) >= RAIL[0] - 0.2 || Math.abs(s.v) >= RAIL[1] - 0.2).toBe(true); // tegen het hekwerk, niet midden op het looppad
  });
  it('geen overlap langs een zijde', () => {
    for (const a of list) for (const b of list) {
      if (a === b || a.side !== b.side || a.row !== b.row) continue;
      const da = a.side === 'w' || a.side === 'o' ? a.v - b.v : a.u - b.u;
      expect(Math.abs(da)).toBeGreaterThanOrEqual(1.3);
    }
  });
  it('afstand', () => { expect(fmtDist(268)).toBe('270 m'); expect(fmtDist(1140)).toBe('1,1 km'); });
});

describe('walkables', () => {
  it('eerste deel dat antwoordt wint; leeg = null', () => {
    const w = combineWalkables([null, { floorY: () => null, liftAction: () => ({ label: 'lift' }) }, tu]);
    expect(w.action(0, 0, 0).label).toBe('lift');
    const [x, z] = tu.toWorld(7.1, 0);
    expect(w.floorY(x, z, tu.top)).toBeCloseTo(tu.top, 6);
    expect(w.ok(x, z, tu.top)).toBe(true);
    expect(combineWalkables([]).empty).toBe(true);
    expect(combineWalkables([]).footY(0, 0, 0, 0.1)).toBeNull();
  });
  it('?toren=0', () => { expect(torenEnabled('?toren=0')).toBe(false); expect(torenEnabled('')).toBe(true); });
});

describe('near-vlak op de omloop (zwevend grijs L-stuk)', () => {
  it('de schoudercamera bij de trapdeur staat ~1 m van een pinakel: het globale near (1 m) sneed die schuin af', () => {
    const g = tu.doorSpot();
    const c = galleryCamera(tu, g.x, g.z, g.y, -1.9066); // heading van ?toren=omloop
    const [cu, cv] = tu.toUV(c.pos[0], c.pos[2]);
    const pin = [-7.625, 2.5]; // pinakel op de westbalustrade (u, v), gemeten in de bakegeometrie
    expect(Math.hypot(cu - pin[0], cv - pin[1])).toBeLessThan(1.5);
    expect(NEAR_GALLERY).toBeLessThan(0.3);
  });
});
