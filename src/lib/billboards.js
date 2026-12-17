import { pointInPolygon, bboxOf, signedArea2 } from './polygon.js';
import { createRoadIndex, nearestRoadSegment } from './nearestRoad.js';
import { assignCampaigns } from './adMix.js';

export const AD_TEXTS = ['Groningen, er gaat niets boven', 'Moi!', 'Stad', 'Martini', "Nait soez'n"];
export const AD_CHANCE = 0.25, MIN_WIDTH = 6, MIN_HEIGHT = 7, STREET_DIST = 10, VISIBLE_DIST = 25;

/** Deterministische hash → [0, 1) (geen Math.random). */
export function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/**
 * Blinde muren: footprint-rand > 6 m breed bij een pand > 7 m hoog, zonder weg binnen 10 m van het midden, maar met een weg binnen 25 m in de richting van de normaal
 * (zichtbaar vanaf een straat), en niet tegen een ander pand aan (achter-/binnenplaatsmuren). 25 % kans, deterministisch op id + rand.
 * -> [{ id, x, z, nx, nz, width, height, text }], (nx, nz) = naar buiten wijzende eenheidsnormaal.
 */
export function findBlindWalls(buildings, roads, { chance = AD_CHANCE } = {}) {
  const index = createRoadIndex(roads.map((r) => ({ name: 'x', points: r.points })));
  const boxes = buildings.map((b) => bboxOf(b.footprint));
  const out = [];
  const insideOther = (x, z, skip) => {
    for (let j = 0; j < buildings.length; j++) {
      if (j === skip) continue;
      const k = boxes[j];
      if (x < k.minX || x > k.maxX || z < k.minZ || z > k.maxZ) continue;
      if (pointInPolygon([x, z], buildings[j].footprint)) return true;
    }
    return false;
  };
  buildings.forEach((b, bi) => {
    if (b.landmark || b.pand3d || !(b.height > MIN_HEIGHT) || b.footprint.length < 4) return;
    const ring = b.footprint;
    const ccw = signedArea2(ring) > 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len <= MIN_WIDTH) continue;
      if (hash01(`${b.id}:${i}`) >= chance) continue; // goedkoopste filter eerst
      // normaal naar buiten: rechts van de looprichting bij ccw (in x/z-vlak met z zuid), anders links
      let nx = dz / len, nz = -dx / len;
      if (!ccw) { nx = -nx; nz = -nz; }
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (nearestRoadSegment(index, mx, mz, STREET_DIST)) continue; // geen straatzijde
      // wel zichtbaar vanaf een straat: weg binnen 25 m, in de richting van de normaal
      const seen = nearestRoadSegment(index, mx, mz, VISIBLE_DIST);
      if (!seen || (seen.point[0] - mx) * nx + (seen.point[1] - mz) * nz < 0.5 * seen.dist) continue;
      // vrije zichtlijn: 0,6 m uit de muur en elke 2 m richting de weg geen ander pand
      const px = mx + nx * 0.6, pz = mz + nz * 0.6;
      const [rx, rz] = seen.point, steps = Math.max(1, Math.floor(Math.hypot(rx - px, rz - pz) / 2));
      let blocked = false;
      for (let k = 0; k <= steps && !blocked; k++) {
        const f = k / steps, qx = px + (rx - px) * f, qz = pz + (rz - pz) * f;
        blocked = insideOther(qx, qz, bi);
      }
      if (blocked) continue;
      const text = AD_TEXTS[Math.floor(hash01(`${b.id}/${i}`) * AD_TEXTS.length)];
      out.push({ id: `${b.id}:${i}`, x: mx, z: mz, nx, nz, width: len, height: b.height, text });
    }
  });
  return out;
}

// ---- Reclamesysteem Fase B: billboards als surfaces (formaat `billboard`, 16:9) ----------------------------------------

