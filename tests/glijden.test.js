// Pure delen van paragliden en longboarden (naar leuven.site, MIT): lift, landing in de vlucht, board-standen, rijden.
import { describe, expect, it } from 'vitest';
import { ceiling, climbResponse, nearestThermal, thermalRise, thermals } from '../src/lib/gliderLift.js';
import { glideFlight } from '../src/lib/glideFlight.js';
import { boardMotion, blendStance, landingWeight, stances } from '../src/lib/boardStance.js';
import { carveInput, rideStep, stalled } from '../src/lib/boardRide.js';
import { wingMotion, brakeTarget } from '../src/lib/wingMotion.js';
import { LAUNCHES, launchAt, placeLaunches } from '../src/lib/glideSpots.js';

describe('gliderLift (Leuven-fysica)', () => {
  it('thermiek: volle 6,4 m/s in de kern, niets aan de rand', () => {
    expect(thermalRise(0, 50)).toBeCloseTo(6.4);
    expect(thermalRise(10, 50)).toBeCloseTo(6.4);
    expect(thermalRise(50, 50)).toBe(0);
    expect(thermalRise(30, 50)).toBeGreaterThan(0);
  });
  it('eerste bel ligt boven de Grote Markt, de dichtstbijzijnde wint', () => {
    expect(thermals[0].name).toBe('Grote Markt');
    const t = nearestThermal({ x: 70, z: 50 });
    expect(t.centre.name).toBe('Grote Markt');
    expect(t.rise).toBeGreaterThan(5);
  });
  it('zonder thermiek zakt de vleugel 1,72 m/s; Spatie geeft arcade-lift; Shift duikt', () => {
    let rate = 0;
    for (let i = 0; i < 300; i++) rate = climbResponse(rate, 50, 0, 0, false, false, 0, 1 / 60).rate;
    expect(rate).toBeCloseTo(-1.72, 2);
    rate = 0;
    for (let i = 0; i < 300; i++) rate = climbResponse(rate, 50, 0, 0, true, false, 0, 1 / 60).rate;
    expect(rate).toBeCloseTo(10.3 - 1.72, 1);
    rate = 0;
    for (let i = 0; i < 300; i++) rate = climbResponse(rate, 50, 0, 0, false, true, 0, 1 / 60).rate;
    expect(rate).toBeCloseTo(-1.72 - 9, 1);
  });
  it('bochten en snelheid kosten hoogte, het plafond remt de lift', () => {
    const straight = climbResponse(-1.72, 50, 0, 0, false, false, 0, 1).rate;
    const banked = climbResponse(-1.72, 50, 0.49, 1, false, false, 0, 1).rate;
    expect(banked).toBeLessThan(straight);
    const top = climbResponse(5, ceiling - 1, 0, 0, true, false, 0, 1 / 60);
    expect(top.limited).toBe(true);
    expect(top.rate).toBeLessThanOrEqual(0.43);
  });
});

