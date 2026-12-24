import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGroundProfile, createWalkClip, sampleGroundProfile, selectAnimationClip } from '../src/character.js';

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

describe('createGroundProfile', () => {
  // figuur van 1,8 m waarvan de zool 0,1 m onder de oorsprong van het model zakt
  function rig() {
    const geo = new THREE.BoxGeometry(0.4, 1.8, 0.3).translate(0, 0.8, 0);
    const n = geo.attributes.position.count;
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0), 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)), 4));
    const bone = new THREE.Bone(); bone.name = 'Hips';
    const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
    mesh.add(bone); mesh.bind(new THREE.Skeleton([bone]));
    const model = new THREE.Group(); model.add(mesh);
    const clip = new THREE.AnimationClip('idle', 1, [new THREE.VectorKeyframeTrack('Hips.position', [0, 1], [0, 0, 0, 0, 0, 0])]);
    return { model, clip };
  }

  it('meet de zool ten opzichte van de spelergroep, niet van de wereld (geen zweven op het dek van het bootje)', () => {
    for (const y of [0, -1.64, 3.2]) {
      const { model, clip } = rig();
      const group = new THREE.Group();
      group.position.set(12, y, -40); group.rotation.y = 0.7;
      group.add(model); group.updateMatrixWorld(true);
      const lift = sampleGroundProfile(createGroundProfile(model, clip, 0, 4), 0.3);
      expect(lift).toBeCloseTo(0.103, 3);
    }
  });
});