export const BILLBOARD_FORMAT = 'billboard';
export const BILLBOARD_ASPECT = 16 / 9;
export const billboardSurfaceId = (n) => `billboard:${n}`;

/** Vrijstaand paneel (m): breedte, hoogte, onderkant boven de grond. */
export const FREE_PANEL = Object.freeze({ w: 7.2, h: 4.05, y0: 4.6 });

/**
 * Vrijstaande billboards op masten langs invalswegen binnen het speelgebied (handmatig gekozen: vrij van gebouwen en
 * wegen, gecontroleerd tegen public/city.json). (nx, nz) = eenheidsnormaal van de voorkant, naar de weg toe.
 */
export const FREESTANDING_BILLBOARDS = Object.freeze([
  { id: 'stationsweg-west', x: 0.9, z: 878.6, nx: -0.05, nz: -1.0 },
  { id: 'stationsweg-oost', x: 136.3, z: 828, nx: 0.36, nz: 0.93 },
  { id: 'emmasingel', x: -391.4, z: 753.1, nx: -0.4, nz: 0.92 },
  { id: 'eeldersingel', x: -637, z: 664.6, nx: -0.7, nz: 0.71 },
  { id: 'paterswoldseweg', x: -644.6, z: 996.4, nx: -0.98, nz: 0.2 },
  { id: 'hereweg', x: 335.6, z: 968.4, nx: -0.95, nz: 0.32 },
].map((b) => { const l = Math.hypot(b.nx, b.nz); return Object.freeze({ ...b, nx: b.nx / l, nz: b.nz / l }); }));

/** Gevelpaneel (16:9) op een blinde muur: max 5 m breed, hoogte uit de verhouding; y0/y1 boven de muurvoet. */
export function wallPanelSize(wall) {
  const w = Math.min(wall.width - 1, 5), h = w / BILLBOARD_ASPECT;
  const y0 = Math.min(wall.height - h - 1, Math.max(3, wall.height * 0.5));
  return { w, h, y0, y1: y0 + h };
}

/**
 * Alle billboards genummerd (n = 0.. : eerst de vrijstaande, dan de gevelbillboards in de gegeven volgorde).
 * `walls` = blinde muren met `dist` (afstand vóór de muur) en gevelmaten (zie wallPanelSize).
 * -> [{ n, surfaceId, kind: 'free'|'wall', id, x, z, nx, nz, w, h, y0, dist }] (x, z = midden van het vlak op de grond)
 */
export function planBillboards(walls = [], free = FREESTANDING_BILLBOARDS) {
  const out = free.map((f, i) => ({ n: i, surfaceId: billboardSurfaceId(i), kind: 'free', id: f.id, x: f.x, z: f.z, nx: f.nx, nz: f.nz, w: FREE_PANEL.w, h: FREE_PANEL.h, y0: FREE_PANEL.y0, dist: 0.03 }));
  walls.forEach((w, j) => {
    const n = free.length + j;
    out.push({ n, surfaceId: billboardSurfaceId(n), kind: 'wall', id: w.id, x: w.x, z: w.z, nx: w.nx, nz: w.nz, w: w.w, h: w.y1 - w.y0, y0: w.y0, dist: w.dist ?? 0 });
  });
  return out;
}

/**
 * Hoeken van het vlak (links-onder, rechts-onder, rechts-boven, links-boven) als [x, y, z, uFlag, vFlag] op grondhoogte
 * `baseY`; uFlag/vFlag 1 = u1/v1 van de atlasuitsnede. Links = -tangens (gezien vanaf buiten leest de tekst goed door u te spiegelen).
 */
export function panelCorners(item, baseY = 0) {
  const tx = -item.nz, tz = item.nx;
  const cx = item.x + item.nx * item.dist, cz = item.z + item.nz * item.dist;
  return [[-1, 0, 1, 0], [1, 0, 0, 0], [1, 1, 0, 1], [-1, 1, 1, 1]].map(([s, up, u, v]) =>
    [cx + tx * s * item.w / 2, baseY + item.y0 + up * item.h, cz + tz * s * item.w / 2, u, v]);
}

