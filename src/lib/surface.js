import { GROUND, GREEN, PLAZA, CYCLE, PED, ROAD, DECK, STACK } from '../layers.js';
import { bboxOf, polygonTester } from './polygon.js';
import { createLiftField } from './ramps.js';
import { createWaterLevel } from './waterLevel.js';

// Hoogte van het bovenste oppervlak op (x, z): alles wat op de grond staat (auto's, voetgangers, personage) leest
// dit i.p.v. y = 0, anders zakken banden en voeten in de 2 cm-laagstapel van layers.js (rijbaan ligt op 0,14 m).
// Spatiale index: vaste cellen met de wegstroken (hartlijnsegment + halve breedte, ronde uiteinden zoals de
// meshes in world.js), pleinen, groen en brugdekken; de hoogste laag wint.
// Daarbovenop het hoogteveld van de brugopritten (ramps.js): surfaceY = laaghoogte + lift(x, z). Zo is dit de enige
// bron van grondhoogte; alles wat surfaceY/footprintY leest loopt vanzelf mee de brug over.

const CELL = 16;
const nkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
const GROUP_Y = { road: ROAD, pedestrian: PED, cycleway: CYCLE };
const LAYER_Y = Object.fromEntries(STACK.map((l) => [l.name, l.y]));

export function createSurfaceIndex(city, lift = createLiftField(city.bridges ?? []).lift) {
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
  polys(city.green, GREEN);
  // BGT-grondvlakken (src/ground.js): hoogte van hun laag (applyGroundProfiles: rijbaan ROAD, stoep PED …, anders GREEN); gaten tellen (t: 3)
  for (const g of city.ground ?? []) {
    const y = LAYER_Y[g.layer] ?? GREEN;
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
    if (!list) return best + lift(x, z);
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.y <= best) continue;
      if (it.t === 0) {
        let u = it.l2 > 0 ? ((x - it.ax) * it.dx + (z - it.az) * it.dz) / it.l2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = x - it.ax - it.dx * u, ez = z - it.az - it.dz * u;
        if (ex * ex + ez * ez <= it.hw2) best = it.y;
      } else if (it.t === 1) {
        // polygonTester (lui, per vlak): randen per z-band, zelfde uitkomst als pointInPolygon
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && (it.test ??= polygonTester(it.poly))(x, z)) best = it.y;
      } else if (it.t === 3) {
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ) {
          const tests = (it.tests ??= it.rings.map(polygonTester));
          if (tests[0](x, z) && !tests.some((h, k) => k > 0 && h(x, z))) best = it.y;
        }
      } else {
        const px = x - it.x, pz = z - it.z;
        if (Math.abs(px * it.c + pz * it.s) <= it.hl && Math.abs(-px * it.s + pz * it.c) <= it.hwd) best = it.y;
      }
    }
    return best + lift(x, z);
  };
}

let current = () => GROUND;
let liftField = { lift: () => 0, touches: () => false, zones: [], ramps: [] };
let waterLevel = createWaterLevel();
/**
 * Zet de wereldindex (eenmalig in main.js): oprit-hoogteveld (city.bridges), waterpeil (city.quayDrop) en de
 * laagindex. Tot dan geeft `surfaceY` GROUND, `liftY` 0 en `waterY` het standaardpeil.
 */
export function initSurface(city) {
  liftField = createLiftField(city.bridges ?? []);
  waterLevel = createWaterLevel(city.quayDrop);
  current = createSurfaceIndex(city, liftField.lift);
  return current;
}
export const surfaceY = (x, z) => current(x, z);
/** Hoogte van het oprit-veld (m boven de vlakke stad) op (x, z); 0 buiten de opritten. */
export const liftY = (x, z) => liftField.lift(x, z);
/** Het oprit-veld zelf ({ lift, touches, zones, ramps }), voor onderverdelen en de grondlap. */
export const getLiftField = () => liftField;
/** Waterpeil (m, negatief) op (x, z): glad veld uit AHN-kadehoogtes, anders −DEFAULT_DROP. */
export const waterY = (x, z) => waterLevel(x, z);

/**
 * Hoogte voor een voertuig/voorwerp met een rechthoekige standvlak (halve lengte hl langs heading, halve breedte hw):
 * het maximum over de vier wielposities (heading 0 = -z, rechtsom positief), zodat geen band onder het oppervlak zakt.
 */
export function footprintY(x, z, heading, hl, hw, sample = surfaceY) {
  return footprintPose(x, z, heading, hl, hw, sample).max;
}

/**
 * Als footprintY, plus de langshelling: { y, pitch, max }. y = gemiddelde van voor- en achteras (elk de hoogste
 * van zijn twee wielen), pitch = hoek (rad, neus omhoog positief) over de wielbasis 2·hl, max = hoogste wiel.
 * Op een vlakke straat is y = max en pitch = 0; op een oprit staat de auto schuin op alle vier de wielen.
 */
export function footprintPose(x, z, heading, hl, hw, sample = surfaceY) {
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  const front = Math.max(sample(x + fx * hl + rx * hw, z + fz * hl + rz * hw), sample(x + fx * hl - rx * hw, z + fz * hl - rz * hw));
  const rear = Math.max(sample(x - fx * hl + rx * hw, z - fz * hl + rz * hw), sample(x - fx * hl - rx * hw, z - fz * hl - rz * hw));
  const slope = hl > 0 ? (front - rear) / (2 * hl) : 0;
  // kleine verschillen (laagstapel: wiel op stoep vs rijbaan, 2 cm) zijn geen helling: zacht inmengen vanaf 3 cm
  const max = Math.max(front, rear), k = Math.min(1, Math.max(0, (Math.abs(front - rear) - 0.03) / 0.05));
  return { y: max + ((front + rear) / 2 - max) * k, pitch: Math.atan(slope) * k, max };
}
