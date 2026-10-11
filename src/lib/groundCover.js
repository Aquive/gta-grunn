// Dekking door de BGT-grondlaag (pure geometrie): ruimtelijke index op de BGT-vlakken, welke stukken van een
// OSM-strook nog getekend moeten worden (alleen waar geen BGT ligt, bv. op brugopritten of boven water), en de
// trottoirbanden langs de BGT-rijbaanranden. Zie src/lib/groundSurface.js voor de materialen.
import { pointInPolygon, polygonTester } from './polygon.js';

/**
 * Raster-index op grondvlakken [{rings}] (buitenring + gaten). `at(x, z)` → het vlak op dat punt of null.
 * De BGT is een vlakdekkende partitie: er is hoogstens één vlak per punt (op randen het eerste).
 */
export function createGroundIndex(items, cell = 16) {
  const cells = new Map();
  const key = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
  let size = 0;
  for (const it of items ?? []) {
    const ring = it.rings?.[0];
    if (!ring || ring.length < 3) continue;
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of ring) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
    // eigen record (vaste vorm, platte coördinaten): los van de velden die later op de vlakken komen
    const flat = (r) => { const a = new Float64Array(r.length * 2); r.forEach(([x, z], i) => { a[i * 2] = x; a[i * 2 + 1] = z; }); return a; };
    const e = { it, minX, minZ, maxX, maxZ, outer: flat(ring), holes: it.rings.slice(1).map(flat), tOuter: null, tHoles: null };
    size++;
    for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx++) {
      for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz++) {
        const k = key(cx, cz);
        const l = cells.get(k);
        if (l) l.push(e); else cells.set(k, [e]);
      }
    }
  }
  function at(x, z) {
    const list = cells.get(key(Math.floor(x / cell), Math.floor(z / cell)));
    if (!list) return null;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (x < e.minX || x > e.maxX || z < e.minZ || z > e.maxZ) continue;
      // grote ringen: polygonTester (randen per z-band, exact dezelfde test als inFlat), lui per vlak
      const outer = e.outer.length >= 64 ? (e.tOuter ??= testerOf(e.outer)) : null;
      if (outer ? !outer(x, z) : !inFlat(e.outer, x, z)) continue;
      let hole = false;
      for (let h = 0; h < e.holes.length && !hole; h++) {
        hole = e.holes[h].length >= 64 ? ((e.tHoles ??= [])[h] ??= testerOf(e.holes[h]))(x, z) : inFlat(e.holes[h], x, z);
      }
      if (!hole) return e.it;
    }
    return null;
  }
  return { at, covered: (x, z) => at(x, z) !== null, size };
}

/** polygonTester op een platte coördinatenlijst (eigen kopie, dus los van latere wijzigingen aan het vlak). */
function testerOf(a) {
  const ring = [];
  for (let i = 0; i < a.length; i += 2) ring.push([a[i], a[i + 1]]);
  return polygonTester(ring);
}

/** Punt-in-polygoon (even-oneven) op een platte coördinatenlijst [x0, z0, x1, z1, …]. */
function inFlat(a, x, z) {
  let inside = false;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    const xi = a[i], zi = a[i + 1], xj = a[j], zj = a[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Delen van een polylijn die nog getekend moeten worden: bemonsterd per `step` m langs de as; aaneengesloten
 * monsters waar `covered(x, z)` onwaar is vormen een stuk, verlengd met `pad` m aan beide kanten (sluit aan op de
 * BGT). Geeft een lijst polylijnen (elk ≥ 2 punten); [] als alles gedekt is, [points] als niets gedekt is.
 */
export function uncoveredRuns(points, covered, { step = 1, pad = 0.5 } = {}) {
  if (!points || points.length < 2) return [];
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = cum[cum.length - 1];
  if (total < 1e-6) return [];
  const at = (s) => {
    let i = 0;
    while (i < points.length - 2 && cum[i + 1] < s) i++;
    const l = cum[i + 1] - cum[i] || 1, t = Math.min(1, Math.max(0, (s - cum[i]) / l));
    return [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t];
  };
  const n = Math.max(1, Math.ceil(total / step));
  const free = [];
  for (let k = 0; k <= n; k++) { const s = (k / n) * total, [x, z] = at(s); free.push(!covered(x, z)); }
  if (free.every(Boolean)) return [points];
  const runs = [];
  for (let k = 0; k <= n; k++) {
    if (!free[k]) continue;
    let e = k;
    while (e + 1 <= n && free[e + 1]) e++;
    const s0 = Math.max(0, (k / n) * total - pad), s1 = Math.min(total, (e / n) * total + pad);
    if (s1 - s0 > 0.05) {
      const line = [at(s0)];
      for (let i = 1; i < points.length - 1; i++) if (cum[i] > s0 && cum[i] < s1) line.push(points[i]);
      line.push(at(s1));
      runs.push(line);
    }
    k = e;
  }
  return runs;
}

/** Aandeel (0–1) van een polygoon dat door `covered` gedekt wordt, bemonsterd op een raster van `step` m. */
export function coveredFraction(polygon, covered, step = 2, maxSamples = 400) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of polygon) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  const s = Math.max(step, Math.sqrt(((maxX - minX) * (maxZ - minZ)) / maxSamples)); // hoogstens ~maxSamples monsters
  let n = 0, c = 0;
  for (let x = minX + s / 2; x < maxX; x += s) {
    for (let z = minZ + s / 2; z < maxZ; z += s) {
      if (!pointInPolygon([x, z], polygon)) continue;
      n++;
      if (covered(x, z)) c++;
    }
  }
  return n ? c / n : 0;
}

