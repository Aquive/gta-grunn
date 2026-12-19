/**
 * Noorderplantsoen ronde 2: aankleding en leven (puur, geen three). Tekenen in src/plantsoen.js / src/festival.js.
 * Docs: docs/panden/noorderplantsoen.md (wat gezien is en wat geschat).
 *
 *  - parklantaarns langs de paden (alleen waar de gemeentedata geen mast heeft);
 *  - olifantenpaadjes: uitgesleten binnendoorpaadjes waar twee paden een scherpe hoek maken;
 *  - ruig gras: rond boomstammen en in een strook langs het parkwater (de maaier komt er niet);
 *  - terras bij het Paviljoen (op het BGT-erf aan de vijverkant);
 *  - mensen: groepjes op de gazons, joggers rond de vijver, wandelaars op de parkpaden.
 */
import { pointInPolygon, distToSegment } from './polygon.js';
import { hash2 } from './plantsoen.js';
import { perimeterSamples, planFestival, festivalInputs } from './festival.js';

const round = (v) => Math.round(v * 100) / 100;
const isPath = (r) => r.kind === 'footway' || r.kind === 'cycleway' || r.kind === 'path' || r.kind === 'pedestrian';

/**
 * Parklantaarns: om de `step` m langs elk parkpad, afwisselend links/rechts, net naast de verharding. Niet binnen
 * `lampGap` m van een bestaande lantaarn (gemeentedata), niet in water/boom/pand, ≥ `minGap` m onderling.
 * → [{x, z, rot}] (rot: kop naar het pad)
 */
export function parkLanterns(site, roads, lamps = [], { park = null, step = 26, lampGap = 16, minGap = 15 } = {}) {
  const out = [];
  const near = (x, z, list, r) => list.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
  for (const r of roads) {
    if (!isPath(r) || !r.points || r.points.length < 2) continue;
    if (park && !r.points.some((p) => pointInPolygon(p, park))) continue;
    const half = (r.width ?? 2.5) / 2;
    let acc = step * 0.5 + step * hash2(r.points[0][0], r.points[0][1], 31) * 0.5, side = hash2(r.points[0][0], r.points[0][1], 32) < 0.5 ? 1 : -1;
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.01) continue;
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      for (; acc < L; acc += step) {
        const off = half + 0.7;
        const x = a[0] + tx * acc - tz * off * side, z = a[1] + tz * acc + tx * off * side;
        side = -side;
        if (park && !pointInPolygon([x, z], park)) continue;
        if (near(x, z, lamps, lampGap) || near(x, z, out, minGap)) continue;
        if (site.inWater(x, z) || site.inBuilding(x, z) || site.waterDist(x, z) < 0.8 || site.treeDist(x, z) < 1.0 || site.pathDist(x, z) < 0.25) continue;
        out.push({ x: round(x), z: round(z), rot: round(Math.atan2(tz * side, -tx * side)) });
      }
      acc -= L;
    }
  }
  return out;
}

/**
 * Olifantenpaadjes: bij elk knooppunt waar twee parkpaden een hoek < `maxAngle`° maken, een rechte binnendoor
 * tussen de punten `cut` m langs beide takken, als die over gras loopt (niet door water, boom of pand, en midden
 * ≥ 1,2 m van de verharding). → [[ax, az, bx, bz]]
 */
