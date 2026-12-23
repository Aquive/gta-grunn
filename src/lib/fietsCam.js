// First-person fietscamera (src/rideBike.js): puur, geen three. Fietsruimte zoals lib/bikeSeat.js: voor = −z, rechts = +x,
// y omhoog, oorsprong op de grond onder de trapas. Conventie leuven.site: yaw + = naar links draaien, rol + = naar links hellen.
//
// Gezien vs geschat: de fietsmaten komen uit lib/bikeModels.js / BIKE_FIT; het oogpunt is geschat. Een echte fietser kijkt
// van ~1,65 m recht boven het zadel; dan valt het stuur buiten beeld (60–70° onder de horizon). Net als in fietssimulators
// zit het oog daarom iets achter en boven het zadel en kijkt het ~14° omlaag, zodat stuur, handen en mand onderin beeld staan.

export const G = 9.81;
export const FP = {
  eye: { x: 0, y: 1.58, z: 0.45 }, // oog in fietsruimte (achter/boven het zadel: zie boven)
  lookDown: 0.24,                  // rad (~14°) standaard omlaag kijken
  baseFov: 72,                     // verticale FOV (graden) in FP, iets ruimer dan de 60° van de volgcamera
  speedFov: 9,                     // + graden bij fovFull m/s
  fovFull: 11,
  maxLean: 0.47,                   // ~27° grootste hellingshoek in een bocht
  leanRate: 8,                     // 1/s: hoe snel de helling de bocht volgt (de draaisnelheid is zelf al glad: lib/cycling.js)
  headComp: 0.35,                  // het hoofd houdt 35% van de helling recht (horizon kantelt 65% mee: rustiger beeld)
  bob: 0.012,                      // m: op-en-neer per pedaalslag
  sway: 0.012,                     // rad: zijwaarts wiegen per omwenteling (staand trappen/sprint ×2)
  turnLook: 0.12,                  // s: het hoofd kijkt zoveel × de draaisnelheid de bocht in (vooruitkijken)
  maxTurnLook: 0.2,                // rad: hooguit zo ver de bocht in
  turnLookRate: 6,                 // 1/s: demping van het in-de-bocht-kijken
  near: 0.06,                      // m: near-vlak in FP (stuur op ~0,7 m)
  maxLookYaw: 2.0,                 // rad: over de schouder
  maxLookUp: 0.75, maxLookDown: 0.6,
  shoulder: { x: 0.21, dy: -0.36, dz: -0.12 }, // t.o.v. het oog
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Evenwichtshelling voor een bocht: tan φ = v²/(g·r) = v·ω/g. `yawRate` in rad/s (+ = links), rol + = naar links. */
export function leanTarget(speed, yawRate, max = FP.maxLean) {
  if (!Number.isFinite(speed) || !Number.isFinite(yawRate)) return 0;
  return clamp(Math.atan((Math.max(0, speed) * yawRate) / G), -max, max);
}

/** Eerste-orde demping richting `target`, onafhankelijk van de stapgrootte. */
export const smoothToward = (cur, target, dt, rate) => cur + (target - cur) * (1 - Math.exp(-rate * Math.max(0, dt)));

/** Kleinste hoekverschil a − b in (−π, π]. */
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Hoe ver het hoofd de bocht in kijkt (rad, + = links) bij draaisnelheid `yawRate` (+ = links). */
export const turnLookTarget = (yawRate) => (Number.isFinite(yawRate) ? clamp(yawRate * FP.turnLook, -FP.maxTurnLook, FP.maxTurnLook) : 0);

/** FOV in FP: licht ruimer bij snelheid (reduced = vast). */
export function fpFov(speed, reduced = false) {
  if (reduced) return FP.baseFov;
  const k = clamp(Math.abs(speed) / FP.fovFull, 0, 1);
  return FP.baseFov + FP.speedFov * k * k;
}

/**
 * Hoofdbeweging in het trapritme: `crank` = bike.crank (2 pedaalslagen per omwenteling), `pedaling` = er wordt getrapt.
 * Geeft {y (m), roll (rad, + = links)}; stil bij stilstand, uitrollen (half) of reduced.
 */
export function pedalBob(crank, speed, { pedaling = true, sprint = false, reduced = false } = {}) {
  const k = clamp(Math.abs(speed) / 4, 0, 1) * (pedaling ? 1 : 0.25);
  if (reduced || !(k > 0)) return { y: 0, roll: 0 };
  const effort = sprint ? 2 : 1;
  return { y: FP.bob * k * effort * 0.5 * Math.cos(2 * crank), roll: FP.sway * k * effort * Math.sin(crank) };
}

/** Rondkijken in FP: muis (dragOrbit yaw/pitch, pitch + = camera hoger = omlaag kijken) plus rechterstick (−1..1). */
export function lookAngles(orbitYaw = 0, orbitPitch = 0, stickX = 0, stickY = 0) {
  const yaw = clamp(orbitYaw - 1.4 * stickX, -FP.maxLookYaw, FP.maxLookYaw);
  const pitch = clamp(-orbitPitch - 0.6 * stickY, -FP.maxLookDown, FP.maxLookUp); // + = omhoog
  return { yaw, pitch };
}

/**
 * Hoek (rad) onder de kijkrichting waaronder punt `p` (fietsruimte) vanuit het oog staat, bij `lookDown` omlaag kijken;
 * en de zijhoek. Voor de test dat stuur en mand in beeld vallen.
 */
export function viewAngles(p, eye = FP.eye, lookDown = FP.lookDown) {
  const dy = p.y - eye.y, dz = eye.z - p.z, dx = p.x - eye.x; // dz = afstand naar voren
  const down = Math.atan2(-dy, dz) - lookDown;
  const side = Math.atan2(dx, Math.hypot(dz, dy));
  return { down, side };
}

/** Schouder in fietsruimte (side +1 = rechts). */
export const shoulderOf = (side, eye = FP.eye) => ({ x: side * FP.shoulder.x, y: eye.y + FP.shoulder.dy, z: eye.z + FP.shoulder.dz });

/** Camerakeuze: URL (?fietscam=fp|tp) gaat voor, dan de bewaarde keuze, standaard derde persoon. */
export function camModeFrom(search = '', stored = null) {
  const q = new URLSearchParams(search).get('fietscam');
  if (q === 'fp' || q === 'tp') return q;
  return stored === 'fp' ? 'fp' : 'tp';
}