/** Masten + achterplaat van een vrijstaand billboard als dozen: { cx, cy, cz, sx, sy, sz, yaw, kind } (yaw: lokale +z = normaal). */
export function freeFrameParts(item, baseY = 0) {
  const yaw = Math.atan2(item.nx, item.nz), tx = -item.nz, tz = item.nx, top = item.y0 + item.h;
  const parts = [];
  const at = (t, back) => [item.x + tx * t - item.nx * back, item.z + tz * t - item.nz * back];
  for (const s of [-1, 1]) {
    const [cx, cz] = at(s * (item.w / 2 - 0.9), 0.45);
    parts.push({ cx, cy: baseY + (top - 0.3) / 2, cz, sx: 0.32, sy: top - 0.3, sz: 0.32, yaw, kind: 'mast' });
  }
  const [cx, cz] = at(0, 0.15);
  parts.push({ cx, cy: baseY + item.y0 + item.h / 2, cz, sx: item.w + 0.5, sy: item.h + 0.5, sz: 0.3, yaw, kind: 'frame' });
  return parts;
}

/** Aandeel blinde muren dat een gevelbillboard houdt (de grootste) en minimale afstand tussen twee gevelbillboards (m). */
export const WALL_KEEP = 0.5, WALL_MIN_GAP = 35;
/** Afstand (m) waarbinnen dezelfde campagne niet op twee billboards hangt (groot en van ver te zien). */
export const BILLBOARD_MIN_DIST = 150;

/**
 * Dun de gevelbillboards uit: de grootste panelen (w × h) eerst, geen twee binnen `minGap` m, hooguit `keep` × het aantal.
 * @returns {object[]} de gehouden muren in de oorspronkelijke volgorde
 */
export function thinWalls(walls, { keep = WALL_KEEP, minGap = WALL_MIN_GAP } = {}) {
  const max = Math.ceil(walls.length * keep);
  const order = walls.map((w, i) => i).sort((a, b) => walls[b].w * (walls[b].y1 - walls[b].y0) - walls[a].w * (walls[a].y1 - walls[a].y0) || a - b);
  const kept = [];
  for (const i of order) {
    if (kept.length >= max) break;
    if (kept.some((j) => Math.hypot(walls[j].x - walls[i].x, walls[j].z - walls[i].z) < minGap)) continue;
    kept.push(i);
  }
  return kept.sort((a, b) => a - b).map((i) => walls[i]);
}

/**
 * Kies per billboard deterministisch een asset (formaat `billboard`) via de verdeler (lib/adMix.js): dezelfde campagne
 * niet binnen 150 m, voorkeurslocaties (`areas`) zwaarder. Lege map zonder assets.
 */
export function assignBillboardAssets(registry, items, { date = null, filter = null, areas = null } = {}) {
  const cands = registry.candidates(BILLBOARD_FORMAT, { date, filter });
  const out = new Map();
  assignCampaigns(items.map((it) => ({ key: it.surfaceId, x: it.x, z: it.z })), cands, { seed: 'billboard', minDist: BILLBOARD_MIN_DIST, areasAt: areas?.areasAt, streetAt: areas?.streetAt })
    .forEach((a, i) => { if (a) out.set(items[i].n, a); });
  return out;
}

/** Terugval als campaigns.json geen billboard-assets heeft: de oude muurreclame-teksten als placeholder-campagnes. */
export function fallbackBillboardCampaigns(texts = AD_TEXTS) {
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel)', origin: 'procedureel getekend (src/billboards.js)' };
  return texts.map((t, i) => ({ id: `bb-fallback-${i}`, name: t, category: 'placeholder', source, assets: { [BILLBOARD_FORMAT]: { placeholder: { kind: 'billboard', lines: [t], bg: '#7a1f1f', fg: '#ffffff' } } } }));
}
