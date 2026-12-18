// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/wingMotion.ts, aangepast voor GTA Grunn
// (TS → JS; brakeTarget geeft een THREE.Vector3 zoals het origineel).
import { MathUtils, Vector3 } from 'three';

/** Wing = [bank, pitch, swing, tilt, brake, tuck] (shared/presence.ts in leuven.site). */
export const airborneWing = [0, 0, 0, 0, 0, 1];
const { clamp, damp, smoothstep } = MathUtils;

// Model the seat as a damped pendulum. Keep the physics clock and
// vertical speed of the flight, including roof clearance and thermals.
export function wingMotion() {
  const pose = [...airborneWing];
  let rollRate = 0,
    nodRate = 0;
  return {
    pose,
    launch() {
      pose.splice(0, 6, 0, -0.055, 0, 0, 0.2, 0);
      rollRate = nodRate = 0;
    },
    step(dt, bank, vertical, speed, altitude, landing) {
      const flare = landing ? 1 - smoothstep(altitude, 0, 4.2) : 0;
      const pitch = clamp(0.015 * vertical - 0.012 * (speed - 11) + 0.24 * flare, -0.22, 0.26);
      const brake = clamp(0.27 - 0.047 * (speed - 11) + 0.75 * flare + 0.009 * vertical, 0, 1);
      const tuck = landing ? smoothstep(altitude, 0.06, 2.4) : 1;
      for (let remaining = Math.min(dt, 0.25); remaining > 0; ) {
        const h = Math.min(remaining, 1 / 90);
        remaining -= h;
        pose[0] = damp(pose[0], bank, 13, h);
        pose[1] = damp(pose[1], pitch, 5, h);
        rollRate += (48 * (0.78 * pose[0] - pose[2]) - 8.7 * rollRate) * h;
        nodRate += (39 * (0.48 * pose[1] - pose[3]) - 7.1 * nodRate) * h;
        pose[2] += rollRate * h;
        pose[3] += nodRate * h;
        pose[4] = damp(pose[4], brake, 9, h);
        pose[5] = damp(pose[5], tuck, 7, h);
      }
      return pose;
    },
  };
}

// The pilot faces local +Z, the canopy flies towards -Z. A positive
// bank pulls the pilot's left toggle and eases off the right.
export function brakeTarget(wing, side) {
  const pull = clamp(wing[4] + side * wing[0] * 1.17, 0, 1);
  return new Vector3(side * (0.395 + 0.049 * pull), 1.747 - 0.497 * pull, 0.17 - 0.08 * pull);
}
export function flyingPose(wing) {
  const [bank, pitch, sway, , brake, tuck] = wing;
  return {
    hip: new Vector3(0.026 * bank, 0.022 * tuck, 0.021 * tuck),
    pitch: -0.141 * tuck + 0.082 * brake,
    twist: 0.118 * bank,
    goal(side) {
      return {
        hand: brakeTarget(wing, side),
        foot: new Vector3(
          0.135 * side + 0.071 * (bank - sway),
          0.038 + tuck * (0.409 + 0.111 * pitch + side * 0.078 * bank),
          0.027 + tuck * (0.411 + side * 0.071),
        ),
        tilt: tuck * (0.22 + 0.26 * brake + side * 0.1 * bank),
      };
    },
  };
}
