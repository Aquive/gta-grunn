// Verkeerseilanden en middenbermen (pure geometrie, geen three): een fysiek eiland tussen rijbanen ligt op stoephoogte
// (layers.js SIDEWALK) met een hoge band rondom, ook als het smal is (< 3 m). Een geschilderde scheiding is geen BGT-eiland
// (het blijft rijbaan of markering) en blijft dus plat. Waar een oversteek (zebra, city.markings k z/b/f) het eiland kruist,
// komt een doorsteek op rijbaanhoogte: het eiland wordt langs de oversteek in drie stukken gesneden, het middenstuk wordt
// een asfaltvlakje (`cut`) dat aansluit op de rijbaan; de band eindigt dan op een opsluitband (geen helling, geen goot).
// Alles is een pure functie van data (city.ground, city.markings), dus draait zowel bij laden als in de build.
import { INRIT } from './inritten.js';

/** BGT-functies (item.fn) van een fysiek verkeerseiland of berm tussen rijbanen (ondersteunend wegdeel). */
export const ISLAND_FN = new Set(['verkeerseiland', 'berm']);
/** Groene klassen die als beplant eiland/middenberm tellen als ze tussen twee rijbanen liggen. */
export const ISLAND_GREEN = new Set(['gras', 'plantsoen', 'heesters']);
export const ISLAND = Object.freeze({ probe: 0.6, minArea: 1, minWidth: 0.4, maxArea: 600, maxGreenWidth: 8, minFrac: 0.25, minFracGreen: 0.6, minCut: 0.3 });

const ringArea2 = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a; };

/**
 * Maten van een vlak t.o.v. de rijbanen: { area, width (gem. breedte = 2·A/omtrek), frac (aandeel van de omtrek dat aan een
 * rijbaan grenst), opposite (rijbaan aan twee tegenover liggende zijden) }. `carriageAt(x, z)` = ligt hier een rijbaanvlak.
 */
export function islandMetrics(ring, carriageAt, { probe = ISLAND.probe } = {}) {
  const n = ring.length, a2 = ringArea2(ring), sgn = a2 > 0 ? 1 : -1;
  let per = 0, carLen = 0;
  const hits = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    per += l;
    if (l < 0.3) continue;
    const nx = (sgn * dz) / l, nz = (-sgn * dx) / l; // uitwaarts
    if (carriageAt((a[0] + b[0]) / 2 + nx * probe, (a[1] + b[1]) / 2 + nz * probe)) { carLen += l; hits.push([nx, nz]); }
  }
  const area = Math.abs(a2) / 2;
  let opposite = false;
  for (let i = 0; i < hits.length && !opposite; i++) for (let j = i + 1; j < hits.length; j++) if (hits[i][0] * hits[j][0] + hits[i][1] * hits[j][1] < -0.3) { opposite = true; break; }
  return { area, width: per ? (2 * area) / per : 0, frac: per ? carLen / per : 0, opposite };
}

/**
 * Is dit grondvlak een fysiek verkeerseiland/middenberm? Ja bij: BGT-functie verkeerseiland of berm (verhard of groen) met
 * rijbaan langs minstens een kwart van de rand (berm: aan twee zijden of 60 %), of een groen vlak (gras, plantsoen,
 * heesters; ook zonder functie) smaller dan 8 m dat tussen twee rijbanen ligt. Niet: vlakken zonder functie (geschilderde
 * of onbenoemde verharding), erf, halfverharding, vlakken die kleiner zijn dan 1 m² of smaller dan 0,4 m.
 */
export function isTrafficIsland(it, carriageAt, o = {}) {
  const explicit = ISLAND_FN.has(it.fn);
  const hardIsland = it.cls === 'verhard' && explicit;
  const green = ISLAND_GREEN.has(it.cls);
  if (!hardIsland && !(green && (explicit || !it.fn))) return false;
  const m = islandMetrics(it.rings[0], carriageAt, o);
  if (m.area < ISLAND.minArea || m.area > ISLAND.maxArea || m.width < ISLAND.minWidth) return false;
  if (hardIsland && it.fn === 'verkeerseiland') return m.frac >= ISLAND.minFrac;
  if (hardIsland) return m.opposite || m.frac >= ISLAND.minFracGreen; // berm
  return m.opposite && m.frac >= ISLAND.minFracGreen && (m.width <= ISLAND.maxGreenWidth);
}

/**
 * Ligt (een punt van) deze ring in de voetafdruk van een oversteek (zebra/brug/fietsoversteek: ±`half` m langs de rijrichting,
 * ±(w/2 + `reach`) dwars erop)? Dan is het een doorsteek en geen vluchtheuvel.
 */
export function touchesCrossing(ring, markings, { half = INRIT.crossHalf + 0.5, reach = 1 } = {}) {
  for (const m of markings ?? []) {
    if (m.k !== 'z' && m.k !== 'b' && m.k !== 'f') continue;
    const dx = Math.sin(m.rot), dz = Math.cos(m.rot), rw = (m.w ?? 6) / 2 + reach;
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      for (const f of [0, 0.5]) {
        const x = a[0] + (b[0] - a[0]) * f - m.x, z = a[1] + (b[1] - a[1]) * f - m.z;
        if (Math.abs(x * dx + z * dz) <= half && Math.abs(-x * dz + z * dx) <= rw) return true;
      }
    }
  }
  return false;
}

