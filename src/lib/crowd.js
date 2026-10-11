// Bevolkingsmix en groepjes (pure, geen three): wie een voetganger is (leeftijd, geslacht), met wie hij loopt
// (partner, kinderen) en wat hij bij zich heeft (kinderwagen, rollator, hond). src/crowd.js zet dit om in volgers
// voor de VAT-renderer (src/people.js) en in instances van de rekwisietenmesh (src/crowdProps.js).
import { hash, unit, pickLook } from './people.js';

/**
 * Kansen per groep (per voetganger uit de simulatie, de 'leider'). Overdag: ~11 % kinderen, ~21 % ouderen, 5 %
 * kinderwagen, 8 % hond onder alle figuren. 's Nachts schrumpen gezinnen en kinderwagens tot `nightKids` × hun kans.
 */
export const MIX = {
  dog: 0.08, rollator: 0.035, couple: 0.1, family: 0.105, stroller: 0.05,
  elderSingle: 0.2, elderDog: 0.3, elderCouple: 0.35, twoKids: 0.45, nightKids: 0.15,
};

/** Hondenrassen: lengte/hoogte/breedte t.o.v. het basismodel, vachtkleuren, oortype (0 hangoor, 1 staoor). */
export const DOG_BREEDS = [
  { name: 'labrador', len: 1.25, height: 1.2, width: 1.15, coats: ['#d8b070', '#2a2420', '#7a4a24'], ears: 0 },
  { name: 'teckel', len: 1.05, height: 0.55, width: 0.85, coats: ['#7a3a1a', '#2a1a14'], ears: 0 },
  { name: 'terrier', len: 0.75, height: 0.75, width: 0.8, coats: ['#f0ece0', '#c8a878', '#3a3430'], ears: 1 },
  { name: 'herder', len: 1.3, height: 1.25, width: 1.1, coats: ['#8a5a2a', '#3a2a1e'], ears: 1 },
  { name: 'kooiker', len: 0.95, height: 0.9, width: 0.9, coats: ['#b8642a', '#f2ece2'], ears: 0 },
];

/**
 * Persona van leider-id bij nachtfactor 0..1: { group, leader: {age, female}, followers: [{age, female}], prop, breed }.
 * group: 'single' | 'couple' | 'family' | 'stroller' | 'dog' | 'rollator'.
 */
export function pickPersona(id, night = 0) {
  const r = unit(id * 31 + 11), u = (k) => unit(id * 31 + k);
  const kidK = 1 - (1 - MIX.nightKids) * Math.min(1, Math.max(0, night));
  let acc = 0;
  const zone = (p) => r >= acc && r < (acc += p);
  const female = u(1) < 0.52;
  if (zone(MIX.dog)) {
    const elder = u(2) < MIX.elderDog;
    const b = hash(id * 31 + 3) % DOG_BREEDS.length;
    return { group: 'dog', leader: { age: elder ? 'elder' : 'adult', female }, followers: [], prop: 'dog', breed: b, coat: hash(id * 31 + 4) % DOG_BREEDS[b].coats.length };
  }
  if (zone(MIX.rollator)) return { group: 'rollator', leader: { age: 'elder', female: u(1) < 0.65 }, followers: [], prop: 'rollator' };
  if (zone(MIX.couple)) {
    const age = u(2) < MIX.elderCouple ? 'elder' : 'adult';
    // meestal man + vrouw, soms twee vrouwen of twee mannen
    const same = u(3) < 0.12;
    return { group: 'couple', leader: { age, female }, followers: [{ age, female: same ? female : !female }], prop: null };
  }
  if (zone(MIX.family * kidK)) {
    const kids = u(2) < MIX.twoKids ? 2 : 1;
    return { group: 'family', leader: { age: 'adult', female: u(1) < 0.6 }, followers: Array.from({ length: kids }, (_, k) => ({ age: 'child', female: u(4 + k) < 0.5 })), prop: null };
  }
  if (zone(MIX.stroller * kidK)) return { group: 'stroller', leader: { age: 'adult', female: u(1) < 0.65 }, followers: [], prop: 'stroller' };
  return { group: 'single', leader: { age: u(2) < MIX.elderSingle ? 'elder' : 'adult', female }, followers: [], prop: null };
}

