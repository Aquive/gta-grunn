import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createWalkClip, sampleGroundProfile, selectAnimationClip } from '../src/character.js';

describe('selectAnimationClip', () => {
  it('kiest Run in plaats van de vooraan geplaatste statische Targeting Pose', () => {
    const targeting = { name: 'Root|0.Targeting Pose' };
    const run = { name: 'Root|Run' };
    expect(selectAnimationClip([targeting, run], 'run')).toBe(run);
  });

  it('valt terug op de eerste niet-statische clip', () => {
    const targeting = { name: 'Root|0.Targeting Pose' };
    const motion = { name: 'Root|Sprint' };
    expect(selectAnimationClip([targeting, motion], 'run')).toBe(motion);
  });
});

describe('createWalkClip', () => {
  it('maakt een langere cyclus met kleinere heupuitslag dan de runclip', () => {
    const times = [0, 0.5];
    const idle = new THREE.AnimationClip('Idle', 0.5, [
      new THREE.VectorKeyframeTrack('Hips.position', times, [0, 1, 0, 0, 1, 0]),
    ]);
    const run = new THREE.AnimationClip('Run', 0.5, [
      new THREE.VectorKeyframeTrack('Hips.position', times, [0, 1.5, 0, 0, 0.5, 0]),
    ]);
    const walk = createWalkClip(run, idle, 1);
    expect(walk.duration).toBeCloseTo(1);
    expect(walk.tracks[0].values[1]).toBeCloseTo(1.06);
    expect(walk.tracks[0].values[4]).toBeCloseTo(0.94);
  });
});

describe('sampleGroundProfile', () => {
  it('interpoleert cyclisch tussen zoolcorrecties', () => {
    const profile = { duration: 1, lifts: [0, 0.04, 0, 0.02] };
    expect(sampleGroundProfile(profile, 0.125)).toBeCloseTo(0.02);
    expect(sampleGroundProfile(profile, 1.125)).toBeCloseTo(0.02);
  });
});