/**
 * Smalle vluchtheuvel van BGT-functie voetpad (trottoir) tussen twee rijbanen, waar geen oversteek doorheen loopt: ligt
 * verhoogd met band, net als een verkeerseiland. Wordt aangeroepen voor vlakken die `betweenCarriageways` al smal vond.
 */
export function isRefuge(it, markings) {
  if (it.fn !== 'voetpad' || it.rings.length !== 1) return false;
  const a = area(it.rings[0]);
  return a >= ISLAND.minArea && a <= ISLAND.maxArea && !touchesCrossing(it.rings[0], markings);
}

/** Sutherland-Hodgman: deel van `ring` met (x·nx + z·nz) >= d (keep='ge') of <= d ('le'). */
export function clipHalfPlane(ring, nx, nz, d, keep = 'ge') {
  const s = keep === 'ge' ? 1 : -1;
  const f = (p) => s * (p[0] * nx + p[1] * nz - d);
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out.length >= 3 ? out : [];
}

const area = (r) => (r.length < 3 ? 0 : Math.abs(ringArea2(r)) / 2);

/**
 * Snijdt een eiland (ring) langs de oversteken: per oversteek een strook van ±`half` m langs de rijrichting (zoals de verlaagde
 * band in inritten.js) over de breedte van de oversteek (`w`/2 + `reach`). Geeft { raised: [ring…], cuts: [ring…] }; zonder
 * oversteek is raised = [ring]. Stukjes kleiner dan `minCut` m² gaan bij de doorsteek (geen gaten).
 */
export function cutIsland(ring, markings, { half = INRIT.crossHalf, reach = 1, minCut = ISLAND.minCut } = {}) {
  let raised = [ring];
  const cuts = [];
  for (const m of markings) {
    const dx = Math.sin(m.rot), dz = Math.cos(m.rot), c = m.x * dx + m.z * dz; // td = p·(dx, dz) − c
    const reachW = (m.w ?? 6) / 2 + reach;
    const next = [];
    for (const p of raised) {
      let mid = clipHalfPlane(clipHalfPlane(p, dx, dz, c - half, 'ge'), dx, dz, c + half, 'le');
      // dwars op de rijrichting alleen over de breedte van de oversteek: de rest van een breed eiland blijft verhoogd
      const tn = -dz, tz = dx, tc = m.x * tn + m.z * tz; // t = p·(−dz, dx) − tc
      mid = clipHalfPlane(clipHalfPlane(mid, tn, tz, tc - reachW, 'ge'), tn, tz, tc + reachW, 'le');
      if (area(mid) < 1e-3) { next.push(p); continue; }
      cuts.push(mid);
      // de rest: de twee stroken langs de rijrichting plus de zijkanten van de doorsteek (breed eiland)
      const band = clipHalfPlane(clipHalfPlane(p, dx, dz, c - half, 'ge'), dx, dz, c + half, 'le');
      const pieces = [clipHalfPlane(p, dx, dz, c - half, 'le'), clipHalfPlane(p, dx, dz, c + half, 'ge'),
        clipHalfPlane(band, tn, tz, tc - reachW, 'le'), clipHalfPlane(band, tn, tz, tc + reachW, 'ge')];
      for (const side of pieces) {
        if (area(side) >= minCut) next.push(side); else if (side.length) cuts.push(side);
      }
    }
    raised = next;
  }
  return { raised, cuts };
}

/**
 * Vervangt de eilanden in `items` (in place) die door een oversteek gekruist worden door verhoogde stukken en een doorsteek:
 * { ...item, rings: [stuk] } (zelfde laag) en { ...item, cls: 'asfalt', mat: 'asfalt', layer: 'ROAD', cut: true }. Eilanden met
 * gaten blijven heel. `isIsland(item)` kiest de eilanden. Geeft het aantal gesneden eilanden.
 */
export function cutIslandsAtCrossings(items, markings, isIsland) {
  const cross = (markings ?? []).filter((m) => m.k === 'z' || m.k === 'b' || m.k === 'f');
  if (!cross.length) return 0;
  const out = [];
  let n = 0;
  for (const it of items) {
    if (!isIsland(it) || it.rings.length !== 1) { out.push(it); continue; }
    const ring = it.rings[0];
    const b = ring.reduce((s, p) => [Math.min(s[0], p[0]), Math.max(s[1], p[0]), Math.min(s[2], p[1]), Math.max(s[3], p[1])], [Infinity, -Infinity, Infinity, -Infinity]);
    const mk = cross.filter((m) => { const R = (m.w ?? 6) / 2 + 4; return m.x + R >= b[0] && m.x - R <= b[1] && m.z + R >= b[2] && m.z - R <= b[3]; });
    if (!mk.length) { out.push(it); continue; }
    const { raised, cuts } = cutIsland(ring, mk);
    if (!cuts.length) { out.push(it); continue; }
    n++;
    for (const r of raised) out.push({ ...it, rings: [r] });
    for (const r of cuts) out.push({ ...it, cls: 'asfalt', mat: 'asfalt', surf: 'asfalt', fn: '', layer: 'ROAD', flat: false, island: false, cut: true, rings: [r] });
  }
  items.length = 0;
  for (const it of out) items.push(it);
  return n;
}
