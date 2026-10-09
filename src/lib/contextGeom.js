import { ShapeUtils, Vector2 } from 'three';

/** Twee keer de getekende oppervlakte in het xz-vlak (open ring). */
export function signedArea2(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a;
}

/**
 * Kleinste omsluitende rechthoek met een zijde langs een footprint-rand.
 * @returns {{cx, cz, ux, uz, L, B}}  (ux, uz) = lengte-as (eenheidsvector), L ≥ B
 */
export function orientedBox(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6) continue;
    const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of ring) {
      const a = x * ux + z * uz, b = -x * uz + z * ux;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const area = (a1 - a0) * (b1 - b0);
    if (!best || area < best.area) best = { area, ux, uz, a0, a1, b0, b1 };
  }
  if (!best) return null;
  let { ux, uz, a0, a1, b0, b1 } = best;
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
  const cx = ca * ux - cb * uz, cz = ca * uz + cb * ux;
  let L = a1 - a0, B = b1 - b0;
  if (B > L) { [L, B] = [B, L]; [ux, uz] = [-uz, ux]; }
  return { cx, cz, ux, uz, L, B };
}

/** Driehoeken van een 2D-polygoon (earcut via three). Indexen in `ring`. */
function triangulate(ring) {
  try { return ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), []); } catch { return []; }
}

const MAX_GABLE_WIDTH = 24; // bredere 'schuine' panden (complexe kappen) krijgen een plat dak op topHoogte

/**
 * Gebouw → driehoeken (xyz-lijsten, 9 getallen per driehoek), muren naar buiten, daken omhoog gewonden.
 * Plat: muren tot `top`, dak = footprint op `top`. Schuin: zadeldak over de lengte-as van de omsluitende
 * rechthoek, goot op `eave`, nok op `top`; de footprint wordt langs de nok in twee dakvlakken geknipt en de
 * kopgevels lopen tot onder de nok door. Concave footprints werken (vlakken blijven vlak).
 * @param {{footprint: number[][], eave: number, top: number, roof: number}} b
 * @returns {{walls: number[], roof: number[]}}
 */
export function buildingTriangles(b) {
  let ring = b.footprint.slice();
  if (ring.length < 3) return { walls: [], roof: [] };
  if (signedArea2(ring) > 0) ring.reverse(); // vaste oriëntatie: (−ez, ex) wijst dan naar buiten
  const top = Math.max(b.top, 1);
  const box = b.roof ? orientedBox(ring) : null;
  let gable = box && box.B >= 3 && box.B <= MAX_GABLE_WIDTH && b.eave > 0 && top - b.eave > 0.5;
  if (gable) { // alleen als de nok de footprint precies twee keer kruist (anders platte kap)
    const sd = (p) => -(p[0] - box.cx) * box.uz + (p[1] - box.cz) * box.ux;
    let crossings = 0;
    for (let i = 0; i < ring.length; i++) if (Math.sign(sd(ring[i])) * Math.sign(sd(ring[(i + 1) % ring.length])) < 0) crossings++;
    gable = crossings === 2;
  }
  let height = () => top;
  let wallRing = ring;
  const roof = [];
  if (gable) {
    const eave = Math.min(b.eave, top - 0.5);
    const rise = Math.min(top - eave, box.B * 0.9);
    const ridge = eave + rise;
    const side = (p) => -(p[0] - box.cx) * box.uz + (p[1] - box.cz) * box.ux; // getekende afstand tot de nok-as
    height = (p) => ridge - rise * Math.min(1, Math.abs(side(p)) / (box.B / 2));
    // nok-snijpunten in de ring zetten
    wallRing = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      wallRing.push(p);
      const sp = side(p), sq = side(q);
      if ((sp > 1e-6 && sq < -1e-6) || (sp < -1e-6 && sq > 1e-6)) {
        const t = sp / (sp - sq);
        wallRing.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    // twee helften: punten met side ≥ 0 resp. ≤ 0 (snijpunten in beide)
    for (const sgn of [1, -1]) {
      const half = wallRing.filter((p) => sgn * side(p) >= -1e-6);
      if (half.length < 3) continue;
      for (const t of triangulate(half)) pushUp(roof, t.map((k) => [half[k][0], height(half[k]), half[k][1]]));
    }
  } else {
    for (const t of triangulate(ring)) pushUp(roof, t.map((k) => [ring[k][0], top, ring[k][1]]));
  }
  const walls = [];
  for (let i = 0; i < wallRing.length; i++) {
    const p = wallRing[i], q = wallRing[(i + 1) % wallRing.length];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3) continue;
    const hp = height(p), hq = height(q);
    walls.push(p[0], 0, p[1], q[0], 0, q[1], q[0], hq, q[1], p[0], 0, p[1], q[0], hq, q[1], p[0], hp, p[1]);
  }
  return { walls, roof };
}

