// Gebakken panden (docs/panden.md): plaatsingen lezen en omzetten, panden markeren. Puur, zonder three.
// public/models/placements.json:
// { v: 1, panden: [{ naam, glb, bag: [BAG-id], delen: [{ knoop, bag, anker: [x, z], richting, breedte, y? }] }] }
// - knoop  = naam van de GLB-knoop (één gevel(deel), assen: x rechts gezien vanaf de straat, y omhoog, z naar buiten)
// - anker  = midden van de straatgevel op de BAG-footprint (lokale meters), y volgt in het spel uit footprintY
// - richting = kompasrichting van de gevelnormaal (graden, 0 = noord, 90 = oost)
// - breedte = gevelbreedte langs de muur (m), ter controle tegen de footprint
// - botsing (optioneel) = extra botsvlakken in modelcoördinaten [[[x, z], ...], ...] voor delen die buiten de
//   footprint steken (bordes en trappen van het Stadhuis); zie botsingPolygons

export const PLACEMENTS_VERSION = 1;

/** Gevelnormaal (eenheid, xz) uit een kompasrichting in graden. noord = −z, oost = +x. */
export function normalFromBearing(deg) {
  const r = (deg * Math.PI) / 180;
  return [Math.sin(r), -Math.cos(r)];
}

/** Kompasrichting (0..360) van een normaal [nx, nz]. */
export function bearingFromNormal([nx, nz]) {
  const d = (Math.atan2(nx, -nz) * 180) / Math.PI;
  return Math.round(((d % 360) + 360) % 360 * 100) / 100;
}

/**
 * Straatgevel uit twee footprinthoeken a → b (volgorde maakt niet uit) en de footprint (voor de buitenkant):
 * { anker, richting, breedte, normaal, rechts } met `rechts` = richting van +x in het model (gezien vanaf de straat).
 */
export function edgePlacement(a, b, footprint) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  if (!(L > 0)) throw new Error('gevel zonder lengte');
  let nx = dz / L, nz = -dx / L;
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  if (footprint && outwardSign(footprint, mx, mz, nx, nz) < 0) { nx = -nx; nz = -nz; } // normaal naar buiten
  const r3 = (v) => Math.round(v * 1000) / 1000;
  return { anker: [r3(mx), r3(mz)], richting: bearingFromNormal([nx, nz]), breedte: r3(L), normaal: [nx, nz], rechts: [nz, -nx] };
}

/** +1 als de normaal van de footprint af wijst: punt 0,5 m ernaast buiten en 0,5 m ertegenin binnen; anders zwaartepunt. */
function outwardSign(fp, mx, mz, nx, nz) {
  const out = insideRing([mx + nx * 0.5, mz + nz * 0.5], fp), inn = insideRing([mx - nx * 0.5, mz - nz * 0.5], fp);
  if (out !== inn) return out ? -1 : 1;
  let cx = 0, cz = 0;
  for (const p of fp) { cx += p[0]; cz += p[1]; }
  cx /= fp.length; cz /= fp.length;
  return (cx - mx) * nx + (cz - mz) * nz > 0 ? -1 : 1;
}

function insideRing([x, z], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Model → wereld voor één deel: kolom-hoofdmatrix 4×4 (zoals THREE.Matrix4.elements).
 * wereld = anker + x·rechts + y·omhoog + z·normaal; y0 = grondhoogte (footprintY).
 */
export function partMatrix({ anker, richting }, y0 = 0) {
  const [nx, nz] = normalFromBearing(richting);
  const rx = nz, rz = -nx; // rechts = normaal × omhoog
  return [rx, 0, rz, 0, 0, 1, 0, 0, nx, 0, nz, 0, anker[0], y0, anker[1], 1];
}

/** Punt [x, y, z] (model) → wereld met een partMatrix. */
export function applyMatrix(m, [x, y, z]) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}

/** placements.json controleren en normaliseren; ongeldige delen worden gemeld en overgeslagen. */
export function parsePlacements(doc, warn = () => {}) {
  if (!doc || doc.v !== PLACEMENTS_VERSION || !Array.isArray(doc.panden)) { if (doc) warn('placements.json: onbekende versie'); return []; }
  const out = [];
  for (const p of doc.panden) {
    if (!p?.naam || !p.glb || !Array.isArray(p.delen)) { warn(`pand zonder naam/glb/delen: ${JSON.stringify(p)?.slice(0, 80)}`); continue; }
    const delen = p.delen.filter((d) => {
      const ok = d && typeof d.knoop === 'string' && Array.isArray(d.anker) && d.anker.length === 2 && d.anker.every(Number.isFinite) && Number.isFinite(d.richting) && d.breedte > 0;
      if (!ok) warn(`${p.naam}: ongeldig deel ${JSON.stringify(d)?.slice(0, 80)}`);
      return ok;
    });
    if (!delen.length) continue;
    const bag = [...new Set([...(p.bag ?? []), ...delen.map((d) => d.bag).filter(Boolean)].map(String))];
    out.push({ naam: p.naam, glb: p.glb, bag, delen, verberg: p.verberg ?? {} });
  }
  return out;
}

/**
 * Panden met een model markeren: `b.pand3d = naam` op de BAG-panden en `poi.pand3d` op de pois binnen die panden.
 * Generatorgevel-details (geveltop, luifel, bouwkit, gevelreclame, graffiti, raamposters, muurreclame) slaan
 * gemarkeerde panden over; de schil (muren/dak) blijft staan onder het model. Geeft het aantal gemarkeerde panden.
 */
export function markPanden(city, placements) {
  const byId = new Map();
  for (const p of placements) for (const id of p.bag) byId.set(String(id), p.naam);
  let n = 0;
  const marked = [];
  for (const b of city.buildings ?? []) {
    const naam = byId.get(String(b.id));
    if (!naam) continue;
    b.pand3d = naam;
    marked.push(b);
    n++;
  }
  for (const poi of city.pois ?? []) {
    for (const b of marked) if (b.footprint && insideRing([poi.x, poi.z], b.footprint)) { poi.pand3d = b.pand3d; break; }
  }
  return n;
}

/**
 * Extra botsvlakken van gebakken panden (deel.botsing, modelcoördinaten [x, z]) als gesloten wereldringen [[x, z], ...].
 * Voor delen die buiten de footprint steken (world.js voegt ze toe aan de collisionPolygons).
 */
export function botsingPolygons(placements) {
  const out = [];
  for (const p of placements ?? []) for (const d of p.delen ?? []) {
    if (!Array.isArray(d.botsing)) continue;
    const m = partMatrix(d, 0);
    for (const ring of d.botsing) {
      if (!Array.isArray(ring) || ring.length < 3) continue;
      const w = ring.map(([x, z]) => { const q = applyMatrix(m, [x, 0, z]); return [q[0], q[2]]; });
      w.push([...w[0]]);
      out.push(w);
    }
  }
  return out;
}
