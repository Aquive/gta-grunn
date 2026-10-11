import { createRoadIndex, nearestRoadSegment, roadNamesNear } from './nearestRoad.js';
import { createSiteIndex, CARRIAGEWAY, FORBIDDEN } from './abriGround.js';
import { footprintSamples, frontClearance, LIMITS } from './abriCheck.js';
import { ABRI } from '../abri.js';
import { cityEpoch } from './cityVersion.js';

/** Afstand (m) rond het busroutepunt waarbinnen de straatnaam van de halte moet voorkomen. */
const SAME_STREET_REACH = 12;

/** Zoekstraal (m) voor de naamloze-rijweg-terugval. */
const UNNAMED_REACH = 60;

/** Rijwegklassen per voorkeur voor 'de straat van de halte' (extra afstand in m): doorgaande wegen eerst. */
const KIND_PENALTY = { trunk: 0, primary: 0, secondary: 0, tertiary: 0, busway: 0, unclassified: 3, residential: 3, living_street: 8, service: 8 };
const NON_VEHICLE = new Set(['cycleway', 'footway', 'pedestrian', 'path', 'steps', 'track', 'bridleway']);
/** Rijweg (bus kan er rijden): groep 'road' of zonder groep (tests), geen fiets-/voetpad. */
export const isVehicleRoad = (r) => (r.group ? r.group === 'road' : true) && !NON_VEHICLE.has(r.kind);

/**
 * Wegsegment waar de open kant van een abri naartoe moet kijken per halte. Alleen rijwegen tellen (een fietspad met
 * dezelfde straatnaam, zoals het Hoendiep-fietspad, is geen busweg); van de benoemde rijwegen binnen 30 m wint de
 * kleinste afstand + KIND_PENALTY. Daarna voorkeur voor de busroute (bij gescheiden rijbanen is de dichtstbijzijnde
 * wegas vaak de verkeerde rijbaan), maar alleen als die langs de eigen straat van de halte loopt.
 */
export function abriRoadSegments(stops, { roads = [], busRoutes = [] } = {}) {
  const vehicle = roads.filter(isVehicleRoad);
  const tiers = new Map();
  for (const r of vehicle) if (r.name) {
    const p = KIND_PENALTY[r.kind] ?? 3;
    (tiers.get(p) ?? tiers.set(p, []).get(p)).push(r);
  }
  const tierIdx = [...tiers].map(([p, rs]) => ({ p, index: createRoadIndex(rs) }));
  const index = createRoadIndex(vehicle);
  // Terugval voor haltes zonder benoemde weg binnen 30 m (busstation): dichtstbijzijnde naamloze rijweg (busway/service) binnen 60 m
  const unnamed = vehicle.filter((r) => !r.name && r.group === 'road');
  const anyIndex = unnamed.length ? createRoadIndex(unnamed, 50, '(naamloos)') : null;
  const busIndex = createRoadIndex(busRoutes.map((r) => ({ name: 'bus', points: r.points })));
  return stops.map((s) => {
    let own = null, best = Infinity;
    for (const { p, index: ix } of tierIdx) {
      const seg = nearestRoadSegment(ix, s.x, s.z, 30);
      if (seg && seg.dist + p < best) { best = seg.dist + p; own = seg; }
    }
    own ??= anyIndex ? nearestRoadSegment(anyIndex, s.x, s.z, UNNAMED_REACH) : null;
    let bus = nearestRoadSegment(busIndex, s.x, s.z, 20);
    // halte voorbij een bocht/eind van de busroute (loodrecht projectiepunt ontbreekt): de eigen straat
    if (bus && own) {
      const n = nearestOnPolyline(bus.points, s.x, s.z);
      if (Math.sqrt(Math.max(0, n.dist * n.dist - n.offset * n.offset)) > 3) bus = null;
    }
    if (!bus) return own;
    if (!own) return bus;
    return roadNamesNear(index, bus.point[0], bus.point[1], SAME_STREET_REACH).has(own.name) ? { ...bus, width: own.width, street: own.name } : own;
  });
}

