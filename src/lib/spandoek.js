// Spandoeken (reclamesysteem Fase C, formaat `banner` 3:1), puur: vaste plekken, controle tegen gevels, geometrie, keuze.
// Twee vormen: straatspandoek (tussen twee gevels over een smalle straat, aan twee kabels) en gevelspandoek (plat tegen een gevel).
// Studentenspandoeken (lib/students.js) blijven los; plekken liggen er minstens STUDENT_CLEARANCE vandaan.
import { createFootprintIndex, insideOther } from './facadeLayout.js';
import { pointInPolygon } from './polygon.js';
import { assignCampaigns } from './adMix.js';

export const SPANDOEK_FORMAT = 'banner';
export const SPANDOEK_ASPECT = 3;
export const spandoekSurfaceId = (n) => `spandoek:${n}`;
export const STUDENT_CLEARANCE = 10;

/** Straatspandoek: onderkant doek ~4 m boven de straat, doekbreedte 3–6,5 m, kabel hangt licht door. */
export const STREET_BOTTOM = 4.0, STREET_MAX_W = 6.5, STREET_MIN_W = 3, STREET_SAG = 0.14, STREET_DROP = 0.3;
export const MIN_GAP = 4.5, MAX_GAP = 14, MAX_SCAN = 16;
export const WALL_W = 6, WALL_DIST = 0.06;

/**
 * Plekken voor straatspandoeken: (x, z) ligt op straat, (nx, nz) is de dwarsrichting (van gevel naar gevel). De werkelijke
 * eindpunten volgen uit de gebouwdata (`resolveStreetSpan`). Gekozen met een scan van public/city.json: aan beide kanten een
 * pand ≥ 8 m hoog, ononderbroken wand, straatbreedte 5–14 m.
 */
export const STREET_SPANDOEKEN = Object.freeze([
  { id: 'zwanestraat-west', street: 'Zwanestraat', x: -201.9, z: 133.7, nx: 0.24, nz: 0.97 },
  { id: 'zwanestraat-midden', street: 'Zwanestraat', x: -125.3, z: 108.8, nx: 0.44, nz: 0.9 },
  { id: 'zwanestraat-oost', street: 'Zwanestraat', x: -92.9, z: 92.9, nx: 0.44, nz: 0.9 },
  { id: 'folkingestraat-noord', street: 'Folkingestraat', x: -137.4, z: 367, nx: -0.91, nz: 0.41 },
  { id: 'folkingestraat-zuid', street: 'Folkingestraat', x: -108.8, z: 434.3, nx: -0.93, nz: 0.36 },
  { id: 'oude-kijk-in-t-jat', street: "Oude Kijk in 't Jatstraat", x: -256.5, z: 98.1, nx: -0.87, nz: 0.49 },
  { id: 'poelestraat', street: 'Poelestraat', x: 227.3, z: 120.9, nx: 0.06, nz: 1.0 },
  { id: 'herestraat', street: 'Herestraat', x: 102.7, z: 358.4, nx: 0.92, nz: -0.39 },
  { id: 'peperstraat', street: 'Peperstraat', x: 313.9, z: 240.8, nx: -0.93, nz: 0.37 },
].map(unit));

/** Gevelspandoeken: (x, z) = midden op de gevellijn, (nx, nz) = eenheidsnormaal naar buiten; `building` = BAG-id van het pand. */
export const WALL_SPANDOEKEN = Object.freeze([
  { id: 'stadsschouwburg-oost', building: '0014100010949652', x: 392.9, z: -176.1, nx: 0.85, nz: -0.52 },
  { id: 'stadsschouwburg-noord', building: '0014100010949652', x: 380.1, z: -183.3, nx: -0.52, nz: -0.85 },
  { id: 'oosterpoort', building: 8575, x: 679.8, z: 624.6, nx: 0.74, nz: -0.68 },
  { id: 'forum-zuid', building: 5143, x: 244.7, z: 36.1, nx: -0.36, nz: -0.93 },
  { id: 'forum-noord', building: 5143, x: 249.2, z: 69.5, nx: -0.16, nz: 0.99 },
  { id: 'harmonie-noord', building: 1671, x: -380.5, z: 38.4, nx: 0.4, nz: 0.92 },
  { id: 'academiegebouw', building: 4755, x: -244.4, z: -61.5, nx: 0.33, nz: 0.94 },
  { id: 'groninger-museum', building: 8624, x: -62.0, z: 791.5, nx: -0.07, nz: -1.0 },
].map(unit));

