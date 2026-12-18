// Roeien (lib/rowing.js, leuven.site) op een baan die onder een hoek in de wereld ligt. Gebaseerd op
// cities/leuven/tests/rowing.test.ts (MIT, Copyright (c) 2026 Living Boston contributors).
import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { Practice, stations, stroke } from '../src/lib/rowing.js';
import { afloat, castOff, steer } from '../src/lib/boating.js';
import { createVessel } from '../src/lib/mooring.js';

it('drives both slides together through the catch, drive, feather and backwater strokes', () => {
  for (const turn of [0, 0.5, 1]) {
    const catchPose = stroke(0, turn);
    for (let i = 0; i < 100; i++) {
      const row = stroke(i * 0.01, turn);
      expect(row.pose.hip.z).toBe(row.slide);
      for (const [j, side] of [1, -1].entries()) {
        const { gate, rotation, blade } = row.oars[j];
        const { hand, foot } = row.pose.goal(side);
        expect(new Vector3(-0.608, 0, 0).applyEuler(rotation).add(gate).distanceTo(hand)).toBeLessThan(0.001);
        expect(foot).toEqual(catchPose.pose.goal(side).foot);
        if (i === 30) expect(blade.y).toBeLessThan(0);
        if (i === 69) {
          expect(blade.y).toBeGreaterThan(0.24);
          expect(rotation.x).toBeGreaterThan(1.48);
        }
        for (const z of stations) {
          const tip = new Vector3(2.022, 0.12, 0.012).applyEuler(rotation).add(gate);
          expect(Math.hypot(tip.x, tip.z + z)).toBeLessThan(3.64);
        }
      }
    }
  }
  expect(stroke(0.45, 0).slide).toBeCloseTo(-0.415);
});

const lane = { x: 100, z: -40, angle: 0.5, from: -25, to: 25 };
it.each([14, 60, 120])('bereikt beide uiteinden van de baan en keert om bij %i Hz', (hz) => {
  const row = new Practice(lane);
  const dt = 1 / hz;
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < 60 * hz; i++) {
    row.update(dt);
    low = Math.min(row.u, low);
    high = Math.max(row.u, high);
  }
  expect(low).toBeLessThan(lane.from + 0.06);
  expect(high).toBeGreaterThan(lane.to - 0.07);
  // wereldpositie ligt op de baan (hoek 0,5 rad)
  const p = row.pose();
  const along = (p.x - lane.x) * Math.cos(lane.angle) + (p.z - lane.z) * Math.sin(lane.angle);
  const across = -(p.x - lane.x) * Math.sin(lane.angle) + (p.z - lane.z) * Math.cos(lane.angle);
  expect(along).toBeCloseTo(row.u, 6);
  expect(across).toBeCloseTo(0, 6);
});

it('wijkt voor het bootje van de speler en blokkeert zijn weg', () => {
  const vessel = createVessel('Hunze', { berth: { u: 0, d: 0, heading: 0 }, approach: { u: 0, d: 0, heading: 0 }, step: { x: 0, z: 0, yaw: 0 } });
  const row = new Practice(lane);
  const env = { wet: () => true, bank: () => false, practice: row, others: () => [] };
  row.u = -5;
  // bootje van de speler komt de baan op varen, tegen de roeiers in (heading = baanrichting + π)
  const c = Math.cos(lane.angle), s = Math.sin(lane.angle);
  const boat = { ...castOff(vessel), u: lane.x + 20 * c, d: lane.z + 20 * s, heading: lane.angle + Math.PI };
  const p = { x: 0, z: 0, yaw: 0 };
  for (let i = 0; i < 8 * 60; i++) {
    steer(boat, p, { forward: 1, strafe: 0, sprint: true }, 1 / 60, env);
    row.update(1 / 60, boat);
    if (!afloat(boat.u, boat.d, boat.heading, env, vessel)) throw new Error('boten overlapten');
  }
  expect(boat.blocked).toBeGreaterThan(0);
  expect(row.blocks(boat.u, boat.d, 0)).toBe(false);
});