/** Positie en draaiing van de abri: een halve meter van de weg, open voorkant (+z lokaal) naar het segment. (Oude, OSM-punt-gebonden plaatsing; alleen nog als terugval zonder weg.) */
export function abriPlacement(stop, seg) {
  let tx = 0, tz = 0;
  if (seg && seg.dist > 0.01) { tx = (seg.point[0] - stop.x) / seg.dist; tz = (seg.point[1] - stop.z) / seg.dist; }
  return { ax: stop.x - tx * 0.7, az: stop.z - tz * 0.7, face: tx || tz ? Math.atan2(tx, tz) : (stop.rot ?? 0) + Math.PI / 2, tx, tz };
}

/**
 * Dichtstbijzijnde punt op een polylijn: {point, dir (eenheid, langs de lijn), dist, offset, s}. offset > 0 = links van
 * de rijrichting (dir × (p − point) > 0), s = booglengte vanaf het begin.
 */
export function nearestOnPolyline(points, x, z) {
  let best = null, acc = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 1e-9) continue;
    const t = Math.max(0, Math.min(L, ((x - a[0]) * dx + (z - a[1]) * dz) / L));
    const px = a[0] + (dx / L) * t, pz = a[1] + (dz / L) * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.dist - 1e-9) best = { point: [px, pz], dir: [dx / L, dz / L], dist: d, s: acc + t };
    acc += L;
  }
  if (!best) return { point: [x, z], dir: [1, 0], dist: 0, offset: 0, s: 0 };
  best.offset = best.dir[0] * (z - best.point[1]) - best.dir[1] * (x - best.point[0]);
  return best;
}

/** Punt en richting op booglengte s (geklemd) van een polylijn. */
export function pointAlong(points, s) {
  let acc = 0, last = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 1e-9) continue;
    last = { a, dx, dz, L };
    if (s <= acc + L || i === points.length - 1) {
      const t = Math.max(0, Math.min(L, s - acc));
      return { point: [a[0] + (dx / L) * t, a[1] + (dz / L) * t], dir: [dx / L, dz / L], s: acc + t };
    }
    acc += L;
  }
  return last ? { point: [last.a[0], last.a[1]], dir: [last.dx / last.L, last.dz / last.L], s: 0 } : null;
}

/** Instellingen van de plaatsing (m). */
export const PLACE = Object.freeze({
  clear: [0.7, 0.6, 0.8, 0.9, 1.0, 0.5], // voorrand t.o.v. de stoeprand, voorkeur eerst
  extraClear: 4, // daarna in stappen van 0,25 m tot zo ver (smal trottoir naast fietspad/parkeervlak)
  slide: 15, // max verschuiving langs de weg t.o.v. het OSM-haltepunt
  march: 30, // zoekbereik dwars op de weg vanaf de as
  sideTol: 1, // OSM-punt binnen 1 m van de as: kant via de gelijknamige overkant-halte
  spacing: 4.5, // minimale afstand tussen twee abri-oorsprongen
});

/**
 * Stoepranden dwars op de weg: vanaf as-punt P in richting n de overgangen rijbaan → geen rijbaan (afstand t vanaf de
 * as), waarbij de niet-rijbaan minstens 0,6 m doorloopt. Stopt bij een gebouw. Leeg als er geen rijbaan is gevonden.
 */
export function kerbsAlong(site, P, n, max = PLACE.march, step = 0.1) {
  const out = [];
  let inRoad = false, seenRoad = false, leftAt = null;
  for (let t = -3; t <= max; t += step) {
    const x = P[0] + n[0] * t, z = P[1] + n[1] * t;
    if (t > 0 && site.inBuilding(x, z)) break;
    const road = CARRIAGEWAY.has(site.classAt(x, z));
    if (road) { inRoad = true; seenRoad = true; leftAt = null; continue; }
    if (inRoad) { leftAt = t; inRoad = false; }
    if (leftAt !== null && t - leftAt >= 0.6) { if (leftAt > -1) out.push(leftAt); leftAt = null; }
  }
  return { kerbs: out, seenRoad };
}

/**
 * Is de plek {ax, az, face} vrij: niets verbodens onder het dak, 0,3 m van gevels, voorrand 0,4–5 m van de BGT-rijbaan
 * (`bgtKerb: false`: de weg staat niet als rijbaan in de BGT, bv. het busstation; dan geldt de OSM-breedte).
 */