function unit(s) { const l = Math.hypot(s.nx, s.nz); return Object.freeze({ ...s, nx: s.nx / l, nz: s.nz / l }); }

/** Afstand (m) vanaf (x, z) langs (dx, dz) tot de eerste gevel (bisectie, ~1 cm); null als er binnen `max` geen pand is. */
export function rayToFacade(index, x, z, dx, dz, max = MAX_SCAN) {
  const inside = (d) => insideOther(index, null, [x + dx * d, z + dz * d]);
  let d = 0.3;
  while (d <= max && !inside(d)) d += 0.25;
  if (d > max) return null;
  let lo = d - 0.25, hi = d;
  for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (inside(m)) hi = m; else lo = m; }
  return lo;
}

/**
 * Straatplek → werkelijke overspanning of null (overslaan) als een kant geen gevel raakt of de straat te smal/breed is.
 * -> { l, r, gap, cx, cz (midden van de overspanning), a: [x, z], b: [x, z] (gevelpunten, a = -dwars, b = +dwars) }
 */
export function resolveStreetSpan(site, index) {
  const l = rayToFacade(index, site.x, site.z, -site.nx, -site.nz), r = rayToFacade(index, site.x, site.z, site.nx, site.nz);
  if (l == null || r == null) return null;
  const gap = l + r;
  if (gap < MIN_GAP || gap > MAX_GAP) return null;
  return {
    l, r, gap, cx: site.x + site.nx * (r - l) / 2, cz: site.z + site.nz * (r - l) / 2,
    a: [site.x - site.nx * l, site.z - site.nz * l], b: [site.x + site.nx * r, site.z + site.nz * r],
  };
}

/** Gevelplek → ok als het pand er achter staat (0,6 m erin) en ervóór niets (0,5 m uit de muur); anders overslaan. */
export function checkWallSite(site, buildings, index) {
  const b = buildings.find((x) => String(x.id) === String(site.building));
  if (!b || !pointInPolygon([site.x - site.nx * 0.6, site.z - site.nz * 0.6], b.footprint)) return null;
  if (insideOther(index, null, [site.x + site.nx * 0.5, site.z + site.nz * 0.5])) return null;
  return b;
}

/**
 * Alle spandoeken genummerd (n = 0..: eerst de straatspandoeken, dan de gevelspandoeken); plekken die geen gevel raken of
 * dichtbij een studentenspandoek liggen vervallen. `avoid` = [{x, z}] (sociëteiten).
 * -> [{ n, surfaceId, kind: 'street'|'wall', id, x, z (midden vlak), nx, nz (voorkant), w, h, y0 (onderkant boven grond), dist, span? }]
 */
export function planSpandoeken(buildings, { street = STREET_SPANDOEKEN, wall = WALL_SPANDOEKEN, avoid = [], index = createFootprintIndex(buildings) } = {}) {
  const items = [];
  const near = (x, z) => avoid.some((s) => Math.hypot(s.x - x, s.z - z) < STUDENT_CLEARANCE);
  const push = (it) => items.push({ n: items.length, surfaceId: spandoekSurfaceId(items.length), ...it });
  for (const s of street) {
    const span = resolveStreetSpan(s, index);
    if (!span || near(span.cx, span.cz)) continue;
    const w = Math.min(STREET_MAX_W, Math.max(STREET_MIN_W, span.gap - 3)), h = w / SPANDOEK_ASPECT;
    push({ kind: 'street', id: s.id, x: span.cx, z: span.cz, nx: -s.nz, nz: s.nx, w, h, y0: STREET_BOTTOM, dist: 0.02, span, cross: [s.nx, s.nz] });
  }
  for (const s of wall) {
    const b = checkWallSite(s, buildings, index);
    if (!b || b.pand3d || near(s.x, s.z)) continue; // pand3d: gebakken model, eigen gevel (Forum: gevel ligt niet op de footprint)
    const w = WALL_W, h = w / SPANDOEK_ASPECT, y0 = Math.min((b.height ?? 10) - h - 0.8, 3.4);
    if (y0 < 2.2) continue; // te laag pand
    push({ kind: 'wall', id: s.id, x: s.x, z: s.z, nx: s.nx, nz: s.nz, w, h, y0, dist: WALL_DIST, building: b.id });
  }
  return items;
}

