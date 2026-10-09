/**
 * Dubbele gevelborden voorkomen: twee borden die op hetzelfde gevelvlak overlappen (intervallen langs de gevel én
 * verticaal, vlak binnen COPLANAR m) worden er één. Puur en deterministisch; geen THREE/DOM.
 */
export const COPLANAR = 0.3; // m: vlakafstand waarbinnen borden als één gevelvlak tellen
const EPS = 1e-6;
const BLADE_HALF = 0.1; // uithangbord staat haaks op de gevel: langs de gevel nauwelijks breed

/** Rechthoek op de gevel: middelpunt (x,z), normaal (nx,nz), tangent (tx,tz), halve breedte langs de gevel, y-bereik. */
export function signRect(p) {
  const half = (p.blade ? BLADE_HALF : p.w / 2);
  return {
    x: p.cx + p.tx * (p.along ?? 0), z: p.cz + p.tz * (p.along ?? 0),
    nx: p.nx, nz: p.nz, tx: p.tx, tz: p.tz, half, y0: p.y0, y1: p.y1,
  };
}

export function rectsOverlap(a, b) {
  if (a.nx * b.nx + a.nz * b.nz < 0.9) return false; // andere gevelrichting
  const dx = b.x - a.x, dz = b.z - a.z;
  if (Math.abs(dx * a.nx + dz * a.nz) > COPLANAR) return false; // ander vlak
  if (Math.abs(dx * a.tx + dz * a.tz) >= a.half + b.half - EPS) return false; // naast elkaar
  return a.y0 < b.y1 - EPS && b.y0 < a.y1 - EPS;
}

const area = (p) => p.w * (p.y1 - p.y0);

/** Negatief als a voorrang heeft: POI in het pand, keten, groter oppervlak, laagste id. */
function byPriority(a, b) {
  if (!!a.inside !== !!b.inside) return a.inside ? -1 : 1;
  if (!!a.brand !== !!b.brand) return a.brand ? -1 : 1;
  const d = area(b) - area(a);
  if (Math.abs(d) > 1e-9) return d;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Behoudt per groep overlappende borden precies het bord met de hoogste voorrang (hebzuchtig, op voorrang gesorteerd).
 * Uitvoer in de volgorde van de invoer.
 * @param {Array<{id:number|string, inside?:boolean, brand?:boolean, blade?:boolean, cx,cz,nx,nz,tx,tz, along?:number, w:number, y0:number, y1:number}>} placements
 */
export function dedupeSigns(placements) {
  const order = [...placements].sort(byPriority);
  const kept = [], rects = [];
  for (const p of order) {
    const r = signRect(p);
    if (rects.some((k) => rectsOverlap(k, r))) continue;
    kept.push(p); rects.push(r);
  }
  const keep = new Set(kept);
  return placements.filter((p) => keep.has(p));
}

/** Muurreclames {x,z,nx,nz,w,y0,y1} zonder die een gevelbord-rechthoek overlappen (gevelbord wint). */
export function filterAdsBySigns(ads, signRects) {
  return ads.filter((a) => {
    const r = { x: a.x, z: a.z, nx: a.nx, nz: a.nz, tx: -a.nz, tz: a.nx, half: a.w / 2, y0: a.y0, y1: a.y1 };
    return !signRects.some((s) => rectsOverlap(s, r));
  });
}
