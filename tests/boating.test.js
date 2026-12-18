// Varen en aanleggen (lib/boating.js + lib/mooring.js, leuven.site) in een nagebootste gracht van 10 m breed:
// oever op z = ±5, steiger aan de noordkant. Gebaseerd op cities/leuven/tests/mooring.test.ts (MIT).
import { expect, it } from 'vitest';
import { afloat, castOff, recoverBoat, steer, boatYaw, cruiseStatus, BANK } from '../src/lib/boating.js';
import { createVessel, crossDeck, transferBoat, inReach, dockLabel, destination } from '../src/lib/mooring.js';

const canal = (others = []) => ({ wet: (x, z) => Math.abs(z) < 5, bank: (x, z, r) => 5 - Math.abs(z) < r, others: () => others });
const spot = (name, x) => ({ name, berth: { u: x, d: -2.05, heading: 0 }, approach: { u: x, d: 0, heading: 0 }, step: { x, z: -5.9, yaw: -0.4 } });
const spots = [spot('West', 20), spot('Oost', 80)];
const vessel = createVessel('Hunze', spots[0]);
const captain = () => ({ x: 0, z: 0, yaw: 0 });

it('houdt afstand tot de oever en tot andere boten', () => {
  const env = canal();
  expect(afloat(50, 0, 0, env)).toBe(true);
  expect(afloat(50, 5 - BANK + 0.1, 0, env)).toBe(false); // te dicht bij de oever
  expect(afloat(50, 0, Math.PI / 2, env)).toBe(true); // dwars: ±1,52 m, past ruim
  expect(afloat(50, 0, 0, canal([{ u: 52, d: 0, heading: 0, half: 5, rad: 1.4 }]))).toBe(false);
  expect(afloat(50, 0, 0, canal([{ u: 52, d: 0, heading: 0, half: 5, rad: 1.4, vessel }]), vessel)).toBe(true); // de eigen plek is vrij
});

it.each([14, 60, 120])('vaart weg bij de steiger, glijdt langs de kant en legt aan bij %d fps', (fps) => {
  const env = canal();
  const p = captain();
  const b = castOff(vessel);
  const cross = () => {
    while (b.transfer) {
      const { u, d } = b;
      transferBoat(b, p, 1 / fps);
      expect(Math.hypot(u - b.u, d - b.d)).toBeLessThan(3.2 / fps + 0.01);
      expect(afloat(b.u, b.d, b.heading, env, b.vessel)).toBe(true);
    }
  };
  Object.assign(p, { x: spots[0].step.x, z: spots[0].step.z, yaw: spots[0].step.yaw });
  crossDeck(b, spots, p); // aan boord
  expect(b.transfer.boarding).toBe(true);
  cross();
  expect(b.u).toBeCloseTo(spots[0].approach.u, 3);
  expect(inReach(b, spots)).toBe(true);
  // gas geven: de boot komt in beweging en is niet meer binnen bereik
  for (let i = 0; i < 2 * fps; i++) steer(b, p, { forward: 1, strafe: 0, sprint: false }, 1 / fps, env);
  expect(b.u).toBeGreaterThan(spots[0].approach.u + 3);
  expect(inReach(b, spots)).toBe(false);
  expect(cruiseStatus(b, 0)).toMatch(/Hunze · \d+ km\/u/);
  // naar de oostelijke steiger: te snel = geen aanleg, langzaam wel
  Object.assign(b, spots[1].approach, { speed: 5 });
  expect(destination(b, spots)).toBe(spots[1]);
  expect(inReach(b, spots)).toBe(false);
  expect(dockLabel(b, spots)).toMatch(/langzamer/);
  b.speed = 1;
  expect(inReach(b, spots)).toBe(true);
  expect(dockLabel(b, spots)).toBe('Oost · Aanleggen (E)');
  crossDeck(b, spots); // aanleggen
  expect(b.transfer.boarding).toBe(false);
  let shore;
  for (let i = 0; i < 40 * fps && b.transfer; i++) { shore = transferBoat(b, p, 1 / fps) ?? shore; expect(afloat(b.u, b.d, b.heading, env, b.vessel)).toBe(true); }
  expect(shore).toBe(spots[1].step);
  expect(vessel.berth).toEqual(spots[1].berth); // het bootje blijft bij de nieuwe steiger liggen
  expect(p.x).toBeCloseTo(spots[1].step.x, 3);
  expect(p.z).toBeCloseTo(spots[1].step.z, 3);
  Object.assign(vessel, spots[0]); // terug voor de volgende ronde
});

it('stuurt langs de oever zonder erdoor te gaan en zet vast', () => {
  const env = canal();
  const p = captain();
  const b = { ...castOff(vessel), u: 40, d: 0, heading: 0.9 }; // schuin naar de zuidoever
  for (let i = 0; i < 400; i++) steer(b, p, { forward: 1, strafe: 0, sprint: true }, 1 / 60, env);
  expect(Math.abs(b.d)).toBeLessThanOrEqual(5 - BANK + 0.05);
  expect(b.blocked).toBeGreaterThanOrEqual(0);
  const fresh = recoverBoat(b, p, spots);
  expect(fresh.vessel).toBe(vessel);
  expect(afloat(fresh.u, fresh.d, fresh.heading, env, vessel)).toBe(true);
  expect(p.yaw).toBeCloseTo(boatYaw(fresh.heading));
});

it('de speler-yaw volgt de koers (p.yaw = −spelerskoers)', () => {
  const env = canal();
  const p = captain(); const b = { ...castOff(vessel), u: 30, d: 0, heading: 0 }; p.yaw = boatYaw(0);
  for (let i = 0; i < 120; i++) steer(b, p, { forward: 0.4, strafe: 1, sprint: false }, 1 / 60, env);
  expect(b.heading).toBeGreaterThan(0.3); // sturen naar rechts = koers (cos/sin) draait naar +z
  expect(p.yaw).toBeLessThan(boatYaw(0)); // …en de speler kijkt mee
});
