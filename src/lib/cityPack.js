/**
 * Compacte serialisatie van `buildings` in city.json / city-<tegel>.json (pure functies, lossless):
 *  - `footprint` [[x,z],…] (0,1 m-precisie) → `fp` = platte gehele decimeters, eerste punt absoluut, rest delta's;
 *  - wallStart / innerWallStart / roofStart ontbreken als ze direct op het vorige blok in buildings.bin aansluiten
 *    (volgorde per pand: muur, binnenmuur, dak; panden in lijstvolgorde). De lezer leidt ze af uit de tellers.
 * Het document krijgt `buildingsPacked: 1`; `unpackCity` is idempotent en doet niets zonder die vlag.
 */

const toDm = (v) => Math.round(v * 10);

function packFootprint(fp) {
  const out = [];
  let px = 0, pz = 0;
  for (const [x, z] of fp) {
    const dx = toDm(x), dz = toDm(z);
    out.push(dx - px, dz - pz);
    px = dx; pz = dz;
  }
  return out;
}

function unpackFootprint(flat) {
  const out = [];
  let x = 0, z = 0;
  for (let i = 0; i < flat.length; i += 2) {
    x += flat[i]; z += flat[i + 1];
    out.push([x / 10, z / 10]);
  }
  return out;
}

/** Past footprint op 0,1 m exact? (anders blijft het pand onverpakt). */
const isDm = (fp) => fp.every(([x, z]) => Math.abs(x * 10 - toDm(x)) < 1e-6 && Math.abs(z * 10 - toDm(z)) < 1e-6 && x === toDm(x) / 10 && z === toDm(z) / 10);

/** Verpak een buildings-lijst; geeft nieuwe objecten (muteert niets). */
export function packBuildings(list) {
  let cursor = null; // verwachte start van het volgende blok in buildings.bin
  return list.map((b) => {
    const o = { ...b };
    if (Array.isArray(b.footprint) && isDm(b.footprint)) { o.fp = packFootprint(b.footprint); delete o.footprint; }
    if (b.wallStart !== undefined && b.wallCount !== undefined) {
      let c = b.wallStart;
      const chain = cursor !== null && b.wallStart === cursor;
      let ok = true;
      c += b.wallCount;
      if (b.innerWallCount !== undefined) { ok = ok && b.innerWallStart === c; c += b.innerWallCount; }
      else ok = ok && b.innerWallStart === undefined;
      if (b.roofCount !== undefined) { ok = ok && b.roofStart === c; c += b.roofCount; }
      else ok = ok && b.roofStart === undefined;
      if (ok && chain) { delete o.wallStart; delete o.innerWallStart; delete o.roofStart; }
      else if (ok) { delete o.innerWallStart; delete o.roofStart; } // alleen de eerste start blijft staan
      cursor = ok ? c : null;
    } else cursor = null;
    return o;
  });
}

/** Terug naar het gewone formaat (muteert `doc`); idempotent. */
export function unpackCity(doc) {
  if (!doc?.buildingsPacked) return doc;
  let cursor = 0;
  for (const b of doc.buildings ?? []) {
    if (b.fp) { b.footprint = unpackFootprint(b.fp); delete b.fp; }
    if (b.wallCount !== undefined) {
      if (b.wallStart === undefined) b.wallStart = cursor;
      let c = b.wallStart + b.wallCount;
      if (b.innerWallCount !== undefined) { b.innerWallStart ??= c; c = b.innerWallStart + b.innerWallCount; }
      if (b.roofCount !== undefined) { b.roofStart ??= c; c = b.roofStart + b.roofCount; }
      cursor = c;
    }
  }
  delete doc.buildingsPacked;
  return doc;
}

/** Verpak `doc.buildings` (nieuw document; muteert niets). */
export function packCity(doc) {
  if (!Array.isArray(doc.buildings)) return doc;
  return { ...doc, buildings: packBuildings(doc.buildings), buildingsPacked: 1 };
}
