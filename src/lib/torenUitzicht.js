// Martinitoren beklimmen (docs/panden/martinitoren.md, "Bezoekers"): pure plattegrond van de bezoekersomloop (eerste
// trans), de ingang in het torenportaal, botsvlakken, E-acties en camera-klem. Geen three; src/torenUitzicht.js
// tekent het hekwerk, de trapdeur en de richtingbordjes, main.js koppelt het via lib/walkables.js aan voeten/botsing/E.
//
// Assenstelsel = het planframe van scripts/bake/martinitoren.mjs: (u, v) vanaf het midden van de toren, u = oost langs
// de kerkas, v = zuid. Wereld = CEN + u·U + v·V (x = oost, z = zuid). Hoogtes h boven de voet van het model (y0 =
// zelfde grondhoogte als src/panden.js, `forumBaseY`).
import { normalFromBearing } from './panden.js';
import { fallStep } from './forumBinnen.js';

/** Westgevel (plint) in het planframe: scripts/bake/martinitoren.mjs `uW` (anker = midden van deze gevel). */
export const UW = -8.0334;
/** Echte hoogte van de eerste trans (gemeente Groningen, Boek Martinitoren 2024: "op 39 meter") en die van het model
 *  (bovenkant kroonlijst geleding 2, AHN4-dakrand 40 m). */
export const REAL_H = 39;
export const GALLERY_H = 40.0;
export const STEPS = 260; // brief/Wikipedia; de gemeente noemt 311 treden tot boven (uurwerkzolder)

/** Omloop: binnenkant = muur geleding 3 (hu 6,5 / hv 6,7), buitenkant = midden van de balustrade van geleding 2
 *  (hu + over − 0,3 … − 0,05 → 7,6–7,85 / 7,9–8,15). Pilasters/hoekpijlers van geleding 3 (tot 6,8) en de pinakels
 *  op de balustrade mag de figuur een beetje raken: anders is de omloop te smal voor de botsrechthoek (0,65 m). */
export const CORE = [6.5, 6.7];
export const RAIL = [7.72, 8.02];
/** near-vlak van de camera op de omloop: de pinakels op de balustrade staan < 1 m van de schoudercamera (globaal near = 1 m sneed ze schuin af). */
export const NEAR_GALLERY = 0.15;
export const RAIL_H = 1.05; // borstwering (balustrade) boven de vloer
export const FENCE_H = 2.3; // hekwerk (sinds ~2005, Wikipedia) tot boven de vloer: geschat

/** Trapdeur op de omloop (westkant, onder de zuidelijke zijnis van geleding 3) en de ingang beneden (torenportaal,
 *  midden van de westgevel; de doorgang onder de toren is dicht, de wenteltrap begint in het portaal). [u, v] */
export const STAIR_DOOR = [-CORE[0], 3.85];
export const DOOR_W = 0.95, DOOR_H = 2.05;
export const ENTRY = [UW - 1.2, 0]; // op de stoep voor de deur in het portaal
export const RANGE = 2.4;
const ZONE = 30; // m boven y0: daarboven telt alleen de omloop

/** Frame uit het placements-deel van de Martinitoren ({anker, richting}): U, V, CEN. */
export function frameOf(deel) {
  const [nx, nz] = normalFromBearing(deel.richting); // naar buiten uit de westgevel
  const U = [-nx, -nz], V = [-U[1], U[0]];
  const CEN = [deel.anker[0] - U[0] * UW, deel.anker[1] - U[1] * UW];
  return { U, V, CEN };
}

/** Ligt (u, v) op de omloop (tussen kern en balustrade)? `m` = marge naar binnen. */
export function onGalleryUV(u, v, m = 0) {
  const au = Math.abs(u), av = Math.abs(v);
  const inOuter = au <= RAIL[0] - m && av <= RAIL[1] - m;
  const inCore = au < CORE[0] + m && av < CORE[1] + m;
  return inOuter && !inCore;
}

/** Klem (u, v) op de omloop met marge m: buiten de balustrade → naar binnen, in de kern → naar de dichtstbijzijnde
 *  kernrand. [u, v] */
export function clampGalleryUV(u, v, m = 0.3) {
  const ou = RAIL[0] - m, ov = RAIL[1] - m;
  u = Math.max(-ou, Math.min(ou, u)); v = Math.max(-ov, Math.min(ov, v));
  const cu = CORE[0] + m, cv = CORE[1] + m;
  if (Math.abs(u) < cu && Math.abs(v) < cv) {
    const du = cu - Math.abs(u), dv = cv - Math.abs(v);
    if (du < dv) u = Math.sign(u || 1) * cu; else v = Math.sign(v || 1) * cv;
  }
  return [u, v];
}

/**
 * Het hele torenstelsel voor een model op hoogte y0. Alles in wereldcoördinaten (x, z) en absolute hoogtes.
 * Zelfde vorm als createForumBinnen (floorY/footY/open/colliders/clampCamera) plus `action` voor toets E.
 */
