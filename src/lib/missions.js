import { t, getLang } from '../strings.js';
import { distToSegment } from './polygon.js';
import { missionPoints } from '../score.js';
// Pure missielogica: doelstraat kiezen, aankomst detecteren, punten berekenen.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function longestSegmentMid(roads) {
  let best = null, bestLen = -1;
  for (const r of roads) {
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i];
      const len = dist(a, b);
      if (len > bestLen) { bestLen = len; best = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    }
  }
  return best;
}

export function pickTarget(roads, car, rng = Math.random, { minDist = 150, maxDist = 700 } = {}) {
  const byName = new Map();
  for (const r of roads) {
    if (r.group !== 'road' || !r.name || !r.points || r.points.length < 2) continue;
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const candidates = [];
  for (const [name, rs] of byName) {
    const point = longestSegmentMid(rs);
    if (!point) continue;
    const d = dist(point, [car.x, car.z]);
    if (d >= minDist && d <= maxDist) candidates.push({ name, point });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => (a.name < b.name ? -1 : 1)); // deterministisch bij vaste rng
  return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
}

/** Afstand van punt tot dichtstbijzijnde rand van een footprint-ring. */
export function wallDistance(ring, point) {
  let best = Infinity;
  for (let i = 1; i < ring.length; i++) best = Math.min(best, distToSegment(point, ring[i - 1], ring[i]));
  return best;
}

export const MISSION_KINDS = ['street', 'deliver', 'photo'];
/** Deterministisch afwisselen: rij-naar-straat, bezorg, foto. */
export const kindFor = (index) => MISSION_KINDS[((index % 3) + 3) % 3];

export const LANDMARK_NAMES = {
  martinitoren: 'de Martinitoren', aakerk: 'de Aa-kerk', academiegebouw: 'het Academiegebouw',
  forum: 'het Forum', stadhuis: 'het Stadhuis', korenbeurs: 'de Korenbeurs',
  nieuwekerk: 'de Nieuwe Kerk', martinikerk: 'de Martinikerk',
  station: 'het Hoofdstation', museum: 'het Groninger Museum', oosterpoort: 'De Oosterpoort',
};

export function missionText(kind, name) {
  if (kind === 'deliver') return t('mission.deliver', { name });
  if (kind === 'photo') return t('mission.photo', { name });
  return t('mission.go', { name });
}

/** Missie-afronding: "Goud zo!" (alleen Gronings) + punten, snelheid en combo. */
export function missionResultText(pts, avgKmh, mult = 1, lang = getLang()) {
  const well = lang === 'gn' ? `${t('mission.well', {}, lang)} ` : '';
  return `${well}${t('mission.result', { pts, kmh: avgKmh }, lang)}${mult > 1 ? ` · ${t('combo', { mult }, lang)}` : ''}`;
}

/** landmarks: [{id, name, x, z}] -> {name, point, kind} of null. */
export function pickLandmarkTarget(landmarks, car, kind, rng = Math.random, { minDist = 60, maxDist = 900 } = {}) {
  const c = landmarks
    .map((l) => ({ l, d: Math.hypot(l.x - car.x, l.z - car.z) }))
    .filter(({ d }) => d >= minDist && d <= maxDist)
    .sort((a, b) => (a.l.id < b.l.id ? -1 : 1));
  if (!c.length) return null;
  const { l } = c[Math.min(c.length - 1, Math.floor(rng() * c.length))];
  const base = kind === 'photo' ? 10 : 15;
  return { name: l.name, point: [l.x, l.z], kind, id: l.id, radius: Math.max(base, (l.wallDist || 0) + 4) };
}

export function createMission(target, now, startPos = null, kind = target.kind || 'street') {
  return { target, kind, startedAt: now, startPos, collisions: 0, arrivedSince: null };
}

/** ctx = {street, x, z, speed}. */
export function isArrived(mission, ctx, now) {
  const kind = mission.kind || 'street';
  let ok;
  if (kind === 'street') ok = ctx.street === mission.target.name;
  else {
    const d = Math.hypot(mission.target.point[0] - ctx.x, mission.target.point[1] - ctx.z);
    const r = mission.target.radius ?? (kind === 'photo' ? 10 : 15);
    if (kind === 'deliver') return d <= r;
    ok = d <= r && Math.abs(ctx.speed) < 0.5;
  }
  if (!ok) { mission.arrivedSince = null; return false; }
  if (mission.arrivedSince == null) mission.arrivedSince = now;
  return now - mission.arrivedSince >= (kind === 'photo' ? 2000 : 1000);
}

/** Voortgang (0..1) van het 2 s-fotomoment, voor het HUD-kader. */
export function photoProgress(mission, now) {
  if (mission.kind !== 'photo' || mission.arrivedSince == null) return 0;
  return Math.min(1, (now - mission.arrivedSince) / 2000);
}

export function scoreFor(mission, now, pathLength) {
  const elapsed = Math.max((now - mission.startedAt) / 1000, 1);
  const penalty = Math.min(100, 25 * (mission.collisions || 0));
  return { points: Math.max(50, missionPoints(elapsed, pathLength) - penalty), avgKmh: Math.round(pathLength / elapsed * 3.6) };
}

export function distanceTo(mission, car) {
  return Math.hypot(mission.target.point[0] - car.x, mission.target.point[1] - car.z);
}