export function desireLines(site, roads, { park = null, cut = 9, maxAngle = 75 } = {}) {
  // takken per knooppunt (eindpunten en tussenpunten die meerdere wegen delen)
  const key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const nodes = new Map();
  const along = (pts, i, dir) => { // punt `cut` m vanaf pts[i] in richting dir (±1)
    let rest = cut, j = i;
    while (true) {
      const k = j + dir;
      if (k < 0 || k >= pts.length) return null;
      const L = Math.hypot(pts[k][0] - pts[j][0], pts[k][1] - pts[j][1]);
      if (L >= rest) return [pts[j][0] + (pts[k][0] - pts[j][0]) * rest / L, pts[j][1] + (pts[k][1] - pts[j][1]) * rest / L];
      rest -= L; j = k;
    }
  };
  for (const r of roads) {
    if (!isPath(r) || !r.points || r.points.length < 2) continue;
    if (park && !r.points.some((p) => pointInPolygon(p, park))) continue;
    r.points.forEach((p, i) => {
      const k = key(p);
      if (!nodes.has(k)) nodes.set(k, { p, arms: [] });
      for (const dir of [-1, 1]) { const q = along(r.points, i, dir); if (q) nodes.get(k).arms.push(q); }
    });
  }
  const out = [];
  for (const { p, arms } of nodes.values()) {
    if (arms.length < 3) continue; // alleen echte kruisingen/aftakkingen
    for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) {
      const a = arms[i], b = arms[j];
      const ax = a[0] - p[0], az = a[1] - p[1], bx = b[0] - p[0], bz = b[1] - p[1];
      const ang = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz))))) * 180 / Math.PI;
      if (ang < 25 || ang > maxAngle) continue;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (park && !pointInPolygon([mx, mz], park)) continue;
      if (site.pathDist(mx, mz) < 1.2) continue;
      let ok = true;
      for (let t = 0.15; t <= 0.85 && ok; t += 0.1) {
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        ok = !site.inWater(x, z) && !site.inBuilding(x, z) && !site.inBed(x, z) && site.treeDist(x, z) > 0.8;
      }
      if (ok && hash2(mx, mz, 61) < 0.7) out.push([round(a[0]), round(a[1]), round(b[0]), round(b[1])]);
    }
  }
  return out;
}

/** Achthoek (ring zonder sluitpunt) rond (x, z). */
export const octagon = (x, z, r) => Array.from({ length: 8 }, (_, i) => [round(x + Math.cos(i * Math.PI / 4) * r), round(z + Math.sin(i * Math.PI / 4) * r)]);

/**
 * Ruig gras (voor lib/groundMask.js `city.roughGreen`): achthoeken rond de boomstammen in het park en een strook
 * van `bank` m langs het parkwater. → polygonen
 */
export function roughPatches(trees, waters, { park = null, r = 2.4, bank = 3 } = {}) {
  const out = [];
  for (const t of trees) if (!park || pointInPolygon([t.x, t.z], park)) out.push(octagon(t.x, t.z, r * (0.8 + 0.5 * hash2(t.x, t.z, 71))));
  for (const w of waters) {
    for (const s of perimeterSamples(w, 4)) {
      const x = s.x + s.nx * bank * 0.5, z = s.z + s.nz * bank * 0.5;
      out.push(octagon(x, z, bank * 0.75));
    }
  }
  return out;
}

/**
 * Terras bij het Paviljoen: tafelsets (tafel + 4 stoelen, parasol) om de 2,6 m op het BGT-erf naast het pand,
 * ≥ 1,4 m van de gevel en binnen `reach` m. → [{x, z, rot, parasol}]
 */
export function paviljoenTerrace(footprint, yards, site, { reach = 13, cell = 2.6 } = {}) {
  if (!footprint?.length) return [];
  const edge = (x, z) => { let d = Infinity; for (let i = 0; i < footprint.length; i++) d = Math.min(d, distToSegment([x, z], footprint[i], footprint[(i + 1) % footprint.length])); return d; };
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of footprint) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
  const out = [];
  for (let x = a - reach; x <= c + reach; x += cell) for (let z = b - reach; z <= d + reach; z += cell) {
    if (pointInPolygon([x, z], footprint)) continue;
    const e = edge(x, z);
    if (e < 1.4 || e > reach) continue;
    if (!yards.some((y) => pointInPolygon([x, z], y))) continue;
    if (site.pathDist(x, z) < 0.6 || site.treeDist(x, z) < 1.0 || site.inWater(x, z)) continue;
    out.push({ x: round(x), z: round(z), rot: round(hash2(x, z, 81) * 0.5), parasol: hash2(x, z, 82) < 0.6 });
  }
  return out;
}

/**
 * Lus over het pad rond de vijver (voor joggers): per omtrekpunt het punt op 2–12 m waar de padafstand het kleinst
 * is (= midden van het pad). → [[x, z], ...] (gesloten, zonder sluitpunt)
 */
