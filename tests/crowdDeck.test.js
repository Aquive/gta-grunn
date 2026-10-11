import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';

const calls = [];
vi.mock('../src/lib/surface.js', () => ({
  surfaceAlong: (x, z, h) => { calls.push([x, z, h]); return 7; },
  surfaceY: () => 0, groundLowY: () => 0,
}));
const { createCrowd } = await import('../src/crowd.js');
const { findPersonaId, pickPersona } = await import('../src/lib/crowd.js');

describe('hond en kinderwagen op een dek', () => {
  it('kiest de hoogte met de koers van de loper (surfaceAlong), niet altijd het lage niveau', () => {
    let draw;
    const people = { group: new THREE.Group(), addSource() {}, addUpdater(f) { draw = f; } };
    const p = { id: 0, x: 10, z: 20, prevX: 10, prevZ: 20, heading: 1.2, prevHeading: 1.2, speed: 1.3, pace: 1, hold: 0, look: { scale: 1 } };
    const crowd = createCrowd([p], people, { persona: [pickPersona(findPersonaId('dog'))] });
    for (let i = 0; i < 5; i++) { p.prevX = p.x; p.prevZ = p.z; crowd.step(1 / 60, null, null); }
    const camera = new THREE.PerspectiveCamera(); camera.position.set(10, 2, 20); camera.updateMatrixWorld(true);
    const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().identity());
    frustum.planes.forEach((pl) => pl.constant = 1e6); // alles zichtbaar
    draw(camera, 1, 1 / 60, frustum);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every(([, , h]) => Number.isFinite(h))).toBe(true);
    expect(calls.some(([x, z]) => Math.hypot(x - 10, z - 20) < 5)).toBe(true);
  });
});
