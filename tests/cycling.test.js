import { describe, it, expect } from 'vitest';
import { cycleMotion, cycleStep, mount, dismount, canRemount, parkBike, makeRoom, TAKEN, STEER, steerSpring, maxYawRate, steerFromRate } from '../src/lib/cycling.js';
import { steerAngle } from '../src/lib/bikeSeat.js';
import { RideMotion } from '../src/lib/rideMotion.js';
import { planFall, timing, fallFrame, riderFall, FALL_THRESHOLD } from '../src/lib/riderFall.js';
import { bellListener } from '../src/lib/bikeBell.js';
import { nearestSlot, pickMountYaw, freeAhead, bikePose, headingOf, yawOf } from '../src/lib/bikeTake.js';
import { bikeRideGeometries, bikeFrameGeometry, BIKE_WHEEL } from '../src/lib/bikeModels.js';

const open = { positionOpen: () => true };
const flat = () => 0;
const wall = (zWall) => ({ positionOpen: (p) => p.z > zWall }); // dicht voor z <= zWall: rijden in -z (yaw 0) loopt ertegenaan
const input = (o = {}) => ({ forward: 1, strafe: 0, yaw: 0, sprint: false, surface: 'road', ...o });

function ride(nav, secs, inp, bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: 0 }, dt = 1 / 60) {
  for (let i = 0; i < secs / dt; i++) cycleStep(bike, nav, flat, p, inp, dt);
  return { bike, p };
}

describe('cycling (leuven.site cycling.ts)', () => {
  it('trapt op naar kruissnelheid ~6,9 m/s, sprint hoger, en rijdt in -z bij yaw 0', () => {
    const { p } = ride(open, 8, input());
    expect(p.velocity).toBeGreaterThan(6); expect(p.velocity).toBeLessThan(7.5);
    expect(p.z).toBeLessThan(-30); expect(Math.abs(p.x)).toBeLessThan(1e-6);
    expect(ride(open, 8, input({ sprint: true })).p.velocity).toBeGreaterThan(9.5);
  });
  it('remt tot stilstand en rolt zonder trappen langzaam uit', () => {
    const { bike, p } = ride(open, 5, input());
    ride(open, 3, input({ forward: -1 }), bike, p);
    expect(p.velocity).toBe(0);
  });
  it('remt niet als een muur en rolt ver uit', () => {
    const a = ride(open, 8, input());
    ride(open, 0.5, input({ forward: -1 }), a.bike, a.p);
    expect(a.p.velocity).toBeGreaterThan(3); // 0,5 s remmen vanaf ~6,9 m/s
    const b = ride(open, 8, input());
    ride(open, 3, input({ forward: 0 }), b.bike, b.p);
    expect(b.p.velocity).toBeGreaterThan(5.5); // 3 s uitrollen verliest < 1,5 m/s
  });
  it('stuurt: strafe rechts (+) draait yaw omlaag (rechtsaf), wielen draaien mee', () => {
    const bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: 0 };
    for (let i = 0; i < 120; i++) cycleStep(bike, open, flat, p, input({ strafe: 1, yaw: bike.yaw }), 1 / 60); // yaw = huidige koers (geen muis)
    expect(bike.yaw).toBeLessThan(-0.5);
    expect(bike.wheel).toBeGreaterThan(0);
    expect(p.x).toBeGreaterThan(0); // rechtsaf = +x bij yaw 0 (kijkt naar -z)
  });
  it('rijdt ergens tegenaan: impact = snelheid, geen doorrijden', () => {
    const bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: 0 };
    let hit = 0;
    for (let i = 0; i < 60 * 12; i++) { cycleStep(bike, wall(-15), flat, p, input(), 1 / 60); hit = Math.max(hit, bike.impact); }
    expect(hit).toBeGreaterThan(5);
    expect(p.z).toBeGreaterThan(-15);
  });
  it('mount/dismount/canRemount', () => {
    expect(mount(open, { x: 0, z: 0 }, 0.3)).toBeCloseTo(0.3, 6);
    expect(mount({ positionOpen: () => false }, { x: 0, z: 0 }, 0.3)).toBeUndefined();
    const stop = dismount(open, flat, { x: 0, z: 0 }, 0);
    expect(Math.hypot(stop.x, stop.z)).toBeCloseTo(0.78, 6);
    expect(dismount({ positionOpen: () => false }, flat, { x: 0, z: 0 }, 0)).toBeUndefined();
    const parked = parkBike({ x: 0, z: 0 }, cycleMotion(0));
    expect(canRemount(open, flat, { x: 0.5, z: 0 }, parked)).toBe(true);
    expect(canRemount(open, flat, { x: 3, z: 0 }, parked)).toBe(false);
    expect(TAKEN.wheel).toBe(0.343);
  });
  it('makeRoom: tegemoetkomende voetganger wijkt uit, achter je niet', () => {
    const cyc = { yaw: 0 }; // rijdt naar -z
    expect(makeRoom({ x: 0, z: 0 }, cyc, { x: 0.3, z: -4 }, 0, true)).toBeDefined();
    expect(makeRoom({ x: 0, z: 0 }, cyc, { x: 0, z: 3 }, 0, true)).toBeUndefined();
    expect(Math.abs(makeRoom({ x: 0, z: 0 }, cyc, { x: 0.3, z: -4 }, Math.PI, true))).toBeCloseTo(1.64, 6);
  });
  it('bellListener kiest de dichtstbijzijnde voetganger vóór de fietser', () => {
    const list = [{ x: 0.2, z: -9, yaw: Math.PI }, { x: 0.2, z: -4, yaw: Math.PI }, { x: 0, z: 5, yaw: 0 }];
    expect(bellListener({ x: 0, z: 0 }, { yaw: 0 }, list)).toBe(list[1]);
    expect(bellListener({ x: 0, z: 0 }, { yaw: 0 }, [list[2]])).toBeUndefined();
    expect(bellListener({ x: 0, z: 0 }, { yaw: 0 }, list, () => false)).toBeUndefined();
  });
});