/** Afmetingen (m) van trottoirband en goot. De band ligt aan de stoepzijde van de BGT-grens, de goot aan de rijbaanzijde. */
export const KERB_PROFILE = Object.freeze({ kerb: 0.18, gutter: 0.3, piece: 2, probe: 0.35 });

/**
 * Trottoirbanden langs de BGT-grens tussen een rijbaanvlak (`isCarriage(item)`) en een stoep-/bermvlak
 * (`isSide(item)`). Elke rand van een rijbaanvlak wordt in stukken ≤ `piece` m verdeeld; per stuk wordt aan beide
 * kanten (± `probe` m) gekeken welk vlak er ligt. Geeft [{a, b, nx, nz}]: middenlijn op de grens, (nx, nz) =
 * eenheidsnormaal van de rijbaan naar de stoep. `skip(x, z)` (optioneel) slaat stukken over (bv. brugopritten).
 */
export function groundKerbs(items, index, { isCarriage, isSide, skip = () => false, piece = KERB_PROFILE.piece, probe = KERB_PROFILE.probe } = {}) {
  const out = [];
  for (const it of items) {
    if (!isCarriage(it)) continue;
    for (const ring of it.rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 0.2) continue;
        const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
        const n = Math.max(1, Math.ceil(len / piece));
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
          const mx = a[0] + dx * tm, mz = a[1] + dz * tm;
          if (skip(mx, mz)) continue;
          const p = index.at(mx + nx * probe, mz + nz * probe), q = index.at(mx - nx * probe, mz - nz * probe);
          let side = 0;
          if (q === it && p && p !== it && isSide(p, it)) side = 1;
          else if (p === it && q && q !== it && isSide(q, it)) side = -1;
          if (!side) continue;
          out.push({ a: [a[0] + dx * t0, a[1] + dz * t0], b: [a[0] + dx * t1, a[1] + dz * t1], nx: nx * side, nz: nz * side });
        }
      }
    }
  }
  return out;
}

/**
 * Randen van de verhoogde stoep (layer SIDEWALK, lib/groundSurface.js): elke rand van een verhoogd vlak (`isRaised`)
 * in stukken ≤ `piece` m; per stuk wordt aan de buitenkant (`probe` m, buiten = uit de ringoriëntatie: buitenring
 * tegen, gaten met de klok mee of andersom) gekeken wat er ligt. Een lager BGT-buurvlak geeft een rand: `kind` 'kerb'
 * naast een rijbaan-/parkeervlak (`isCarriage`: hoge trottoirband met goot), anders 'edge' (opsluitband naar fietspad,
 * berm, plein, kade …). Geen buur (gebouw, buiten de BGT) of een ander verhoogd vlak: geen rand. Aaneengesloten stukken
 * van dezelfde soort op dezelfde polygoonzijde worden samengevoegd (minder driehoeken).
 * Geeft [{a, b, nx, nz, kind}]: lijn op de grens, (nx, nz) = eenheidsnormaal van de buur naar de stoep.
 * `skip(x, z)` (optioneel) slaat stukken over (bv. brugopritten).
 */
export function raisedEdges(items, index, { isRaised, isCarriage, skip = () => false, piece = KERB_PROFILE.piece, probe = KERB_PROFILE.probe } = {}) {
  const out = [];
  for (const it of items) {
    if (!isRaised(it)) continue;
    it.rings.forEach((ring, r) => {
      // linkernormaal (−uz, ux) wijst naar binnen als de ring tegen de klok in loopt (positieve oppervlakte in x/z)
      let A = 0;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) A += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
      if (!A) return;
      const inward = (A > 0) === (r === 0) ? 1 : -1; // gaten lopen andersom: het vlak ligt aan de andere kant
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
        if (len < 0.2) continue;
        const nx = (-dz / len) * inward, nz = (dx / len) * inward; // naar binnen (de stoep in)
        const n = Math.max(1, Math.ceil(len / piece));
        let last = null; // laatste stuk op deze zijde (voor samenvoegen)
        for (let k = 0; k < n; k++) {
          const t0 = k / n, t1 = (k + 1) / n, tm = (t0 + t1) / 2;
          const mx = a[0] + dx * tm, mz = a[1] + dz * tm;
          if (skip(mx, mz)) { last = null; continue; }
          const nb = index.at(mx - nx * probe, mz - nz * probe);
          if (!nb || nb === it || isRaised(nb)) { last = null; continue; }
          const kind = !nb.cut && isCarriage(nb) ? 'kerb' : 'edge'; // doorsteek (eiland.js): alleen een opsluitband
          const pb = [a[0] + dx * t1, a[1] + dz * t1];
          if (last && last.kind === kind) { last.b = pb; continue; }
          last = { a: [a[0] + dx * t0, a[1] + dz * t0], b: pb, nx, nz, kind };
          out.push(last);
        }
      }
    });
  }
  return out;
}
