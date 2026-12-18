// Houding van het Kenney-spelerpersonage in het harnas en op het longboard (GTA Grunn).
// Leuven (leuven.site, MIT) stuurt hun eigen personage met gebakken standen; hier zetten we dezelfde doelen met IK
// op het Kenney-skelet, ná de mixer van src/character.js:
// - harnas: flyingPose(wing) uit lib/wingMotion.js (heup, kanteling, draai, hand- en voetdoelen in pilootruimte);
// - board: de gemengde stand (flex/drive/carve) uit lib/boardStance.js, voeten vast op het dek (goofy/regular: links voor).
// Pilootruimte Leuven: piloot kijkt naar +Z, links = +X. onFoot.group kijkt naar −Z: (x, y, z) → (−x, y, −z).
import * as THREE from 'three';
import { flyingPose } from './lib/wingMotion.js';
import { blendStance } from './lib/boardStance.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function rig(model) {
  const bone = (n) => model.getObjectByName(n);
  const need = ['Hips', 'Spine', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot',
    'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  if (!need.every(bone)) return null;
  const wpos = (n) => bone(n).getWorldPosition(v3());
  const qWorld = (o) => o.getWorldQuaternion(new THREE.Quaternion());
  const rotateWorld = (b, q) => { b.quaternion.copy(qWorld(b.parent).invert().multiply(q.clone().multiply(qWorld(b)))); b.updateMatrixWorld(true); };
  const aim = (b, from, to) => rotateWorld(b, new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()));
  // twee-botten-IK (zoals de ruiter in src/horse.js)
  function twoBone(rootN, midN, endN, target, pole) {
    const A = wpos(rootN), Bm = wpos(midN), C = wpos(endN);
    const l1 = A.distanceTo(Bm), l2 = Bm.distanceTo(C);
    const d = Math.min(Math.max(A.distanceTo(target), 1e-4), (l1 + l2) * 0.999);
    const dir = target.clone().sub(A).normalize();
    const pd = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const ang = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const Bt = A.clone().add(dir.clone().multiplyScalar(Math.cos(ang) * l1).add(pd.multiplyScalar(Math.sin(ang) * l1)));
    aim(bone(rootN), Bm.clone().sub(A), Bt.sub(A));
    const B2 = wpos(midN), C2 = wpos(endN);
    aim(bone(midN), C2.clone().sub(B2), target.clone().sub(B2));
  }
  return { bone, wpos, rotateWorld, twoBone };
}

/** Zoek het geladen FBX-model in onFoot.group (de procedurele fallback heeft geen botten). */
export function riderModel(group) {
  for (const c of group.children) if (c.visible && c.getObjectByName?.('Hips')) return c;
  return null;
}

export function createRiderPose() {
  let cached = null, r = null, rest = null;
  const q = new THREE.Quaternion();
  const axis = v3();
  function prepare(group) {
    const model = riderModel(group);
    if (!model) return null;
    if (model !== cached) { release(); cached = model; r = rig(model); rest = { x: model.position.x, z: model.position.z }; }
    if (!r) return null;
    group.updateMatrixWorld(true);
    // welke kant is 'Left' in groepsruimte? (Kenney staat 180° gedraaid in de groep)
    const hipL = group.worldToLocal(r.wpos('LeftUpLeg'));
    return { model, flip: hipL.x > 0 ? -1 : 1 };
  }
  function release() {
    if (cached && rest) { cached.position.x = rest.x; cached.position.z = rest.z; }
  }
  const G = (group, x, y, z) => group.localToWorld(v3(x, y, z));
  const groupAxis = (group, x, y, z) => axis.set(x, y, z).applyQuaternion(group.getWorldQuaternion(q)).normalize();
  return {
    /** Modelverschuiving van het board ongedaan maken (weer lopen of vliegen). */
    release,
    /** Piloot in het harnas: wing = [bank, pitch, swing, tilt, brake, tuck]. */
    harness(group, wing) {
      const p = prepare(group);
      if (!p) return;
      const pose = flyingPose(wing);
      // romp: kanteling om de dwarsas (Leuven +X = hier −X) en draai om de lengteas
      r.rotateWorld(r.bone('Spine'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, -1, 0, 0).clone(), pose.pitch));
      r.rotateWorld(r.bone('Spine'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, 0, 1, 0).clone(), pose.twist));
      for (const side of [1, -1]) {
        const name = (side * p.flip > 0) ? 'Left' : 'Right';
        const goal = pose.goal(side);
        const foot = G(group, -goal.foot.x, goal.foot.y + pose.hip.y, -goal.foot.z);
        r.twoBone(`${name}UpLeg`, `${name}Leg`, `${name}Foot`, foot, groupAxis(group, 0, 0.3, -1).clone());
        const hand = G(group, -goal.hand.x, goal.hand.y, -goal.hand.z);
        r.twoBone(`${name}Arm`, `${name}ForeArm`, `${name}Hand`, hand, groupAxis(group, -side * 0.6, -0.6, 0.5).clone());
      }
    },
    /** Rijder op het board; group staat al op het dek (src/longboard.js) en kijkt dwars (travel = groep −X). */
    board(group, weights) {
      const p = prepare(group);
      if (!p) return;
      const { flex, drive, carve } = blendStance(weights);
      // door de knieën: het hele model zakt, de voeten blijven via IK op het dek
      p.model.position.y -= 0.15 * flex;
      p.model.position.x = rest.x - 0.05 * drive; // gewicht naar de neus bij optrekken, naar achteren bij remmen
      p.model.position.z = rest.z + 0.07 * carve; // hielkant (+carve = links = groep +Z) of teenkant
      p.model.updateMatrixWorld(true);
      r.rotateWorld(r.bone('Spine'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, 0, 0, 1).clone(), 0.18 * drive));
      r.rotateWorld(r.bone('Spine'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, 1, 0, 0).clone(), -(0.12 + 0.22 * flex) + 0.25 * carve)); // + = achterover (hielkant)
      r.rotateWorld(r.bone('Spine'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, 0, 1, 0).clone(), 0.3));
      r.rotateWorld(r.bone('Head'), new THREE.Quaternion().setFromAxisAngle(groupAxis(group, 0, 1, 0).clone(), 0.85));
      for (const front of [true, false]) {
        const side = front ? 1 : -1; // Leuven-links = voorvoet (regular)
        const name = (side * p.flip > 0) ? 'Left' : 'Right';
        const foot = G(group, front ? -0.24 : 0.25, 0.085, front ? -0.02 : 0.03);
        r.twoBone(`${name}UpLeg`, `${name}Leg`, `${name}Foot`, foot, groupAxis(group, 0, 0.2, -1).clone());
        const hand = G(group, front ? -0.5 : 0.52, 1.02 - 0.12 * flex, front ? -0.12 : 0.06);
        r.twoBone(`${name}Arm`, `${name}ForeArm`, `${name}Hand`, hand, groupAxis(group, 0, -1, 0.4).clone());
      }
    },
  };
}
