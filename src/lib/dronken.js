/**
 * Twee dronken studenten op de Grote Markt (puur): tijdvenster, plek bij de bomen tegenover Vindicat, de
 * rol-/opzit-animatie, brabbelzinnen en het wegrollen voor een auto. Geen three, geen Math.random.
 * Coördinaten: lokale meters, x oost, z zuid.
 */
import { hash01 } from './facadeClass.js';

/** Vindicat atque Polit (Grote Markt 27, oostwand); de voorgevel kijkt naar het westen. Zie lib/students.js. */
export const VINDICAT = { x: 124.4, z: 47.2 };

export const NIGHT_FROM = 21, NIGHT_TO = 5;

/** 21:00–05:00. */
export function isDrunkHours(hours) {
  const h = ((hours % 24) + 24) % 24;
  return h >= NIGHT_FROM || h < NIGHT_TO;
}

/** `?dronken=1` altijd, `?dronken=0` nooit, anders alleen in het tijdvenster. */
export function dronkenActive(search, hours) {
  const v = new URLSearchParams(search ?? '').get('dronken');
  if (v === '0') return false;
  if (v === '1') return true;
  return isDrunkHours(hours);
}

/**
 * Plek: de boom die het dichtst bij het punt `reach` m recht voor Vindicat (naar het westen) staat, binnen 8–32 m van
 * de gevel. De jongens liggen naast die boom, aan de kant van de gevel. `blocked(x,z)` weert gebouwen/kramen.
 * Geeft null als er geen boom of geen vrije plek is.
 */
export function pickSpot(trees, { blocked = () => false, reach = 20, front = VINDICAT } = {}) {
  const target = { x: front.x - reach, z: front.z };
  const cand = (trees ?? [])
    .map((t) => ({ t, d: Math.hypot(t.x - front.x, t.z - front.z), e: Math.hypot(t.x - target.x, t.z - target.z) }))
    .filter((c) => c.d >= 8 && c.d <= 32 && c.t.x < front.x)
    .sort((a, b) => a.e - b.e);
  for (const { t } of cand) {
    // ring rond de boom, begin aan de gevelkant (oost) en loop rond
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const cx = t.x + Math.cos(a) * 2.4, cz = t.z + Math.sin(a) * 2.4;
      const hd = Math.atan2(front.z - cz, front.x - cx) + Math.PI / 2; // lengteas dwars op de gevel: ze rollen over het plein
      const ax = Math.cos(hd), az = Math.sin(hd);
      const pts = [[0, 0], [ax * 0.9, az * 0.9], [-ax * 0.9, -az * 0.9], [ax * 1.9, az * 1.9], [-ax * 1.9, -az * 1.9]];
      if (pts.some(([dx, dz]) => blocked(cx + dx, cz + dz))) continue;
      if (trees.some((o) => pts.some(([dx, dz]) => Math.hypot(o.x - (cx + dx), o.z - (cz + dz)) < 0.9))) continue;
      return { tree: { x: t.x, z: t.z }, x: cx, z: cz, heading: hd };
    }
  }
  return null;
}

/** Twee liggers: dwars naast elkaar op ~1,5 m, de tweede iets verdraaid. */
export function boysAt(spot) {
  if (!spot) return [];
  const px = -Math.sin(spot.heading), pz = Math.cos(spot.heading); // loodrecht op de lengteas
  return [
    { id: 'dronken-a', x: spot.x + px * 0.8, z: spot.z + pz * 0.8, heading: spot.heading + 0.15, hair: 0x2b2118, skin: 0xe2b595, portrait: 0, chest: '#d2a38b' },
    { id: 'dronken-b', x: spot.x - px * 0.8, z: spot.z - pz * 0.8, heading: spot.heading - 0.35, hair: 0xc8a050, skin: 0xefc7a8, portrait: 3, chest: '#dbaa90' },
  ];
}

/**
 * Houding op tijd `t` (s): `roll` = hoek om de lengteas (rad, heen en weer, af en toe een hele slag), `sit` 0..1 =
 * half overeind komen (valt daarna terug), `arm` 0..1 = arm in de lucht, `legs` = zwaaien van de benen.
 */
export function poseAt(t, seed = 0) {
  const ph = hash01(seed, 'ph') * 100;
  const s = t + ph;
  const roll = Math.sin(s * 0.55) * 1.25 + Math.sin(s * 0.23 + 1) * 0.9;
  const cyc = (s * 0.11) % 1; // ~9 s per opzit-ronde; opzitten alleen in het eerste deel
  let sit = 0;
  if (cyc < 0.35) { const u = cyc / 0.35; sit = Math.sin(u * Math.PI) ** 1.5 * 0.85; }
  const ac = (s * 0.17 + 0.4) % 1;
  const arm = ac < 0.3 ? Math.sin((ac / 0.3) * Math.PI) : 0;
  return { roll, sit, arm, legs: Math.sin(s * 1.3) * 0.25 };
}

export const LINES = [
  'Moi... nog één rondje!',
  'Waar is mien fiets?',
  'Ik bin nie dronken, de Grote Mark draait!',
  'Hé joh, kiek ais... de Martinitoren wiegt!',
  'Nog ain beerke, toe...',
  'Mien jas... wie het mien jas?',
  'Ik hou van joe, jongens!',
  'Wat is dat mooi, zo\'n pleintje.',
  'Zingen? Zingen!',
  'Aj kinnen nog, aj kinnen nog...',
];
export const SCREAMS = ['Hé! Pas op!', 'Ooooo, nait doun!', 'Oeps!', 'Niet over mien teun!'];

/** Brabbelzin voor jongen `i` bij ronde `n`; elke ronde een andere, deterministisch. */
export function lineFor(i, n) {
  return LINES[Math.floor(hash01(`${i}:${n}`, 'line') * LINES.length) % LINES.length];
}
export function screamFor(i, n) {
  return SCREAMS[Math.floor(hash01(`${i}:${n}`, 'scream') * SCREAMS.length) % SCREAMS.length];
}

/**
 * Wegrollen voor een auto: auto binnen `r` m en sneller dan 2 m/s → richting weg van de auto (genormeerd) of null.
 */
export function dodgeDir(boy, car, { r = 6, minSpeed = 2 } = {}) {
  if (!car || Math.abs(car.speed ?? 0) < minSpeed) return null;
  const dx = boy.x - car.x, dz = boy.z - car.z, d = Math.hypot(dx, dz);
  if (d > r) return null;
  if (d < 1e-3) return { x: 1, z: 0 };
  return { x: dx / d, z: dz / d };
}

/** Verplaatsing naar `home` begrenzen op `max` m. */
export function clampToHome(p, home, max = 6) {
  const dx = p.x - home.x, dz = p.z - home.z, d = Math.hypot(dx, dz);
  if (d <= max) return { x: p.x, z: p.z };
  return { x: home.x + (dx / d) * max, z: home.z + (dz / d) * max };
}

/** Luidheid 0..1 van het gelal op afstand `d` m (alleen binnen `range`). */
export function laughGain(d, range = 15) {
  if (!(d < range)) return 0;
  const u = 1 - d / range;
  return u * u;
}
