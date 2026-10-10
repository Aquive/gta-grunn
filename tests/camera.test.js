import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createChaseCamera } from '../src/camera.js';

describe('createChaseCamera orbit', () => {
  it('plaatst de camera lager voor een negatieve pitch zodat de blik omhoog kan', () => {
    const camera = new THREE.PerspectiveCamera();
    const chase = createChaseCamera(camera, { back: 10, up: 4.1, lookUp: 1.75 });
    chase.update({ x: 0, z: 0, heading: 0, speed: 0 }, 1 / 60, { yaw: 0, pitch: -0.45 });
    expect(camera.position.y).toBeLessThan(1.75);
  });

  it('plaatst de camera hoger voor een positieve pitch', () => {
    const camera = new THREE.PerspectiveCamera();
    const chase = createChaseCamera(camera, { back: 10, up: 4.1, lookUp: 1.75 });
    chase.update({ x: 0, z: 0, heading: 0, speed: 0 }, 1 / 60, { yaw: 0, pitch: 0.5 });
    expect(camera.position.y).toBeGreaterThan(4.1);
  });

  it('kantelt de blik steil omhoog bij sterke negatieve pitch (hoge torens in beeld)', () => {
    const camera = new THREE.PerspectiveCamera();
    const chase = createChaseCamera(camera, { back: 10, up: 4.1, lookUp: 1.75 });
    chase.update({ x: 0, z: 0, heading: 0, speed: 0 }, 1 / 60, { yaw: 0, pitch: -1.75 });
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    expect(Math.asin(dir.y)).toBeGreaterThan(1.0); // > ~57° omhoog
    expect(camera.position.y).toBeGreaterThan(0);
  });

  it('kantelt niet bij de gewone pitch', () => {
    const camera = new THREE.PerspectiveCamera();
    const chase = createChaseCamera(camera, { back: 10, up: 4.1, lookUp: 1.75 });
    chase.update({ x: 0, z: 0, heading: 0, speed: 0 }, 1 / 60, { yaw: 0, pitch: 0 });
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    expect(Math.asin(dir.y)).toBeLessThan(0);
  });
});
