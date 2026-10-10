// Beeldselectie per gevel: kijkhoek, afstand, zicht, resolutie en recentheid (pure functies).
import { projectToPixel, cameraForward } from './photoCamera.js';
import { facadePoint, localPxPerM } from './photoProject.js';
import { rayBlocked } from './photoVisibility.js';

export const SELECT = { maxAngle: 55, minDist: 4, maxDist: 35, K: 6, perSequence: 3, minSep: 2, minInView: 0.25, minVisible: 0.3 };

/** Recentheid 0,5 (2012 of ouder) .. 1 (2026). */
export function recencyWeight(capturedAt) {
  if (!Number.isFinite(capturedAt)) return 0.5;
  const year = 1970 + capturedAt / 3.15576e10;
  return 0.5 + 0.5 * Math.max(0, Math.min(1, (year - 2012) / 14));
}

/**
 * Meet hoe goed camera `cam` gevel `f` (hoogte y0..y1) ziet. footprintIndex optioneel voor zichtlijnen.
 * @returns {{ok, reason?, dist, angle, pxPerM, inView, visible, score}}
 */
export function facadeMetrics(cam, f, { y0 = 0, y1 = 10, footprintIndex = null, recency = 1, opts = SELECT } = {}) {
  const c = cam.pos;
  const vx = c[0] - f.mid[0], vz = c[2] - f.mid[1];
  const dist = Math.hypot(vx, vz);
  const front = (vx * f.normal[0] + vz * f.normal[1]) / (dist || 1);
  const angle = (Math.acos(Math.max(-1, Math.min(1, front))) * 180) / Math.PI;
  const base = { dist, angle, pxPerM: 0, inView: 0, visible: 0, score: 0 };
  if (dist < opts.minDist || dist > opts.maxDist) return { ...base, ok: false, reason: 'afstand' };
  if (angle > opts.maxAngle) return { ...base, ok: false, reason: 'kijkhoek' };
  // kijkt de camera ongeveer die kant op? (gevelmidden niet achter de camera)
  const fw = cameraForward(cam);
  if (cam.type !== 'spherical' && (-vx * fw[0] + -vz * fw[2]) / (dist || 1) < 0) return { ...base, ok: false, reason: 'buiten-beeld' };
  // raster 6 x 4 punten op de gevel
  let inView = 0, visible = 0, n = 0;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      const u = ((i + 0.5) / 6) * f.len, y = y0 + ((j + 0.5) / 4) * (y1 - y0);
      n++;
      const p = projectToPixel(cam, facadePoint(f, u, y));
      if (!p || p[0] < 0 || p[1] < 0 || p[0] > cam.width - 1 || p[1] > cam.height - 1) continue;
      inView++;
      if (!footprintIndex || !rayBlocked(footprintIndex, c, facadePoint(f, u, y), { excludeId: f.id })) visible++;
    }
  }
  inView /= n; visible /= n;
  if (inView < opts.minInView) return { ...base, inView, ok: false, reason: 'buiten-beeld' };
  if (visible < opts.minVisible) return { ...base, inView, visible, ok: false, reason: 'zichtlijn' };
  const pxPerM = localPxPerM(cam, f, f.len / 2, (y0 + y1) / 2);
  const score = pxPerM * Math.cos((angle * Math.PI) / 180) * recency * visible;
  return { ok: true, dist, angle, pxPerM, inView, visible, score };
}

/**
 * Top-K kandidaten [{id, sequence, score, x?, z?}] op score (aflopend, dan id), hoogstens perSequence per sequence en
 * (met x/z) onderling ≥ minSep m uit elkaar: stilstaande camera's leveren geen parallax, dus geen voorgrondfilter in de mediaan.
 */
export function selectTopK(cands, { K = SELECT.K, perSequence = SELECT.perSequence, minSep = SELECT.minSep } = {}) {
  const sorted = [...cands].sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
  const per = new Map(), out = [];
  for (const c of sorted) {
    const n = per.get(c.sequence) ?? 0;
    if (c.sequence != null && n >= perSequence) continue;
    if (Number.isFinite(c.x) && out.some((o) => Number.isFinite(o.x) && Math.hypot(o.x - c.x, o.z - c.z) < minSep)) continue;
    per.set(c.sequence, n + 1);
    out.push(c);
    if (out.length >= K) break;
  }
  return out;
}
