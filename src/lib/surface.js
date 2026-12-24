import { GROUND, GREEN, PLAZA, CYCLE, PED, ROAD, DECK, LAYER_Y } from '../layers.js';
import { bboxOf, polygonTester } from './polygon.js';
import { createLiftField } from './ramps.js';
import { railViaductsFor } from './railViaducts.js';
import { parkTerrainFor } from './plantsoen.js';
import { createWaterLevel } from './waterLevel.js';
import { rampHeight, rampBounds } from './inritten.js';

// Hoogte van het bovenste oppervlak op (x, z): alles wat op de grond staat (auto's, voetgangers, personage) leest
// dit i.p.v. y = 0, anders zakken banden en voeten in de 2 cm-laagstapel van layers.js (rijbaan ligt op 0,14 m).
// Spatiale index: vaste cellen met de wegstroken (hartlijnsegment + halve breedte, ronde uiteinden zoals de
// meshes in world.js), pleinen, groen en brugdekken; de hoogste laag wint.
// Daarbovenop het hoogteveld van de brugopritten (ramps.js): surfaceY = laaghoogte + lift(x, z). Zo is dit de enige
// bron van grondhoogte; alles wat surfaceY/footprintY leest loopt vanzelf mee de brug over.
// Onderdoorgangen (ramps.js findUnderpasses): onder een dek zijn er twee oppervlakken. surfaceY(x, z) geeft het dek;
// surfaceY(x, z, yHint) het oppervlak het dichtst bij yHint (wie eronder loopt/rijdt blijft eronder), en
// footprintPose kiest zelf de onderdoorgang voor wie er langs (≤ 45°) rijdt.

const CELL = 16;
const nkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
const GROUP_Y = { road: ROAD, pedestrian: PED, cycleway: CYCLE };

export function createSurfaceIndex(city, lift = createLiftField(city.bridges ?? []).lift, field = null) {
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
  // BGT-grondvlakken (src/ground.js): hoogte van hun laag (applyGroundProfiles: rijbaan ROAD, stoep PED of verhoogd
  // SIDEWALK …, anders GREEN); gaten tellen (t: 3). r: verhoogde stoep (zie de oprit-regel in surfaceY)
  for (const g of city.ground ?? []) {
    const y = LAYER_Y[g.layer] ?? GREEN;
    if (!g.rings?.[0] || g.rings[0].length < 3) continue;
    const b = bboxOf(g.rings[0]), r = g.layer === 'SIDEWALK';
    add(b.minX, b.maxX, b.minZ, b.maxZ, g.rings.length > 1 ? { t: 3, y, r, rings: g.rings, ...b } : { t: 1, y, r, poly: g.rings[0], ...b });
  }
  // afgeschuinde inritten/oversteken (lib/inritten.js, city.inrit.ramps): helling van de stoephoogte naar het lagere vlak
  for (const r of city.inrit?.ramps ?? []) {
    const b = rampBounds(r);
    add(b.minX, b.maxX, b.minZ, b.maxZ, { t: 4, y: r.yHi, ramp: r });
  }
  for (const br of city.bridges ?? []) {
    const c = Math.cos(br.rot), s = Math.sin(br.rot), hl = br.length / 2, hwd = br.width / 2;
    const ext = Math.abs(c) * hl + Math.abs(s) * hwd, exz = Math.abs(s) * hl + Math.abs(c) * hwd;
    add(br.x - ext, br.x + ext, br.z - exz, br.z + exz, { t: 2, y: DECK, x: br.x, z: br.z, c, s, hl, hwd });
  }

  // Per cel van hoog naar laag (stabiel): zodra een laag niet boven de huidige `best` uitkomt, kan geen latere het
  // nog (hun hoogte is hoogstens hun `y`); surfaceY stopt dan. Zelfde uitkomst als alle lagen aflopen, veel minder
  // polygoontests (laadtijd: rijbaantest in roadGraph, liftStatic, roadDetails).
  for (const list of cells.values()) if (list.length > 1) list.sort((a, b) => b.y - a.y);

  /**
   * Hoogte (m) van het bovenste oppervlak op (x, z); GROUND buiten alle lagen. `yHint` (optioneel): huidige hoogte
   * van de vrager; onder een dek (field.twoLevel) kiest die tussen dek en onderdoorgang.
   * Verhoogde stoep op een brugoprit: de BGT ligt daar plat onder de opgetilde OSM-stroken (terrain.js), dus telt
   * max(SIDEWALK, PED + lift) — de zichtbare bovenkant: eerst de stoep, verderop de opgetilde voetgangersstrook.
   */
  function surfaceY(x, z, yHint) {
    let L = lift(x, z);
    if (yHint !== undefined && field && field.twoLevel(x, z)) {
      const low = field.liftLow(x, z);
      if (yHint < (L + low) / 2 + 0.3) L = low; // dichter bij de onderdoorgang (0,3 m: ruim voor een vallende voet)
    }
    return layerTop(x, z, L) + L;
  }
  /** = surfaceY(x, z) − lift(x, z), met één lift-aanroep (baseY; zelfde rekensom, dus exact dezelfde getallen). */
  surfaceY.base = (x, z) => { const L = lift(x, z); return layerTop(x, z, L) + L - L; };
  return surfaceY;

  /** Hoogste laag op (x, z) bij oprit-lift L (zonder L zelf). */
  function layerTop(x, z, L) {
    const list = cells.get(nkey(Math.floor(x / CELL), Math.floor(z / CELL)));
    let best = GROUND;
    if (!list) return best;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.y <= best) break; // gesorteerd: de rest ligt niet hoger
      if (it.t === 4) {
        if (it.y > best) { const h = rampHeight(it.ramp, x, z); if (h !== null && h > best) best = h; }
        continue;
      }
      const y = it.r && L > 0 ? Math.max(it.y - L, PED) : it.y;
      if (y <= best) continue;
      if (it.t === 0) {
        let u = it.l2 > 0 ? ((x - it.ax) * it.dx + (z - it.az) * it.dz) / it.l2 : 0;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const ex = x - it.ax - it.dx * u, ez = z - it.az - it.dz * u;
        if (ex * ex + ez * ez <= it.hw2) best = y;
      } else if (it.t === 1) {
        // polygonTester (lui, per vlak): randen per z-band, zelfde uitkomst als pointInPolygon
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ && (it.test ??= polygonTester(it.poly))(x, z)) best = y;
      } else if (it.t === 3) {
        if (x >= it.minX && x <= it.maxX && z >= it.minZ && z <= it.maxZ) {
          const tests = (it.tests ??= it.rings.map(polygonTester));
          if (tests[0](x, z) && !tests.some((h, k) => k > 0 && h(x, z))) best = y;
        }
      } else {
        const px = x - it.x, pz = z - it.z;
        if (Math.abs(px * it.c + pz * it.s) <= it.hl && Math.abs(-px * it.s + pz * it.c) <= it.hwd) best = y;
      }
    }
    return best;
  }
}