export function abriSiteOk(pl, site, { bgtKerb = true } = {}) {
  for (const [x, z] of footprintSamples(pl, -0.1, 0.33)) {
    const c = site.classAt(x, z);
    if (FORBIDDEN.has(c) || site.inWater(x, z) || site.inBuilding(x, z)) return false;
  }
  if (footprintSamples(pl, LIMITS.facadeGap, 0.5).some(([x, z]) => site.inBuilding(x, z))) return false;
  if (site.hasGround && bgtKerb) {
    const c = frontClearance(pl, site, LIMITS.maxRoadGap);
    if (c < LIMITS.minClearance || c > LIMITS.maxRoadGap) return false;
  }
  return true;
}

const cache = new WeakMap();
const CLEARS = [...PLACE.clear];
for (let c = 1.25; c <= PLACE.extraClear + 1e-9; c += 0.25) CLEARS.push(c);

/**
 * Plaatsing van alle abri's (eisen: zie abriCheck.js). Per halte: referentieweg (abriRoadSegments), kant van het
 * OSM-punt t.o.v. die weg, stoeprand uit de BGT (rijbaan → stoep), voorrand 0,5–1 m achter de stoeprand, lange zijde
 * langs de weg, open kant naar de weg. Lukt dat niet op het projectiepunt, dan schuiven langs de weg (±15 m) en verder
 * van de stoeprand; geen vrije plek → terugval op de voorkeursplek met `fallback` (reden).
 * @returns {{ax, az, face, ref, fallback?: string}[]}
 */
export function placeAbris(stops, city = {}, site = null) {
  // ook opnieuw na een tegelwissel: nieuwe wegen/grond/panden kunnen de plek verschuiven terwijl de haltes gelijk blijven
  const hit = cache.get(stops);
  if (hit && hit.city === city && hit.epoch === cityEpoch()) return hit.out;
  site ??= createSiteIndex(city);
  const refs = abriRoadSegments(stops, city);
  const offs = stops.map((s, i) => (refs[i] ? nearestOnPolyline(refs[i].points ?? [refs[i].a, refs[i].b], s.x, s.z) : null));
  const placed = [];
  const placeAt = (stop, i, ref, near) => {
    if (!ref) {
      const pl = abriPlacement(stop, null);
      return { ...pl, ref: null, fallback: 'geen weg binnen 60 m: OSM-punt en -richting' };
    }
    const pts = ref.points ?? [ref.a, ref.b];
    let side = Math.sign(near.offset), sideNote = null;
    if (Math.abs(near.offset) < PLACE.sideTol) {
      const j = stops.findIndex((o, k) => k !== i && o.name === stop.name && refs[k]?.name === ref.name && offs[k] && Math.abs(offs[k].offset) >= PLACE.sideTol && Math.hypot(o.x - stop.x, o.z - stop.z) < 200);
      side = j >= 0 ? -Math.sign(offs[j].offset) : side || 1;
      sideNote = j >= 0 ? null : 'OSM-punt op de as: linkerkant gekozen';
    }
    const total = pointAlong(pts, Infinity)?.s ?? 0;
    const own = Math.abs(near.offset);
    const maxAxis = Math.max(3, (ref.width ?? 6) / 2) + LIMITS.axisReach;
    const free = (c) => placed.every((p) => Math.hypot(p.ax - c.ax, p.az - c.az) >= PLACE.spacing);
    // per verschuiving (0, +1, −1, +2, …) de kandidaten; kosten ≥ |ds|, dus stoppen zodra |ds| de beste vrije plek overtreft
    let pick = null, first = null;
    for (let k = 0; k <= 2 * PLACE.slide; k++) {
      const ds = k % 2 ? (k + 1) / 2 : -k / 2;
      if (pick && Math.abs(ds) >= pick.cost) break;
      const s = near.s + ds;
      if (s < -1e-6 || s > total + 1e-6) continue;
      const { point: P, dir } = pointAlong(pts, s);
      const n = [-dir[1] * side, dir[0] * side]; // links van dir = offset > 0
      let { kerbs, seenRoad } = kerbsAlong(site, P, n, Math.max(15, own + 8));
      if (!seenRoad) kerbs = [(ref.width ?? 6) / 2];
      if (!kerbs.length) continue;
      const pref = kerbs.reduce((b, t, q) => (t <= own + 1.5 ? q : b), 0);
      const cands = [];
      kerbs.forEach((kerb, q) => {
        CLEARS.forEach((c, ci) => {
          const d = kerb + c + ABRI.roof.z1;
          if (kerb + c > maxAxis) return;
          const cost = Math.abs(ds) + (c > 1 ? (c - 1) * 2 : 0) + ci * 0.01 + (q === pref ? 0 : 8 + Math.abs(kerb - kerbs[pref]));
          cands.push({ cost, ax: P[0] + n[0] * d, az: P[1] + n[1] * d, face: Math.atan2(-n[0], -n[1]), slide: ds, kerb, clear: c, bgt: seenRoad });
        });
      });
      cands.sort((x, y) => x.cost - y.cost);
      if (!first) first = cands.find(free) ?? cands[0];
      for (const c of cands) {
        if (pick && c.cost >= pick.cost) break;
        if (free(c) && abriSiteOk(c, site, { bgtKerb: seenRoad })) { pick = c; break; }
      }
    }
    let fallback = null;
    if (!pick) {
      pick = first;
      fallback = pick ? 'geen vrije plek binnen 15 m langs de weg: voorkeursplek bij de stoeprand' : 'geen stoeprand gevonden: OSM-punt';
      pick ??= abriPlacement(stop, ref);
    }
    const pl = { ax: pick.ax, az: pick.az, face: pick.face, ref, slide: pick.slide ?? 0, kerb: pick.kerb ?? null, clear: pick.clear ?? null, bgt: pick.bgt ?? false };
    if (fallback) pl.fallback = fallback;
    else if (sideNote) pl.note = sideNote;
    return pl;
  };
  const out = stops.map((stop, i) => {
    let pl = placeAt(stop, i, refs[i], offs[i]);
    if (pl.fallback && refs[i]?.street) { // geen plek langs de busroute (andere rijstrook/busbaan): terug naar de eigen weg van de halte
      const alt = abriRoadSegments([stop], { roads: city.roads ?? [] })[0];
      const retry = alt ? placeAt(stop, i, alt, nearestOnPolyline(alt.points ?? [alt.a, alt.b], stop.x, stop.z)) : null;
      if (retry && !retry.fallback) pl = retry;
    }
    placed.push(pl);
    return pl;
  });
  cache.set(stops, { city, epoch: cityEpoch(), out });
  return out;
}

