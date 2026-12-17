import { pointInPolygon, centroid, distToSegment } from './polygon.js';
import { cityEpoch } from './cityVersion.js';

export const SIGN_HEIGHT = 1.0;
export const SIGN_Y = 3.4;
export const SIGN_OFFSET = 0.15; // 15 cm voor de gevel: bij 5 cm z-fighting (flikkeren) op afstand
export const MAX_POI_DIST = 15;

export const KIND_STYLE = {
  shop: { bg: '#1d3557', fg: '#ffffff' },
  cafe: { bg: '#1f4d36', fg: '#f5ecd2' },
  bar: { bg: '#1f4d36', fg: '#f5ecd2' },
  pub: { bg: '#1f4d36', fg: '#f5ecd2' },
  restaurant: { bg: '#6e1423', fg: '#ffffff' },
  fast_food: { bg: '#c1121f', fg: '#ffffff' },
  bank: { bg: '#6b7280', fg: '#ffffff' },
  pharmacy: { bg: '#6b7280', fg: '#ffffff' },
  cinema: { bg: '#2b2d42', fg: '#ffffff' },
  theatre: { bg: '#2b2d42', fg: '#ffffff' },
};

/** Bekende ketens (naam bevat, hoofdletterongevoelig) → eigen huiskleur. */
export const CHAINS = [
  ['jumbo', { bg: '#ffd500', fg: '#111111' }],
  ['albert heijn', { bg: '#00a0e2', fg: '#ffffff' }],
  ['hema', { bg: '#d4002a', fg: '#ffffff' }],
  ['kruidvat', { bg: '#e2001a', fg: '#ffffff' }],
  ['etos', { bg: '#f58220', fg: '#ffffff' }],
  ['action', { bg: '#e30613', fg: '#ffffff' }],
  ['blokker', { bg: '#0054a6', fg: '#ffffff' }],
  ['mcdonald', { bg: '#da291c', fg: '#ffc72c' }],
  ['starbucks', { bg: '#00704a', fg: '#ffffff' }],
  ['subway', { bg: '#00833e', fg: '#ffc600' }],
];

export function chainStyle(name, kind) {
  const n = name.toLowerCase();
  for (const [key, style] of CHAINS) if (n.includes(key)) return style;
  return KIND_STYLE[kind] ?? KIND_STYLE.shop;
}

export function signWidth(chars, edgeLen) {
  return Math.min(Math.min(Math.max(0.5 * chars, 2), 8), 0.9 * edgeLen);
}

/** Afstand van punt tot footprint-rand (0 binnenin). */
function footprintDist(p, fp) {
  if (pointInPolygon(p, fp)) return 0;
  let d = Infinity;
  for (let i = 0; i + 1 < fp.length; i++) d = Math.min(d, distToSegment(p, fp[i], fp[i + 1]));
  return d;
}

const roadBox = new WeakMap();
function boxOf(r, pts = r.points) {
  let b = roadBox.get(r);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); }
    roadBox.set(r, b);
  }
  return b;
}

function nearestRoadDist(p, roads) {
  let d = Infinity;
  for (const r of roads) for (let i = 0; i + 1 < r.points.length; i++) d = Math.min(d, distToSegment(p, r.points[i], r.points[i + 1]));
  return d;
}

/**
 * Plaats een bord voor een POI: dichtstbijzijnd pand (≤ 15 m), de footprint-zijde die het dichtst bij een weg ligt,
 * bord gecentreerd op die zijde, SIGN_OFFSET naar buiten; mx,mz = midden van de zijde zelf. null als er geen pand in de buurt is.
 * @returns {{cx,cz,nx,nz,tx,tz,width,edgeLen,bouwjaar}|null} tx,tz = eenheidsvector langs de gevel; edgeLen = lengte gevelzijde
 */
