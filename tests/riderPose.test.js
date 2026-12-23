// Rijdershoudingen op beide spelerskeletten (src/riderPose.js, lib/skeletonMap.js, lib/bikeSeat.js): het echte
// survivor.glb (standaard) en Kenney characterMedium.fbx (`?mensen=0`) in node geladen, met hun Idle-clip in de mixer.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { survivor, kenney, scene } from './riderFigures.js';
import { createRiderPose, riderModel } from '../src/riderPose.js';
import { SKELETONS, detectSkeleton, requiredBones } from '../src/lib/skeletonMap.js';
import { pedalFoot, grip, seatHip } from '../src/lib/bikeSeat.js';
import { hangingPose } from '../src/lib/zipMotion.js';
import { airborneWing } from '../src/lib/wingMotion.js';

const W = (o) => o.getWorldPosition(new THREE.Vector3());
const G = (group, p) => group.localToWorld(new THREE.Vector3(p.x, p.y, p.z));
const tipOf = (model, skel, side, kind) => {
  const name = skel.limb(kind === 'leg' ? 'foot' : 'hand', side);
  return W(model.getObjectByName(name));
};
/** Botzijde die aan groep +x ligt. */
const plusX = (group, model, skel) => (group.worldToLocal(W(model.getObjectByName(skel.limb('upLeg', 'L')))).x > 0 ? 'L' : 'R');
const at = (px, sx) => (sx > 0 ? px : px === 'L' ? 'R' : 'L');

// elke test een vers geladen figuur (de houding bewaart rust- en IK-toestand op het model)
const load = { survivor, kenney: async () => kenney() };
const figures = {};
beforeAll(async () => { figures.survivor = await survivor(); figures.kenney = kenney(); });

describe('skeletonMap', () => {
  it('herkent beide geladen skeletten en vindt alle rollen', () => {
    for (const key of ['survivor', 'kenney']) {
      const { model } = figures[key];
      const skel = detectSkeleton((n) => !!model.getObjectByName(n));
      expect(skel?.id).toBe(key);
      for (const n of requiredBones(skel)) expect(model.getObjectByName(n), n).toBeTruthy();
    }
    expect(detectSkeleton(() => false)).toBeNull();
    expect(SKELETONS.survivor.limb('foot', 'R')).toBe('ikfootR');
    expect(SKELETONS.kenney.limb('foreArm', 'L')).toBe('LeftForeArm');
  });
});