let current = () => GROUND;
let liftField = { lift: () => 0, liftLow: () => 0, twoLevel: () => false, inSleuf: () => false, underAlong: () => false, touches: () => false, zones: [], ramps: [] };
let waterLevel = createWaterLevel();
/**
 * Zet de wereldindex (eenmalig in main.js): oprit-hoogteveld (city.bridges), waterpeil (city.quayDrop) en de
 * laagindex. Tot dan geeft `surfaceY` GROUND, `liftY` 0 en `waterY` het standaardpeil.
 */
export function initSurface(city) {
  liftField = createLiftField(city.bridges ?? [], { roads: city.roads, viaducts: railViaductsFor(city), terrain: parkTerrainFor(city) });
  waterLevel = createWaterLevel(city.quayDrop);
  current = createSurfaceIndex(city, liftField.lift, liftField);
  return current;
}
export const surfaceY = (x, z, yHint) => current(x, z, yHint);
/** Oppervlak voor wie met koers `heading` (0 = −z, rechtsom) op (x, z) staat: langs een onderdoorgang de lage. */
export const surfaceAlong = (x, z, heading) => (liftField.underAlong(x, z, heading) ? current(x, z, -Infinity) : current(x, z));
/**
 * Grondhoogte zonder het oprit-veld: voor statische objecten die terrain.js liftStatic daarna nog per instantie
 * optilt (lantaarns, bankjes, fietsen, borden), zodat ze op de verhoogde stoep staan zonder dubbele lift.
 */