describe('glideFlight (excursions.ts glide)', () => {
  const open = { positionOpen: () => true };
  it('glijdt rechtdoor met 11 m/s en zakt zonder lift', () => {
    const f = glideFlight({ floor: () => 0, nav: open, thermalAt: () => undefined });
    const p = { x: 0, z: 0, yaw: 0 };
    f.start(p, 40);
    for (let i = 0; i < 60; i++) f.update(p, { forward: 0, sprint: false }, 1 / 60);
    expect(p.z).toBeCloseTo(-11, 0); // yaw 0 = naar −z (noord)
    expect(f.y).toBeLessThan(40);
    expect(f.mode).toBe('glide');
  });
  it('houdt een dak eronder vrij (+2,6 m) en landt alleen op open grond', () => {
    const roof = (x) => (x > -1e9 ? 20 : -Infinity);
    const f = glideFlight({ floor: () => 0, roof, nav: open, thermalAt: () => undefined });
    const p = { x: 0, z: 0, yaw: 0 };
    f.start(p, 10);
    for (let i = 0; i < 180; i++) f.update(p, { forward: 0, sprint: true }, 1 / 60);
    expect(f.y).toBeGreaterThanOrEqual(22.6 - 1e-6);
  });
  it('Shift: landingsring, flare en neerzetten op de grond', () => {
    const f = glideFlight({ floor: () => 0, nav: open, thermalAt: () => undefined });
    const p = { x: 0, z: 0, yaw: 0 };
    f.start(p, 12);
    let landed, sawPreview = false;
    for (let i = 0; i < 60 * 20 && !landed; i++) {
      ({ landed } = f.update(p, { forward: 0, sprint: true }, 1 / 60));
      sawPreview ||= !!f.preview;
    }
    expect(sawPreview).toBe(true);
    expect(landed).toBeTruthy();
    expect(f.mode).toBeUndefined();
  });
  it('boven water (niet vrij) blijft hij net boven het oppervlak doorvliegen', () => {
    const f = glideFlight({ floor: () => 0, nav: { positionOpen: () => false }, thermalAt: () => undefined });
    const p = { x: 0, z: 0, yaw: 0 };
    f.start(p, 3);
    for (let i = 0; i < 600; i++) f.update(p, { forward: 0, sprint: true }, 1 / 60);
    expect(f.mode).toBe('glide');
    expect(f.y).toBeCloseTo(0.16, 2);
  });
  it('stuurt terug van de rand van het speelgebied', () => {
    const f = glideFlight({ floor: () => 0, nav: open, thermalAt: () => undefined, bounds: { x0: -100, x1: 100, z0: -100, z1: 100 } });
    const p = { x: 0, z: -90, yaw: 0 };
    f.start(p, 50);
    f.update(p, { forward: 0, sprint: false }, 1 / 60);
    expect(Math.abs(p.yaw)).toBeGreaterThan(3); // draait naar het zuiden (yaw ≈ π)
  });
});

describe('wingMotion', () => {
  it('start met ingetrokken benen en komt in een bocht schuin te hangen', () => {
    const w = wingMotion();
    w.launch();
    expect(w.pose[5]).toBe(0);
    for (let i = 0; i < 120; i++) w.step(1 / 60, 0.4, -1.7, 11, 40, false);
    expect(w.pose[0]).toBeCloseTo(0.4, 1);
    expect(w.pose[5]).toBeGreaterThan(0.8);
    expect(brakeTarget(w.pose, 1).y).toBeLessThan(brakeTarget(w.pose, -1).y); // linkerrem verder aangetrokken
  });
});

describe('boardStance (Leuven-standen)', () => {
  it('stilstaand: puur "board"; rechtuit rollen: coast', () => {
    const m = boardMotion();
    for (let i = 0; i < 60; i++) m.update(1 / 60, 0, 0, 0, true);
    expect(m.weights.board).toBeCloseTo(1);
    for (let i = 0; i < 120; i++) m.update(1 / 60, 8, 0, 0);
    expect(m.weights.coast).toBeGreaterThan(0.9);
  });
  it('optrekken leunt voorover, remmen naar achteren; een bocht carvet', () => {
    const m = boardMotion();
    m.update(1 / 60, 0, 0, 0);
    m.update(1 / 60, 0.2, 0, 0);
    let v = 0.2;
    for (let i = 0; i < 20; i++) m.update(1 / 60, (v += 0.13), 0, 0);
    expect(m.weights.accelerate).toBeGreaterThan(0.2);
    for (let i = 0; i < 20; i++) m.update(1 / 60, (v -= 0.25), 0, 0);
    expect(m.weights.brake).toBeGreaterThan(0.2);
    const c = boardMotion();
    let yaw = 0;
    for (let i = 0; i < 60; i++) c.update(1 / 60, 8, (yaw += 0.02), 0);
    expect(c.weights.carveLeft).toBeGreaterThan(0.3);
    expect(c.weights.carveRight).toBe(0);
  });
  it('gewichten tellen op tot 1 en de mix volgt de standentabel', () => {
    const m = boardMotion();
    let yaw = 0;
    for (let i = 0; i < 90; i++) m.update(1 / 60, 6, (yaw -= 0.015), 0.05);
    const sum = Object.values(m.weights).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
    expect(blendStance({ accelerate: 1 })).toEqual(stances.accelerate);
    expect(landingWeight(1.135)).toBeCloseTo(1);
    expect(landingWeight(undefined)).toBe(0);
  });
});