export function createTorenUitzicht(deel, y0) {
  const { U, V, CEN } = frameOf(deel);
  const toWorld = (u, v) => [CEN[0] + u * U[0] + v * V[0], CEN[1] + u * U[1] + v * V[1]];
  const toUV = (x, z) => { const dx = x - CEN[0], dz = z - CEN[1]; return [dx * U[0] + dz * U[1], dx * V[0] + dz * V[1]]; };
  const fall = { vy: 0 };
  const top = y0 + GALLERY_H;
  const near = (x, z) => Math.abs(x - CEN[0]) < 14 && Math.abs(z - CEN[1]) < 14;
  const high = (y) => y !== null && y !== undefined && y > y0 + ZONE;
  const boxW = (u0, u1, v0, v1) => [toWorld(u0, v0), toWorld(u1, v0), toWorld(u1, v1), toWorld(u0, v1)];
  // heading (rad, 0 = noord/−z, met de klok mee) van een wereldrichting
  const headingOf = (dx, dz) => Math.atan2(dx, -dz);
  const api = {
    y0, top, U, V, CEN, toWorld, toUV, near,
    /** Vloer (absoluut) op de omloop voor wie boven staat, anders null (gewone grond). */
    floorY(x, z, yHint) {
      if (!near(x, z) || !high(yHint)) return null;
      const [u, v] = toUV(x, z);
      return Math.abs(u) < RAIL[0] + 1.2 && Math.abs(v) < RAIL[1] + 1.2 ? top : null; // ruim: nooit van de toren vallen
    },
    footY(x, z, prevY, dt) {
      const t = api.floorY(x, z, prevY);
      if (t === null) { fall.vy = 0; return null; }
      return fallStep(fall, prevY, t, dt);
    },
    /** Op de omloop (voor unstuck/zichtbaarheid). */
    onGallery(x, z, y) { return near(x, z) && high(y); },
    /** Footprint-botsing van toren en kerk geldt niet boven (de omloop ligt binnen de footprint). */
    open(actor) { return near(actor.x, actor.z) && high(actor.surfY); },
    /** Kern (geleding 3) en een dikke strook buiten de balustrade, alleen voor wie boven staat (minY). */
    colliders() {
      const minY = y0 + ZONE, out = [];
      const add = (r) => { r.minY = minY; r.torenUitzicht = true; out.push(r); };
      add(boxW(-CORE[0], CORE[0], -CORE[1], CORE[1]));
      const [a, b] = RAIL, t = 1.5;
      add(boxW(-a - t, a + t, -b - t, -b)); // noord (v < 0)
      add(boxW(-a - t, a + t, b, b + t)); // zuid
      add(boxW(-a - t, -a, -b, b)); // west
      add(boxW(a, a + t, -b, b)); // oost
      return out;
    },
    /** Wat E nu doet: { label, to: {x, z, y, heading}, up, flash, climb } of null. */
    action(x, z, y) {
      if (!near(x, z) || y === null || y === undefined) return null;
      if (high(y)) {
        const [du, dv] = STAIR_DOOR, [dx, dz] = toWorld(du - 0.45, dv);
        if (Math.hypot(x - dx, z - dz) > RANGE) return null;
        const [ex, ez] = toWorld(...ENTRY), [fx, fz] = toWorld(ENTRY[0] - 3, ENTRY[1]);
        return { label: 'Naar beneden (± 260 treden)', up: false, flash: 'Martinitoren, voet van de toren', climb: STEPS, to: { x: ex, z: ez, y: y0, heading: headingOf(fx - ex, fz - ez) } };
      }
      const [ex, ez] = toWorld(...ENTRY);
      if (Math.hypot(x - ex, z - ez) > RANGE || y > y0 + 4) return null;
      const [gx, gz] = toWorld(STAIR_DOOR[0] - 0.5, STAIR_DOOR[1]), [hx, hz] = toWorld(STAIR_DOOR[0] - 0.5, STAIR_DOOR[1] - 3);
      return { label: `Beklim de Martinitoren (± ${STEPS} treden)`, up: true, flash: `Eerste trans van de Martinitoren, ${REAL_H} m`, climb: STEPS, to: { x: gx, z: gz, y: top, heading: headingOf(hx - gx, hz - gz) } };
    },
    /** Spawn op de omloop (?toren=omloop): plek bij de trapdeur. */
    // spawn een paar meter van de trapdeur (buiten RANGE), zodat E daar paragliden is en niet de trap af
    gallerySpot() { const [x, z] = toWorld(STAIR_DOOR[0] - 0.5, STAIR_DOOR[1] - 4.5); return { x, z, y: top }; },
    doorSpot() { const [x, z] = toWorld(STAIR_DOOR[0] - 0.5, STAIR_DOOR[1] - 1.5); return { x, z, y: top }; },
    /** Camera boven niet in de toren: op de lijn speler → camera tot buiten de kern. true = geklemd. */
    clampCamera(cam, px, pz, py) {
      if (!near(px, pz) || !high(py)) return false;
      const [pu, pv] = toUV(px, pz);
      let [cu, cv] = toUV(cam.x, cam.z), moved = false;
      const inCore = (u, v) => Math.abs(u) < CORE[0] + 0.25 && Math.abs(v) < CORE[1] + 0.25 && cam.y < top + 18;
      if (inCore(cu, cv) && !inCore(pu, pv)) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (!inCore(pu + (cu - pu) * m, pv + (cv - pv) * m)) lo = m; else hi = m; }
        cu = pu + (cu - pu) * lo; cv = pv + (cv - pv) * lo; moved = true;
        const [x, z] = toWorld(cu, cv); cam.x = x; cam.z = z;
      }
      if (cam.y < top + 0.6) { cam.y = top + 0.6; moved = true; }
      return moved;
    },
  };
  return api;
}