/** Uiterlijk van groepslid k (0 = leider) van leider-id: deterministisch, met de prop alleen bij de leider. */
export function memberLook(id, persona, k = 0) {
  const m = k === 0 ? persona.leader : persona.followers[k - 1];
  return pickLook(id * 4 + k, { age: m.age, female: m.female, prop: k === 0 ? persona.prop : null });
}

/**
 * Plaats van volgers en prop t.o.v. de leider, in meters: right (+ = rechts) en fwd (+ = vooruit). Kinderen lopen
 * naast de ouder (met twee: links en rechts), de partner rechts, de kinderwagen/rollator vóór de duwer, de hond
 * schuin voor (rechts, aan de lijn in de rechterhand).
 */
export function groupLayout(persona) {
  const members = [];
  if (persona.group === 'couple') members.push({ right: 0.62, fwd: 0 });
  if (persona.group === 'family') {
    members.push({ right: 0.55, fwd: 0.05 });
    if (persona.followers.length > 1) members.push({ right: -0.55, fwd: 0.1 });
  }
  const prop = persona.prop === 'stroller' ? { right: 0, fwd: 0.95 }
    : persona.prop === 'rollator' ? { right: 0, fwd: 0.62 }
      : persona.prop === 'dog' ? { right: 0.55, fwd: 1.25 } : null;
  return { members, prop };
}

/** Wereldpositie van een lokale offset bij heading h (vooruit = (sin h, −cos h), rechts = (cos h, sin h)). */
export function offsetToWorld(x, z, h, right, fwd) {
  const s = Math.sin(h), c = Math.cos(h);
  return [x + fwd * s + right * c, z - fwd * c + right * s];
}

/** Kleine dwaalbeweging (meters) voor kinderen en honden: langzame sinussen, per id verschoven. */
export function wander(id, t, amp) {
  const a = unit(id * 7 + 1) * 6.283, b = unit(id * 7 + 2) * 6.283;
  return [amp * Math.sin(t * 0.37 + a), amp * 0.6 * Math.sin(t * 0.53 + b)];
}

/**
 * Volger naar doel (tx, tz) met eerste-orde-vertraging; bij een sprong (respawn leider, > snapDist) direct erheen.
 * Kijkrichting: `heading` (van de leider), of met useMotion de bewegingsrichting zolang hij sneller gaat dan 0,25 m/s
 * (hond). Wijzigt f (x, z, heading).
 * @returns {number} afgelegde afstand
 */
export function followStep(f, tx, tz, heading, dt, { rate = 6, snapDist = 4, useMotion = false } = {}) {
  const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  if (!(d < snapDist)) { f.x = tx; f.z = tz; f.heading = heading; return 0; }
  const k = 1 - Math.exp(-rate * dt);
  const mx = dx * k, mz = dz * k, moved = Math.hypot(mx, mz);
  f.x += mx; f.z += mz;
  f.heading = useMotion && moved > 0.25 * dt ? Math.atan2(mx, -mz) : heading;
  return moved;
}

/** Hand van de lijn/stok in de 'hold'-houding (VAT, modelruimte bij schaal 1; rechts = +x, vooruit = −z). */
export const HOLD_HAND = { x: 0.24, y: 0.78, z: -0.3 };
/** Handvatten in de 'push'-houding: x = ±PUSH_HAND.x. */
export const PUSH_HAND = { x: 0.19, y: 0.9, z: -0.42 };

/** Nachtfactor 0..1 uit de dag/nacht-stand (scene.userData.dayMode; zelfde maat als de studenten: ramen 0..0,8). */
export function nightOf(mode) {
  const w = mode?.windows;
  return Number.isFinite(w) ? Math.min(1, Math.max(0, w / 0.8)) : 0;
}

/** Kleuren (sRGB-hex) van kinderwagenstof, rollatorframe en hondenlijn; keuze op leider-id. */
export const PROP_COLORS = {
  stroller: ['#2a3550', '#55585e', '#3e5a3a', '#7a2a2e', '#c8bca0', '#1c1c1f', '#8aa8c8'],
  rollator: ['#b02a2a', '#2a4a8a', '#8a8f96', '#4a4a50', '#5a2a40'],
  leash: ['#c03030', '#1c1c1f', '#2f4a7a', '#d8a83a', '#3e6b5a'],
};
export const propColor = (kind, id) => PROP_COLORS[kind][hash(id * 17 + 5) % PROP_COLORS[kind].length];

