// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/bikeBell.ts, aangepast voor GTA Grunn
// (bellListener: kiest één keer per belletje de voetganger die opzij gaat; geen routes/paden van Leuven maar de Groningse
// voetgangers: `walker` = {x, z, yaw} met yaw als Leuven-yaw, `clear(a, b)` = vrije lijn; zie rideBike.js). Puur.
import { makeRoom } from './cycling.js';

/**
 * De dichtstbijzijnde voetganger vóór de fietser (≤ 12,1 m, binnen 1,46 m zijwaarts) die moet uitwijken, of undefined.
 * `people` = iterable van {x, z, yaw (Leuven-yaw van zijn looprichting), visible?}.
 */
export function bellListener(p, cycle, people, clear = () => true) {
  let nearest, distance = Infinity;
  for (const a of people) {
    if (a.visible === false) continue;
    const x = p.x - a.x, z = p.z - a.z;
    const d = Math.hypot(x, z);
    if (d >= distance || d > 12.1 || x * Math.sin(cycle.yaw) + z * Math.cos(cycle.yaw) <= 0) continue;
    if (!makeRoom(p, cycle, a, a.yaw, true) || !clear(p, a)) continue;
    nearest = a;
    distance = d;
  }
  return nearest;
}
