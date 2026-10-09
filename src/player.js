import * as THREE from 'three';
import { findCollision, resolveCollisions } from './lib/collision.js';
import { createWalker, stepWalker, canEnterCar, exitCandidates } from './lib/onFoot.js';
import { advanceWalkPhase, walkCycle } from './lib/walkAnimation.js';
import { createRiggedCharacter } from './character.js';

function createFallbackCharacterMesh() {
  const group = new THREE.Group();
  group.visible = true;
  const rig = new THREE.Group();
  rig.scale.setScalar(0.9); // circa 1,76 m; de eerste testdummy was ruim 2,2 m
  group.add(rig);

  const material = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
  const jacket = material('#245b8f'), jeans = material('#293342', 0.95), skin = material('#d8a078', 0.9);
  const shoes = material('#17191d', 1), hair = material('#3a251d', 1), detail = material('#d8e1e8', 0.8);
  const part = (geometry, material, parent = rig) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const joint = (parent, x, y, z = 0) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  };
  const segment = (parent, top, bottom, length, mat) => {
    const mesh = part(new THREE.CylinderGeometry(bottom, top, length, 7, 1), mat, parent);
    mesh.position.y = -length / 2;
    return mesh;
  };

  // Zeshoekige, taps toelopende romp in plaats van een brede capsule.
  const torsoPivot = joint(rig, 0, 0.91);
  const pelvis = part(new THREE.BoxGeometry(0.47, 0.18, 0.27), jeans, torsoPivot);
  pelvis.position.y = 0.02;
  const torso = part(new THREE.CylinderGeometry(0.31, 0.235, 0.58, 7, 1), jacket, torsoPivot);
  torso.position.y = 0.36;
  torso.scale.z = 0.62;
  const zipper = part(new THREE.BoxGeometry(0.018, 0.4, 0.018), detail, torsoPivot);
  zipper.position.set(0, 0.35, -0.195);
  const collar = part(new THREE.CylinderGeometry(0.115, 0.125, 0.1, 8), detail, torsoPivot);
  collar.position.y = 0.67;
  const neck = part(new THREE.CylinderGeometry(0.085, 0.1, 0.13, 8), skin, torsoPivot);
  neck.position.y = 0.72;

  const headPivot = joint(torsoPivot, 0, 0.75);
  const head = part(new THREE.SphereGeometry(0.2, 12, 8), skin, headPivot);
  head.position.y = 0.16;
  head.scale.set(0.88, 1.05, 0.92);
  const hairCap = part(new THREE.SphereGeometry(0.205, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), hair, headPivot);
  hairCap.position.y = 0.19;
  hairCap.scale.set(0.9, 0.78, 0.94);
  const nose = part(new THREE.ConeGeometry(0.038, 0.085, 6), skin, headPivot);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 0.17, -0.19);
  for (const x of [-0.072, 0.072]) {
    const eye = part(new THREE.SphereGeometry(0.016, 6, 4), shoes, headPivot);
    eye.position.set(x, 0.22, -0.185);
  }
  for (const x of [-0.19, 0.19]) {
    const ear = part(new THREE.SphereGeometry(0.045, 7, 5), skin, headPivot);
    ear.position.set(x, 0.17, 0);
  }

  // Twee segmenten per ledemaat; lichte overlap verbergt de gewrichtsspleten.
  const leftHip = joint(rig, -0.13, 0.91), rightHip = joint(rig, 0.13, 0.91);
  segment(leftHip, 0.115, 0.095, 0.43, jeans); segment(rightHip, 0.115, 0.095, 0.43, jeans);
  const leftKnee = joint(leftHip, 0, -0.4), rightKnee = joint(rightHip, 0, -0.4);
  segment(leftKnee, 0.095, 0.07, 0.42, jeans); segment(rightKnee, 0.095, 0.07, 0.42, jeans);
  const leftAnkle = joint(leftKnee, 0, -0.39), rightAnkle = joint(rightKnee, 0, -0.39);
  const leftShoe = part(new THREE.BoxGeometry(0.2, 0.12, 0.34), shoes, leftAnkle);
  const rightShoe = part(new THREE.BoxGeometry(0.2, 0.12, 0.34), shoes, rightAnkle);
  leftShoe.position.set(0, -0.025, -0.08); rightShoe.position.set(0, -0.025, -0.08);

  const leftShoulder = joint(torsoPivot, -0.31, 0.57), rightShoulder = joint(torsoPivot, 0.31, 0.57);
  segment(leftShoulder, 0.09, 0.072, 0.34, jacket); segment(rightShoulder, 0.09, 0.072, 0.34, jacket);
  const leftElbow = joint(leftShoulder, 0, -0.32), rightElbow = joint(rightShoulder, 0, -0.32);
  segment(leftElbow, 0.073, 0.057, 0.31, jacket); segment(rightElbow, 0.073, 0.057, 0.31, jacket);
  const leftHand = part(new THREE.SphereGeometry(0.075, 8, 6), skin, leftElbow);
  const rightHand = part(new THREE.SphereGeometry(0.075, 8, 6), skin, rightElbow);
  leftHand.position.y = -0.325; rightHand.position.y = -0.325;

  let phase = 0, idleTime = 0;
  const smooth = (object, axis, target, k) => { object.rotation[axis] += (target - object.rotation[axis]) * k; };
  function update(walker, pose, dt) {
    group.position.set(pose.x, 0, pose.z);
    group.rotation.y = -pose.heading;
    phase = advanceWalkPhase(phase, walker.speed, dt);
    idleTime += dt;
    const p = walkCycle(phase, walker.speed, walker.steer, idleTime);
    const k = 1 - Math.exp(-dt * 16);
    rig.position.y += (0.055 + p.rootY - rig.position.y) * k;
    smooth(rig, 'y', p.hipsY, k); smooth(rig, 'z', p.hipsZ, k);
    smooth(torsoPivot, 'x', p.torsoX, k); smooth(torsoPivot, 'y', p.torsoY, k); smooth(torsoPivot, 'z', p.torsoZ, k);
    smooth(headPivot, 'x', p.headX, k); smooth(headPivot, 'y', p.headY, k); smooth(headPivot, 'z', p.headZ, k);
    smooth(leftHip, 'x', p.leftHip, k); smooth(rightHip, 'x', p.rightHip, k);
    smooth(leftKnee, 'x', p.leftKnee, k); smooth(rightKnee, 'x', p.rightKnee, k);
    smooth(leftAnkle, 'x', p.leftAnkle, k); smooth(rightAnkle, 'x', p.rightAnkle, k);
    smooth(leftShoulder, 'x', p.leftShoulder, k); smooth(rightShoulder, 'x', p.rightShoulder, k);
    smooth(leftElbow, 'x', p.leftElbow, k); smooth(rightElbow, 'x', p.rightElbow, k);
  }
  return { group, update };
}

