// Overgenomen uit leuven.site (github.com/bart6114/leuven.site, web/src/game/survivorRun.ts, commit 7978403e),
// © de leuven.site-auteurs, MIT-licentie. Alleen de typen zijn weggehaald (node stripTypeScriptTypes) en de
// imports aangepast; de gangberekening (survivorGait: loop- en renpas uit de idle-houding, met tread-aligned
// voetcontact) is ongewijzigd. Gebruikt door scripts/bake-leuven-people.mjs (voetgangers) en src/character.js (speler).
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// Distance travelled between landings of the same shoe. At full speed each
// stance lasts 110 ms and the two feet together make 4.18 landings per second.
export const survivorRunStride = 3.35,
  survivorWalkStride = 1.53;
const xAxis = new T.Vector3(1, 0, 0);
const sides = ['L', 'R'];
const joints = [
  'waist',
  'pelvis',
  ...sides.flatMap((side) => ['legup', 'leglo', 'ikfoot', 'armup', 'armlo', 'ikhand'].map((joint) => joint + side)),
];

export function curve(phase, keys) {
  const end = keys.findIndex(([time]) => time > phase);
  if (end < 1) return keys[keys.length - 1][1];
  const [start, a, slopeA] = keys[end - 1];
  const [stop, b, slopeB] = keys[end];
  const width = stop - start,
    t = (phase - start) / width;
  const u = 1 - t;
  return u * u * ((1 + 2 * t) * a + t * width * slopeA) + t * t * ((3 - 2 * t) * b - u * width * slopeB);
}

// The flat stance segment moves backwards by exactly the actor's travel.
// Beyond toe-off the heel folds up before the knee brings the foot through.
const runReach= [
  [0, 0.32, -survivorRunStride],
  [0.23, 0.32 - 0.23 * survivorRunStride, -survivorRunStride],
  [0.34, -0.59, 0],
  [0.59, -0.23, 2.9],
  [0.84, 0.385, 0.85],
  [0.91, 0.415, 0],
  [1, 0.32, -survivorRunStride],
];
const runClearance= [
  [0, 0, 0],
  [0.23, 0, 0],
  [0.43, 0.29, 0.8],
  [0.54, 0.33, 0],
  [0.82, 0.095, -0.78],
  [1, 0, 0],
];
const runRoll= [
  [0, -0.13, 1.1],
  [0.075, 0, 0.4],
  [0.15, 0.12, 3.5],
  [0.29, 0.98, 3.1],
  [0.4, 1.15, 0],
  [0.61, 0.52, -4.5],
  [0.82, -0.19, -0.5],
  [0.9, -0.2, 0],
  [1, -0.13, 1.1],
];

// A brisk walk has a brief double-support period. The heel rolls onto a
// flat sole, then the toe stays down until the other foot has taken over.
const walkReach= [
  [0, 0.336, -survivorWalkStride],
  [0.54, 0.336 - 0.54 * survivorWalkStride, -survivorWalkStride],
  [0.61, -0.542, 0],
  [0.79, -0.054, 3.92],
  [0.95, 0.37, 0],
  [1, 0.336, -survivorWalkStride],
];
const walkClearance= [
  [0, 0, 0],
  [0.54, 0, 0],
  [0.67, 0.067, 0],
  [0.81, 0.058, -0.12],
  [1, 0, 0],
];
const walkRoll= [
  [0, -0.19, 1.15],
  [0.11, 0, 0],
  [0.33, 0, 0],
  [0.54, 0.59, 3.1],
  [0.63, 0.73, 0],
  [0.83, -0.045, -2.35],
  [0.94, -0.232, 0],
  [1, -0.19, 1.15],
];

function rotateTowards(bone, from, to) {
  const parent = bone.parent .getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
}

export function worldPosition(bone, target) {
  bone.position.copy(bone.parent .worldToLocal(target.clone()));
}

export function turnJoint(bone, axis, angle) {
  const parent = bone.parent .getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromAxisAngle(axis, angle);
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
}

function twist(bone, yaw) {
  turnJoint(bone, new T.Vector3(0, 1, 0), yaw);
}

// The hand controllers sit under the rig master. Capture the fitted pose
// before moving a shoulder, then restore it relative to the moving cuff.
function wristPose(forearm, hand) {
  const offset = forearm.worldToLocal(hand.getWorldPosition(new T.Vector3()));
  const grip = forearm
    .getWorldQuaternion(new T.Quaternion())
    .invert()
    .multiply(hand.getWorldQuaternion(new T.Quaternion()));
  return () => {
    worldPosition(hand, forearm.localToWorld(offset.clone()));
    hand.quaternion
      .copy(hand.parent .getWorldQuaternion(new T.Quaternion()).invert())
      .multiply(forearm.getWorldQuaternion(new T.Quaternion()))
      .multiply(grip);
  };
}

