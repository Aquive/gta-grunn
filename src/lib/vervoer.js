// Direct wisselen van vervoer (toetsen 1–4, keuzebalk met Tab, gamepad kruisje): pure toestandsmachine, geen three.
// Huidige toestand → modus; (modus, doel) → stappen die src/vervoer.js uitvoert.
// Paragliden, de toren, tokkelbaan, boot en bus zijn géén doel: die ontdek je zelf op hun plek (Verken-tab 'Doen',
// lib/activiteiten.js). Wel kun je er direct uit wisselen naar lopen/auto/fiets/board.
//
// Stappen (volgorde = uitvoervolgorde):
//   uit de huidige toestand: leaveBus, leaveBoat, leaveZip, endGlide, stowBoard, stowBike, leaveCar
//   dan (behalve naar de auto) onFoot = te voet op een geldige plek op de grond (uit de lucht/het water/de bus)
//   en het doel: summonCar, spawnBike, mountBoard (lopen = alleen de stappen hierboven)

/** Vervoer dat je direct kunt kiezen, in volgorde van de sneltoetsen. */
export const MODES = ['lopen', 'auto', 'fiets', 'board'];
/** KeyboardEvent.code → vervoer. */
export const KEYS = { 'Digit1': 'lopen', 'Digit2': 'auto', 'Digit3': 'fiets', 'Digit4': 'board' };
export const KEY_OF = Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [v, k.replace('Digit', '')]));
export const LABELS = { lopen: 'Lopen', auto: 'Auto', fiets: 'Fiets', board: 'Longboard', glider: 'Paraglider', bus: 'Bus', boot: 'Boot', tokkel: 'Tokkelbaan' };

const LEAVE = { bus: 'leaveBus', boot: 'leaveBoat', tokkel: 'leaveZip', glider: 'endGlide', board: 'stowBoard', fiets: 'stowBike', auto: 'leaveCar' };
const ENTER = { lopen: [], auto: ['summonCar'], fiets: ['spawnBike'], board: ['mountBoard'] };
const ALREADY = { lopen: 'Je loopt al', auto: 'Je zit al in de auto', fiets: 'Je fietst al', board: 'Je staat al op het board' };
const TELEPORT = new Set(['summonCar']);

/**
 * Modus uit de toestand van de systemen. s = {inCar, bike, board, glide, bus, boat, zip} (booleans).
 * Voorrang: wat de speler het meest vastzet eerst (bus/boot/kabel), dan de lucht, dan het board, de fiets, de auto.
 */
/** Verder dan dit (m) van de speler staat de dichtstbijzijnde rijbaan (voetgangersgebied): auto daar neerzetten, speler loopt erheen. */
export const CAR_FAR = 20;
/** Auto ophalen: 'in' = direct instappen (rijbaan dichtbij), 'walk' = auto staat verderop, te voet erheen. */
export function carSummon(from, target, onFootNow = true, far = CAR_FAR) {
  return onFootNow && Math.hypot(target.x - from.x, target.z - from.z) > far ? 'walk' : 'in';
}

export function currentMode(s = {}) {
  if (s.bus) return 'bus';
  if (s.boat) return 'boot';
  if (s.zip) return 'tokkel';
  if (s.glide) return 'glider';
  if (s.board) return 'board';
  if (s.bike) return 'fiets';
  if (s.inCar) return 'auto';
  return 'lopen';
}

/**
 * Plan om van `from` naar `to` te gaan. ctx = {paused, busy, disabled: [vervoer dat uit staat]}.
 * Geeft {ok: true, steps, fade} of {ok: false, reason, same?}.
 */
export function planSwitch(from, to, ctx = {}) {
  if (!ENTER[to]) return { ok: false, reason: 'Onbekend vervoer' };
  if (ctx.paused) return { ok: false, reason: 'Het spel staat stil' };
  if (ctx.busy) return { ok: false, reason: 'Even wachten…' };
  if (ctx.disabled?.includes(to)) return { ok: false, reason: `${LABELS[to]} staat uit` };
  if (from === to) return { ok: false, reason: ALREADY[to], same: true };
  const steps = [];
  if (LEAVE[from]) steps.push(LEAVE[from]);
  if (to !== 'auto' && from !== 'lopen') steps.push('onFoot');
  steps.push(...ENTER[to]);
  const fade = steps.some((s) => TELEPORT.has(s)) || ['glider', 'boot', 'bus', 'tokkel'].includes(from);
  return { ok: true, steps, fade };
}

/** Volgend/vorig vervoer (gamepad kruisje). Vanuit bus/boot/kabel/lucht = lopen als startpunt. */
export function cycleMode(mode, dir = 1) {
  const i = MODES.indexOf(mode), n = MODES.length;
  return MODES[(((i < 0 ? 0 : i) + dir) % n + n) % n];
}

/** ?vervoer=fiets|auto|lopen|board (ook bike/car/walk/longboard); null als ontbreekt/onbekend. */
export function parseVervoer(search = '') {
  const v = new URLSearchParams(search).get('vervoer');
  if (!v) return null;
  const alias = { walk: 'lopen', voet: 'lopen', car: 'auto', bike: 'fiets', longboard: 'board', skateboard: 'board' };
  const m = alias[v.toLowerCase()] ?? v.toLowerCase();
  return MODES.includes(m) ? m : null;
}