/**
 * Kinderwagen/rollator: star vóór de duwer, zo geschaald dat de beugel in zijn handen ligt (hand = PUSH_HAND × schaal;
 * de beugel van het model ligt op fwd − PUSH_HAND.z vóór de duwer bij schaal 1).
 */
export function pushedPose(x, z, h, fwd, scale) {
  const [px, pz] = offsetToWorld(x, z, h, 0, fwd * scale);
  return { x: px, z: pz, heading: h, scale };
}

/**
 * Lijn van de hand van het baasje (HOLD_HAND, met schaal) naar de halsband van de hond (model: halsband op
 * (0, 0.4, −0.22) bij rasmaat 1). Hoogtes t.o.v. het maaiveld.
 * @returns {[number, number, number, number, number, number]} ax, ay, az, bx, by, bz
 */
export function leashEnds(owner, dog, breed) {
  const [ax, az] = offsetToWorld(owner.x, owner.z, owner.heading, HOLD_HAND.x * owner.scale, -HOLD_HAND.z * owner.scale);
  const [bx, bz] = offsetToWorld(dog.x, dog.z, dog.heading, 0, 0.22 * breed.len);
  return [ax, HOLD_HAND.y * owner.scale, az, bx, 0.4 * breed.height, bz];
}

/** Eerste id ≥ start waarvan de persona (overdag) groep `group` heeft en pred(persona, leiderlook) klopt. */
export function findPersonaId(group, pred = () => true, start = 0, limit = 100000) {
  for (let id = start; id < start + limit; id++) {
    const p = pickPersona(id);
    if (p.group === group && pred(p, memberLook(id, p, 0))) return id;
  }
  return -1;
}

/**
 * Eerste vrije plek voor een volger: kandidaten [right, fwd] t.o.v. de leider (gewenst, halve zijafstand, recht achter
 * de leider); isBlocked(x, z) test op gevels. Alles geblokkeerd → de plek van de leider zelf.
 * @returns {[number, number]} wereldpositie
 */
export function pickFreeSlot(x, z, h, cands, isBlocked) {
  for (const [r, f] of cands) {
    const w = offsetToWorld(x, z, h, r, f);
    if (!isBlocked(w[0], w[1])) return w;
  }
  return [x, z];
}

/** Kandidaat-plekken voor volger k met gewenste plek (right, fwd): ernaast, dichter bij de leider, daarachter. */
export const slotCandidates = (right, fwd, k) => [[right, fwd], [right * 0.5, fwd], [0, -0.9 - 0.7 * k]];

/** Doel op `dist` m van (px, pz) weg van (ax, az) (wegspringen na een aanrijding). */
export function fleeTarget(px, pz, ax, az, dist) {
  const dx = px - ax, dz = pz - az, d = Math.hypot(dx, dz) || 1;
  return [px + (dx / d) * dist, pz + (dz / d) * dist];
}

/** Blaf van een hond: hoorbaar tot BARK_RANGE m; gain 0..1 neemt kwadratisch af met de afstand tot de luisteraar. */
export const BARK_RANGE = 28;
export function barkGain(dist) {
  if (!(dist < BARK_RANGE)) return 0;
  const k = 1 - dist / BARK_RANGE;
  return 0.9 * k * k;
}
/** Seconden tot de volgende blaf: 4–12 s, korter (1,5–4 s) als de speler rent of rijdt (snelheid in m/s) of de hond net schrok. */
export function barkDelay(r, playerSpeed = 0, scared = false) {
  const lively = scared || Math.abs(playerSpeed) > 4;
  return lively ? 1.5 + 2.5 * r : 4 + 8 * r;
}
/** Hoogte van de blaf (Hz) per ras-schaal: groot = laag. */
export const barkPitch = (len) => 520 / Math.max(0.6, Math.min(1.5, len)) ;
