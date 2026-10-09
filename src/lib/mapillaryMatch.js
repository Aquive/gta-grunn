import { ORIGIN } from './coords.js';
import { nearestRoadSegment } from './nearestRoad.js';

const R = 6371000;
const DEG = Math.PI / 180;

/** Inverse van project(): lokale meters (x oost, z zuid) naar WGS84. */
export function unproject(x, z, origin = ORIGIN) {
  return {
    lat: origin.lat - z / (DEG * R),
    lon: origin.lon + x / (DEG * R * Math.cos(origin.lat * DEG)),
  };
}

/** Kleinste absolute hoekverschil in graden (0..180), met wraparound bij 360. */
export function angleDiff(a, b) {
  const d = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return d;
}

/** Kompaspeiling (graden, kloksgewijs vanaf noord) van punt a naar b in lokale meters (noord = -z). */
export function bearingTo(a, b) {
  const deg = Math.atan2(b[0] - a[0], -(b[1] - a[1])) / DEG;
  return (deg + 360) % 360;
}

/**
 * Selecteer beelden die naar een gevelmidden kijken.
 * facadeMid [x,z] in lokale meters; images [{id, x, z, angle, isPano, ...}] ook in lokale meters.
 * Pano: alleen afstand telt. Anders: kijkrichting binnen maxAngle van de richting naar de gevel.
 * Retourneert op afstand gesorteerde kopieen met dist en bearing/angleOff.
 */
export function matchImagesToFacade(facadeMid, images, { minDist = 4, maxDist = 30, maxAngle = 35 } = {}) {
  const out = [];
  for (const im of images) {
    const dist = Math.hypot(facadeMid[0] - im.x, facadeMid[1] - im.z);
    if (!(dist >= minDist && dist <= maxDist)) continue;
    const bearing = bearingTo([im.x, im.z], facadeMid);
    if (im.isPano) {
      out.push({ ...im, dist, bearing, angleOff: null });
      continue;
    }
    if (typeof im.angle !== 'number' || Number.isNaN(im.angle)) continue;
    const angleOff = angleDiff(im.angle, bearing);
    if (angleOff <= maxAngle) out.push({ ...im, dist, bearing, angleOff });
  }
  return out.sort((a, b) => a.dist - b.dist || String(a.id).localeCompare(String(b.id)));
}

/**
 * Straatgevel van een pand: de footprint-rand (>= minLen m) waarvan het midden het dichtst bij een benoemde
 * weg ligt (binnen maxRoad m). Retourneert {mid, a, b, len, road, dist} of null.
 */
export function streetFacade(footprint, roadIndex, { minLen = 4, maxRoad = 25 } = {}) {
  let best = null;
  for (let i = 0; i < footprint.length - 1; i++) {
    const a = footprint[i], b = footprint[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < minLen) continue;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const seg = nearestRoadSegment(roadIndex, mid[0], mid[1], maxRoad);
    if (!seg) continue;
    if (!best || seg.dist < best.dist - 0.5 || (Math.abs(seg.dist - best.dist) <= 0.5 && len > best.len)) {
      best = { mid, a, b, len, road: seg.name, dist: seg.dist };
    }
  }
  return best;
}

import { segmentsIntersect, pointInPolygon } from './polygon.js';

/**
 * Zichtlijncheck: true als de lijn camera -> gevelmidden een andere footprint kruist, of de camera
 * binnen een andere footprint staat. `footprints` zijn de ringen van alle ANDERE panden.
 * De lijn wordt aan de gevelkant 0,3 m ingekort zodat de eigen gevel niet meetelt.
 */
export function isSightBlocked(cam, target, footprints) {
  const dx = target[0] - cam[0], dz = target[1] - cam[1];
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return false;
  const end = [target[0] - (dx / len) * 0.3, target[1] - (dz / len) * 0.3];
  for (const ring of footprints) {
    if (pointInPolygon(cam, ring)) return true;
    for (let i = 0; i < ring.length - 1; i++) {
      if (segmentsIntersect(cam, end, ring[i], ring[i + 1])) return true;
    }
  }
  return false;
}

/** Kies de beste n beelden: eerst vrij zicht, dan lage hoekafwijking en afstand rond 12 m, dan nieuwste. */
export function pickBestImages(matches, footprints, n = 3, facadeMid) {
  const scored = matches
    .map((m) => ({ ...m, blocked: facadeMid ? isSightBlocked([m.x, m.z], facadeMid, footprints) : false }))
    .map((m) => ({ ...m, score: (m.blocked ? 1000 : 0) + (m.angleOff ?? 20) + Math.abs(m.dist - 12) * 1.5 - (m.captured ?? 0) / 3.15e10 }));
  return scored.sort((a, b) => a.score - b.score || String(a.id).localeCompare(String(b.id))).filter((m) => !m.blocked).slice(0, n);
}