describe('sturen: smooth (werkwijze slop-utrecht)', () => {
  // A-tik van 0,3 s op kruissnelheid; geeft per stap {t, rate, turn, bank}
  function tap(dt, { v = 6.9, from = 0.1, len = 0.3, secs = 1.2 } = {}) {
    const bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: v }, rows = [];
    for (let i = 0; i < Math.round(secs / dt); i++) {
      const t = (i + 1) * dt, strafe = i * dt >= from - 1e-9 && i * dt < from + len - 1e-9 ? -1 : 0;
      const y0 = bike.yaw;
      cycleStep(bike, open, flat, p, input({ strafe, yaw: bike.yaw, forward: 0.99 }), dt);
      rows.push({ t, rate: (bike.yaw - y0) / dt, turn: bike.turn, bank: bike.bank, yaw: bike.yaw });
    }
    return rows;
  }
  it('stuurveer: stapresponsie zonder doorschieten en zonder sprong', () => {
    let x = 0, v = 0, max = 0, maxStep = 0;
    for (let i = 0; i < 120; i++) { const before = x; [x, v] = steerSpring(x, v, 1, 1 / 60); max = Math.max(max, x); maxStep = Math.max(maxStep, x - before); }
    expect(max).toBeLessThanOrEqual(1 + 1e-9);
    expect(x).toBeGreaterThan(0.999);
    expect(maxStep).toBeLessThan(0.1); // nooit meer dan 10 % per frame
    let y = 0, w = 0; for (let i = 0; i < 9; i++) [y, w] = steerSpring(y, w, 1, 1 / 60); // 0,15 s
    expect(y).toBeGreaterThan(0.35); expect(y).toBeLessThan(0.75);
  });
  it('stuurveer is frame-onafhankelijk (30 vs 120 fps)', () => {
    const run = (dt) => { let x = 0, v = 0; for (let i = 0; i < Math.round(0.2 / dt); i++) [x, v] = steerSpring(x, v, 1, dt); for (let i = 0; i < Math.round(0.2 / dt); i++) [x, v] = steerSpring(x, v, 0, dt); return x; };
    expect(run(1 / 30)).toBeCloseTo(run(1 / 120), 9);
  });
  it('A-tik: draaisnelheid bouwt op en af zonder sprong (geen stakato)', () => {
    const rows = tap(1 / 60);
    let jump = 0; for (let i = 1; i < rows.length; i++) jump = Math.max(jump, Math.abs(rows[i].rate - rows[i - 1].rate));
    expect(jump).toBeLessThan(0.25); // rad/s per stap (oud: 1,44 in één stap)
    const peak = Math.max(...rows.map((r) => r.rate));
    expect(peak).toBeGreaterThan(1.2); // links = yaw omhoog
    expect(rows.at(-1).rate).toBeLessThan(0.01); // na het loslaten weer rechtdoor
    expect(Math.min(...rows.map((r) => r.rate))).toBeGreaterThan(-1e-6); // geen terugslag
  });
  it('A-tik: 30 en 120 fps sturen (bijna) gelijk', () => {
    const a = tap(1 / 30).at(-1).yaw, b = tap(1 / 120).at(-1).yaw;
    expect(Math.abs(a - b)).toBeLessThan(0.03);
    expect(a).toBeGreaterThan(0.2);
  });
  it('stuur slaat zichtbaar uit: groter bij lage snelheid, afnemend met snelheid', () => {
    const turnAt = (v) => { const bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: v }; for (let i = 0; i < 60; i++) { p.velocity = v; cycleStep(bike, open, flat, p, input({ strafe: 1, yaw: bike.yaw, forward: 0 }), 1 / 60); } return Math.abs(steerAngle(bike.turn)); };
    const deg = (r) => (r * 180) / Math.PI;
    const slow = turnAt(2), cruise = turnAt(6.9), fast = turnAt(10.8);
    expect(deg(slow)).toBeGreaterThan(25); expect(deg(slow)).toBeLessThanOrEqual(35);
    expect(deg(cruise)).toBeGreaterThan(14); // oud: ~6°
    expect(slow).toBeGreaterThan(cruise); expect(cruise).toBeGreaterThan(fast);
  });
  it('geometrie: ω = v·tan(δ)/L, minimum draaivermogen bij lage snelheid, minder bij hoge', () => {
    expect(maxYawRate(0)).toBeCloseTo(STEER.minRate, 9);
    expect(maxYawRate(6.9)).toBeGreaterThan(maxYawRate(10.8));
    expect(maxYawRate(6.9)).toBeGreaterThan(1.5);
    const d = steerFromRate(1.5, 6.9);
    expect((6.9 * Math.tan(d)) / 1.08).toBeCloseTo(1.5, 6);
    expect(Math.abs(steerFromRate(9, 0))).toBe(STEER.maxDelta);
  });
  it('muiskoers (input.yaw) wordt nog steeds gevolgd', () => {
    const bike = cycleMotion(0), p = { x: 0, z: 0, yaw: 0, velocity: 5 };
    for (let i = 0; i < 60; i++) cycleStep(bike, open, flat, p, input({ yaw: 0.8 }), 1 / 60);
    expect(bike.yaw).toBeCloseTo(0.8, 3);
  });
  it('helling volgt de bocht vloeiend (geen sprong per stap)', () => {
    const rows = tap(1 / 60);
    let jump = 0; for (let i = 1; i < rows.length; i++) jump = Math.max(jump, Math.abs(rows[i].bank - rows[i - 1].bank));
    expect(jump).toBeLessThan(0.035); // ≤ 2° per beeld
    const start = rows.findIndex((r) => r.t > 0.1 + 1e-9); // eerste stap van de tik: zacht inzetten (oud: 1,7° in één stap)
    expect(Math.abs(rows[start].bank)).toBeLessThan(0.006);
    expect(Math.max(...rows.map((r) => Math.abs(r.bank)))).toBeGreaterThan(0.15);
  });
});

