// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/rowing.ts, aangepast voor GTA Grunn
// Aangepast: de baan ligt niet langs de Leuvense vaartkom maar op een eigen stuk gracht (`lane`: oorsprong x/z, hoek,
// van/tot in baan-meters); `u`/`d` zijn baancoördinaten en `pose()`/`blocks()` rekenen om naar de wereld. De jachten
// van de marina (grote schepen, aanlegdans) bestaan hier niet, dus `clear` kijkt alleen naar de eigen boot van de speler.
import { Euler, MathUtils, Vector3 } from 'three';

const { smoothstep, lerp } = MathUtils;
export const stations = [-0.87, 0.87];
export const beat = 2.2;
const pivot = 2 * beat;
const reach = 3.64; // Covers both the bow and the outer blade at the catch.

// The seats travel together. The blades square before the catch, drive
// underwater and feather for recovery. Back water on one side to pivot.
export function stroke(phase, turn) {
  const progress = smoothstep(phase, 0.035, 0.444) - smoothstep(phase, 0.535, 0.982);
  const wet = smoothstep(phase, 0.01, 0.093) - smoothstep(phase, 0.393, 0.52);
  const feather = smoothstep(phase, 0.433, 0.562) - smoothstep(phase, 0.82, 0.97);
  // A pivot uses a shorter slide and forward lean to keep the outside
  // handle within reach as the arms move in opposite directions.
  const slide = lerp(-0.415, -0.154, turn) * (smoothstep(phase, 0.028, 0.347) - smoothstep(phase, 0.593, 0.989));
  const oars = [1, -1].map((side) => {
    const gate = new Vector3(0.744 * side, 0.475, 0.105);
    const sweep = lerp(0.665, -0.495, progress) * (side === 1 ? 1 : 1 - 1.73 * turn);
    const rotation = new Euler(
      feather * Math.PI * 0.49,
      side > 0 ? sweep : Math.PI - sweep,
      -0.086 - 0.181 * wet,
      'YZX',
    );
    const onShaft = (x) => new Vector3(x, 0, 0).applyEuler(rotation).add(gate);
    return { gate, rotation, grip: onShaft(-0.608), blade: onShaft(1.896) };
  });
  const pose = {
    kind: 'scull',
    hip: new Vector3(0, -0.386, slide),
    pitch: lerp(0.345, lerp(-0.15, 0.234, turn), progress),
    twist: 0.086 * turn,
    goal(sign) {
      return { hand: oars[sign > 0 ? 0 : 1].grip.clone(), foot: new Vector3(0.11 * sign, 0.164, 0.292), tilt: 0.025 };
    },
  };
  return { oars, slide, pose };
}

export class Practice {
  constructor(lane = { x: 0, z: 0, angle: 0, from: 18.5, to: 44 }) {
    this.lane = lane;
    this.u = (lane.from + lane.to) / 2;
    this.d = 0;
  }
  u;
  d;
  heading = 0;
  phase = 0;
  speed = 0;
  turn = 0;
  swing = 0;
  direction = 1;
  /** Wereldpositie en vaarrichting (rad, vaarrichting = cos/sin zoals boat.heading). */
  pose() {
    const { x, z, angle } = this.lane, c = Math.cos(angle), s = Math.sin(angle);
    return { x: x + this.u * c - this.d * s, z: z + this.u * s + this.d * c, heading: this.heading + angle };
  }
  local(x, z) {
    const { x: ox, z: oz, angle } = this.lane, c = Math.cos(angle), s = Math.sin(angle);
    return [(x - ox) * c + (z - oz) * s, -(x - ox) * s + (z - oz) * c];
  }
  blocks(x, z, margin) {
    const [u, d] = this.local(x, z);
    return (u - this.u) ** 2 + (d - this.d) ** 2 < (reach + 1.13 + margin) ** 2;
  }
  // Reserve enough room for a cruiser to pivot and come alongside.
  crossing(u) {
    return Math.abs(this.u - u) < 10.3;
  }
  clear(u, boat) {
    if (!boat) return true;
    const [bu, bd] = this.local(boat.u, boat.d);
    if (Math.abs(bu - u) > 13) return true;
    const half = 1.52;
    const margin = 0;
    const h = boat.heading - this.lane.angle;
    const c = Math.cos(h),
      s = Math.sin(h);
    const along = MathUtils.clamp((u - bu) * c + (this.d - bd) * s, -half, half);
    return (bu + c * along - u) ** 2 + (bd + s * along - this.d) ** 2 >= (reach + 1.13 + margin) ** 2;
  }
  update(dt, boat) {
    const n = Math.ceil(dt * 60);
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.phase = (this.phase + h / beat) % 1;
      if (this.swing > 0) {
        this.speed = 0;
        this.swing += h;
        this.heading =
          Math.PI * (this.direction === 1 ? smoothstep(this.swing, 0, pivot) : 1 - smoothstep(this.swing, 0, pivot));
        this.turn = smoothstep(this.swing, 0, 0.62) - smoothstep(this.swing, pivot - 0.62, pivot);
        if (this.swing >= pivot) {
          this.swing = 0;
          this.direction *= -1;
        }
      } else {
        const run = this.direction === 1 ? this.lane.to - this.u : this.u - this.lane.from;
        this.speed = (2.51 + 0.39 * Math.sin(this.phase * Math.PI * 2)) * (0.21 + 0.79 * smoothstep(run, 0, 2.52));
        const u = this.u + this.direction * this.speed * h;
        if (run < 0.045 || !this.clear(u, boat)) {
          this.swing = h;
          this.speed = 0;
        } else this.u = u;
      }
    }
  }
}
