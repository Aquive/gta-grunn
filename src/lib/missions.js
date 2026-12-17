import { t, getLang } from '../strings.js';
import { missionPoints } from '../score.js';
// Pure missielogica: doelstraat kiezen, aankomst detecteren, punten berekenen.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Punt van de straat (midden van segmentstukken van ≤ 100 m) dat het dichtst bij afstand `want` van `from` ligt, binnen
 * [minDist, maxDist]; null als de straat nergens in dat venster komt. Voorkomt dat lange corridorwegen
 * (Hoendiep, Hoogkerk) een verre middenpunt als doel krijgen.
 */
function pointNearDistance(roads, from, want, minDist, maxDist) {
  let best = null, bestGap = Infinity;
  for (const r of roads) {
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i];
      const n = Math.max(1, Math.ceil(dist(a, b) / 100));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const d = dist(p, from);
        if (d < minDist || d > maxDist) continue;
        const gap = Math.abs(d - want);
        if (gap < bestGap) { bestGap = gap; best = p; }
      }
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
    const point = pointNearDistance(rs, [car.x, car.z], (minDist + maxDist) / 2, minDist, maxDist);
    if (point) candidates.push({ name, point });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => (a.name < b.name ? -1 : 1)); // deterministisch bij vaste rng
  return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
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

/** In het spel uitgekozen plekken [x, z] voor de aankomstring; elk gebouw uit LANDMARK_NAMES heeft er een. */
export const LANDMARK_SPOT = {
  martinitoren: [99, 7.1],
  martinikerk: [99, 7.1], // bewust dezelfde plek als de toren
  forum: [232.3, 74.7],
  korenbeurs: [-173.9, 280.4],
  aakerk: [-317.8, 335.1],
  academiegebouw: [-219.1, 30.3],
  nieuwekerk: [-297.1, -426.8],
  station: [-171.8, 876.4],
  museum: [-48.6, 791.2], // in de passage: ~8 m breed, dus de ring loopt aan de zijkanten de muur in
  oosterpoort: [611.4, 554.9],
  stadhuis: [59, 87],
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

export const RING_RADIUS = 6; // m: de gele ring; bij bezorgen en foto's ook precies het aankomstgebied

/** landmarks: [{id, name, x, z}] (x, z = LANDMARK_SPOT) -> {name, point, kind, radius} of null. */
export function pickLandmarkTarget(landmarks, car, kind, rng = Math.random, { minDist = 60, maxDist = 900 } = {}) {
  const c = landmarks
    .map((l) => ({ l, d: Math.hypot(l.x - car.x, l.z - car.z) }))
    .filter(({ d }) => d >= minDist && d <= maxDist)
    .sort((a, b) => (a.l.id < b.l.id ? -1 : 1));
  if (!c.length) return null;
  const { l } = c[Math.min(c.length - 1, Math.floor(rng() * c.length))];
  return { name: l.name, point: [l.x, l.z], kind, id: l.id, radius: RING_RADIUS };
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
