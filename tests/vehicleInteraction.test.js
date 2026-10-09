import { describe, expect, it } from 'vitest';
import { characterAmount, doorAmount, driverDoorPose, driverSeatPose, lerpPose } from '../src/lib/vehicleInteraction.js';

describe('voertuiginteractie', () => {
  it('opent eerst de deur en sluit hem pas na de verplaatsing', () => {
    expect(doorAmount(0)).toBe(0);
    expect(doorAmount(0.24)).toBeCloseTo(1);
    expect(characterAmount(0.18)).toBe(0);
    expect(characterAmount(0.76)).toBeCloseTo(1);
    expect(doorAmount(1)).toBe(0);
  });

  it('plaatst de bestuurder links naast een noordwaarts gerichte auto', () => {
    const car = { x: 10, z: 20, heading: 0, tuning: { width: 2 } };
    expect(driverSeatPose(car)).toMatchObject({ x: 9.66, z: 20.05, heading: 0 });
    expect(driverDoorPose(car)).toMatchObject({ x: 8.22, z: 19.92, heading: 0 });
  });

  it('interpoleert de volledige pose', () => {
    expect(lerpPose({ x: 0, z: 2, heading: 0 }, { x: 4, z: 6, heading: 2 }, 0.5))
      .toEqual({ x: 2, z: 4, heading: 1 });
  });
});

import { ENTER_RADIUS, pickEnterableCar, takeOver } from '../src/lib/vehicleInteraction.js';
import { buildRoadGraph } from '../src/lib/roadGraph.js';
import { createTraffic, mulberry32 } from '../src/lib/traffic.js';
import { createCar, tuningFor } from '../src/lib/car.js';

describe('andere auto’s: instap-selectie', () => {
  const w = { x: 0, z: 0 };
  it('kiest de dichtstbijzijnde geschikte auto binnen 2,5 m', () => {
    const a = { x: 2.2, z: 0 }, b = { x: 0, z: 1.6 }, far = { x: 0, z: 2.6 };
    expect(ENTER_RADIUS).toBe(2.5);
    expect(pickEnterableCar(w, [a, b, far])).toBe(b);
    expect(pickEnterableCar(w, [far])).toBeNull();
  });
  it('slaat rijdende auto’s (> 2 m/s) over, trage en stilstaande tellen', () => {
    const fast = { x: 1, z: 0, speed: 2.5 }, slow = { x: 2, z: 0, speed: -1.5 };
    expect(pickEnterableCar(w, [fast, slow])).toBe(slow);
    expect(pickEnterableCar(w, [fast])).toBeNull();
  });
  it('eigen bereik per kandidaat (eigen auto 3 m)', () => {
    const own = { x: 2.8, z: 0, radius: 3, own: true };
    expect(pickEnterableCar(w, [own])).toBe(own);
  });
});

describe('overdracht verkeersagent → speler', () => {
  const road = (points) => ({ id: 1, kind: 'residential', group: 'road', width: 6, name: null, points });
  const graph = buildRoadGraph([road([[0, 0], [0, -200]])]);
  const north = graph.edges.findIndex((e) => e.points[1][1] < e.points[0][1]);

  it('agent verdwijnt uit de simulatie; de speler-auto krijgt pose en tuning per carrosserie', () => {
    const tr = createTraffic(graph, { cars: 2, bikes: 0, rng: mulberry32(5) });
    const [lead, follow] = tr.agents;
    for (const a of tr.agents) { a.edge = north; a.target = -1; a.lat = 0; a.heading = 0; }
    lead.t = 60; lead.speed = 0; lead.stun = 10;
    follow.t = 40; follow.speed = 6;
    tr.step(1 / 60, null);
    const pose = { x: lead.x, z: lead.z, heading: lead.heading };
    expect(tr.carsNear(pose.x, pose.z, 3)).toContain(lead);

    expect(tr.removeAgent(lead)).toBe(true);
    expect(tr.removeAgent(lead)).toBe(false);
    const car = createCar({ x: 500, z: 500 });
    takeOver(car, { ...pose }, tuningFor(lead.model));
    expect(car).toMatchObject({ x: pose.x, z: pose.z, heading: pose.heading, speed: 0, steer: 0 });
    expect(car.tuning).toBe(tuningFor(lead.model));

    tr.step(1 / 60, null);
    expect(lead.x).toBeCloseTo(pose.x); // wordt niet meer bewogen
    expect(tr.carsNear(pose.x, pose.z, 3)).not.toContain(lead);
    expect(tr.nearbyRects(pose).some((r) => r.agent === lead)).toBe(false);
    // de volger remt niet meer voor de verdwenen agent, wel voor de speler-auto op die plek
    const ahead = { x: pose.x, z: pose.z, heading: 0, tuning: car.tuning };
    for (let i = 0; i < 600; i++) tr.step(1 / 60, ahead);
    expect(follow.speed).toBe(0);
    expect((follow.z - pose.z) - (follow.len + car.tuning.length) / 2).toBeGreaterThan(0.2); // bumper tot bumper
  });
});
