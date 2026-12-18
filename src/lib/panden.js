// Gebakken panden (docs/panden.md): plaatsingen lezen en omzetten, panden markeren. Puur, zonder three.
// public/models/placements.json:
// { v: 1, panden: [{ naam, glb, bag: [BAG-id], delen: [{ knoop, bag, anker: [x, z], richting, breedte, y? }] }] }
// - knoop  = naam van de GLB-knoop (één gevel(deel), assen: x rechts gezien vanaf de straat, y omhoog, z naar buiten)
// - anker  = midden van de straatgevel op de BAG-footprint (lokale meters), y volgt in het spel uit footprintY
// - richting = kompasrichting van de gevelnormaal (graden, 0 = noord, 90 = oost)
// - breedte = gevelbreedte langs de muur (m), ter controle tegen de footprint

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

/** Kamer achter het glas: soort ruit (src/panden.js, fsRoom/fsShop uit lib/facadeShader.js). */
export const PANE_KIND = { room: 0, shop: 1, door: 2 };

/**
 * Ruiten in een glas-primitive (modelruimte: x rechts, y omhoog met 0 = stoep, z naar buiten): samenhangende stukken
 * glas (gedeelde vertices) = één ruit. Per vertex: [u, v, halfU, halfV] = positie t.o.v. het ruitmidden in het
 * glasvlak (u langs de gevel = omhoog × normaal, v omhoog) en de halve ruitmaat (m); per ruit het midden (model),
 * de soort (PANE_KIND: winkelpui/deur alleen op de begane grond) en het aantal vertices.
 * Zo vindt de shader de kamer zonder extra attributen in het GLB.
 */
export function glassPanes(positions, normals, indices) {
  const n = positions.length / 3;
  const parent = new Int32Array(n).map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (let t = 0; t < indices.length; t += 3) {
    const a = find(indices[t]), b = find(indices[t + 1]), c = find(indices[t + 2]);
    parent[b] = a; parent[find(c)] = a;
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    let g = groups.get(r);
    if (!g) { g = { verts: [], nx: 0, ny: 0, nz: 0 }; groups.set(r, g); }
    g.verts.push(i);
    g.nx += normals[i * 3]; g.ny += normals[i * 3 + 1]; g.nz += normals[i * 3 + 2];
  }
  const pane = new Float32Array(n * 4);
  const panes = [];
  for (const g of groups.values()) {
    // u = omhoog × normaal (horizontaal langs het glas), v = normaal × u; liggend glas: u = x
    let rx = g.nz, rz = -g.nx;
    const rl = Math.hypot(rx, rz);
    if (rl < 1e-3 * Math.hypot(g.nx, g.ny, g.nz) || rl === 0) { rx = 1; rz = 0; } else { rx /= rl; rz /= rl; }
    const nl = Math.hypot(g.nx, g.ny, g.nz) || 1, nx = g.nx / nl, ny = g.ny / nl, nz = g.nz / nl;
    const ux = ny * rz, uy = nz * rx - nx * rz, uz = -ny * rx; // n × r
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, y0 = Infinity;
    for (const i of g.verts) {
      const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
      const u = x * rx + z * rz, v = x * ux + y * uy + z * uz;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; if (y < y0) y0 = y;
    }
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, hu = Math.max((u1 - u0) / 2, 0.01), hv = Math.max((v1 - v0) / 2, 0.01);
    let cx = 0, cy = 0, cz = 0;
    for (const i of g.verts) {
      const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
      pane.set([x * rx + z * rz - cu, x * ux + y * uy + z * uz - cv, hu, hv], i * 4);
      cx += x; cy += y; cz += z;
    }
    const k = g.verts.length;
    const vertical = Math.abs(ny) < 0.5;
    const kind = !vertical || y0 > 1.3 ? PANE_KIND.room : hu * 2 > 1.25 && hv * 2 > 1.3 ? PANE_KIND.shop : y0 < 0.6 ? PANE_KIND.door : PANE_KIND.room;
    panes.push({ centre: [cx / k, cy / k, cz / k], half: [hu, hv], kind, verts: g.verts });
  }
  return { pane, panes };
}

/** Vast getal 0..1 per wereldpunt (afgerond op 5 cm): kamer, gordijn en nachtlicht per raam. */
export function paneHash(x, y, z) {
  let h = Math.imul(Math.round(x * 20) | 0, 73856093) ^ Math.imul(Math.round(y * 20) | 0, 19349663) ^ Math.imul(Math.round(z * 20) | 0, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
