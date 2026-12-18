import { describe, it, expect } from 'vitest';
import { TUNING, createCar, stepCar, carCorners } from '../src/lib/car.js';

const dt = 1 / 60;
const idle = { throttle: 0, steer: 0, handbrake: false };
const run = (car, input, frames) => { for (let i = 0; i < frames; i++) stepCar(car, input, dt); return car; };

describe('car', () => {
  it('start op spawn met heading', () => {
    const car = createCar({ x: 1, z: 2, heading: 0.5 });
    expect(car).toMatchObject({ x: 1, z: 2, heading: 0.5, speed: 0 });
  });
  it('gas geven verhoogt snelheid tot max', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    expect(car.speed).toBeGreaterThan(5);
    run(car, { ...idle, throttle: 1 }, 60 * 30);
    expect(car.speed).toBeLessThanOrEqual(TUNING.maxSpeed + 1e-6);
    expect(car.speed).toBeGreaterThan(TUNING.maxSpeed * 0.95);
  });
  it('achteruit is begrensd', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: -1 }, 60 * 20);
    expect(car.speed).toBeLessThan(0);
    expect(-car.speed).toBeLessThanOrEqual(TUNING.maxReverse + 1e-6);
  });
  it('heading 0 rijdt naar -z (noord)', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    expect(car.z).toBeLessThan(-1);
    expect(Math.abs(car.x)).toBeLessThan(0.01);
  });
  it('heading pi/2 rijdt naar +x (oost)', () => {
    const car = run(createCar({ x: 0, z: 0, heading: Math.PI / 2 }), { ...idle, throttle: 1 }, 60);
    expect(car.x).toBeGreaterThan(1);
    expect(Math.abs(car.z)).toBeLessThan(0.01);
  });
  it('sturen zonder snelheid verandert heading niet', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, steer: 1 }, 60);
    expect(car.heading).toBeCloseTo(0);
  });
  it('sturen met snelheid draait heading', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    run(car, { ...idle, throttle: 1, steer: 1 }, 60);
    expect(car.heading).toBeGreaterThan(0.2);
  });
  it('loslaten remt af door rolweerstand', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    const v = car.speed;
    run(car, idle, 120);
    expect(car.speed).toBeLessThan(v);
    expect(car.speed).toBeGreaterThan(0);
  });
  it('handrem remt harder dan loslaten', () => {
    const a = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    const b = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    run(a, idle, 60);
    run(b, { ...idle, handbrake: true }, 60);
    expect(b.speed).toBeLessThan(a.speed);
  });
  it('prevX/prevZ bewaren de vorige positie', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 30);
    const { x, z } = car;
    stepCar(car, { ...idle, throttle: 1 }, dt);
    expect(car.prevX).toBe(x);
    expect(car.prevZ).toBe(z);
  });
  it('carCorners geeft rechthoek 4,2 × 1,9 rond het midden', () => {
    const c = carCorners({ x: 10, z: 20, heading: 0 });
    expect(c).toHaveLength(4);
    const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.9);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(4.2);
  });
  it('driftt naar buiten: rechts sturen met handrem geeft negatieve lateral', () => {
    const car = createCar({ x: 0, z: 0, heading: 0 });
    car.speed = 15;
    for (let i = 0; i < 30; i++) { car.speed = 15; stepCar(car, { throttle: 0, steer: 1, handbrake: true }, 1 / 60); }
    expect(car.lateral).toBeLessThan(0);
  });
});

import { tuningFor, TUNING as BASE_TUNING, carCorners as corners2 } from '../src/lib/car.js';
describe('auto-soorten', () => {
  it('bus overschrijft tuning, onbekend valt terug op hatchback', () => {
    expect(tuningFor('bus')).toMatchObject({ maxSpeed: 20, accel: 6, wheelbase: 6, grip: 4, length: 12, width: 2.5 });
    expect(tuningFor('hatchback')).toBe(BASE_TUNING);
    expect(tuningFor('nope')).toBe(BASE_TUNING);
  });
  it('sportwagen en sedan hebben verschillende afmetingen en prestaties', () => {
    expect(tuningFor('sport')).toMatchObject({ maxSpeed: 35, accel: 15, length: 4.35 });
    expect(tuningFor('sedan')).toMatchObject({ maxSpeed: 30, length: 4.7 });
  });
  it('carCorners gebruikt car.tuning', () => {
    const c = corners2({ x: 0, z: 0, heading: 0, tuning: tuningFor('bus') });
    expect(c[0][1]).toBeCloseTo(-6);
  });
});