/** Georiënteerd rechthoekig polygoon (gesloten ring). Lokale z = (sin rot, cos rot). */
export function orientedRect(cx, cz, halfW, halfL, rot) {
  const fx = Math.sin(rot), fz = Math.cos(rot), rx = Math.cos(rot), rz = -Math.sin(rot);
  const c = (w, l) => [cx + rx * w + fx * l, cz + rz * w + fz * l];
  const ring = [c(-halfW, -halfL), c(halfW, -halfL), c(halfW, halfL), c(-halfW, halfL)];
  ring.push(ring[0]);
  return ring;
}

/** Grondvlak van de abri (dak) in wereldcoördinaten; `fp` = ABRI_FOOTPRINT. */
export function abriRing({ ax, az, face }, fp) {
  return orientedRect(ax + Math.cos(face) * fp.cx, az - Math.sin(face) * fp.cx, fp.halfW, fp.halfL, face);
}

const stopsCache = new WeakMap();
/** De busstop-props van de stad als één gedeelde array (zelfde identiteit → placeAbris-cache raakt). */
export function busStopProps(city) {
  const props = city.props ?? [];
  const c = stopsCache.get(city);
  if (c && c.n === props.length && c.props === props && c.epoch === cityEpoch()) return c.stops;
  const stops = props.filter((p) => p.kind === 'busstop');
  stopsCache.set(city, { n: props.length, props, epoch: cityEpoch(), stops });
  return stops;
}

/**
 * Halteplekken voor de bussen: de plek van het bushokje (placeAbris) i.p.v. het OSM-punt, met `shelter: true`.
 * De bus stopt op de projectie van dit punt op zijn rijstrook (traffic.js), dus naast het hokje.
 */
export function busStopsAtShelters(city) {
  const stops = busStopProps(city);
  return placeAbris(stops, city).map((pl, i) => ({ ...stops[i], x: pl.ax, z: pl.az, shelter: true }));
}
