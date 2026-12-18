import { describe, it, expect } from 'vitest';
import { MASS, speedKeep, softHit, markSoft, blocksVehicle, shakeFor, shakeDecay, FALL_MIN_SPEED, KEEP_MIN } from '../src/lib/softHit.js';
import { createGrid, resolveCollisions, takeBroken } from '../src/lib/collision.js';
import { createCar } from '../src/lib/car.js';
import { createWalker } from '../src/lib/onFoot.js';
import { createFallGroup } from '../src/lib/breakable.js';

const sq = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r], [x - r, z - r]];

describe('softHit: wie blokkeert', () => {
  it('alleen polygonen zonder massa blokkeren een voertuig', () => {
    expect(blocksVehicle(sq(0, 0, 5))).toBe(true);
    expect(blocksVehicle(markSoft(sq(0, 0, 0.2), MASS.paal))).toBe(false);
    expect(blocksVehicle(markSoft(sq(0, 0, 0.4), MASS.boomGroot, { shock: true }))).toBe(false);
  });
});

describe('softHit: afremming per massa', () => {
  it('lichter object = minder snelheidsverlies, nooit onder KEEP_MIN', () => {
    expect(speedKeep(MASS.paal)).toBeGreaterThan(0.97);
    expect(speedKeep(MASS.prullenbak)).toBeGreaterThan(speedKeep(MASS.bank));
    expect(speedKeep(MASS.bank)).toBeGreaterThan(speedKeep(MASS.kiosk));
    expect(speedKeep(MASS.kiosk)).toBeLessThan(0.5); // kiosk: merkbaar
    expect(speedKeep(1e6)).toBe(KEEP_MIN);
    expect(speedKeep(0)).toBe(1);
  });
  it('omvallen alleen vanaf FALL_MIN_SPEED en maar één keer', () => {
    const p = markSoft(sq(0, 0, 0.2), MASS.prullenbak); p.breakable = true;
    expect(softHit(p, FALL_MIN_SPEED / 2).fall).toBe(false);
    const r = softHit(p, 10);
    expect(r.fall).toBe(true);
    expect(r.keep).toBeCloseTo(speedKeep(MASS.prullenbak));
    expect(r.impact).toBeGreaterThan(0);
    p.broken = true;
    expect(softHit(p, 10)).toEqual({ fall: false, keep: 1, impact: 0 });
  });
  it('schok-object (grote boom) valt niet om, remt flink maar alleen bij een nieuw contact', () => {
    const p = markSoft(sq(0, 0, 0.4), MASS.boomGroot, { shock: true });
    const r = softHit(p, 12, true);
    expect(r.fall).toBe(false);
    expect(r.keep).toBeLessThanOrEqual(0.55);
    expect(shakeFor(r.impact)).toBeGreaterThan(0.1);
    expect(softHit(p, 12, false).keep).toBe(1);
  });
  it('zonder animatie (kaderand): erdoor, afremmen alleen bij een nieuw contact, nooit omvallen', () => {
    const p = markSoft(sq(0, 0, 1), MASS.kade);
    const r = softHit(p, 10, true);
    expect(r.fall).toBe(false);
    expect(r.keep).toBeGreaterThan(0.9);
    expect(softHit(p, 10, false).keep).toBe(1);
  });
  it('schok sterft uit', () => {
    expect(shakeFor(0.5)).toBe(0);
    expect(shakeDecay(0.3, 0.5)).toBeLessThan(0.01);
  });
});

describe('resolveCollisions met zachte objecten', () => {
  it('auto rijdt door een prullenbak heen: valt om in de rijrichting, auto houdt het grootste deel van zijn snelheid', () => {
    const bin = sq(0, -3, 0.25);
    const g = createFallGroup(1, { place: () => {}, polys: [bin], mass: MASS.prullenbak });
    const grid = createGrid([bin], 50);
    const car = createCar({ x: 0, z: 0, heading: 0 });
    car.speed = 10; car.prevX = 0; car.prevZ = -0.5;
    car.z = -2; // voorkant over de bak
    takeBroken();
    const hit = resolveCollisions(car, grid);
    expect(hit).toBeNull(); // geen botsing
    expect(car.z).toBe(-2); // niet teruggeduwd
    const br = takeBroken();
    expect(br).toHaveLength(1);
    expect(br[0].dz).toBeLessThan(0); // valt naar voren (−z = noord, rijrichting)
    expect(car.speed).toBeGreaterThan(9.5);
    br[0].poly.onBreak(br[0].dx, br[0].dz);
    expect(g.isBroken(0)).toBe(true);
    g.reset();
    expect(bin.broken).toBe(false);
    expect(g.isBroken(0)).toBe(false);
  });
  it('gebouw blokkeert nog steeds', () => {
    const wall = sq(0, -8, 5);
    const grid = createGrid([wall], 50);
    const car = createCar({ x: 0, z: 0, heading: 0 });
    car.speed = 10; car.prevX = 0; car.prevZ = 0; car.z = -2;
    expect(resolveCollisions(car, grid)).toBe(wall);
    expect(car.z).toBeGreaterThan(-2);
  });
  it('grote boom: auto gaat erdoor met één klap', () => {
    const tree = markSoft(sq(0, -3, 0.4), MASS.boomGroot, { shock: true });
    const grid = createGrid([tree], 50);
    const car = createCar({ x: 0, z: 0, heading: 0 });
    car.speed = 12; car.prevX = 0; car.prevZ = -1; car.z = -2;
    takeBroken();
    expect(resolveCollisions(car, grid)).toBeNull();
    expect(car.speed).toBeLessThan(7);
    const s1 = car.speed;
    const br = takeBroken();
    expect(br[0].shock).toBe(true);
    car.prevZ = car.z; car.z -= 0.2;
    resolveCollisions(car, grid); // zelfde contact: geen tweede klap
    expect(car.speed).toBe(s1);
    expect(takeBroken()).toHaveLength(0);
  });
  it('te voet blokkeert een zacht object nog wel', () => {
    const bin = markSoft(sq(0, -1, 0.25), MASS.prullenbak);
    const grid = createGrid([bin], 50);
    const w = createWalker({ x: 0, z: 0, heading: 0 });
    w.prevX = 0; w.prevZ = 0; w.z = -0.8;
    expect(resolveCollisions(w, grid)).toBe(bin);
  });
});