describe('boardRide (moveRunner)', () => {
  it('W: 10 m/s, Shift: 15, achteruit 4; optrekken 8 m/s², afremmen 16', () => {
    const p = { velocity: 0, yaw: 0 };
    const input = () => ({ forward: 1, strafe: 0, sprint: false, yaw: 0 });
    rideStep(p, input(), 0.5);
    expect(p.velocity).toBeCloseTo(4);
    for (let i = 0; i < 10; i++) rideStep(p, input(), 0.5);
    expect(p.velocity).toBe(10);
    for (let i = 0; i < 10; i++) rideStep(p, { ...input(), sprint: true }, 0.5);
    expect(p.velocity).toBe(15);
    rideStep(p, { ...input(), forward: 0 }, 0.5);
    expect(p.velocity).toBe(7);
    const back = { velocity: 0, yaw: 0 };
    for (let i = 0; i < 10; i++) rideStep(back, { ...input(), forward: -1 }, 0.5);
    expect(back.velocity).toBe(-4);
  });
  it('vooruit is −z bij yaw 0; zijwaarts schuiven alleen bij stilstand, rijdend carven', () => {
    const p = { velocity: 10, yaw: 0 };
    const d = rideStep(p, { forward: 1, strafe: 0, sprint: false, yaw: 0 }, 0.1);
    expect(d.dz).toBeCloseTo(-1);
    const slow = carveInput({ forward: 0, strafe: 1, yaw: 0 }, 0, 0.1);
    expect(slow.strafe).toBe(1);
    const fast = carveInput({ forward: 1, strafe: 1, yaw: 0 }, 8, 0.1);
    expect(fast.strafe).toBe(0);
    expect(fast.yaw).toBeLessThan(0); // D = rechtsaf = yaw omlaag (heading omhoog)
    expect(carveInput({ forward: 1, strafe: 0, yaw: 0 }, 5, 0.1, true).forward).toBeCloseTo(0.68);
    expect(stalled(0.01, 10, 0.1)).toBe(true);
    expect(stalled(0.9, 10, 0.1)).toBe(false);
  });
});

describe('startplekken', () => {
  it('Forumdak alleen boven 38 m, Kattenberg alleen op de heuveltop', () => {
    expect(launchAt(252, 53, 44, 0)?.id).toBe('forum');
    expect(launchAt(252, 53, 0.2, 0)).toBeNull();
    expect(launchAt(-752, -672, 9, 0, { terrain: 9 })?.id).toBe('kattenberg');
    expect(launchAt(-752, -672, 3, 0, { terrain: 3 })).toBeNull();
  });
  it('Martinitoren: midden van de landmark-footprint, werkt pas boven 30 m (omloop op 40 m)', () => {
    const tower = { landmark: 'martinitoren', footprint: [[100, 0], [114, 0], [114, 14], [100, 14]] };
    const placed = placeLaunches([tower], LAUNCHES).find((l) => l.id === 'martinitoren');
    expect(placed.x).toBeCloseTo(107);
    expect(placed.z).toBeCloseTo(7);
    expect(launchAt(107, 7, 2, 0, { launches: [placed] })).toBeNull();
    expect(launchAt(107, 7, 52, 0, { launches: [placed] })?.id).toBe('martinitoren');
  });
});
