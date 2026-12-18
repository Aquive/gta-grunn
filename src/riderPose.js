// Houdingen van het spelerfiguur in het harnas, op het longboard, aan de tokkelbaan en op de fiets (GTA Grunn).
// Leuven (leuven.site, MIT) stuurt hun eigen personage met gebakken standen; hier zetten we dezelfde doelen met IK
// ná de mixer van src/character.js, op beide skeletten (lib/skeletonMap.js): survivor.glb (standaard) en Kenney (`?mensen=0`).
// - harnas: flyingPose(wing) uit lib/wingMotion.js (heup, kanteling, draai, hand- en voetdoelen in pilootruimte);
// - tokkelbaan: hangingPose uit lib/zipMotion.js (handen aan het handvat, benen licht gebogen naar voren);
// - board: de gemengde stand (flex/drive/carve) uit lib/boardStance.js, voeten vast op het dek (goofy/regular: links voor);
// - fiets: zithouding uit lib/bikeSeat.js (heup op het zadel, handen aan het stuur, voeten op de pedalen in de crankfase).
// Pilootruimte Leuven: piloot kijkt naar +Z, links = +X. onFoot.group kijkt naar −Z: (x, y, z) → (−x, y, −z).
// Valkuil: de survivor-Idle animeert ikfoot, leglo, waist en head niet; de mixer zet die dus niet elk frame terug. Elke
// houding begint daarom met `begin()`: botten die sinds de vorige houding niet door de mixer zijn aangeraakt (nog precies
// de waarde die wij schreven), gaan terug naar hun waarde van vóór die houding.
import * as THREE from 'three';
import { flyingPose } from './lib/wingMotion.js';
import { blendStance } from './lib/boardStance.js';
import { detectSkeleton, LIMB_ROLES } from './lib/skeletonMap.js';
import { seatHip, seatLean, grip, pedalFoot } from './lib/bikeSeat.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const qWorld = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const wpos = (o) => o.getWorldPosition(v3());

/** Bind-pose (wereld) per bot uit het eerste skin dat het bot kent; leeg als het model geen skin heeft. */
function bindPoses(model) {
  const out = new Map();
  model.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    node.skeleton.bones.forEach((b, i) => { if (!out.has(b)) out.set(b, node.skeleton.boneInverses[i].clone().invert()); });
  });
  return out;
}