import { TIDY_AGE, TIDY_DIST, tidyDue } from '../src/lib/breakable.js';
import { createInstanceFall, createInstanceWobble } from '../src/instanceFall.js';
import * as THREE from 'three';

describe('reset en opruimen buiten beeld', () => {
  it('tidyDue: pas na TIDY_AGE s en verder dan TIDY_DIST m', () => {
    expect(tidyDue(TIDY_AGE - 1, TIDY_DIST + 10)).toBe(false);
    expect(tidyDue(TIDY_AGE + 1, TIDY_DIST - 10)).toBe(false);
    expect(tidyDue(TIDY_AGE + 1, TIDY_DIST + 10)).toBe(true);
  });
  it('createFallGroup.tidy zet een lang liggend, ver object weer rechtop', () => {
    const placed = [];
    const poly = sq(0, 0, 0.25);
    const g = createFallGroup(1, { place: (i, a = 0) => placed.push(a), polys: [poly], mass: MASS.prullenbak });
    poly.broken = true; poly.onBreak(0, -1);
    g.step(TIDY_AGE + 1);
    expect(g.tidy(0, 10)).toBe(0); // speler dichtbij: blijft liggen
    expect(g.tidy(0, TIDY_DIST + 5)).toBe(1);
    expect(g.isBroken(0)).toBe(false);
    expect(poly.broken).toBe(false);
    expect(placed.at(-1)).toBe(0);
  });
});

describe('instanceFall (instance-matrices kantelen)', () => {
  const fakeMesh = (mats) => ({ userData: {}, getMatrixAt: (k, m) => m.copy(mats[k]), setMatrixAt: (k, m) => mats[k].copy(m) });
  it('kantelt om de voet en zet bij reset de originele matrix terug; massa op de polygoon', () => {
    const mats = [new THREE.Matrix4().makeTranslation(5, 1, 5)];
    const mesh = fakeMesh(mats);
    const poly = sq(5, 5, 0.3);
    const f = createInstanceFall({ parts: [[[mesh, 0]]], polys: [poly], mass: MASS.bank });
    expect(poly.mass).toBe(MASS.bank);
    poly.onBreak(1, 0);
    f.step(1);
    const up = new THREE.Vector3(0, 1, 0).applyMatrix4(mats[0]).sub(new THREE.Vector3(5, 1, 5));
    expect(up.x).toBeGreaterThan(0.9); // bovenkant naar +x
    f.reset();
    expect(mats[0].elements[12]).toBe(5);
    expect(mats[0].elements[13]).toBe(1);
    expect(new THREE.Vector3(0, 1, 0).applyMatrix4(mats[0]).y).toBeCloseTo(2);
  });
  it('lift-filter (terrain.js) telt niet dubbel', () => {
    const mats = [new THREE.Matrix4().makeTranslation(0, 0.5, 0)]; // al opgetild met 0,5
    const mesh = fakeMesh(mats);
    const filter = (m) => { m.elements[13] += 0.5; return m; };
    mesh.userData.matrixFilters = [filter];
    mesh.setMatrixAt = (k, m) => mats[k].copy(filter(m.clone()));
    const poly = sq(0, 0, 0.3);
    const f = createInstanceFall({ parts: [[[mesh, 0]]], polys: [poly], mass: MASS.bank });
    poly.onBreak(0, 1); f.step(1); f.reset();
    expect(mats[0].elements[13]).toBeCloseTo(0.5);
  });
  it('wobble: zwiept na en staat daarna weer precies recht', () => {
    const mats = [new THREE.Matrix4().makeTranslation(0, 0, 0)];
    const w = createInstanceWobble({ parts: [[[fakeMesh(mats), 0]]] });
    w.kick(0, 1, 0); w.step(0.05);
    expect(mats[0].elements[4]).not.toBe(0); // y-as gekanteld
    for (let i = 0; i < 40; i++) w.step(0.05);
    expect(mats[0].elements[4]).toBe(0);
  });
});
