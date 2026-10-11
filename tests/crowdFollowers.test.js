import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCrowd } from '../src/crowd.js';
import { createGrid, pointBlocked } from '../src/lib/collision.js';
import { findPersonaId, pickPersona, pickFreeSlot, slotCandidates } from '../src/lib/crowd.js';

const people = () => ({ group: new THREE.Group(), addSource() {}, addUpdater() {} });
const leader = (x, z, heading) => ({ id: 0, x, z, prevX: x, prevZ: z, heading, prevHeading: heading, speed: 1.3, pace: 1, hold: 0 });
const coupleOf = (g) => pickPersona(findPersonaId(g));

describe('volgers: gevels', () => {
  // gevel rechts van de stoep (x ≥ 0,5), leider loopt naar het noorden (heading 0, rechts = +x)
  const wall = [[0.5, -100], [20, -100], [20, 100], [0.5, 100]];
  const grid = createGrid([wall], 50);

  it('pointBlocked ziet de gevel en de marge', () => {
    expect(pointBlocked(grid, 5, 0)).toBe(true);
    expect(pointBlocked(grid, 0.3, 0)).toBe(true);
    expect(pointBlocked(grid, -1, 0)).toBe(false);
  });

  it('pickFreeSlot schuift naar de leider toe of erachter', () => {
    const blocked = (x, z) => pointBlocked(grid, x, z);
    const [x] = pickFreeSlot(-1.5, 0, 0, slotCandidates(0.62, 0, 0), blocked); // gewenst x = -0,88 → vrij
    expect(x).toBeCloseTo(-0.88, 2);
    const [x2, z2] = pickFreeSlot(0, 0, 0, slotCandidates(0.62, 0, 0), blocked); // x = 0,62: in de gevel
    expect(blocked(x2, z2)).toBe(false);
  });

  it('partner blijft op een smalle stoep buiten de gevel', () => {
    const p = leader(-0.3, 0, 0);
    const crowd = createCrowd([p], people(), { persona: [coupleOf('couple')] });
    for (let i = 0; i < 400; i++) {
      p.prevX = p.x; p.prevZ = p.z; p.z -= 1.3 / 60;
      crowd.step(1 / 60, null, grid);
      for (const f of crowd.followers) if (!f.hidden) expect(pointBlocked(grid, f.x, f.z, 0)).toBe(false);
    }
    expect(crowd.followers[0].hidden).toBe(false);
  });
});

describe('volgers: aanrijding', () => {
  it('geraakte volger telt als aanrijding, springt weg en de leider schrikt', () => {
    const p = leader(0, 0, 0);
    const crowd = createCrowd([p], people(), { persona: [coupleOf('couple')] });
    crowd.step(1 / 60); // plaatsen
    const f = crowd.followers[0];
    const car = { x: f.x, z: f.z, heading: 0, speed: 6 }; // auto precies op de volger
    let hits = 0;
    for (let i = 0; i < 30; i++) hits += crowd.step(1 / 60, car, null);
    expect(hits).toBe(1); // cooldown: niet elke stap opnieuw
    expect(p.hold).toBeGreaterThan(0);
    expect(f.flee).toBeGreaterThan(0);
  });

  it('langzaam rijden of stilstaan is geen aanrijding', () => {
    const p = leader(0, 0, 0);
    const crowd = createCrowd([p], people(), { persona: [coupleOf('couple')] });
    crowd.step(1 / 60);
    const f = crowd.followers[0];
    expect(crowd.step(1 / 60, { x: f.x, z: f.z, heading: 0, speed: 0.5 }, null)).toBe(0);
  });
});