/** ?toren=0 = oud gedrag (geen ingang, geen omloop). */
export const torenEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('toren') !== '0';

/** Richtingbordjes op de borstwering: [naam, lat, lon] (OSM/Wikipedia, afgerond). */
export const SIGN_TARGETS = [
  ['Grote Markt', 53.2190, 6.5672],
  ['Forum', 53.2176, 6.5688],
  ['Stadhuis', 53.2188, 6.5660],
  ['Der Aa-kerk', 53.2172, 6.5620],
  ['Academiegebouw', 53.2193, 6.5629],
  ['Noorderplantsoen', 53.2243, 6.5598],
  ['Hoofdstation', 53.2106, 6.5640],
  ['Groninger Museum', 53.2121, 6.5664],
  ['Prinsenhof', 53.2209, 6.5690],
];

/**
 * Plek per bordje: snijpunt van de straal midden toren → doel met de binnenkant van de balustrade. `targets` =
 * [{ naam, x, z }] (wereld). Bordjes die elkaar langs dezelfde zijde raken (< 1,3 m) gaan een rij hoger.
 * → [{ naam, dist, u, v, side: 'n'|'z'|'w'|'o', row }]
 */
export function signPlacements(targets, toUV, CEN) {
  const ru = RAIL[0] - 0.17, rv = RAIL[1] - 0.17; // net binnen het hekwerk (RAIL − 0,12)
  const out = [];
  for (const t of targets) {
    const [du, dv] = toUV(t.x, t.z);
    const L = Math.hypot(du, dv);
    if (L < 1) continue;
    const k = Math.min(ru / Math.abs(du || 1e-9), rv / Math.abs(dv || 1e-9));
    let u = du * k, v = dv * k;
    const side = Math.abs(u) >= ru - 1e-6 ? (u < 0 ? 'w' : 'o') : (v < 0 ? 'n' : 'z');
    // niet in de hoek (pinakel, hoekpijler): langs de zijde naar binnen schuiven
    if (side === 'w' || side === 'o') v = Math.max(-rv + 1.6, Math.min(rv - 1.6, v)); else u = Math.max(-ru + 1.6, Math.min(ru - 1.6, u));
    out.push({ naam: t.naam, dist: Math.hypot(t.x - CEN[0], t.z - CEN[1]), u, v, side, row: 0 });
  }
  for (const s of out) {
    const along = (p) => (p.side === 'w' || p.side === 'o' ? p.v : p.u);
    while (out.some((o) => o !== s && o.side === s.side && o.row === s.row && out.indexOf(o) < out.indexOf(s) && Math.abs(along(o) - along(s)) < 1.3)) s.row++;
  }
  return out;
}

/** Afstand netjes: 60 m, 270 m, 1,1 km. */
export const fmtDist = (m) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

/**
 * Camera op de omloop: over de schouder, zo ver naar achter als de kern toelaat (≤ 2,4 m), op 2,1 m boven de vloer,
 * kijkend naar een punt 30 m vooruit iets onder ooghoogte (de stad, niet de kruin van de speler).
 * → { pos: [x, y, z], look: [x, y, z] }
 */
export function galleryCamera(tu, x, z, y, heading, { back = 2.4, up = 2.1 } = {}) {
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const inCore = (px, pz) => { const [u, v] = tu.toUV(px, pz); return Math.abs(u) < CORE[0] + 0.3 && Math.abs(v) < CORE[1] + 0.3; };
  let lo = 0, hi = back;
  if (!inCore(x - fx * back, z - fz * back)) lo = back;
  else for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (inCore(x - fx * m, z - fz * m)) hi = m; else lo = m; }
  const d = lo;
  const side = d < 1.0 ? 0.45 : 0; // dicht op de rug: iets opzij (rechterschouder), anders vult het hoofd het beeld
  const rx = Math.cos(heading), rz = Math.sin(heading);
  return {
    pos: [x - fx * d + rx * side, y + up + (d < 1.0 ? 0.25 : 0), z - fz * d + rz * side],
    look: [x + fx * 30, y - 2.5, z + fz * 30],
  };
}
