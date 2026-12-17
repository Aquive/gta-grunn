// Vlaggen (reclamesysteem Fase C, formaat `flag` 2:3), puur: vlaggenmasten op pleinen en gevelvlaggen (uitstekende stok) bij
// winkels/horeca, doekgeometrie met segmenten en wapper-gewichten, masten/stokken als lijnstukken, campagnekeuze met speldatum.
// Het doek is een strook van (segmenten + 1) × 2 hoekpunten: de stok-zijde is vast (gewicht 0), de vrije kant wappert (gewicht 1);
// de wapper zelf draait in de vertex-shader van de gedeelde atlas (src/adAtlas.js, attribuut `adWave`). De three.js-bouw: src/vlag.js.
import { createFootprintIndex, insideOther } from './facadeLayout.js';
import { pointInPolygon } from './polygon.js';
import { hash01 } from './billboards.js';

export const VLAG_FORMAT = 'flag';
export const VLAG_ASPECT = 2 / 3;
export const vlagSurfaceId = (n) => `vlag:${n}`;

/** Vaste windrichting (er is geen windmodel in het weer): wind uit het zuidwesten, de vlag wappert naar het noordoosten (x = oost, z = zuid). */
export const WIND = Object.freeze({ dx: Math.SQRT1_2, dz: -Math.SQRT1_2 });

export const MAST = Object.freeze({ height: 6, flagW: 1.0, flagH: 1.5, flagBottom: 4.2, radius: 0.05, amp: 0.14 });
export const WALL_FLAG = Object.freeze({ w: 0.6, h: 0.9, stickY: 4.0, stickLen: 0.75, amp: 0.06, minBuilding: 6, ratio: 6, max: 15, spacing: 25, maxRadius: 800 });
export const SEGMENTS = 4;

/**
 * Vaste mastrijen (rijen van 3 op ~7 m, op pleinen of open grond bij de gebouwen); gescand in public/city.json (niet in een pand,
 * niet op de rijbaan). Een mast die toch in een pand valt vervalt in `planMasts`.
 */
export const MAST_ROWS = Object.freeze([
  { id: 'station-west', name: 'Hoofdstation', pts: [[-190, 910], [-183, 910], [-176, 910]] },
  { id: 'station-zuid', name: 'Hoofdstation', pts: [[-197, 935], [-190, 935], [-183, 935]] },
  { id: 'museum', name: 'Groninger Museum', pts: [[-55.1, 797.1], [-60, 802], [-64.9, 806.9]] },
  { id: 'forum', name: 'Forum', pts: [[208.3, 53.5], [211, 60], [213.7, 66.5]] },
  { id: 'grote-markt', name: 'Grote Markt', pts: [[141.6, 105.9], [149, 109], [156.4, 112.1]] },
  { id: 'stadhuis', name: 'Stadhuis', pts: [[62.5, 96.3], [69, 99], [75.5, 101.7]] },
  { id: 'martinikerkhof', name: 'Martinikerkhof', pts: [[132, -31], [139, -31], [146, -31]] },
  { id: 'harmonie', name: 'Harmonie', pts: [[-329.7, 22.5], [-327, 29], [-324.3, 35.5]] },
  { id: 'oosterpoort', name: 'Oosterpoort', pts: [[687.9, 600.1], [683, 605], [678.1, 609.9]] },
  { id: 'stadsschouwburg', name: 'Stadsschouwburg', pts: [[400.5, -146.7], [394, -144], [387.5, -141.3]] },
]);

export const WALL_FLAG_KINDS = Object.freeze(['shop', 'restaurant', 'cafe', 'bar', 'pub', 'fast_food']);

/** Cloth-basis: (ox, oz) = onderste stok-zijde hoek, (dx, dz) = richting van de stok naar de vrije kant, f = kijkrichting van de voorkant. */
const facingOf = (dx, dz) => [-dz, dx];

/** Mastvlaggen: één item per mast, alle masten van een rij krijgen dezelfde campagne (`pickId` = eerste mast van de rij). */
export function planMasts(buildings, { rows = MAST_ROWS, index = createFootprintIndex(buildings), wind = WIND } = {}) {
  const items = [];
  for (const row of rows) {
    const first = items.length;
    for (const [x, z] of row.pts) {
      if (insideOther(index, null, [x, z])) continue;
      const n = items.length;
      items.push({
        n, surfaceId: vlagSurfaceId(n), kind: 'mast', id: `${row.id}-${items.length - first}`, row: row.id, name: row.name, pickId: vlagSurfaceId(first),
        x, z, ox: x, oz: z, dx: wind.dx, dz: wind.dz, w: MAST.flagW, h: MAST.flagH, y0: MAST.flagBottom, poleH: MAST.height, amp: MAST.amp,
      });
    }
  }
  return items;
}

