// Haltepalen voor GTFS-haltes zonder bushokje (pure): waar komt een eenvoudige paal met bord te staan.
import { kerbsAlong } from './abriPlacement.js';
import { pointAlong, nearestOnPolyline } from './abriPlacement.js';
import { insideRing } from './playArea.js';
import { CARRIAGEWAY, FORBIDDEN } from './abriGround.js';

/** Afstand (m) van de paal tot de stoeprand, en zoekbereik langs de route om een vrije plek te vinden. */
const KERB_GAP = 0.6, SLIDE = 12, FALLBACK_OFFSET = 4;

/**
 * Plek van de paal bij GTFS-halte `g` langs route `points` (in rijrichting): rechts van de rijrichting, net achter de
 * stoeprand (eerste overgang rijbaan -> geen rijbaan). Staat daar iets verbodens (fietspad, water, gebouw) dan schuiven
 * langs de route (+-SLIDE m). Zonder `site`: vaste afstand rechts van de route.
 * @returns {{x:number,z:number,yaw:number,snapped:boolean}}
 */
export function snapToKerb(points, g, site = null) {
  const near = nearestOnPolyline(points, g.x, g.z);
  const total = pointAlong(points, Infinity)?.s ?? 0;
  const tryAt = (s) => {
    const q = pointAlong(points, Math.max(0, Math.min(total, s)));
    if (!q) return null;
    const n = [-q.dir[1], q.dir[0]]; // rechts van de rijrichting (x oost, z zuid)
    let d = FALLBACK_OFFSET, snapped = false;
    if (site) {
      const { kerbs } = kerbsAlong(site, q.point, n, 15);
      if (kerbs.length) { d = kerbs[0] + KERB_GAP; snapped = true; }
    }
    const x = q.point[0] + n[0] * d, z = q.point[1] + n[1] * d;
    const ok = !site || (!FORBIDDEN.has(site.classAt(x, z)) && !CARRIAGEWAY.has(site.classAt(x, z)) && !site.inBuilding(x, z) && !site.inWater(x, z));
    return { x, z, yaw: Math.atan2(q.dir[0], q.dir[1]), snapped, ok };
  };
  for (let k = 0; k <= 2 * SLIDE; k++) {
    const r = tryAt(near.s + (k % 2 ? (k + 1) / 2 : -k / 2));
    if (r?.ok) return { x: r.x, z: r.z, yaw: r.yaw, snapped: r.snapped };
  }
  const r = tryAt(near.s);
  return { x: r.x, z: r.z, yaw: r.yaw, snapped: false };
}

/**
 * Unieke GTFS-haltes van de busroutes (`route.gtfsStops` [{x, z, name, idx?}]) die niet binnen `near` m van een hokje liggen.
 * De paal staat aan de rechterstoeprand van de route (zie snapToKerb), binnen het speelgebied (`playArea`-ring), en krijgt
 * de GTFS-index (`idx`) voor het naambord. Bord haaks op de weg: `yaw` = rijrichting (rad, atan2(dx, dz)).
 * @param {{points:number[][], gtfsStops?:{x:number,z:number,name?:string,idx?:number}[]}[]} routes
 * @param {{x:number,z:number}[]} shelters
 * @param {{site?: object|null, playArea?: number[][]|null}} [opts]
 */
export function haltePalen(routes, shelters, near = 25, { site = null, playArea = null } = {}) {
  const out = [], seen = [];
  for (const r of routes ?? []) {
    for (const g of r.gtfsStops ?? []) {
      if (playArea && !insideRing(playArea, g.x, g.z)) continue;
      if (shelters.some((s) => Math.hypot(s.x - g.x, s.z - g.z) <= near)) continue;
      if (seen.some((o) => Math.hypot(o.x - g.x, o.z - g.z) < 3)) continue; // dezelfde GTFS-halte op een andere lijn
      const p = snapToKerb(r.points, g, site);
      if (playArea && !insideRing(playArea, p.x, p.z)) continue;
      if (out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 3)) continue;
      seen.push(g);
      out.push({ x: p.x, z: p.z, name: g.name ?? '', yaw: p.yaw, idx: g.idx ?? -1, snapped: p.snapped });
    }
  }
  return out;
}