for (const key of ['survivor', 'kenney']) {
  describe(`riderPose op ${key}`, () => {
    const skel = SKELETONS[key];

    it('fiets: handen aan het stuur, voeten op de pedalen, heup op het zadel, over een hele trapslag', async () => {
      const { group, model, step } = scene(await load[key]());
      const pose = createRiderPose();
      expect(riderModel(group)).toBe(model);
      const px = plusX(group, model, skel);
      for (let i = 0; i < 12; i++) {
        const crank = (i / 12) * Math.PI * 2, steer = 0.6 * Math.sin(i); // tot BIKE_FIT.maxSteer (lib/cycling.js: ~34° bij lage snelheid)
        step();
        pose.bike(group, { crank, steer });
        for (const sx of [1, -1]) {
          const side = at(px, sx);
          const f = pedalFoot(sx, crank).target;
          const ankle = key === 'survivor' ? tipOf(model, skel, side, 'leg') : W(model.getObjectByName(skel.limb('foot', side)));
          // Kenney (been 0,53 m) haalt het pedaal alleen in de bovenste helft van de slag
          expect(ankle.distanceTo(G(group, f)), `${key} enkel ${side} @${i}`).toBeLessThan(key === 'survivor' ? 0.06 : 0.25);
          const g = grip(sx, steer);
          const wrist = W(model.getObjectByName(skel.limb('hand', side)));
          expect(wrist.distanceTo(G(group, { x: g.x, y: g.y + 0.03, z: g.z + 0.06 })), `${key} pols ${side} @${i}`).toBeLessThan(0.08);
        }
        // heup boven het zadel, iets erachter
        const hipL = group.worldToLocal(W(model.getObjectByName(skel.limb('upLeg', 'L'))));
        const hipR = group.worldToLocal(W(model.getObjectByName(skel.limb('upLeg', 'R'))));
        const hip = hipL.add(hipR).multiplyScalar(0.5);
        expect(Math.abs(hip.x)).toBeLessThan(0.01);
        expect(hip.y).toBeGreaterThan(0.9);
        expect(hip.y).toBeLessThan(1.06);
      }
    });

    it('houdingen stapelen niet op over frames (ook botten zonder Idle-spoor)', async () => {
      const { group, model, step } = scene(await load[key]());
      const pose = createRiderPose();
      const spine = model.getObjectByName(skel.spine), head = model.getObjectByName(skel.head);
      const snap = () => [spine, head, model.getObjectByName(skel.limb('foot', 'L'))].map((b) => b.getWorldQuaternion(new THREE.Quaternion()));
      const cases = [
        ['bike', () => pose.bike(group, { crank: 1, steer: 0.1 })],
        ['board', () => pose.board(group, { coast: 0.6, carveLeft: 0.4 })],
        ['harness', () => pose.harness(group, [0.1, 0, 0, 0, 0.3, 1])],
        ['hang', () => pose.hang(group, hangingPose({ swing: 0.2, tuck: 1, pitch: 0.1 }))],
      ];
      for (const [name, apply] of cases) {
        step(0); apply(); const a = snap();
        for (let i = 0; i < 20; i++) { step(0); apply(); }
        const b = snap();
        // componentsgewijs: wereldkwaternionen uit een matrix met schaal zijn niet precies eenheid (angleTo is dan onbetrouwbaar)
        for (let k = 0; k < a.length; k++) expect(Math.max(...a[k].toArray().map((v, i) => Math.abs(v - b[k].toArray()[i]))), `${key} ${name} bot ${k}`).toBeLessThan(1e-5);
      }
    });

    it('board: voeten op het dek; harnas en tokkelbaan: voeten op hun doel', async () => {
      const { group, model, step } = scene(await load[key]());
      const pose = createRiderPose();
      const px = plusX(group, model, skel);
      step(); pose.board(group, { coast: 1 });
      for (const front of [true, false]) {
        const side = at(px, front ? -1 : 1);
        const ankle = key === 'survivor' ? tipOf(model, skel, side, 'leg') : W(model.getObjectByName(skel.limb('foot', side)));
        expect(ankle.distanceTo(G(group, { x: front ? -0.24 : 0.25, y: 0.085, z: front ? -0.02 : 0.03 }))).toBeLessThan(0.03);
      }
      const hp = hangingPose({ swing: 0, tuck: 1, pitch: 0 });
      step(); pose.hang(group, hp);
      for (const side of [1, -1]) {
        const goal = hp.goal(side), name = at(px, -side);
        const foot = W(model.getObjectByName(skel.limb('foot', name)));
        expect(foot.distanceTo(G(group, { x: -goal.foot.x, y: goal.foot.y + hp.hip.y, z: -goal.foot.z })), `hang voet ${name}`).toBeLessThan(0.03);
        const hand = W(model.getObjectByName(skel.limb('hand', name)));
        const target = G(group, { x: -goal.hand.x, y: goal.hand.y, z: -goal.hand.z });
        // handvat boven het hoofd (Leuvense maten): binnen bereik bij survivor; Kenney (arm 0,46 m) strekt zich ernaar uit
        expect(hand.distanceTo(target), `hang hand ${name}`).toBeLessThan(key === 'survivor' ? 0.03 : 0.45);
      }
      step(); pose.harness(group, [...airborneWing]);
      const foot = W(model.getObjectByName(skel.limb('foot', 'L')));
      expect(group.worldToLocal(foot).y).toBeGreaterThan(0.25); // zittend in de gordel: voeten omhoog
    });

    it('release zet het model en de botten zonder Idle-spoor terug', async () => {
      const { group, model, step } = scene(await load[key]());
      const pose = createRiderPose();
      step();
      const x0 = model.position.x, z0 = model.position.z;
      const spine = model.getObjectByName(skel.spine);
      const q0 = spine.quaternion.clone();
      pose.bike(group, { crank: 0.5 });
      expect(model.position.z).not.toBeCloseTo(z0, 3);
      pose.release();
      expect(model.position.x).toBeCloseTo(x0, 6);
      expect(model.position.z).toBeCloseTo(z0, 6);
      step(0);
      expect(Math.max(...spine.quaternion.toArray().map((v, i) => Math.abs(v - q0.toArray()[i])))).toBeLessThan(1e-6);
      pose.release(); // tweede keer: niets
      const other = createRiderPose();
      other.release(); // nooit gebruikt: niets
      expect(model.position.x).toBeCloseTo(x0, 6);
    });
  });
}

describe('seatHip', () => {
  it('kort been zakt dieper in het zadel dan een lang been', () => {
    expect(seatHip(0.74).y).toBeLessThan(seatHip(0.86).y);
    expect(seatHip(0.74).y).toBeGreaterThan(0.93); // survivor: heupgewricht ongeveer op zadelhoogte
    expect(seatHip(1.2).y).toBeCloseTo(0.966 + 0.075, 5);
    expect(seatHip(0.5).y).toBeCloseTo(0.966 - 0.06, 5); // Kenney zakt niet door het zadel
  });
});