/** Het pand dat (x, z) bevat (eerste treffer via het footprint-rooster), anders null. */
export function buildingAt(index, x, z) {
  const list = index.cells.get(`${Math.floor(x / index.cellSize)},${Math.floor(z / index.cellSize)}`) ?? [];
  for (const { b, box } of list) {
    if (x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ) continue;
    if (pointInPolygon([x, z], b.footprint)) return b;
  }
  return null;
}

/** Gevelrand van `b` het dichtst bij (x, z) met een vrije buitenkant: { px, pz (punt op de muur), nx, nz (naar buiten), len } of null. */
export function nearestFreeEdge(b, x, z, index, { minLen = 3, margin = 0.8 } = {}) {
  const f = b.footprint;
  let best = null;
  for (let i = 0; i < f.length; i++) {
    const a = f[i], c = f[(i + 1) % f.length], ex = c[0] - a[0], ez = c[1] - a[1], len = Math.hypot(ex, ez);
    if (len < minLen) continue;
    const t = Math.min(len - margin, Math.max(margin, ((x - a[0]) * ex + (z - a[1]) * ez) / len));
    const px = a[0] + ex / len * t, pz = a[1] + ez / len * t, d = Math.hypot(px - x, pz - z);
    if (best && d >= best.d) continue;
    let nx = ez / len, nz = -ex / len;
    if (pointInPolygon([px + nx * 0.5, pz + nz * 0.5], f)) { nx = -nx; nz = -nz; } // naar buiten
    if (pointInPolygon([px + nx * 0.5, pz + nz * 0.5], f)) continue;
    if (insideOther(index, b, [px + nx * 1.2, pz + nz * 1.2]) || insideOther(index, b, [px + nx * WALL_FLAG.stickLen, pz + nz * WALL_FLAG.stickLen])) continue;
    best = { d, px, pz, nx, nz, len };
  }
  return best;
}

/**
 * Gevelvlaggen bij ~1 op 6 winkels/horeca (deterministisch op positie), één per pand, minstens `spacing` m uit elkaar,
 * hooguit `max` stuks (de laagste hash eerst). `pois` = [{x, z, kind}] (city.pois). Nummering begint bij `startN`.
 */
export function planWallFlags(buildings, pois, { index = createFootprintIndex(buildings), startN = 0, ratio = WALL_FLAG.ratio, max = WALL_FLAG.max, spacing = WALL_FLAG.spacing } = {}) {
  const cands = [];
  for (const p of pois ?? []) {
    if (p.pand3d || !WALL_FLAG_KINDS.includes(p.kind) || Math.hypot(p.x, p.z) > WALL_FLAG.maxRadius) continue;
    const h = hash01(`vlag|${Math.round(p.x * 10)}|${Math.round(p.z * 10)}`);
    if (h >= 1 / ratio) continue;
    cands.push({ p, h });
  }
  cands.sort((a, b) => a.h - b.h);
  const items = [], used = new Set();
  for (const { p } of cands) {
    if (items.length >= max) break;
    const b = buildingAt(index, p.x, p.z);
    if (!b || used.has(b.id) || (b.height ?? 0) < WALL_FLAG.minBuilding) continue;
    const e = nearestFreeEdge(b, p.x, p.z, index);
    if (!e || items.some((o) => Math.hypot(o.x - e.px, o.z - e.pz) < spacing)) continue;
    used.add(b.id);
    const n = startN + items.length;
    items.push({
      n, surfaceId: vlagSurfaceId(n), kind: 'wall', id: `gevel-${b.id}`, name: p.name ?? null, pickId: vlagSurfaceId(n), building: b.id,
      x: e.px, z: e.pz, nx: e.nx, nz: e.nz, ox: e.px + e.nx * 0.08, oz: e.pz + e.nz * 0.08, dx: e.nx, dz: e.nz,
      w: WALL_FLAG.w, h: WALL_FLAG.h, y0: WALL_FLAG.stickY - WALL_FLAG.h, amp: WALL_FLAG.amp,
    });
  }
  return items;
}