// Rooster (50 m) met pandindexen per cel, eenmalig per pandenlijst: placeSign bekijkt alleen panden in de buurt,
// in de oorspronkelijke volgorde (gelijke afstand: eerste pand wint, zoals voorheen). Opnieuw als de lijst groeit of
// na een tegelwissel (cityEpoch).
const GRID = 50;
const gridMemo = new WeakMap();
function buildingGrid(buildings) {
  let g = gridMemo.get(buildings);
  if (g && g.n === buildings.length && g.epoch === cityEpoch()) return g;
  const cells = new Map();
  buildings.forEach((b, i) => {
    const [minX, minZ, maxX, maxZ] = boxOf(b, b.footprint);
    if (!(maxX >= minX && maxZ >= minZ)) { (cells.get('all') ?? cells.set('all', []).get('all')).push(i); return; } // leeg/NaN: altijd meenemen
    for (let cx = Math.floor((minX - MAX_POI_DIST) / GRID); cx <= Math.floor((maxX + MAX_POI_DIST) / GRID); cx++) {
      for (let cz = Math.floor((minZ - MAX_POI_DIST) / GRID); cz <= Math.floor((maxZ + MAX_POI_DIST) / GRID); cz++) {
        const k = `${cx},${cz}`;
        (cells.get(k) ?? cells.set(k, []).get(k)).push(i);
      }
    }
  });
  g = { n: buildings.length, epoch: cityEpoch(), cells };
  gridMemo.set(buildings, g);
  return g;
}
function nearbyBuildings(buildings, x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return buildings;
  const { cells } = buildingGrid(buildings);
  const own = cells.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`) ?? [];
  const all = cells.get('all');
  const idx = all ? [...own, ...all].sort((a, b) => a - b) : own;
  return idx.map((i) => buildings[i]);
}

export function placeSign(poi, buildings, roads) {
  const p = [poi.x, poi.z];
  let best = null, bestD = MAX_POI_DIST;
  for (const b of nearbyBuildings(buildings, p[0], p[1])) {
    const fp = b.footprint;
    const [minX, minZ, maxX, maxZ] = boxOf(b, fp);
    if (p[0] < minX - MAX_POI_DIST || p[0] > maxX + MAX_POI_DIST || p[1] < minZ - MAX_POI_DIST || p[1] > maxZ + MAX_POI_DIST) continue;
    const d = footprintDist(p, fp);
    if (d < bestD || (best === null && d <= bestD)) { bestD = d; best = b; }
  }
  if (!best) return null;
  const fp = best.footprint;
  const c = centroid(fp);
  const R = 120; // alleen wegen in de buurt; verder weg is nooit de dichtstbijzijnde zijde-weg
  const near = roads.filter((r) => { const b = boxOf(r); return b[0] < c[0] + R && b[2] > c[0] - R && b[1] < c[1] + R && b[3] > c[1] - R; });
  if (near.length) roads = near;
  let edge = null, edgeD = Infinity;
  for (let i = 0; i + 1 < fp.length; i++) {
    const a = fp[i], e = fp[i + 1];
    if (Math.hypot(e[0] - a[0], e[1] - a[1]) < 1.5) continue;
    const mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
    const d = nearestRoadDist(mid, roads);
    if (d < edgeD) { edgeD = d; edge = [a, e]; }
  }
  if (!edge) return null;
  const [a, e] = edge;
  const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
  const tx = (e[0] - a[0]) / len, tz = (e[1] - a[1]) / len;
  const mx = (a[0] + e[0]) / 2, mz = (a[1] + e[1]) / 2;
  let nx = -tz, nz = tx;
  // naar buiten: weg van het zwaartepunt, en bij concave panden niet het pand in
  if ((mx - c[0]) * nx + (mz - c[1]) * nz < 0) { nx = -nx; nz = -nz; }
  if (pointInPolygon([mx + nx * 0.3, mz + nz * 0.3], fp) && !pointInPolygon([mx - nx * 0.3, mz - nz * 0.3], fp)) { nx = -nx; nz = -nz; }
  return {
    cx: mx + nx * SIGN_OFFSET, cz: mz + nz * SIGN_OFFSET, mx, mz, nx, nz, tx, tz,
    width: signWidth([...poi.name].length, len),
    edgeLen: len, bouwjaar: best.bouwjaar ?? null,
    buildingId: best.id, inside: pointInPolygon(p, fp),
  };
}

/**
 * Bord op een gegeven gevelzijde (straatreferentie: `poi.srEdge` = straat- of zijgevel uit de spec), zelfde vorm als
 * placeSign. edge = {a, b, length, u, n, mid} (streetEdge, n naar buiten).
 */
export function placeSignOnEdge(poi, edge, { id = poi.specOf ?? null, bouwjaar = poi.srBouwjaar ?? null } = {}) {
  const [mx, mz] = edge.mid ?? [(edge.a[0] + edge.b[0]) / 2, (edge.a[1] + edge.b[1]) / 2];
  const [nx, nz] = edge.n, [tx, tz] = edge.u;
  return {
    cx: mx + nx * SIGN_OFFSET, cz: mz + nz * SIGN_OFFSET, mx, mz, nx, nz, tx, tz,
    width: signWidth([...poi.name].length, edge.length),
    edgeLen: edge.length, bouwjaar, buildingId: id, inside: true,
  };
}