/**
 * Kabels van een straatspandoek als lijnstukken [[x, y, z], [x, y, z]] op hoogte boven `baseY`: boven- en onderkabel, elk van
 * beide gevels naar de doekrand in `segments` stukken, licht doorhangend; plus de ogen in de gevel.
 */
export function cableSegments(item, baseY = 0, segments = 3) {
  const sp = item.span, [cx, cz] = item.cross, out = [], eyes = [];
  const along = (t) => t; // dwarscoördinaat t (m) langs `cross` vanaf het spanmidden
  for (const ky of [item.y0 + item.h, item.y0]) {
    for (const side of [-1, 1]) {
      const wallT = side < 0 ? -sp.gap / 2 : sp.gap / 2, clothT = side * item.w / 2;
      const yWall = ky + STREET_DROP, yEnd = ky;
      const pt = (k) => {
        const f = k / segments, t = wallT + (clothT - wallT) * f;
        return [sp.cx + cx * along(t), baseY + yWall + (yEnd - yWall) * f - STREET_SAG * 4 * f * (1 - f), sp.cz + cz * along(t)];
      };
      for (let k = 0; k < segments; k++) out.push([pt(k), pt(k + 1)]);
      eyes.push(pt(0));
    }
  }
  return { segments: out, eyes };
}

/** Roedes (boven/onder) van een gevelspandoek: dunne dozen langs de rand, in dezelfde vorm als freeFrameParts. */
export function wallRails(item, baseY = 0) {
  const yaw = Math.atan2(item.nx, item.nz), tx = -item.nz, tz = item.nx;
  const cx = item.x + item.nx * (item.dist + 0.02), cz = item.z + item.nz * (item.dist + 0.02);
  return [item.y0 + item.h + 0.04, item.y0 - 0.04].map((y) => ({ cx, cy: baseY + y, cz, sx: item.w + 0.2, sy: 0.07, sz: 0.06, yaw, tx, tz }));
}

/**
 * Kies per spandoek deterministisch een asset (formaat `banner`) via de verdeler (lib/adMix.js): dezelfde campagne niet
 * binnen 100 m, KEI vaker in de uitgaansstraten, Eierbal Festival bij Vismarkt/Grote Markt. Lege map zonder assets.
 */
export function assignSpandoekAssets(registry, items, { date = null, filter = null, areas = null } = {}) {
  const out = new Map();
  assignCampaigns(items.map((it) => ({ key: it.surfaceId, x: it.x, z: it.z })), registry.candidates(SPANDOEK_FORMAT, { date, filter }), { seed: 'spandoek', minDist: 100, areasAt: areas?.areasAt, streetAt: areas?.streetAt })
    .forEach((a, i) => { if (a) out.set(items[i].n, a); });
  return out;
}

/** Terugval als campaigns.json geen banner-assets heeft. */
export function fallbackSpandoekCampaigns() {
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel)', origin: 'procedureel getekend (src/spandoek.js)' };
  return [['Moi Grunn!', '#1c4e8c'], ['Groningen, er gaat niets boven', '#7a1f1f']].map(([t, bg], i) => ({
    id: `sp-fallback-${i}`, name: t, category: 'placeholder', source,
    assets: { [SPANDOEK_FORMAT]: { placeholder: { kind: 'banner', lines: [t], bg, fg: '#ffffff' } } },
  }));
}
