// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/pigeons.ts, aangepast voor GTA Grunn
// (TS → JS; `draw` krijgt dezelfde onderdelen als het origineel: 'bird', 'pigeon head', 'wing', 'pigeon foot'; `nav` is optioneel).
import { MathUtils as M } from 'three';

const turn = Math.PI * 2;
const pace = 1.64; // full left-right strides per second
const arc = turn / 21;
const spread = 0.51;
const ease = M.smoothstep;
const mix = M.lerp;

// Sample an open strip wide enough for all three birds. Try the direction
// away from the passer-by first, then fan out along the pavement.
function landing(home, player, nav) {
  const away = Math.atan2(home.x - player.x, home.z - player.z);
  for (const distance of [11.5, 7, 4.2, 2.4]) {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const angle = away + (k * turn) / 16,
        dx = Math.sin(angle),
        dz = Math.cos(angle);
      const at = (d, s) => ({ x: home.x + d * dx + s * dz, z: home.z + d * dz - s * dx });
      let clear = true;
      if (nav)
        for (let d = 0; d < distance + 0.8 && clear; d += 0.35) {
          for (const offset of [0, -0.4, 0.4, -0.79, 0.79]) {
            if (!nav.positionOpen(at(d, offset))) {
              clear = false;
              break;
            }
          }
        }
      if (clear) return at(distance, 0);
    }
  }
}

export function scatter(home, player, time, nav) {
  const perch = landing(home, player, nav);
  if (!perch) return;
  const length = Math.hypot(perch.x - home.x, perch.z - home.z);
  return { home, perch, length, start: time, duration: 0.91 + length * 0.203 };
}

function ground(p, yaw, cycle) {
  const angle = yaw + (cycle % 21) * arc;
  return { x: p.x + spread * Math.sin(angle), z: p.z + spread * Math.cos(angle), yaw: angle - Math.PI / 2 };
}

export const PIGEON_COATS = ['#ffffff', '#dde2f5', '#c6bdba'];

export function pigeon(draw, floor, home, yaw, i, time, flight, roof) {
  const phase = i * 0.29;
  const stepTime = (t) => t * pace + phase;
  // Wait for double support to push off. Hold the stride in mid-air and
  // resume on the same pair of feet at the other end of the flight.
  const start = flight ? (Math.ceil(stepTime(flight.start + 0.11 + i * 0.15) * 2) * 0.5 - phase) / pace : 0;
  const duration = flight?.duration ?? 0;
  const t = flight ? M.clamp((time - start) / duration, 0, 1) : 0;
  const cycle = roof === undefined ? stepTime(time - duration * t) : 0;
  const a = roof === undefined ? ground(home, yaw, cycle) : { ...home, yaw };
  const b = flight ? ground(flight.perch, yaw, cycle) : a;
  const p = ease(t, 0, 1),
    arch = Math.sin(Math.PI * t);
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const lateral = flight ? 0.17 * Math.sin(Math.PI * p) : 0;
  const length = flight?.length ?? 1;
  const x = mix(a.x, b.x, p) + (dz * lateral) / length;
  const z = mix(a.z, b.z, p) - (dx * lateral) / length;
  const y = roof ?? (t === 0 || t === 1 ? floor(x, z) : mix(floor(a.x, a.z), floor(b.x, b.z), p));
  const air = ease(arch, 0, 0.33);
  const bend = (0.17 * Math.PI * Math.cos(Math.PI * p)) / length;
  const bearing = Math.atan2(-dx - dz * bend, -dz + dx * bend);
  const turnTo = bearing - a.yaw;
  const facing = a.yaw + Math.atan2(Math.sin(turnTo), Math.cos(turnTo)) * air;
  const s = Math.sin(facing),
    c = Math.cos(facing);
  const beat = turn * t * duration * (5.7 + i * 0.36);
  const flap = 1 - ease(t, 0.25, 0.4) + ease(t, 0.64, 0.78);
  const up = (0.73 + 0.119 * length + i * 0.18) * arch ** 1.25 - 0.022 * air * flap * Math.sin(beat);
  const stride = cycle % 1;
  const bob = roof === undefined ? 0.009 * Math.sin(turn * stride) ** 2 * (1 - air) : 0;
  const height = y + 0.129 + bob + up;
  const pitch = air * (0.125 + 0.23 * Math.cos(Math.PI * t) + 0.47 * ease(t, 0.65, 0.92));
  const bank = air * 0.16 * Math.sin(Math.PI * p);
  const coat = PIGEON_COATS[i];
  draw('bird', x, height, z, facing, coat, pitch, bank);
  const reach = 0.086 + 0.058 * air + 0.016 * Math.sin(turn * stride * 2) * (1 - air);
  const nod = 0.083 + 0.014 * Math.cos(turn * stride * 2) * (1 - air) + 0.04 * Math.sin(pitch);
  draw(
    'pigeon head',
    x - reach * s,
    height + nod,
    z - reach * c,
    facing + 0.14 * (1 - air) * Math.sin(time * 2.7 + i),
    coat,
    -0.15 * air,
  );
  for (const side of [-1, 1]) {
    const fold = 1 - air;
    const stroke = air * (0.14 + flap * (0.21 + 0.95 * Math.sin(beat))) + fold * 0.035;
    draw(
      'wing',
      x + side * 0.059 * c + 0.033 * s,
      height + 0.025 + side * 0.059 * Math.sin(bank),
      z - side * 0.059 * s + 0.033 * c,
      facing - side * 1.51 * fold,
      coat,
      1.28 * fold + 0.16 * air,
      (side < 0 ? Math.PI : 0) + side * stroke + bank,
      0.63 + 0.37 * air,
    );
    // Each foot holds a fixed point during stance. Sweep the free leg to
    // the next print, then tuck the toes under the tail during flight.
    const offset = side < 0 ? 0.5 : 0;
    const foot = cycle + offset;
    const swing = ease(foot % 1, 0.5, 1);
    const planted =
      roof === undefined
        ? ground({ x: x - a.x + home.x, z: z - a.z + home.z }, yaw, Math.floor(foot) - offset + 0.25 + swing)
        : a;
    const tx = mix(planted.x + side * 0.035 * Math.cos(planted.yaw), x + s * 0.101 + side * 0.035 * c, air);
    const tz = mix(planted.z - side * 0.035 * Math.sin(planted.yaw), z + c * 0.101 - side * 0.035 * s, air);
    const lift = roof === undefined ? 0.028 * Math.sin(Math.PI * swing) : 0;
    const ty = air === 1 ? height - 0.056 : mix((roof ?? floor(tx, tz)) + up, height - 0.056, air) + lift;
    draw('pigeon foot', tx, ty, tz, facing, '#fff', -0.99 * air);
  }
}