describe('sturen bij snelheid', () => {
  // rijdt `seconds` met vaste snelheid v (m/s)
  const drive = (car, v, input, seconds, T = BASE_TUNING) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) { car.speed = v; stepCar(car, input, 1 / 60, T); }
    return car;
  };
  const start = () => createCar({ x: 0, z: 0, heading: 0 });
  // zijwaartse versnelling (m/s²) = v² · tan(stuurhoek) / wielbasis
  const latAcc = (car, T = BASE_TUNING) => car.speed ** 2 * Math.tan(Math.abs(car.steer)) / T.wheelbase;
  const { maxLat, holdLat, handbrakeLat, maxSteer } = BASE_TUNING;

  it('langzaam rijden geeft de volle stuuruitslag', () => {
    expect(drive(start(), 4, { steer: 1 }, 3).steer).toBeCloseTo(maxSteer, 2);
  });
  it('tikken blijft onder maxLat, ook tien keer achter elkaar', () => {
    const car = start();
    for (let i = 0; i < 10; i++) {
      expect(latAcc(drive(car, 20, { steer: 1 }, 0.13))).toBeLessThan(maxLat);
      drive(car, 20, { steer: 0 }, 0.13);
    }
  });
  it('een tik krijgt niets van de extra hoek voor inhouden', () => {
    const tap = (T) => drive(start(), 20, { steer: 1 }, 0.13, T).heading;
    expect(tap(BASE_TUNING)).toBe(tap({ ...BASE_TUNING, holdLat: 1 }));
  });
  it('inhouden loopt op tot holdLat × maxLat, bij elke hogere snelheid', () => {
    for (const v of [15, 20, 28]) expect(latAcc(drive(start(), v, { steer: 1 }, 3))).toBeCloseTo(maxLat * holdLat, 1);
  });
  it('loslaten of omslaan begint de opbouw opnieuw', () => {
    const car = drive(start(), 20, { steer: 1 }, 1);
    expect(drive(car, 20, { steer: -1 }, 1 / 60).steerHold).toBeCloseTo(-1 / 60);
    expect(drive(car, 20, { steer: 0 }, 1 / 60).steerHold).toBe(0);
  });
  it('halve stick krijgt minder dan de helft van vol sturen', () => {
    const lat = (steer) => latAcc(drive(start(), 20, { steer }, 3));
    expect(lat(0.5)).toBeLessThan(lat(1) * 0.45);
  });
  it('handrem stuurt scherper in', () => {
    expect(latAcc(drive(start(), 28, { steer: 1, handbrake: true }, 3))).toBeCloseTo(maxLat * holdLat * handbrakeLat, 1);
  });
  it('insturen gaat vlotter naarmate je harder rijdt', () => {
    // 3 en 7 m/s hebben dezelfde eindhoek (maxSteer), dus het verschil is puur tempo
    const after = (v) => drive(start(), v, { steer: 1 }, 0.2).steer;
    expect(after(7)).toBeGreaterThan(after(3) * 1.1);
  });
  it('loslaten zet het stuur binnen 0,15 s vrijwel recht', () => {
    const car = drive(start(), 14, { steer: 1 }, 2), before = car.steer;
    expect(drive(car, 14, { steer: 0 }, 0.15).steer).toBeLessThan(before / 4);
  });
  it('meer grip stuurt evenredig scherper (sportwagen tegenover mpv)', () => {
    const lat = (T) => latAcc(drive(start(), 20, { steer: 1 }, 3, T), T);
    const sport = tuningFor('sport'), mpv = tuningFor('mpv');
    expect(lat(sport) / lat(mpv)).toBeCloseTo(sport.grip / mpv.grip, 1);
  });
});
