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
