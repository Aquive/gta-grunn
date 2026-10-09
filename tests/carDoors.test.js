import { describe, expect, it } from 'vitest';
import { createCarMesh } from '../src/car-mesh.js';

describe('autodeuren', () => {
  it.each(['hatchback', 'sedan', 'sport', 'taxi', 'bestelbus', 'bus'])('%s heeft dezelfde modulaire deur-API', (kind) => {
    const car = createCarMesh(kind);
    expect(car.setDoor).toBeTypeOf('function');
    car.setDoor('left', 1);
    const rotations = [];
    car.group.traverse((node) => { if (node.isGroup) rotations.push(node.rotation.y); });
    expect(rotations.some((angle) => angle < -0.8)).toBe(true);
    car.setDoor('left', 0);
    car.setDoor('right', 1);
    const rightRotations = [];
    car.group.traverse((node) => { if (node.isGroup) rightRotations.push(node.rotation.y); });
    expect(rightRotations.some((angle) => angle > 0.8)).toBe(true);
  });
});
