import { describe, expect, it } from 'vitest';
import { advanceWalkPhase, walkCycle } from '../src/lib/walkAnimation.js';

describe('procedurele loopanimatie', () => {
  it('beweegt benen en armen in tegengestelde fase', () => {
    const p = walkCycle(Math.PI / 2, 2.4);
    expect(p.leftHip).toBeGreaterThan(0.5);
    expect(p.rightHip).toBeLessThan(-0.5);
    expect(p.leftShoulder).toBeLessThan(-0.3);
    expect(p.rightShoulder).toBeGreaterThan(0.3);
  });

  it('buigt de knie van het achterste been', () => {
    const a = walkCycle(Math.PI / 2, 2.4);
    const b = walkCycle(Math.PI * 1.5, 2.4);
    expect(a.rightKnee).toBeLessThan(a.leftKnee);
    expect(b.leftKnee).toBeLessThan(b.rightKnee);
  });

  it('rennen heeft meer vooroverhelling en verticale vering', () => {
    const walk = walkCycle(Math.PI / 4, 2.4);
    const run = walkCycle(Math.PI / 4, 5.4);
    expect(run.torsoX).toBeLessThan(walk.torsoX);
    expect(run.rootY).toBeGreaterThan(walk.rootY);
  });

  it('stilstand houdt een neutrale houding met lichte ademhaling', () => {
    const p = walkCycle(1, 0, 0, Math.PI / 3.6);
    expect(p.leftHip).toBe(0);
    expect(p.rightHip).toBe(-0);
    expect(Math.abs(p.rootY)).toBeLessThan(0.01);
  });

  it('fase is afstandsgestuurd en staat stil bij snelheid nul', () => {
    expect(advanceWalkPhase(1, 0, 1)).toBe(1);
    expect(advanceWalkPhase(1, 4, 0.5)).toBeCloseTo(6.1);
  });

  it('zet kleine stappen bij draaien op de plaats', () => {
    expect(advanceWalkPhase(1, 0, 0.5, 1)).toBeGreaterThan(1);
    const pose = walkCycle(Math.PI / 2, 0, 1, 0);
    expect(Math.abs(pose.leftHip)).toBeGreaterThan(0.2);
  });
});
