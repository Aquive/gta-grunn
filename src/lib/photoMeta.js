// Mapillary-beeldmetadata -> camera's in spelcoördinaten (pure functies).
import { project } from './coords.js';
import { createCamera } from './photoCamera.js';

export const META_FIELDS = [
  'id', 'geometry', 'computed_geometry', 'computed_compass_angle', 'computed_rotation', 'computed_altitude', 'camera_parameters',
  'camera_type', 'width', 'height', 'captured_at', 'sequence', 'creator', 'is_pano',
  'quality_score',
].join(',');

export const CAMERA_HEIGHT = { car: 2.0, walk: 1.6 };

/** Compacte record uit een Graph API-object; null als pose of intrinsics ontbreken. */
export function metaRecord(raw) {
  const g = raw.computed_geometry?.coordinates;
  const cp = raw.camera_parameters;
  if (!g || !Array.isArray(raw.computed_rotation) || !Array.isArray(cp) || !cp.length || !raw.width || !raw.height) return null;
  const { x, z } = project(g[1], g[0]);
  return {
    id: String(raw.id), x, z, alt: raw.computed_altitude ?? null, rot: raw.computed_rotation, cp,
    type: raw.camera_type ?? 'perspective', w: raw.width, h: raw.height, t: raw.captured_at ?? null,
    seq: raw.sequence ?? null, creator: raw.creator?.username ?? raw.creator?.id ?? null, pano: !!raw.is_pano,
    quality: Number.isFinite(raw.quality_score) && raw.quality_score > 0 ? raw.quality_score : null,
  };
}

/**
 * Camerahoogte boven straat per beeld: 2,0 m als de sequence rijdt (mediane snelheid > 3 m/s), anders 1,6 m;
 * plus het verschil van computed_altitude met de mediaan van de sequence (geknepen op ±1 m) voor hellingen/bruggen.
 * @returns Map id -> hoogte
 */
export function cameraHeights(records) {
  const bySeq = new Map();
  for (const r of records) { const k = r.seq ?? `#${r.id}`; let l = bySeq.get(k); if (!l) bySeq.set(k, (l = [])); l.push(r); }
  const med = (a) => { const s = [...a].sort((p, q) => p - q); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const out = new Map();
  for (const list of bySeq.values()) {
    list.sort((a, b) => (a.t ?? 0) - (b.t ?? 0) || a.id.localeCompare(b.id));
    const speeds = [];
    for (let i = 1; i < list.length; i++) {
      const dt = ((list[i].t ?? 0) - (list[i - 1].t ?? 0)) / 1000;
      if (dt > 0.2 && dt < 30) speeds.push(Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z) / dt);
    }
    const base = speeds.length && med(speeds) > 3 ? CAMERA_HEIGHT.car : CAMERA_HEIGHT.walk;
    const alts = list.map((r) => r.alt).filter(Number.isFinite);
    const m = alts.length ? med(alts) : 0;
    for (const r of list) {
      const d = Number.isFinite(r.alt) ? Math.max(-1, Math.min(1, r.alt - m)) : 0;
      out.set(r.id, Math.round((base + d) * 100) / 100);
    }
  }
  return out;
}

/** Camera voor een record, geprojecteerd in een beeld van width x height pixels (bv. de 2048-thumb). */
export function cameraFor(rec, height, width = rec.w, imgHeight = rec.h) {
  return createCamera({
    rotation: rec.rot, position: [rec.x, height, rec.z], focal: rec.cp[0], k1: rec.cp[1] ?? 0, k2: rec.cp[2] ?? 0,
    type: rec.pano ? 'spherical' : rec.type, width, height: imgHeight,
  });
}