// Blending the independent controllers moves hands in a straight line
// while sleeves follow an arc. Fit the grip after mixing during a fade.
export function fitWrists(figure) {
  const fits = sides.map((side) =>
    wristPose(figure.getObjectByName('armlo' + side) , figure.getObjectByName('ikhand' + side) ),
  );
  return () => {
    for (const fit of fits) fit();
  };
}

// Over a heel-to-toe roll the lowest tread point has zero road velocity
// when the ankle moves forward by its height times the change in angle.
function shoeSupport(shoe, ankle) {
  const offsets= [];
  for (let i = 0; i < shoe.geometry.attributes.position.count; i++) {
    const v = shoe.localToWorld(shoe.getVertexPosition(i, new T.Vector3()));
    if (v.x > 0 === ankle.x > 0) offsets.push(v.sub(ankle));
  }
  const increment = 0.025,
    minAngle = -0.25;
  const heights= [],
    travel= [];
  for (let i = 0; i <= 60; i++) {
    const angle = minAngle + i * increment;
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let height = -Infinity;
    for (const v of offsets) height = Math.max(height, sin * v.z - cos * v.y);
    heights.push(height);
    travel.push(i === 0 ? 0 : travel[i - 1] + (increment * (heights[i - 1] + height)) / 2);
  }
  return (angle) => {
    const index = (angle - minAngle) / increment,
      i = Math.floor(index);
    return {
      height: T.MathUtils.lerp(heights[i], heights[i + 1], index - i),
      advance: T.MathUtils.lerp(travel[i], travel[i + 1], index - i) - travel[10],
    };
  };
}

// Measure the two links in the neutral pose. Preserve the joint's
// original local axis when it points toward the hand or shoe control.
export function limb(base, hinge, control) {
  const pos = (j) => j.getWorldPosition(new T.Vector3());
  const mid = pos(hinge),
    end = pos(control);
  return {
    base,
    hinge,
    control,
    upper: pos(base).distanceTo(mid),
    lower: mid.distanceTo(end),
    tip: end.sub(mid).applyQuaternion(hinge.getWorldQuaternion(new T.Quaternion()).invert()),
  };
}

export function fitLimb(chain, target, pole) {
  const { base, hinge, control, upper, lower, tip } = chain;
  const root = base.getWorldPosition(new T.Vector3()),
    mid = hinge.getWorldPosition(new T.Vector3());
  const forward = target.clone().sub(root);
  const distance = T.MathUtils.clamp(forward.length(), Math.abs(upper - lower) + 0.0001, upper + lower - 0.0001);
  forward.normalize();
  pole.addScaledVector(forward, -pole.dot(forward)).normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const bent = forward.multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)));
  rotateTowards(base, mid.sub(root), bent);
  rotateTowards(
    hinge,
    tip.clone().applyQuaternion(hinge.getWorldQuaternion(new T.Quaternion())),
    target.clone().sub(hinge.getWorldPosition(mid)),
  );
  worldPosition(control, target);
}