/** Alle vlaggen genummerd: eerst de masten, dan de gevelvlaggen. */
export function planVlaggen(city, { index = createFootprintIndex(city.buildings) } = {}) {
  const masts = planMasts(city.buildings, { index });
  const walls = planWallFlags(city.buildings, city.pois, { index, startN: masts.length });
  return [...masts, ...walls];
}

/**
 * Doek van een vlag als strook (`segments` stukken): hoekpunten per rij onder/boven, om en om. side 'front' of 'back'
 * (de achterkant heeft eigen winding en gespiegelde positie, zodat de tekst van beide kanten leest).
 * -> { nv, pos: [x,y,z][], uv: [u,v][], wave: number[] (0 bij de stok … 1 vrij), index: number[] (lokaal), f: [fx, fz] }
 */
export function flagCloth(item, baseY = 0, { segments = SEGMENTS, side = 'front' } = {}) {
  const [fx0, fz0] = facingOf(item.dx, item.dz), s = side === 'front' ? 1 : -1;
  const fx = fx0 * s, fz = fz0 * s, off = 0.004 * s;
  const pos = [], uv = [], wave = [], index = [];
  const wall = item.kind === 'wall';
  for (let i = 0; i <= segments; i++) {
    const a = i / segments, along = (side === 'front' ? a : 1 - a) * item.w, dist = side === 'front' ? a : 1 - a;
    for (const up of [0, 1]) {
      pos.push([item.ox + item.dx * along + fx0 * off, baseY + item.y0 + up * item.h, item.oz + item.dz * along + fz0 * off]);
      uv.push([a, up]);
      wave.push(dist * (wall && up ? 0.3 : 1)); // gevelvlag: bovenrand hangt aan de stok
    }
  }
  for (let i = 0; i < segments; i++) { const b = i * 2; index.push(b, b + 2, b + 3, b, b + 3, b + 1); }
  return { nv: pos.length, pos, uv, wave, index, f: [fx, fz] };
}

/** Masten en stokken als lijnstukken { a: [x,y,z], b: [x,y,z], t (dikte), color } op hoogte boven `baseY`. */
export function poleParts(item, baseY = 0) {
  if (item.kind === 'mast') {
    return [
      { a: [item.x, baseY, item.z], b: [item.x, baseY + item.poleH, item.z], t: MAST.radius * 2, color: '#e6e9ec' },
      { a: [item.x, baseY + item.poleH, item.z], b: [item.x, baseY + item.poleH + 0.14, item.z], t: 0.14, color: '#c9ccd0' }, // knop
      { a: [item.x, baseY, item.z], b: [item.x, baseY + 0.9, item.z], t: MAST.radius * 2 + 0.06, color: '#c9ccd0' }, // voet
    ];
  }
  const y = baseY + WALL_FLAG.stickY + 0.02;
  return [
    { a: [item.x, y, item.z], b: [item.x + item.nx * WALL_FLAG.stickLen, y, item.z + item.nz * WALL_FLAG.stickLen], t: 0.04, color: '#3a3d41' },
    { a: [item.x, y - 0.03, item.z], b: [item.x + item.nx * 0.12, y - 0.03, item.z + item.nz * 0.12], t: 0.09, color: '#2a2d31' }, // wandplaat
  ];
}

/** Kies per vlag deterministisch een asset (formaat `flag`); rijen delen `pickId`. Lege map zonder assets. */
export function assignVlagAssets(registry, items, { date = null, filter = null } = {}) {
  const out = new Map();
  for (const it of items) {
    const [asset] = registry.pickFor(it.pickId, { format: VLAG_FORMAT, count: 1, seed: 'vlag', date, filter });
    if (asset) out.set(it.n, asset);
  }
  return out;
}

/** Terugval als campaigns.json geen flag-assets heeft. */
export function fallbackVlagCampaigns() {
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel)', origin: 'procedureel getekend (src/vlag.js)' };
  return [['Grunn', '#1c4e8c', '#ffffff'], ['Moi!', '#b3262c', '#ffffff']].map(([t, bg, fg], i) => ({
    id: `vlag-fallback-${i}`, name: t, category: 'placeholder', source,
    assets: { [VLAG_FORMAT]: { placeholder: { kind: 'flag', lines: [t], bg, fg } } },
  }));
}
