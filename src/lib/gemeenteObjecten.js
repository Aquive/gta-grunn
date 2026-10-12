/**
 * Straatobjecten gemeente Groningen (WFS maps.groningen.nl, CC BY 4.0) → props voor city.json. Pure logica (geen three).
 * Rijen komen uit `npm run fetch:gemeente-objecten` (.cache/gemeente-objecten/objecten.json): { lon, lat, ...velden }.
 *   lamp      { kind:'lamp', x, z, style:'classic'|'modern'|'highway', rot }   — alleen LICHTPUNT_SOORT 'Lichtmast'
 *   container { kind:'container', x, z, frac:'rest'|'glas'|'papier'|'textiel' } — ondergrondse afvalcontainer
 *   charger   { kind:'charger', x, z, rot }                                      — laadpaal
 *   fountain  { kind:'fountain', x, z, name? }
 *   pmeter    { kind:'pmeter', x, z, rot }                                       — parkeerautomaat (voorkant naar de weg)
 * De bron kent geen masttype of hoogte; de stijl volgt uit de plek: klassiek (gietijzer, laag) binnen de binnenstad aan
 * gewone straten, 'highway' (hoge mast met arm) langs hoofdwegen, anders modern (galvaniseerd, arm over de weg).
 */
import { distToSegment } from './polygon.js';

/** Binnenstad (diepenring): binnen deze afstand (m) van de oorsprong krijgen lantaarns aan gewone straten het klassieke model. */
export const CLASSIC_RADIUS = 650;
/** Wegen die een 'highway'-mast krijgen. */
export const MAJOR_KINDS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link']);
const LANE_KINDS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'living_street', 'busway',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
/** Voorbij deze afstand (m) tot de dichtstbijzijnde rijweg telt de weg niet mee voor stijl en richting. */
export const ROAD_REACH = 25;
const CELL = 40;

const FRAC = { RESTAFVAL: 'rest', HUISVUIL: 'rest', GLAS: 'glas', PAPIER: 'papier', TEXTIEL: 'textiel' };

/** Lokale (x, z) uit een rij; null als er geen geldige coördinaat is of `accept` ze afwijst. */
function localXZ(row, project, accept) {
  const lat = Number(row.lat ?? row.LAT), lon = Number(row.lon ?? row.LON);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const p = project(lat, lon);
  const x = Math.round(p.x * 10) / 10 + 0, z = Math.round(p.z * 10) / 10 + 0; // + 0: geen -0
  return accept(x, z) ? { x, z } : null;
}

/** Lichtmast-rij → lamp-prop (zonder stijl; zie styleLamps) of null (wand-/overspanning-/grond-/tunnelverlichting e.d.). */
export function lampFromRow(row, project, accept = () => true) {
  if (String(row.LICHTPUNT_SOORT ?? '').toLowerCase() !== 'lichtmast') return null;
  const p = localXZ(row, project, accept);
  return p && { kind: 'lamp', ...p, src: 'gem' };
}

export function containerFromRow(row, project, accept = () => true) {
  const p = localXZ(row, project, accept);
  if (!p) return null;
  return { kind: 'container', ...p, frac: FRAC[String(row.FRACTIE ?? '').toUpperCase()] ?? 'rest', src: 'gem' };
}

export function chargerFromRow(row, project, accept = () => true) {
  if (/verwijderd|niet operationeel|gedemonteerd/i.test(String(row.STATUS_LAADPAAL ?? ''))) return null;
  const p = localXZ(row, project, accept);
  return p && { kind: 'charger', ...p, rot: 0, src: 'gem' };
}

export function meterFromRow(row, project, accept = () => true) {
  const p = localXZ(row, project, accept);
  return p && { kind: 'pmeter', ...p, rot: 0, src: 'gem' };
}

export function fountainFromRow(row, project, accept = () => true) {
  const p = localXZ(row, project, accept);
  if (!p) return null;
  const name = String(row.NAAM ?? '').trim();
  return { kind: 'fountain', ...p, ...(name ? { name } : {}), src: 'gem' };
}

/** Rasterindex van rijwegen (alleen autowegen) voor "dichtstbijzijnde weg"-vragen. */
export function roadIndex(roads) {
  const cells = new Map();
  for (const r of roads) {
    if (!LANE_KINDS.has(r.kind) || (r.group && r.group !== 'road') || !(r.points?.length > 1)) continue;
    const seen = new Set();
    for (let i = 1; i < r.points.length; i++) {
      const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 2)));
      for (let s = 0; s <= n; s++) {
        const cx = Math.floor((ax + (bx - ax) * s / n) / CELL), cz = Math.floor((az + (bz - az) * s / n) / CELL);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const k = (cx + dx) + ',' + (cz + dz);
          if (seen.has(k)) continue;
          seen.add(k);
          (cells.get(k) ?? cells.set(k, []).get(k)).push(r);
        }
      }
    }
  }
  /** Dichtstbijzijnde rijweg binnen ROAD_REACH: { road, dist, dx, dz } (dx,dz = eenheidsrichting van punt naar weg). */
  return function nearest(x, z) {
    let best = null;
    for (const r of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? []) {
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i];
        const d = distToSegment([x, z], a, b);
        if (d >= ROAD_REACH || (best && d >= best.dist)) continue;
        const ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
        const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2)) : 0;
        best = { road: r, dist: d, px: a[0] + ex * t, pz: a[1] + ez * t };
      }
    }
    if (!best) return null;
    const dx = best.px - x, dz = best.pz - z, l = Math.hypot(dx, dz) || 1;
    return { road: best.road, dist: best.dist, dx: dx / l, dz: dz / l };
  };
}

/** Stijl van een lantaarn: 'highway' langs hoofdwegen, 'classic' in de binnenstad, anders 'modern'. */
export function lampStyle(x, z, near, radius = CLASSIC_RADIUS) {
  if (near && MAJOR_KINDS.has(near.road.kind)) return 'highway';
  return Math.hypot(x, z) < radius ? 'classic' : 'modern';
}

/** Rotatie (rad, om y) waarmee de lokale +x-as naar de weg wijst (arm van moderne masten, front van laadpalen). */
export const rotToward = (dx, dz) => Math.round(Math.atan2(-dz, dx) * 100) / 100;

/** Geeft elke lamp `style` en (bij arm) `rot` naar de weg; wijzigt niet de invoer. */
export function styleLamps(lamps, roads) {
  const nearest = roadIndex(roads);
  return lamps.map((l) => {
    const near = nearest(l.x, l.z);
    const style = lampStyle(l.x, l.z, near);
    return { ...l, style, rot: near && style !== 'classic' ? rotToward(near.dx, near.dz) : 0 };
  });
}

/** Laadpalen en parkeerautomaten: voorkant naar de dichtstbijzijnde weg. */
export function orientChargers(chargers, roads) {
  const nearest = roadIndex(roads);
  return chargers.map((c) => {
    const near = nearest(c.x, c.z);
    return near ? { ...c, rot: rotToward(near.dx, near.dz) } : c;
  });
}