export const baseY = (x, z) => (current.base ? current.base(x, z) : current(x, z) - liftField.lift(x, z));
/** Grondhoogte voor wie op maaiveld staat (props, gras, hond): onder een dek de onderdoorgang i.p.v. het dek. */
export const groundLowY = (x, z) => current(x, z, -Infinity);
/** Generiek: grondhoogte voor alles wat op maaiveld hoort (props): in/onder een onderdoorgang de lage hoogte, nooit het dek. */
export const groundY = groundLowY;
/** Staat (x, z) onder een dek van een onderdoorgang (twee oppervlakken)? */
export const underDeck = (x, z) => liftField.twoLevel(x, z);
/** Ligt (x, z) in de sleuf van een onderdoorgang (talud/uitsnede, > 0,5 m onder het opritveld)? Daar staan geen bomen, lantaarns of banken. */
export const inSleuf = (x, z) => liftField.inSleuf(x, z);
/** Als liftY, maar onder een dek de onderdoorgang (voor wat eronder staat of erlangs loopt). */
export const liftLowY = (x, z) => liftField.liftLow(x, z);
/** Hoogte van het oprit-veld (m boven de vlakke stad) op (x, z); 0 buiten de opritten. */
export const liftY = (x, z) => liftField.lift(x, z);
/** Hoogte van het spoor boven maaiveld (lib/railViaducts.js): op een spoordek het dek, onder een wegviaduct maaiveld. */
export const railLiftY = (x, z) => (liftField.railLift ? liftField.railLift(x, z) : liftField.lift(x, z));
/** Het oprit-veld zelf ({ lift, touches, zones, ramps }), voor onderverdelen en de grondlap. */
export const getLiftField = () => liftField;
/** Waterpeil (m, negatief) op (x, z): glad veld uit AHN-kadehoogtes, anders −DEFAULT_DROP. */
export const waterY = (x, z) => waterLevel(x, z);

const sampleLow = (x, z) => current(x, z, -Infinity);

/**
 * Hoogte voor een voertuig/voorwerp met een rechthoekige standvlak (halve lengte hl langs heading, halve breedte hw):
 * het maximum over de vier wielposities (heading 0 = -z, rechtsom positief), zodat geen band onder het oppervlak zakt.
 */
export function footprintY(x, z, heading, hl, hw, sample) {
  return footprintPose(x, z, heading, hl, hw, sample).max;
}

/**
 * Als footprintY, plus de langs- en dwarshelling: { y, pitch, roll, max }. Per as de hoogste van zijn twee wielen;
 * staat één kant op de verhoogde stoep (wielen links/rechts > 3 cm verschil), dan het gemiddelde en een rolhoek
 * (half op de stoep, zoals in een smalle straat). y = gemiddelde van voor- en achteras, pitch = hoek (rad, neus omhoog
 * positief) over de wielbasis 2·hl, roll = hoek (rad, om de lengteas: positief = rechterkant omhoog; als z-rotatie na
 * de koers), max = hoogste wiel. Op een vlakke straat is y = max en pitch = roll = 0; op een oprit staat de auto schuin.
 */
export function footprintPose(x, z, heading, hl, hw, sample) {
  // standaard: surfaceY, langs een onderdoorgang (koers ≤ 45° ermee) het lage oppervlak (verkeer en speler eronder)
  if (!sample) sample = liftField.underAlong(x, z, heading) ? sampleLow : surfaceY;
  const fx = Math.sin(heading), fz = -Math.cos(heading), rx = Math.cos(heading), rz = Math.sin(heading);
  const fr = sample(x + fx * hl + rx * hw, z + fz * hl + rz * hw), fl = sample(x + fx * hl - rx * hw, z + fz * hl - rz * hw);
  const br = sample(x - fx * hl + rx * hw, z - fz * hl + rz * hw), bl = sample(x - fx * hl - rx * hw, z - fz * hl - rz * hw);
  // kleine verschillen (laagstapel: wiel op stoep vs rijbaan, 2 cm) zijn geen helling: zacht inmengen vanaf 3 cm
  const blend = (d) => Math.min(1, Math.max(0, (Math.abs(d) - 0.03) / 0.05));
  const right = (fr + br) / 2, left = (fl + bl) / 2, kr = blend(right - left);
  const front = Math.max(fr, fl) + ((fr + fl) / 2 - Math.max(fr, fl)) * kr;
  const rear = Math.max(br, bl) + ((br + bl) / 2 - Math.max(br, bl)) * kr;
  const slope = hl > 0 ? (front - rear) / (2 * hl) : 0;
  const k = blend(front - rear), hi = Math.max(front, rear);
  return {
    y: hi + ((front + rear) / 2 - hi) * k,
    pitch: Math.atan(slope) * k,
    roll: hw > 0 ? Math.atan((right - left) / (2 * hw)) * kr : 0,
    max: Math.max(fr, fl, br, bl),
  };
}

// ?debug=1: Playwright-scripts (scripts/e2e-vervoer.mjs) meten hiermee de grondhoogte in de gebouwde versie.
if (typeof location !== 'undefined' && /[?&]debug=1(&|$)/.test(location.search)) globalThis.__surfaceY = surfaceY;