export function loopAround(site, poly, { step = 3, d0 = 2, d1 = 12 } = {}) {
  const out = [];
  for (const s of perimeterSamples(poly, step)) {
    let best = null, bd = Infinity;
    for (let d = d0; d <= d1; d += 0.5) {
      const x = s.x + s.nx * d, z = s.z + s.nz * d, v = site.pathDist(x, z);
      if (v < bd) { bd = v; best = [round(x), round(z)]; }
    }
    if (best && bd < 0.5) out.push(best);
  }
  return out;
}

/**
 * Plekjes voor groepjes op de gazons (staan/praten; het VAT-systeem heeft geen zit- of lighouding): `n` plekken
 * in het park, vrij van pad/boom/water, ≥ 8 m onderling. → [{x, z, size}]
 */
export function lawnSpots(site, park, n = 30, { salt = 91 } = {}) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, z] of park) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); }
  const out = [];
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const x = a + (c - a) * hash2(k, salt, 1), z = b + (d - b) * hash2(k, salt, 2);
    if (!pointInPolygon([x, z], park)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 8)) continue;
    if (!site.free(x, z, 1.4, { path: 1.5, tree: 0.6, water: 1.5, building: 3, bed: 0.5, other: 1 })) continue;
    out.push({ x: round(x), z: round(z), size: 2 + Math.floor(hash2(x, z, salt + 3) * 3) });
  }
  return out;
}

/** Hoeveel van de festivalgangers er zijn op uur h (0..24): middag rustig, avond druk, nacht bijna leeg. */
export function festivalCrowd(h) {
  h = ((h % 24) + 24) % 24;
  if (h < 2) return 0.55 - 0.25 * h;          // na middernacht loopt het leeg
  if (h < 10) return 0.03;
  if (h < 12) return 0.03 + 0.2 * (h - 10);    // 10–12 opbouw
  if (h < 17) return 0.45;
  if (h < 20) return 0.45 + 0.18 * (h - 17);   // 17–20 steeds drukker
  if (h < 23) return 1;
  return 1 - 0.45 * (h - 23);
}

/** Parkbezoekers (gazons, joggers): overdag, 's nachts weinig. */
export function parkCrowd(h) {
  h = ((h % 24) + 24) % 24;
  if (h < 6 || h >= 23) return 0.05;
  if (h < 8) return 0.3;
  if (h < 11) return 0.55;
  if (h < 20) return 1;
  return 0.6;
}

/**
 * Voorbereiding vóór de wereldbouw (main.js, direct na het laden): festivalplan (lib/festival.js), gegenereerde
 * parkbomen onder de tenten weg, en ruig gras voor het grondmasker (`city.roughGreen`, lib/groundMask.js).
 * @param {object} city  met water, roads, props, buildings, ground
 * @param {{festival?: boolean, park: number[][], isParkWater: Function, plantingOf: Function, height?: Function}} o
 */
export function preparePark(city, { festival = true, park, isParkWater, plantingOf, height = null }) {
  let plan = null;
  if (festival) {
    plan = planFestival(festivalInputs(city, { park, isParkWater, plantingOf, height }));
    if (plan?.removedTrees.length) {
      const gone = new Set(plan.removedTrees.map((t) => `${t.x},${t.z}`));
      city.props = (city.props ?? []).filter((p) => p.kind !== 'tree' || p.src !== 'plantsoen' || !gone.has(`${p.x},${p.z}`));
    }
  }
  const trees = (city.props ?? []).filter((p) => p.kind === 'tree' && pointInPolygon([p.x, p.z], park));
  const waters = (city.water ?? []).filter((w) => w.polygon && (w.park || isParkWater(w.polygon))).map((w) => w.polygon);
  city.roughGreen = roughPatches(trees, waters, { park });
  city.festivalPlan = plan;
  // struweel en hagen van het platteland (OSM) in het park: niet als blokjes in countryside.js, maar als echte
  // struiken/haag in src/plantsoenGroen.js (city.parkRural)
  const inPark = (it) => (it.type === 'scrub' || it.type === 'hedge') && (it.points ?? it.polygon)?.length && pointInPolygon((it.points ?? it.polygon)[0], park);
  city.parkRural = (city.rural ?? []).filter(inPark);
  if (city.parkRural.length) city.rural = city.rural.filter((it) => !inPark(it));
  return plan;
}