describe('RideMotion', () => {
  it('remmen leunt het bovenlijf naar voren, versnellen naar achteren, en komt tot rust', () => {
    const m = new RideMotion(); m.reset(8);
    for (let i = 0; i < 30; i++) m.update(4 - i * 0.1, 1 / 60);
    expect(Math.abs(m.lean)).toBeGreaterThan(0.001);
    for (let i = 0; i < 600; i++) m.update(0, 1 / 60);
    expect(Math.abs(m.lean)).toBeLessThan(1e-3);
  });
});

describe('riderFall (leuven.site riderFall.ts)', () => {
  const crash = (speed) => ({ ...cycleMotion(0), impact: speed, bank: 0.1 });
  it('valt pas vanaf de drempel', () => {
    expect(planFall({ x: 0, z: 0 }, crash(FALL_THRESHOLD - 0.1), open, flat)).toBeUndefined();
    const path = planFall({ x: 0, z: 0 }, crash(8), open, flat);
    expect(path.power).toBeGreaterThan(0.14); expect(path.power).toBeLessThanOrEqual(1);
    expect(path.duration).toBeCloseTo(path.flight + path.slide + 1.23, 9);
  });
  it('harder = verder en langer', () => {
    const a = planFall({ x: 0, z: 0 }, crash(5), open, flat), b = planFall({ x: 0, z: 0 }, crash(12), open, flat);
    expect(b.power).toBeGreaterThan(a.power); expect(b.length).toBeGreaterThan(a.length); expect(b.duration).toBeGreaterThan(a.duration);
    expect(timing(1).flight).toBeGreaterThan(timing(0.2).flight);
  });
  it('de val begint op rijhoogte, landt en staat weer op', () => {
    const path = planFall({ x: 0, z: 0 }, crash(9), open, flat);
    const t0 = fallFrame(path, 0), mid = fallFrame(path, path.flight + path.slide), end = fallFrame(path, path.duration);
    expect(t0.hip).toBeCloseTo(0.96, 2); expect(t0.weight).toBe(1);
    expect(mid.hip).toBeLessThan(0.5);
    expect(end.weight).toBe(0); expect(end.hip).toBeGreaterThan(0.75); // heuphoogte staand in het Leuvense skelet: 0,789 m
    const moved = Math.hypot(end.x, end.z);
    expect(moved).toBeCloseTo(path.length, 1);
  });
  it('controller: start, loopt af, fiets valt om', () => {
    const f = riderFall(flat, () => {}), bike = crash(9), p = { x: 0, z: 0, yaw: 0, velocity: 9 };
    expect(f.start(bike, p, open)).toBe(true);
    let n = 0; while (f.step(p, 1 / 60) && n++ < 1000);
    expect(f.active).toBe(false);
    expect(Math.abs(bike.fallen)).toBeGreaterThan(0.9);
  });
  it('geen val bij een muur recht voor je (pad dicht) kan nog steeds: lengte >= 0', () => {
    const path = planFall({ x: 0, z: 0 }, crash(9), { positionOpen: () => false }, flat);
    expect(path.length).toBe(0);
  });
});

