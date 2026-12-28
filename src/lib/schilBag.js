// `?schil=bag` (proef, naar het project Grunn op scheuvels, MIT: gevel als schil vóór het 3D BAG-pand): het BAG-blok
// van een gebakken pand blijft volledig staan (muren + 3D BAG-dak, geen capShell); van het model blijft de gevel over.
// Modeldriehoeken die achter de gevelstrook (model-z < −GEVEL_STROOK) helemaal binnen het BAG-volume vallen (onder het
// BAG-dak, binnen de footprint) worden weggelaten: eigen modeldaken, dakvlakken en zijkanten die door het BAG-dak
// zouden prikken of er dubbel onder liggen. Wat erboven uitsteekt (topgevels, dakkapellen, schoorstenen) blijft.
// Puur: geen three. Gebruikt door src/panden.js (markPandenInCity → buildPandGeometry).

/** `?schil=bag` aan? */
export const schilBagMode = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('schil') === 'bag';

/** m (model-z): tot zo ver achter de gevellijn telt een driehoek als gevel en blijft hij altijd staan (= VOOR in lib/panden.js). */
export const GEVEL_STROOK = 0.5;
/** m: een modelpunt tot zo ver boven het BAG-dak telt nog als binnen (afrondingen, dakpannen op het dakvlak). */
export const BINNEN_MARGE = 0.12;
/** Monsterpunten van een driehoek schuiven zoveel naar het zwaartepunt: randen op een scheidsmuur tellen dan als binnen. */
const KRIMP = 0.15;
/**
 * m (model-z): modeldak dichter dan dit achter de gevellijn (mansardes, kappen achter de kroonlijst) volgt dezelfde regel
 * als de rest (alleen weg als het helemaal onder het BAG-dak ligt). Het dekt dan de BAG-voormuur af die boven de
 * kroonlijst uitsteekt (Stoeldraaierstraat 2: anders een generatorband met tegeltjes achter de dakkapellen).
 */
export const DAK_VOOR = 2.5;
const CEL = 2; // m: rastermaat van het dakveld

/**
 * Dakveld van een set BAG-panden: `heightAt(x, z)` = hoogste BAG-dakdriehoek boven (x, z), -Infinity buiten de
 * footprints. `positions` = gedecodeerde buildings.bin (driehoekssoep, absolute xyz), `buildings` = city.buildings-items.
 */
export function bagRoofField(positions, buildings) {
  const tris = [];
  for (const b of buildings) {
    if (!b || !(b.roofCount > 0) || !Number.isFinite(b.roofStart)) continue;
    for (let i = b.roofStart, end = b.roofStart + b.roofCount; i + 9 <= end && i + 9 <= positions.length; i += 9) tris.push(i);
  }
  const T = new Float32Array(tris.length * 9);
  tris.forEach((s, k) => T.set(positions.subarray(s, s + 9), k * 9));
  const grid = new Map();
  for (let k = 0; k < tris.length; k++) {
    const o = k * 9;
    const x0 = Math.floor(Math.min(T[o], T[o + 3], T[o + 6]) / CEL), x1 = Math.floor(Math.max(T[o], T[o + 3], T[o + 6]) / CEL);
    const z0 = Math.floor(Math.min(T[o + 2], T[o + 5], T[o + 8]) / CEL), z1 = Math.floor(Math.max(T[o + 2], T[o + 5], T[o + 8]) / CEL);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const key = gx * 100003 + gz;
      (grid.get(key) ?? grid.set(key, []).get(key)).push(o);
    }
  }
  function heightAt(x, z) {
    const list = grid.get(Math.floor(x / CEL) * 100003 + Math.floor(z / CEL));
    let h = -Infinity;
    if (!list) return h;
    for (const o of list) {
      const ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue; // verticale dakdriehoek
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
      const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      const l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const y = l1 * T[o + 1] + l2 * T[o + 4] + l3 * T[o + 7];
      if (y > h) h = y;
    }
    return h;
  }
  return { heightAt, tris: tris.length };
}

/**
 * Filter voor de driehoeken van één prim van een deel: geeft een functie (P, a, b, c) → true = weg, met a/b/c de
 * hoekpuntindices in `P` (modelcoördinaten van de knoop) en `m` de partMatrix (model → wereld). Weg = zwaartepunt
 * achter de gevelstrook en binnen een footprint, en dan:
 * - `dak` = true (driehoek van materiaal 'dak') en verder dan DAK_VOOR achter de gevel: altijd; model- en BAG-dak liggen meters uit elkaar (mediaan −0,5 m,
 *   5–95 %: −4..+2,7 m) en snijden elkaar anders schots en scheef. Het 3D BAG-dak is dan het enige dak.
 * - anders: als elk monsterpunt (zwaartepunt + de iets ingekrompen hoeken) binnen een footprint ligt en niet hoger dan
 *   BINNEN_MARGE boven het BAG-dak (zijkanten, dakkapelwangen onder het BAG-dak).
 */
export function insideBag(field, m, { dak = false } = {}) {
  const w = (x, y, z, i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12];
  const binnen = (x, y, z) => {
    const wy = w(x, y, z, 1), h = field.heightAt(w(x, y, z, 0), w(x, y, z, 2));
    return Number.isFinite(h) && wy <= h + BINNEN_MARGE;
  };
  return (P, a, b, c) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2];
    const cx = P[c * 3], cy = P[c * 3 + 1], cz = P[c * 3 + 2];
    const gx = (ax + bx + cx) / 3, gy = (ay + by + cy) / 3, gz = (az + bz + cz) / 3;
    if (gz >= -GEVEL_STROOK) return false; // gevel(strook): altijd houden
    if (dak && gz < -DAK_VOOR) return Number.isFinite(field.heightAt(w(gx, gy, gz, 0), w(gx, gy, gz, 2)));
    if (!binnen(gx, gy, gz)) return false;
    const k = (p, g) => p + (g - p) * KRIMP;
    return binnen(k(ax, gx), k(ay, gy), k(az, gz)) && binnen(k(bx, gx), k(by, gy), k(bz, gz)) && binnen(k(cx, gx), k(cy, gy), k(cz, gz));
  };
}

/** Prim met alleen de driehoeken waarvoor `weg(P, a, b, c)` false is; dezelfde prim als er niets weg hoeft. */
export function filterPrim(prim, weg) {
  const I = prim.indices, P = prim.positions;
  const keep = [];
  for (let t = 0; t + 2 < I.length; t += 3) if (!weg(P, I[t], I[t + 1], I[t + 2])) keep.push(I[t], I[t + 1], I[t + 2]);
  if (keep.length === I.length) return prim;
  return { ...prim, indices: I instanceof Uint32Array || keep.some((v) => v > 65535) ? new Uint32Array(keep) : new Uint16Array(keep) };
}
