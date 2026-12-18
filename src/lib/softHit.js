// Omrijden: wat blokkeert een voertuig en wat geeft mee. Puur, geen three.
//
// Regel (gebruiker, dec 2026): met een voertuig blokkeren alleen gebouwen (incl. gebakken panden, Forum-botsvlak,
// bruggenhuisjes, viaducten, perrons) en andere auto's/bussen. Al het andere geeft mee: een botsingspolygoon met
// `poly.mass` (kg) is 'zacht'. Zachte polygonen blokkeren een voertuig nooit; ze vallen om (`poly.onBreak`, eenmalig tot
// reset) of laten de auto er met een schok doorheen (`poly.shock`, grote bomen, fonteinen, beelden); zonder beide (kaderand,
// brugleuning) rijdt de auto er gewoon doorheen met wat snelheidsverlies per contact. De auto verliest
// snelheid naar massa: een paaltje bijna niets, een kiosk of grote boom merkbaar. Te voet blokkeert alles zoals vroeger.

export const CAR_MASS = 1200;   // kg, gewone personenauto
export const FALL_MIN_SPEED = 0.8; // m/s: langzamer duwt de auto er alleen doorheen (geen omvallen, geen afremming)
export const KEEP_MIN = 0.35;   // nooit meer dan 65 % snelheidsverlies per klap
export const SHOCK_KEEP = 0.55; // grote boom/fontein/beeld: flink afremmen

/** Massa (kg) per soort zacht object; bepaalt de afremming en de schok. */
export const MASS = {
  paal: 25,          // paaltje/bolder, straatnaampaal, haltepaal
  bord: 35,          // verkeersbordpaal
  stoepbord: 12,
  fiets: 18,
  prullenbak: 40,
  terras: 25,        // tafeltje + stoelen, parasolvoet
  hek: 45,           // hekwerk, leuning, graffitihek
  bouwhek: 60,
  laadpaal: 120,
  automaat: 120,
  bank: 120,
  lantaarn: 150,
  verkeerslicht: 180,
  scooter: 100,
  plantenbak: 250,
  kraam: 300,        // marktkraam
  container: 300,    // ondergrondse container (bovenbak)
  kade: 80,          // deksloof langs het water: je mag het water in rijden
  leuning: 180,      // brugleuning (geen eigen animatie)
  zuil: 400,         // reclamezuil
  abri: 600,
  boomJong: 250,
  kiosk: 1500,
  boomGroot: 4000,   // schok: auto gaat erdoor, schudt en remt flink af
  fontein: 4000,
  kunst: 3000,
};

/** Blokkeert deze polygoon een voertuig? Alleen polygonen zonder massa (gebouwen e.d.). */
export const blocksVehicle = (poly) => !(poly && poly.mass > 0);

/**
 * Maak een botsingspolygoon zacht. `onBreak(dx,dz)` laat hem omvallen (createFallGroup zet die zelf);
 * `shock: true` = blijft staan, de auto gaat er met een schok doorheen. Geeft de polygoon terug.
 */
export function markSoft(poly, mass, { shock = false, kind = null } = {}) {
  poly.mass = mass;
  if (shock) poly.shock = true;
  if (kind) poly.softKind = kind;
  return poly;
}

/** Fractie van de snelheid die de auto houdt na het raken van een object van `mass` kg (impulsbehoud, begrensd). */
export function speedKeep(mass, carMass = CAR_MASS) {
  if (!(mass > 0)) return 1;
  return Math.max(KEEP_MIN, carMass / (carMass + mass));
}

/**
 * Wat er gebeurt als een voertuig met snelheid v (m/s) een zachte polygoon raakt.
 * `fresh` = eerste stap van dit contact (voor schok-objecten: één keer per doorrijden).
 * @returns {{fall: boolean, keep: number, impact: number}} keep = snelheidsfactor, impact = klap (m/s, voor geluid/camera)
 */
export function softHit(poly, v, fresh = true) {
  const s = Math.abs(v);
  if (poly.shock) {
    if (!fresh || s < FALL_MIN_SPEED) return { fall: false, keep: 1, impact: 0 };
    const keep = Math.min(SHOCK_KEEP, speedKeep(poly.mass));
    return { fall: false, keep, impact: s * (1 - keep) };
  }
  const falls = poly.breakable || typeof poly.onBreak === 'function';
  if (!falls) { // geen eigen animatie (kaderand, brugleuning): erdoorheen, één keer afremmen per contact
    if (!fresh || s < FALL_MIN_SPEED) return { fall: false, keep: 1, impact: 0 };
    const keep = speedKeep(poly.mass);
    return { fall: false, keep, impact: s * (1 - keep) };
  }
  if (poly.broken || s < FALL_MIN_SPEED) return { fall: false, keep: 1, impact: 0 };
  const keep = speedKeep(poly.mass);
  return { fall: true, keep, impact: s * (1 - keep) };
}

/** Camera-schok (m amplitude) voor een klap van `impact` m/s; 0 onder ~1 m/s. */
export function shakeFor(impact) {
  if (!(impact > 1)) return 0;
  return Math.min(0.35, (impact - 1) * 0.04);
}

/** Schok laten uitsterven: amplitude na dt s. */
export const shakeDecay = (amp, dt) => amp * Math.exp(-dt * 9);