/** Solve at game scale once, then share the sampled tracks across walkers. */
export function survivorGait(source, idle, gait) {
  const run = gait === 'Run';
  const reach = run ? runReach : walkReach,
    clearance = run ? runClearance : walkClearance,
    roll = run ? runRoll : walkRoll;
  if (
    !(source.getObjectByName('CanvasCourtShoes') instanceof T.SkinnedMesh) ||
    !joints.every((name) => source.getObjectByName(name) instanceof T.Bone)
  )
    return;
  const rig = clone(source);
  rig.scale.setScalar(0.54);
  const mixer = new T.AnimationMixer(rig);
  mixer.clipAction(idle).play();
  mixer.update(0);
  rig.updateMatrixWorld(true);
  const joint = (name) => rig.getObjectByName(name) ;
  const pos = (bone) => bone.getWorldPosition(new T.Vector3());
  const waist = joint('waist'),
    pelvis = joint('pelvis');
  const legs = sides.map((side) => {
    const thigh = joint('legup' + side),
      shin = joint('leglo' + side),
      control = joint('ikfoot' + side);
    const ankle = pos(control);
    const shoe = joint('CanvasCourtShoes');
    return { ...limb(thigh, shin, control), ankle, support: shoeSupport(shoe, ankle) };
  });
  const arms = sides.map((side) => {
    const shoulder = joint('armup' + side),
      elbow = joint('armlo' + side),
      hand = joint('ikhand' + side);
    return { shoulder, elbow, hand, fit: wristPose(elbow, hand) };
  });
  const driven = [
    waist,
    pelvis,
    joint('neck'),
    ...legs.flatMap((leg) => [leg.base, leg.hinge, leg.control]),
    ...arms.flatMap(({ shoulder, elbow, hand }) => [shoulder, elbow, hand]),
  ];
  const states = driven.map((bone) => ({
    bone,
    position: bone.position.clone(),
    rotation: bone.quaternion.clone(),
    origin: pos(bone),
    positions: [],
    rotations: [],
  }));
  const times = [];
  for (let frame = 0; frame <= 48; frame++) {
    const phase = (frame % 48) / 48;
    times.push(frame / 48);
    for (const { bone, position, rotation } of states) {
      bone.position.copy(position);
      bone.quaternion.copy(rotation);
    }
    const wave = Math.PI * 2 * phase;
    const transfer = Math.sin(wave + (run ? 0.65 : 0));
    const offset = run
      ? new T.Vector3(0.013 * transfer, -0.12 - 0.035 * Math.cos(2 * wave - 1.4), 0.032)
      : new T.Vector3(0.028 * transfer, -0.061 - 0.033 * Math.cos(2 * wave - 0.48), 0.004);
    for (const state of states.slice(0, 2)) worldPosition(state.bone, state.origin.clone().add(offset));
    // The advancing hip rotates opposite the shoulders. Counter-rotate
    // the neck so the eyes stay on the path through the weight transfer.
    const lead = Math.cos(wave + (run ? 0.47 : -0.12));
    const yaw = (run ? 0.15 : 0.096) * lead;
    const pitch = run ? 0.214 + 0.025 * Math.cos(2 * wave) : 0.064 + 0.011 * Math.cos(2 * wave);
    twist(pelvis, -(run ? 0.104 : 0.115) * lead);
    twist(waist, yaw);
    turnJoint(waist, xAxis, pitch);
    turnJoint(waist, new T.Vector3(0, 0, 1), -0.022 * transfer);
    twist(joint('neck'), -0.82 * yaw);
    turnJoint(joint('neck'), xAxis, -0.74 * pitch);
    for (const [i, { shoulder, elbow, fit }] of arms.entries()) {
      const swing = (i ? -1 : 1) * Math.cos(wave + (run ? 0.36 : -0.26));
      turnJoint(shoulder, xAxis, run ? 0.09 + 0.656 * swing : 0.056 + 0.335 * swing);
      turnJoint(elbow, xAxis, run ? -1.21 + 0.18 * swing : -0.157 + 0.112 * swing);
      fit();
    }
    for (const [index, leg] of legs.entries()) {
      const p = (phase + index * 0.5) % 1;
      const angle = curve(p, roll);
      const { height, advance } = leg.support(angle);
      const ankle = new T.Vector3(
        leg.ankle.x * (run ? 0.66 : 0.75),
        curve(p, clearance) + height,
        curve(p, reach) + advance,
      );
      fitLimb(leg, ankle, new T.Vector3(0, 0, 1));
      const parent = leg.control.parent .getWorldQuaternion(new T.Quaternion());
      leg.control.quaternion.premultiply(
        parent.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(xAxis, angle)).multiply(parent),
      );
    }
    for (const state of states) {
      state.positions.push(...state.bone.position.toArray());
      state.rotations.push(...state.bone.quaternion.toArray());
    }
  }
  const tracks= [];
  for (const { bone, positions, rotations } of states) {
    tracks.push(new T.VectorKeyframeTrack(bone.name + '.position', times, positions));
    tracks.push(new T.QuaternionKeyframeTrack(bone.name + '.quaternion', times, rotations));
  }
  // Keep the idle take's bind offsets on the rest of the independently
  // exported controls. The runtime still poses the grip and gaze after mixing.
  const animated = new Set(tracks.map((track) => track.name));
  for (const track of idle.tracks) {
    if (animated.has(track.name)) continue;
    const rest = track.clone();
    rest.times = new Float32Array([0]);
    rest.values = track.values.slice(0, track.getValueSize());
    tracks.push(rest);
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(rig);
  return new T.AnimationClip(gait, 1, tracks);
}