/** Modulair voertuig/voetganger-koppelstuk. De game-loop gebruikt alleen actor, toggle, step en update. */
export function createOnFootSystem({ car, grid }) {
  const walker = createWalker(car);
  const mesh = createRiggedCharacter(createFallbackCharacterMesh());
  let active = false;

  function toggle() {
    if (active) {
      if (!canEnterCar(walker, car)) return { changed: false, message: 'Ga dichter bij de auto staan' };
      active = false;
      walker.speed = 0;
      mesh.group.visible = false;
      return { changed: true, message: 'Ingestapt' };
    }
    if (Math.abs(car.speed) > 0.75) return { changed: false, message: 'Stop eerst de auto' };
    const candidate = exitCandidates(car).find((pose) => {
      const probe = createWalker(pose);
      return !findCollision(grid, probe);
    });
    if (!candidate) return { changed: false, message: 'Geen ruimte om uit te stappen' };
    Object.assign(walker, createWalker(candidate));
    car.speed = 0; car.lateral = 0; car.steer = 0;
    active = true;
    mesh.group.visible = true;
    return { changed: true, message: 'Uitgestapt' };
  }

  return {
    group: mesh.group,
    walker,
    get active() { return active; },
    get actor() { return active ? walker : car; },
    toggle,
    step(input, dt, dynamicA = null, dynamicB = null) {
      if (!active) return null;
      stepWalker(walker, input, dt);
      return resolveCollisions(walker, grid, dynamicA, dynamicB);
    },
    update(pose, dt) { if (active) mesh.update(walker, pose, dt); },
    playAction(name, options) { return mesh.playOnce(name, options); },
    respawn() { active = false; walker.speed = 0; mesh.group.visible = false; },
  };
}
