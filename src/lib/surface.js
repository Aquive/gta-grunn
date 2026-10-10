import { GROUND, GREEN, PLAZA, CYCLE, PED, ROAD, DECK } from '../layers.js';
import { bboxOf, pointInPolygon } from './polygon.js';

// Hoogte van het bovenste oppervlak op (x, z): alles wat op de grond staat (auto's, voetgangers, personage) leest
// dit i.p.v. y = 0, anders zakken banden en voeten in de 2 cm-laagstapel van layers.js (rijbaan ligt op 0,14 m).
// Spatiale index: vaste cellen met de wegstroken (hartlijnsegment + halve breedte, ronde uiteinden zoals de
// meshes in world.js), pleinen, groen en brugdekken; de hoogste laag wint.

const CELL = 16;
const nkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
const GROUP_Y = { road: ROAD, pedestrian: PED, cycleway: CYCLE };

export function createSurfaceIndex(city) {
  const cells = new Map();
  const add = (minX, maxX, minZ, maxZ, item) => {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const k = nkey(cx, cz);
        const list = cells.get(k);
        if (list) list.push(item); else cells.set(k, [item]);
      }
    }
  };
  for (const r of city.roads ?? []) {
    const y = GROUP_Y[r.group];
    if (y === undefined) continue;
    const hw = (r.paveWidth ?? r.width) / 2; // paveWidth: bestrating tot de gevels (lib/paving.js)
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i], [bx, bz] = r.points[i + 1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      add(Math.min(ax, bx) - hw, Math.max(ax, bx) + hw, Math.min(az, bz) - hw, Math.max(az, bz) + hw,
        { t: 0, y, ax, az, dx, dz, l2, hw2: hw * hw });
    }
  }
  const polys = (list, y) => {
    for (const p of list ?? []) {
      if (!p.polygon || p.polygon.length < 3) continue;
      const b = bboxOf(p.polygon);
      add(b.minX, b.maxX, b.minZ, b.maxZ, { t: 1, y, poly: p.polygon, ...b });
    }
  };
  polys(city.plazas, PLAZA);
  // Met BGT-grond tekent world.js het OSM-groen niet; de BGT-vlakken (src/ground.js) liggen op GREEN, gaten tellen (t: 3)
  if (!city.ground?.length) polys(city.green, GREEN);
  for (const g of city.ground ?? []) {
    const y = GREEN;
    if (!g.rings?.[0] || g.rings[0].length < 3) continue;
    const b = bboxOf(g.rings[0]);
    add(b.minX, b.maxX, b.minZ, b.maxZ, g.rings.length > 1 ? { t: 3, y, rings: g.rings, ...b } : { t: 1, y, poly: g.rings[0], ...b });
  }
  for (const br of city.bridges ?? []) {
    const c = Math.cos(br.rot), s = Math.sin(br.rot), hl = br.length / 2, hwd = br.width / 2;
    const ext = Math.abs(c) * hl + Math.abs(s) * hwd, exz = Math.abs(s) * hl + Math.abs(c) * hwd;
    add(br.x - ext, br.x + ext, br.z - exz, br.z + exz, { t: 2, y: DECK, x: br.x, z: br.z, c, s, hl, hwd });
  }

  /** Hoogte (m) van het bovenste oppervlak op (x, z); GROUND buiten alle lagen. */
  return function surfaceY(x, z) {
    const list = cells.get(nkey(Math.floor(x / CELL), Math.floor(z / CELL)));
    let best = GROUND;
    if (!list) return best;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.y <= best) continue;
      if (it.t === 0) {
        let u = it.l2 > 0 ? ((x - it.ax) * it.dx + (z - it.az) * it.dz) / it.l2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = x - it.ax - it.dx * u, ez = z - it.az - it.dz * u;
        if (ex * ex + ez * ez <= it.hw2) best = it.y;
      } else if (it.t === 1) {
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && pointInPolygon([x, z], it.poly)) best = it.y;
      } else if (it.t === 3) {
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && pointInPolygon([x, z], it.rings[0])
          && !it.rings.some((h, k) => k > 0 && pointInPolygon([x, z], h))) best = it.y;
      } else {
        const px = x - it.x, pz = z - it.z;
        if (Math.abs(px * it.c + pz * it.s) <= it.hl && Math.abs(-px * it.s + pz * it.c) <= it.hwd) best = it.y;
      }
    }
    return best;
  };
}

let current = () => GROUND;
/** Zet de wereldindex (eenmalig in main.js). Tot dan geeft `surfaceY` GROUND. */
export function initSurface(city) { current = createSurfaceIndex(city); return current; }
export const surfaceY = (x, z) => current(x, z);

/**
 * Hoogte voor een voertuig/voorwerp met een rechthoekige standvlak (halve lengte hl langs heading, halve breedte hw):
 * het maximum over de vier wielposities (heading 0 = -z, rechtsom positief), zodat geen band onder het oppervlak zakt.
 */
export function footprintY(x, z, heading, hl, hw, sample = surfaceY) {
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  let y = sample(x + fx * hl + rx * hw, z + fz * hl + rz * hw);
  y = Math.max(y, sample(x + fx * hl - rx * hw, z + fz * hl - rz * hw));
  y = Math.max(y, sample(x - fx * hl + rx * hw, z - fz * hl + rz * hw));
  return Math.max(y, sample(x - fx * hl - rx * hw, z - fz * hl - rz * hw));
}
