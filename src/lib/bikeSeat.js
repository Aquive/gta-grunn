// Zithouding op de eigen fiets (src/rideBike.js + src/riderPose.js `bike`). Puur (geen three).
// Maten uit de fiets in lib/bikeModels.js (port van leuven.site display_bicycle.py); de stuurhoek en de enkel op het pedaal
// naar leuven.site web/src/game/cycleFit.ts (MIT, Copyright (c) 2026 Living Boston contributors), aangepast aan deze fiets.
// Fietsruimte = groepsruimte van de rijder: voor = −z, rechts = +x, y omhoog, oorsprong op de grond onder de trapas-as.

export const BIKE_FIT = {
  saddle: { y: 0.966, z: 0.195 },          // bovenkant zadel (ovaal (−0,195, 0,923) + 0,043)
  bb: { y: 0.284, z: 0.069 },              // trapas (as van de crank)
  pedalR: 0.1565,                          // trapas → midden pedaal
  pedalX: 0.129,                           // pedaal dwars (rechts +, links −)
  phase0: Math.atan2(0.105, -0.116),       // hoek van de rechtercrank in het model (0 = recht omhoog, + = naar voren)
  grip: { x: 0.2375, y: 1.0115, z: -0.2375 }, // midden handvat
  steerPivot: { x: 0, y: 0.651, z: -0.378 }, // balhoofd (onderkant)
  steerAxis: (() => { const l = Math.hypot(0.148, 0.055); return { x: 0, y: 0.148 / l, z: 0.055 / l }; })(), // balhoofdhoek ~20°
  maxSteer: 0.6,                           // ~34°: zichtbare stuuruitslag bij lage snelheid (lib/cycling.js STEER)
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Stuurhoek uit bike.turn (lib/cycling.js zet daar al de zichtbare stuurhoek in); + = naar links. */
export const steerAngle = (turn) => clamp(turn, -BIKE_FIT.maxSteer, BIKE_FIT.maxSteer);

/** Draai punt p om de balhoofdas over `angle` (Rodrigues). */
export function rotateSteer(p, angle) {
  const { steerPivot: o, steerAxis: k } = BIKE_FIT;
  const v = { x: p.x - o.x, y: p.y - o.y, z: p.z - o.z };
  const c = Math.cos(angle), s = Math.sin(angle), d = (k.x * v.x + k.y * v.y + k.z * v.z) * (1 - c);
  return {
    x: o.x + v.x * c + (k.y * v.z - k.z * v.y) * s + k.x * d,
    y: o.y + v.y * c + (k.z * v.x - k.x * v.z) * s + k.y * d,
    z: o.z + v.z * c + (k.x * v.y - k.y * v.x) * s + k.z * d,
  };
}

/** 3×3-rotatiematrix (kolom-major, voor THREE.Matrix3.fromArray) om de balhoofdas. */
export function steerMatrix(angle) {
  const { x, y, z } = BIKE_FIT.steerAxis, c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [
    t * x * x + c, t * x * y + s * z, t * x * z - s * y,
    t * x * y - s * z, t * y * y + c, t * y * z + s * x,
    t * x * z + s * y, t * y * z - s * x, t * z * z + c,
  ];
}

/** Midden van het handvat (side +1 = rechts), meegedraaid met het stuur. */
export const grip = (side, steer = 0) => rotateSteer({ x: side * BIKE_FIT.grip.x, y: BIKE_FIT.grip.y, z: BIKE_FIT.grip.z }, steer);

/** Hoek van de crank van `side` (+1 rechts, −1 links = een halve slag verder); 0 = pedaal boven, + = naar voren. */
export const crankOf = (side, crank) => crank + (side > 0 ? 0 : Math.PI);

/** Midden van het pedaal van `side` bij crankfase `crank` (bike.crank uit lib/cycling.js, groeit met de afgelegde weg). */
export function pedal(side, crank) {
  const a = crankOf(side, crank), { bb, pedalR, pedalX } = BIKE_FIT;
  return { x: side * pedalX, y: bb.y + pedalR * Math.cos(a), z: bb.z - pedalR * Math.sin(a) };
}

/** Draaihoek voor de shader (om de x-as): brengt de modelcrank (phase0) naar `crank`. */
export const crankRotation = (crank) => BIKE_FIT.phase0 - crank;

/**
 * Enkeldoel op het pedaal: de bal van de voet staat op het pedaal, de enkel erachter en erboven. Boven in de slag zakt de
 * hiel, onderin wijzen de tenen omlaag (zoals pedalFoot in cycleFit.ts). `pitch` + = tenen omlaag.
 */
export function pedalFoot(side, crank) {
  const a = crankOf(side, crank), p = pedal(side, crank);
  const pitch = 0.28 - 0.2 * Math.cos(a) + 0.08 * Math.sin(a);
  const back = 0.105, up = 0.055; // bal → enkel in de voet
  return {
    target: { x: p.x + side * 0.012, y: p.y + 0.02 + up * Math.cos(pitch) + back * Math.sin(pitch), z: p.z + back * Math.cos(pitch) - up * Math.sin(pitch) },
    pitch,
  };
}

/**
 * Heup (midden tussen de heupgewrichten) op het zadel, zo hoog dat de enkel het onderste pedaal nog net haalt: survivor
 * (been 0,74 m) komt met het heupgewricht op zadelhoogte uit, een lang been zit erboven (hooguit +0,075 m). Een heel kort
 * been (Kenney, 0,53 m) zakt niet verder dan 0,06 m onder de zadelbovenkant: dan haalt de voet onderin het pedaal niet.
 * `legLen` = bovenbeen + onderbeen.
 */
export function seatHip(legLen) {
  const z = BIKE_FIT.saddle.z - 0.03;
  const low = pedalFoot(1, Math.PI).target; // rechterpedaal onderin
  const reach = 0.975 * legLen, dz = z - low.z;
  const y = low.y + Math.sqrt(Math.max(0, reach * reach - dz * dz));
  return { y: clamp(y, BIKE_FIT.saddle.y - 0.06, BIKE_FIT.saddle.y + 0.075), z };
}

/**
 * Voorover leunen (rad, + = voorover) zodat de schouders het stuur halen: de kleinste hoek waarbij de afstand schouder →
 * handvat ≤ 0,95 × armlengte. `shoulderUp` = schouderhoogte boven de heup, `pivotUp` = draaipunt van de romp boven de heup.
 */
export function seatLean({ hipY, hipZ, shoulderUp, pivotUp = 0, armLen, min = 0.1, max = 0.75 }) {
  const g = BIKE_FIT.grip, arm = shoulderUp - pivotUp;
  for (let lean = min; lean <= max; lean += 0.01) {
    const sy = hipY + pivotUp + arm * Math.cos(lean), sz = hipZ - arm * Math.sin(lean);
    if (Math.hypot(sy - (g.y + 0.04), sz - (g.z + 0.04)) <= 0.95 * armLen) return lean;
  }
  return max;
}
