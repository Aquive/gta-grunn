import { pointInPolygon, bboxOf, centroid } from './lib/polygon.js';

/** Naam van het plein in city.plazas (uit OSM-relatie 15568627, zie osm.js relationPlazas). */
export const PLAZA_NAME = 'Grote Markt';
/** Pand hoort bij de pleinwand als de footprint ≤ MAX_DIST m van het plein ligt. */
export const MAX_DIST = 6;
/**
 * Panden met een eigen stijl op naam. Het Goudkantoor staat op het Waagplein achter het Stadhuis, ~10 m buiten
 * de pleinpolygoon; voor deze panden geldt daarom NAMED_MAX_DIST.
 */
export const NAMED_STYLES = { Goudkantoor: 'goudkantoor' };
export const NAMED_MAX_DIST = 30;

function distToSegment([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

/** Kortste afstand van punt p tot de rand van ring (open of gesloten). */
function distToRing(p, ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) best = Math.min(best, distToSegment(p, ring[j], ring[i]));
  return best;
}

/**
 * Afstand tussen twee polygonen: 0 bij overlap/insluiting (een hoekpunt in de ander), anders de kortste
 * punt-segmentafstand in beide richtingen (zoals nearestRoad.js). Kruisende randen zonder hoekpunt-in-polygon
 * komen bij footprints en pleinen niet voor zonder dat de afstand al ~0 is.
 */
export function polygonDistance(a, b) {
  if (a.some((p) => pointInPolygon(p, b)) || b.some((p) => pointInPolygon(p, a))) return 0;
  let best = Infinity;
  for (const p of a) best = Math.min(best, distToRing(p, b));
  for (const p of b) best = Math.min(best, distToRing(p, a));
  return best;
}

/** Oppervlakte-zwaartepunt (shoelace); valt terug op het hoekpuntgemiddelde bij een gedegenereerde ring. */
function areaCentroid(ring) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xj, zj] = ring[j], [xi, zi] = ring[i];
    const f = xj * zi - xi * zj;
    a += f; cx += (xj + xi) * f; cz += (zj + zi) * f;
  }
  if (Math.abs(a) < 1e-9) return { x: centroid(ring)[0], z: centroid(ring)[1], w: 0 };
  return { x: cx / (3 * a), z: cz / (3 * a), w: Math.abs(a / 2) };
}

/** Pleinpolygonen met de naam 'Grote Markt' en hun gezamenlijke zwaartepunt; null als het plein ontbreekt. */
export function groteMarktPlaza(city) {
  const polygons = (city.plazas ?? []).filter((p) => p.name === PLAZA_NAME).map((p) => p.polygon);
  if (!polygons.length) return null;
  let x = 0, z = 0, w = 0;
  for (const poly of polygons) {
    const c = areaCentroid(poly);
    const k = c.w || 1e-6;
    x += c.x * k; z += c.z * k; w += k;
  }
  return { polygons, centre: [x / w, z / w] };
}

/** N/E/S/W van punt t.o.v. het pleincentrum; noord = -z, oost = +x. */
function sideOf([x, z], [cx, cz]) {
  const dx = x - cx, dz = z - cz;
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'E' : 'W';
  return dz > 0 ? 'S' : 'N';
}

/**
 * Panden rond de Grote Markt: footprint ≤ 6 m van het plein. Map<buildingId, {side, name}>.
 * `name` is de naam die de pipeline op het pand zette (OSM-naam via centroid-in-footprint).
 */
export function selectGroteMarktBuildings(city) {
  const out = new Map();
  const plaza = groteMarktPlaza(city);
  if (!plaza) return out;
  const boxes = plaza.polygons.map((p) => bboxOf(p));
  for (const b of city.buildings) {
    const fb = bboxOf(b.footprint);
    const max = b.name && NAMED_STYLES[b.name] ? NAMED_MAX_DIST : MAX_DIST;
    let near = false;
    plaza.polygons.forEach((poly, i) => {
      if (near) return;
      const pb = boxes[i];
      if (fb.minX > pb.maxX + max || fb.maxX < pb.minX - max || fb.minZ > pb.maxZ + max || fb.maxZ < pb.minZ - max) return;
      if (polygonDistance(b.footprint, poly) <= max) near = true;
    });
    if (near) out.set(b.id, { side: sideOf(centroid(b.footprint), plaza.centre), name: b.name ?? null });
  }
  return out;
}

const SIDE_STYLE = { N: 'noordwand', E: 'oostwand', S: 'zuidwand', W: 'zuidwand' };
const isWederopbouw = (bouwjaar) => Number.isFinite(bouwjaar) && bouwjaar >= 1945 && bouwjaar < 1970;

/**
 * Stijl voor een geselecteerd pand. Stadhuis (landmark) en Goudkantoor (naam) hebben een eigen stijl; andere
 * landmarks (Martinitoren, Martinikerk, Forum) houden hun gevel (null). Overige panden volgen hun zijde.
 * De westzijde heeft geen eigen stijl: daar staan het Waagstraat-complex (Natalini, 1996 → zuidwand) en de
 * westelijke voortzetting van de wederopbouw-noordwand (bouwjaar 1945-1969 → noordwand).
 */
export function styleFor(entry, building) {
  if (!entry) return null;
  if (building?.landmark === 'stadhuis') return 'stadhuis';
  if (building?.landmark) return null;
  if (entry.name && NAMED_STYLES[entry.name]) return NAMED_STYLES[entry.name];
  if (entry.side === 'W' && isWederopbouw(building?.bouwjaar)) return 'noordwand';
  return SIDE_STYLE[entry.side] ?? null;
}

/**
 * Voorgevel: footprint-zijde (≥ 3 m) het dichtst bij een van de pleinpolygonen (gemeten vanuit het midden van
 * de zijde); bij gelijke afstand (± 0,5 m) de langste. normal = horizontale normaal naar buiten (eenheid).
 */
export function frontEdge(footprint, polygons) {
  let area2 = 0;
  for (let i = 0; i < footprint.length - 1; i++) area2 += footprint[i][0] * footprint[i + 1][1] - footprint[i + 1][0] * footprint[i][1];
  const sgn = area2 >= 0 ? 1 : -1;
  let best = null;
  for (let i = 0; i < footprint.length - 1; i++) {
    const a = footprint[i], b = footprint[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 3) continue;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = Infinity;
    for (const poly of polygons) d = Math.min(d, pointInPolygon(mid, poly) ? 0 : distToRing(mid, poly));
    if (!best || d < best.d - 0.5 || (Math.abs(d - best.d) <= 0.5 && len > best.len)) {
      const nx = ((b[1] - a[1]) / len) * sgn, nz = (-(b[0] - a[0]) / len) * sgn;
      best = { a, b, d, len, normal: [nx, nz] };
    }
  }
  return best && { a: best.a, b: best.b, length: best.len, normal: best.normal };
}