/** Rig voor één geladen model (gedeeld tussen alle houdingen: zie `begin`). */
function makeRig(model, skel) {
  const get = (n) => model.getObjectByName(n);
  const spine = get(skel.spine), head = get(skel.head), hips = get(skel.hips);
  const limbs = { L: {}, R: {} };
  for (const side of ['L', 'R']) for (const role of LIMB_ROLES) limbs[side][role] = get(skel.limb(role, side));
  const bones = [spine, head, hips, ...['L', 'R'].flatMap((s) => LIMB_ROLES.map((r) => limbs[s][r]))];
  const bind = bindPoses(model);
  const _m = new THREE.Matrix4(), _p = v3();
  // losse uiteinden (survivor): lengte van het onderste bot (lokale +Y) en de rusthoek van de hand t.o.v. de onderarm
  const len = { L: {}, R: {} }, handRel = {};
  if (skel.detached) {
    for (const side of ['L', 'R']) {
      for (const [lo, end] of [['leg', 'foot'], ['foreArm', 'hand']]) {
        const a = bind.get(limbs[side][lo]), e = bind.get(limbs[side][end]);
        len[side][lo] = a && e ? _p.setFromMatrixPosition(e).applyMatrix4(_m.copy(a).invert()).y : 0.4;
      }
      const a = bind.get(limbs[side].foreArm), e = bind.get(limbs[side].hand);
      handRel[side] = a && e ? new THREE.Quaternion().setFromRotationMatrix(_m.copy(a).invert().multiply(e)) : null;
    }
  }
  // pre = waarde vóór onze vorige houding, last = wat we toen schreven
  const pre = new Map(), last = new Map();
  const rotateWorld = (b, q) => { b.quaternion.copy(qWorld(b.parent).invert().multiply(q.clone().multiply(qWorld(b)))); b.updateMatrixWorld(true); };
  const aim = (b, from, to) => rotateWorld(b, new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()));
  const setWorldPosition = (o, w) => { o.parent.updateMatrixWorld(true); o.position.copy(o.parent.worldToLocal(w.clone())); o.updateMatrixWorld(true); };
  const setWorldQuaternion = (o, q) => { o.quaternion.copy(qWorld(o.parent).invert().multiply(q)); o.updateMatrixWorld(true); };
  const KIND = { leg: ['upLeg', 'leg', 'foot'], arm: ['arm', 'foreArm', 'hand'] };
  /** Uiteinde van de keten (enkel/pols) in wereldruimte. */
  function tip(side, kind) {
    const [, lo, end] = KIND[kind];
    return skel.detached ? limbs[side][lo].localToWorld(v3(0, len[side][lo], 0)) : wpos(limbs[side][end]);
  }
  return {
    skel, model, limbs, spine, head, hips, rotateWorld, tip,
    /**
     * Botten die de mixer sinds onze vorige houding niet opnieuw heeft gezet (nog precies onze waarde) terug naar hun waarde
     * van vóór die houding; anders stapelen draaiingen op. De mixer schrijft een bot alleen als zijn waarde verandert
     * (PropertyMixer), dus ook geanimeerde botten blijven soms staan (stilstaande clip, pauze).
     */
    begin() {
      for (const b of bones) {
        const l = last.get(b), r = pre.get(b);
        if (!l || !r) continue;
        if (b.quaternion.equals(l.q)) b.quaternion.copy(r.q);
        if (b.position.equals(l.p)) b.position.copy(r.p);
      }
      last.clear();
      for (const b of bones) pre.set(b, { p: b.position.clone(), q: b.quaternion.clone() });
      model.updateMatrixWorld(true);
    },
    end() { for (const b of bones) last.set(b, { p: b.position.clone(), q: b.quaternion.clone() }); },
    /** Lengtes in wereldmaten (m): bovenbeen + onderbeen, bovenarm + onderarm. */
    lengths(side) {
      const l = limbs[side];
      return {
        leg: wpos(l.upLeg).distanceTo(wpos(l.leg)) + wpos(l.leg).distanceTo(tip(side, 'leg')),
        arm: wpos(l.arm).distanceTo(wpos(l.foreArm)) + wpos(l.foreArm).distanceTo(tip(side, 'arm')),
      };
    },
    /**
     * Twee-botten-IK (zoals de ruiter in src/horse.js). `footTilt` (rad, + = tenen omlaag om `lateral`) alleen voor een
     * losse voet; een losse hand draait mee met de onderarm (rusthoek uit de bind-pose).
     */
    solve(side, kind, target, pole, { footTilt = 0, lateral = null } = {}) {
      const [upR, loR, endR] = KIND[kind];
      const up = limbs[side][upR], lo = limbs[side][loR], end = limbs[side][endR];
      const A = wpos(up), Bm = wpos(lo), C = tip(side, kind);
      const l1 = A.distanceTo(Bm), l2 = Bm.distanceTo(C);
      const d = Math.min(Math.max(A.distanceTo(target), 1e-4), (l1 + l2) * 0.999);
      const dir = target.clone().sub(A).normalize();
      const pd = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
      const ang = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
      const Bt = A.clone().add(dir.clone().multiplyScalar(Math.cos(ang) * l1).add(pd.multiplyScalar(Math.sin(ang) * l1)));
      aim(up, Bm.clone().sub(A), Bt.sub(A));
      const B2 = wpos(lo);
      aim(lo, tip(side, kind).sub(B2), target.clone().sub(B2));
      if (!skel.detached) return;
      // controller (ikfoot/ikhand) naar het nieuwe uiteinde; de hand volgt de onderarm, de voet houdt zijn stand (+ kanteling)
      if (kind === 'arm' && handRel[side]) setWorldQuaternion(end, qWorld(lo).multiply(handRel[side]));
      else if (kind === 'leg' && footTilt && lateral) setWorldQuaternion(end, new THREE.Quaternion().setFromAxisAngle(lateral, -footTilt).multiply(qWorld(end)));
      setWorldPosition(end, tip(side, kind));
    },
  };
}

