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
});