/** Voeg driehoek toe, zo gewonden dat de normaal omhoog wijst. */
function pushUp(out, [a, b, c]) {
  const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2];
  const ny = uz * vx - ux * vz; // y-component van (b−a)×(c−a)
  const [p, q] = ny >= 0 ? [b, c] : [c, b];
  out.push(...a, ...p, ...q);
}

/**
 * Vlak → driehoeken op hoogte y (omhoog gewonden). Met `width` > 0 een strook langs de polyline
 * (per segment een quad, iets verlengd zodat knikken dicht zijn), anders een polygoon.
 */
export function flatTriangles(f, y) {
  const out = [];
  if (f.width > 0) {
    const h = f.width / 2;
    for (let i = 1; i < f.points.length; i++) {
      const [ax, az] = f.points[i - 1], [bx, bz] = f.points[i];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-3) continue;
      const dx = (bx - ax) / l, dz = (bz - az) / l, e = Math.min(h, l / 2);
      const sx = ax - dx * e, sz = az - dz * e, tx = bx + dx * e, tz = bz + dz * e;
      const nx = -dz * h, nz = dx * h;
      const A = [sx + nx, y, sz + nz], B = [sx - nx, y, sz - nz], C = [tx - nx, y, tz - nz], D = [tx + nx, y, tz + nz];
      pushUp(out, [A, B, C]); pushUp(out, [A, C, D]);
    }
    return out;
  }
  let ring = f.points;
  const a = ring[0], z = ring[ring.length - 1];
  if (ring.length > 1 && a[0] === z[0] && a[1] === z[1]) ring = ring.slice(0, -1);
  if (ring.length < 3) return out;
  for (const t of triangulate(ring)) pushUp(out, t.map((k) => [ring[k][0], y, ring[k][1]]));
  return out;
}

/** Chunk-sleutel per zijde van de speelwereld: n, z, w, o (hoeken horen bij noord/zuid). */
export function sideOf([x, z], bounds) {
  if (z < bounds.minZ) return 'n';
  if (z > bounds.maxZ) return 's';
  return x < bounds.minX ? 'w' : 'e';
}

const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
/** Muurkleur per bouwperiode: de era-kleuren 40 % naar mistgrijs, ±6 % helderheid op de pand-tint. */
export const CONTEXT_HAZE = '#c3c4c2';
export function mutedColor(base, tint = 128, haze = CONTEXT_HAZE, mix = 0.4) {
  const c = hex(base), g = hex(haze);
  const k = 1 + ((tint / 255) - 0.5) * 0.12;
  return c.map((v, i) => Math.min(1, (v * (1 - mix) + g[i] * mix) * k));
}

/**
 * Kademuren rond verdiept water: verticale vlakken van `y0` (water) tot `y1` (straat) langs een polygoonrand,
 * naar het water toe gewonden (zichtbaar vanaf de overkant). Met `width` > 0 (lijnwater) beide zijden van elk segment.
 * @returns {number[]} 9 getallen per driehoek
 */
export function quayTriangles(f, y0, y1) {
  const out = [];
  const wall = (p, q) => { // normaal ∝ (−ez, ex): voor een ring met signedArea2 < 0 naar buiten, dus hier omgedraaid
    out.push(p[0], y0, p[1], q[0], y1, q[1], q[0], y0, q[1], p[0], y0, p[1], p[0], y1, p[1], q[0], y1, q[1]);
  };
  if (f.width > 0) {
    const h = f.width / 2;
    for (let i = 1; i < f.points.length; i++) {
      const [ax, az] = f.points[i - 1], [bx, bz] = f.points[i];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-3) continue;
      const nx = -(bz - az) / l * h, nz = (bx - ax) / l * h;
      wall([ax + nx, az + nz], [bx + nx, bz + nz]); // linkeroever, normaal naar het water
      wall([bx - nx, bz - nz], [ax - nx, az - nz]);
    }
    return out;
  }
  let ring = f.points;
  const a = ring[0], z = ring[ring.length - 1];
  if (ring.length > 1 && a[0] === z[0] && a[1] === z[1]) ring = ring.slice(0, -1);
  if (ring.length < 3) return out;
  ring = ring.slice();
  if (signedArea2(ring) > 0) ring.reverse();
  for (let i = 0; i < ring.length; i++) wall(ring[i], ring[(i + 1) % ring.length]);
  return out;
}