const rigs = new WeakMap();

function rigOf(model) {
  if (!rigs.has(model)) {
    const skel = detectSkeleton((n) => !!model.getObjectByName(n));
    rigs.set(model, skel ? makeRig(model, skel) : null);
  }
  return rigs.get(model);
}

/** Zoek het geladen, geriggde model in onFoot.group (de procedurele fallback heeft geen botten). */
export function riderModel(group) {
  for (const c of group.children) {
    if (c.visible && c.getObjectByName && rigOf(c)) return c;
  }
  return null;
}

export function createRiderPose() {
  let posed = null; // model waarop deze houding nu staat (voor release)
  const q = new THREE.Quaternion();
  const G = (group, x, y, z) => group.localToWorld(v3(x, y, z));
  const groupAxis = (group, x, y, z) => v3(x, y, z).applyQuaternion(group.getWorldQuaternion(q)).normalize();
  const turn = (r, b, axis, angle) => r.rotateWorld(b, new THREE.Quaternion().setFromAxisAngle(axis, angle));
  function prepare(group) {
    const model = riderModel(group);
    const r = model && rigOf(model);
    if (!r) return null;
    if (posed && posed !== model) release();
    posed = model;
    model.userData.riderRest ??= { x: model.position.x, z: model.position.z };
    r.begin();
    group.updateMatrixWorld(true);
    // welke botzijde ligt aan groep +x? (beide figuren staan 180° gedraaid in de groep)
    const plusX = group.worldToLocal(wpos(r.limbs.L.upLeg)).x > 0 ? 'L' : 'R';
    const minusX = plusX === 'L' ? 'R' : 'L';
    /** Botzijde bij groepszijde sx (+1 = groep +x = rechts van de kijkrichting). */
    const at = (sx) => (sx > 0 ? plusX : minusX);
    return { r, model, at, rest: model.userData.riderRest };
  }
  function release() {
    if (!posed) return;
    const rest = posed.userData.riderRest;
    if (rest) { posed.position.x = rest.x; posed.position.z = rest.z; }
    rigOf(posed)?.begin();
    posed = null;
  }
  /** Harnas en tokkelbaan: zelfde pilootruimte (Leuven-links = side +1 = groep −x). */
  function pilot(group, pose) {
    const p = prepare(group);
    if (!p) return;
    const { r } = p;
    turn(r, r.spine, groupAxis(group, -1, 0, 0), pose.pitch);
    turn(r, r.spine, groupAxis(group, 0, 1, 0), pose.twist);
    const lateral = groupAxis(group, 1, 0, 0).clone();
    for (const side of [1, -1]) {
      const name = p.at(-side);
      const goal = pose.goal(side);
      const foot = G(group, -goal.foot.x, goal.foot.y + pose.hip.y, -goal.foot.z);
      r.solve(name, 'leg', foot, groupAxis(group, 0, 0.3, -1).clone(), { footTilt: goal.tilt ?? 0, lateral });
      const hand = G(group, -goal.hand.x, goal.hand.y, -goal.hand.z);
      r.solve(name, 'arm', hand, groupAxis(group, -side * 0.6, -0.6, 0.5).clone());
    }
    r.end();
  }
  return {
    /** Modelverschuiving en botten terug (weer lopen); doet niets als deze houding niet actief is. */
    release,
    /** Piloot in het harnas: wing = [bank, pitch, swing, tilt, brake, tuck]. */
    harness(group, wing) { pilot(group, flyingPose(wing)); },
    /** Aan de tokkelbaan hangen: pose = hangingPose(motion) uit lib/zipMotion.js. */
    hang(group, pose) { pilot(group, pose); },
    /** Rijder op het board; group staat al op het dek (src/longboard.js) en kijkt dwars (travel = groep −X). */
    board(group, weights) {
      const p = prepare(group);
      if (!p) return;
      const { r, model, rest } = p;
      const { flex, drive, carve } = blendStance(weights);
      // door de knieën: het hele model zakt, de voeten blijven via IK op het dek
      model.position.y -= 0.15 * flex;
      model.position.x = rest.x - 0.05 * drive; // gewicht naar de neus bij optrekken, naar achteren bij remmen
      model.position.z = rest.z + 0.07 * carve; // hielkant (+carve = links = groep +Z) of teenkant
      model.updateMatrixWorld(true);
      turn(r, r.spine, groupAxis(group, 0, 0, 1), 0.18 * drive);
      turn(r, r.spine, groupAxis(group, 1, 0, 0), -(0.12 + 0.22 * flex) + 0.25 * carve); // + = achterover (hielkant)
      turn(r, r.spine, groupAxis(group, 0, 1, 0), 0.3);
      turn(r, r.head, groupAxis(group, 0, 1, 0), 0.85);
      // Kenney houdt de armen gespreid op schouderhoogte (schouder 1,04 m, de oude stand); survivor (schouder 1,46 m) laat
      // ze schuin naar beneden hangen: dezelfde doelen geschaald met zijn heuphoogte / 0,9 (≈ 0,86)
      const hipY = group.worldToLocal(wpos(r.limbs.L.upLeg)).y + 0.15 * flex;
      const size = r.skel.id === 'kenney' ? 1 : Math.min(1, Math.max(0.7, hipY / 0.9));
      for (const front of [true, false]) {
        const name = p.at(front ? -1 : 1); // Leuven-links = voorvoet (regular) = groep −x
        const foot = G(group, front ? -0.24 : 0.25, 0.085, front ? -0.02 : 0.03);
        r.solve(name, 'leg', foot, groupAxis(group, 0, 0.2, -1).clone());
        const hand = G(group, (front ? -0.5 : 0.52) * size, (1.02 - 0.12 * flex) * size, (front ? -0.12 : 0.06) * size);
        r.solve(name, 'arm', hand, groupAxis(group, 0, -1, 0.4).clone());
      }
      r.end();
    },
    /**
     * Op de fiets (src/rideBike.js): group staat op de grond onder de trapas en kijkt langs de fiets (−z).
     * crank = bike.crank (fase, groeit met de afgelegde weg), steer = stuurhoek (+ = links), lean = extra voorover (rad).
     */
    bike(group, { crank = 0, steer = 0, lean = 0 } = {}) {
      const p = prepare(group);
      if (!p) return;
      const { r, model, rest } = p;
      model.position.x = rest.x; model.position.z = rest.z;
      model.updateMatrixWorld(true);
      const local = (o) => group.worldToLocal(wpos(o));
      const L = r.lengths('L'), R = r.lengths('R');
      const legLen = Math.min(L.leg, R.leg), armLen = Math.min(L.arm, R.arm);
      const hip = local(r.limbs.L.upLeg).add(local(r.limbs.R.upLeg)).multiplyScalar(0.5);
      const seat = seatHip(legLen);
      model.position.x -= hip.x; model.position.y += seat.y - hip.y; model.position.z += seat.z - hip.z;
      model.updateMatrixWorld(true);
      const shoulder = local(r.limbs.L.arm).add(local(r.limbs.R.arm)).multiplyScalar(0.5);
      const pivot = local(r.spine);
      const bend = seatLean({ hipY: seat.y, hipZ: seat.z, shoulderUp: shoulder.y - seat.y, pivotUp: pivot.y - seat.y, armLen });
      turn(r, r.spine, groupAxis(group, -1, 0, 0), bend + lean);
      turn(r, r.head, groupAxis(group, -1, 0, 0), -0.7 * (bend + lean)); // blik vooruit
      turn(r, r.head, groupAxis(group, 0, 1, 0), 0.6 * steer); // kijkt de bocht in
      const lateral = groupAxis(group, 1, 0, 0).clone();
      for (const sx of [1, -1]) {
        const name = p.at(sx);
        const g = grip(sx, steer);
        r.solve(name, 'arm', G(group, g.x, g.y + 0.03, g.z + 0.06), groupAxis(group, sx * 0.8, -0.25, 0.5).clone());
        const f = pedalFoot(sx, crank);
        r.solve(name, 'leg', G(group, f.target.x, f.target.y, f.target.z), groupAxis(group, sx * 0.12, 0.25, -1).clone(), { footTilt: f.pitch, lateral });
      }
      r.end();
    },
  };
}