describe('bikeTake', () => {
  const slots = [{ k: 0, x: 0, z: 0, upper: false }, { k: 1, x: 1, z: 0, upper: false }, { k: 2, x: 0.2, z: 0, upper: true }];
  it('kiest de dichtstbijzijnde onverborgen fiets op de grond', () => {
    expect(nearestSlot(slots, 0.1, 0).k).toBe(0);
    expect(nearestSlot(slots, 0.1, 0, (k) => k === 0).k).toBe(1);
    expect(nearestSlot(slots, 9, 9)).toBeUndefined();
  });
  it('standhoek: de kant die past en het dichtst bij je blik ligt', () => {
    expect(pickMountYaw(0, 0.1, (y) => y)).toBe(0);
    expect(pickMountYaw(0, 3, (y) => y)).toBeCloseTo(Math.PI, 6);
    expect(pickMountYaw(0, 3, (y) => (Math.abs(y) < 1 ? y : undefined))).toBe(0);
    expect(pickMountYaw(0, 0, () => undefined)).toBeUndefined();
    // rekfiets met de neus naar de muur: liever achteruit wegrijden dan tegen de gevel, ook als je naar de muur kijkt
    expect(pickMountYaw(0, 0, (y) => y, (y) => (Math.abs(y) < 1 ? 0.5 : 4))).toBeCloseTo(Math.PI, 6);
    const open2 = (x, z) => z > -1; // muur op 1 m vóór (vooruit = −z bij yaw 0)
    expect(freeAhead(open2, 0, 0, 0)).toBeLessThan(1);
    expect(freeAhead(open2, 0, 0, Math.PI)).toBe(4);
    expect(headingOf(yawOf(1.3))).toBeCloseTo(1.3, 9);
  });
  it('bikePose kantelt langs een helling (vooraan hoger)', () => {
    const slope = (x, z) => -0.2 * z; // yaw 0 rijdt naar -z: vooraan = hoger
    const { pitch } = bikePose(slope, 0, 0, 0, 0, 0);
    expect(pitch).toBeGreaterThan(0.1);
    expect(bikePose(flat, 0, 0, 0, 0, 0).pitch).toBeCloseTo(0, 6);
  });
});

describe('bikeRideGeometries', () => {
  it('frame zonder wielen + één wiel rond de oorsprong; samen ≈ de rekfiets', () => {
    const { frame, wheel } = bikeRideGeometries();
    wheel.computeBoundingBox(); frame.computeBoundingBox();
    expect(wheel.boundingBox.max.y).toBeCloseTo(BIKE_WHEEL.radius, 1);
    expect(wheel.boundingBox.min.y).toBeCloseTo(-BIKE_WHEEL.radius, 1);
    expect(Math.abs(wheel.boundingBox.max.z + wheel.boundingBox.min.z)).toBeLessThan(0.03);
    expect(wheel.attributes.bpart.array.every((v) => v === 1)).toBe(true); // onderdeel 'base': altijd zichtbaar
    const total = bikeFrameGeometry().attributes.position.count;
    // de eigen fiets heeft een extra linkercrank + -trapper (bspin 1 met x < 0, bspin 3; lib/bikeSeat.js)
    const p = frame.attributes.position, spin = frame.attributes.bspin;
    let extra = 0;
    for (let i = 0; i < p.count; i++) if (spin.getX(i) === 3 || (spin.getX(i) === 1 && p.getX(i) < -0.06)) extra++;
    expect(extra).toBeGreaterThan(0);
    expect(frame.attributes.position.count - extra + 2 * wheel.attributes.position.count).toBe(total);
  });
});
