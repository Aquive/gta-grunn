// Terrasopstelling op een horecaplein (Poeleplein): pure plaatsingslogica, geen three.js.
// Midden: een blok terrassets (parasol + tafel + 4 stoelen) in een raster langs de lange as van het plein,
// omzoomd met windschermen/plantenbakken en met terrasheaters ertussen. Zijkanten: terrassen langs de gevels,
// alleen waar een horecazaak (OSM amenity=bar/cafe/restaurant/pub) in de buurt zit; een volledige set waar de
// strook diep genoeg is, anders een smal bistrotafeltje met twee stoelen tegen de gevel.
// Looppaden (OSM-voetpaden over het plein, met hun breedte) en rijbanen blijven vrij; niets in gebouwen.
import { cityEpoch } from './cityVersion.js';
import { bboxOf, pointInPolygon, distToSegment, segmentsIntersect, polygonTester } from './polygon.js';

export const HORECA = new Set(['bar', 'cafe', 'restaurant', 'pub', 'biergarten']);
/** Plaatsen die een terrasopstelling krijgen (naam van het plein in city.plazas). */
export const TERRACE_PLAZAS = ['Poeleplein'];
/** Grote open pleinen: alleen terrassen langs de gevels bij horecazaken (geen middenblok). */
export const FACADE_TERRACE_PLAZAS = ['Grote Markt'];

/** Alle terrasopstellingen van de stad: { sets, bistros, screens, planters, heaters } (gedeeld door market.js en treeKeepouts.js). */
const terraceMemo = new WeakMap();
export function cityTerraces(city) {
  // market.js en treeKeepouts.js vragen allebei; de uitkomst is alleen-lezen en hangt alleen van de stadsdata af
  // (pleinen, wegen, panden, horeca-POI's): opnieuw na een tegelwissel (cityEpoch)
  const m = terraceMemo.get(city);
  if (m && m.epoch === cityEpoch()) return m.all;
  const all = computeTerraces(city);
  terraceMemo.set(city, { epoch: cityEpoch(), all });
  return all;
}

function computeTerraces(city) {
  const all = { sets: [], bistros: [], screens: [], planters: [], heaters: [] };
  const inputs = terraceInputs(city);
  const run = (names, opts) => {
    for (const name of names) {
      const pl = (city.plazas ?? []).find((p) => p.name === name);
      if (!pl) continue;
      const t = plazaTerraces(pl.polygon, { ...inputs, ...opts });
      for (const k of Object.keys(all)) all[k].push(...t[k]);
    }
  };
  run(TERRACE_PLAZAS, {});
  run(FACADE_TERRACE_PLAZAS, { centre: false });
  return all;
}

export const SET_SIZE = 2.0;      // tafel + 4 stoelen, vierkant (m)
export const PARASOL_R = 1.25;    // straal parasoldoek
export const BISTRO_W = 1.9, BISTRO_D = 0.7; // tafeltje met stoel links en rechts, langs de gevel
export const PATH_GAP = 0.6;      // vrije ruimte naast een looppad (bovenop de halve padbreedte)
export const ROAD_GAP = 1.5;      // vrije ruimte tot de rand van een rijbaan
export const WALL_GAP = 0.3;      // afstand tot gevel / pleinrand
export const SCREEN_ROOM = 0.45;  // strook naast het middenblok voor windschermen

/** Gesloten rechthoek (5 punten): midden (x,z), w langs lokale x, d langs lokale z, rot om y (lokale x = (cos, -sin)). */
export function rectRing(x, z, rot, w, d) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pt = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const a = pt(-w / 2, -d / 2), b = pt(w / 2, -d / 2), cc = pt(w / 2, d / 2), dd = pt(-w / 2, d / 2);
  return [a, b, cc, dd, [...a]];
}

/** Rotatie waarbij de lokale x-as langs richting (ux, uz) ligt. */
export const rotAlong = (ux, uz) => Math.atan2(-uz, ux);

/** Kortste afstand tussen rechthoek-ring en segment a-b (0 bij snijden of bevatten). */
export function ringSegmentDistance(ring, a, b) {
  for (let i = 0; i < ring.length - 1; i++) if (segmentsIntersect(ring[i], ring[i + 1], a, b)) return 0;
  if (pointInPolygon(a, ring) || pointInPolygon(b, ring)) return 0;
  let m = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    m = Math.min(m, distToSegment(ring[i], a, b), distToSegment(a, ring[i], ring[i + 1]), distToSegment(b, ring[i], ring[i + 1]));
  }
  return m;
}

/** Afstand van punt tot de rand van een ring (zonder binnen/buiten). */
export function distToRing(p, ring) {
  let m = Infinity;
  for (let i = 0; i < ring.length - 1; i++) m = Math.min(m, distToSegment(p, ring[i], ring[i + 1]));
  const n = ring.length;
  if (n > 1 && (ring[0][0] !== ring[n - 1][0] || ring[0][1] !== ring[n - 1][1])) m = Math.min(m, distToSegment(p, ring[n - 1], ring[0]));
  return m;
}

/**
 * Zelfde uitkomst als distToRing(p, ring) < d, maar segmenten waarvan de omhullende verder dan d van p ligt worden
 * overgeslagen (hun afstand is dan zeker ≥ d) en de eerste treffer is genoeg.
 */
export function ringCloserThan(p, ring, d) {
  const px = p[0], pz = p[1], lim = d + 1e-9;
  const hit = (a, b) => !(Math.min(a[0], b[0]) - px > lim || px - Math.max(a[0], b[0]) > lim || Math.min(a[1], b[1]) - pz > lim || pz - Math.max(a[1], b[1]) > lim)
    && distToSegment(p, a, b) < d;
  for (let i = 0; i < ring.length - 1; i++) if (hit(ring[i], ring[i + 1])) return true;
  const n = ring.length;
  if (n > 1 && (ring[0][0] !== ring[n - 1][0] || ring[0][1] !== ring[n - 1][1])) return hit(ring[n - 1], ring[0]);
  return false;
}

const near = (box, b, pad) => box.minX - pad <= b.maxX && box.maxX + pad >= b.minX && box.minZ - pad <= b.maxZ && box.maxZ + pad >= b.minZ;

/**
 * Bouwt de vrij-test voor een plein: `fits(ring, canopyCentre?)` = ring ligt binnen het plein (WALL_GAP van de rand),
 * vrij van looppaden (halve breedte + PATH_GAP), rijbanen (halve breedte + ROAD_GAP) en gebouwen; met canopyCentre
 * ook het parasoldoek (PARASOL_R) vrij van gebouwen.
 */
export function createFitTest(polygon, { paths = [], roads = [], buildings = [] } = {}) {
  const pb = bboxOf(polygon);
  const segs = (list, gap) => {
    const out = [];
    for (const r of list) {
      const half = (r.width ?? 3) / 2 + gap;
      for (let i = 0; i < r.points.length - 1; i++) {
        const a = r.points[i], b = r.points[i + 1];
        const box = bboxOf([a, b]);
        if (near(pb, box, half + 2)) out.push({ a, b, half, box });
      }
    }
    return out;
  };
  const pathSegs = segs(paths, PATH_GAP), roadSegs = segs(roads, ROAD_GAP);
  const blds = buildings
    .filter((ring) => ring[0][0] > pb.minX - 150 && ring[0][0] < pb.maxX + 150 && ring[0][1] > pb.minZ - 150 && ring[0][1] < pb.maxZ + 150)
    .map((ring) => ({ ring, box: bboxOf(ring) })).filter((b) => near(pb, b.box, 4));
  const lines = [...pathSegs, ...roadSegs];
  const inPlaza = polygonTester(polygon); // exact gelijk aan pointInPolygon, sneller bij veel tests
  const fits = (ring, canopyCentre) => {
    for (const p of ring) if (!inPlaza(p[0], p[1]) || ringCloserThan(p, polygon, WALL_GAP)) return false;
    const box = bboxOf(ring);
    for (const s of lines) {
      if (!near(box, s.box, s.half)) continue;
      if (ringSegmentDistance(ring, s.a, s.b) < s.half) return false;
    }
    for (const b of blds) {
      if (!near(box, b.box, PARASOL_R + 0.1)) continue;
      for (const p of ring) if (pointInPolygon(p, b.ring)) return false;
      for (let i = 0; i < b.ring.length - 1; i++) if (ringSegmentDistance(ring, b.ring[i], b.ring[i + 1]) < WALL_GAP) return false;
      if (canopyCentre && ringCloserThan(canopyCentre, b.ring, PARASOL_R + 0.1)) return false;
    }
    return true;
  };
  /** Ligt het randpunt tegen een gevel (gebouw binnen 1,5 m)? Open pleinranden (straatmond) krijgen geen zijterras. */
  const facadeAt = (p) => blds.some((b) => ringCloserThan(p, b.ring, 1.5));
  return { fits, facadeAt };
}

/** Hoofdas (eenheidsvector) via PCA van de hoekpunten; x >= 0. */
export function mainAxis(ring) {
  const n = ring.length;
  const polygon = n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1] ? ring.slice(0, -1) : ring;
  let mx = 0, mz = 0;
  for (const [x, z] of polygon) { mx += x; mz += z; }
  mx /= polygon.length; mz /= polygon.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const [x, z] of polygon) { sxx += (x - mx) ** 2; szz += (z - mz) ** 2; sxz += (x - mx) * (z - mz); }
  const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  let ux = Math.cos(a), uz = Math.sin(a);
  if (ux < 0) { ux = -ux; uz = -uz; }
  return [ux, uz];
}

const hash = (i) => {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/** Punten met stap `step` langs de rand van de ring, met raaklijn en binnenwaartse normaal. */
function boundarySamples(polygon, step) {
  const ring = polygon[0][0] === polygon[polygon.length - 1][0] && polygon[0][1] === polygon[polygon.length - 1][1] ? polygon : [...polygon, polygon[0]];
  const out = [];
  let carry = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-6) continue;
    const tx = (bx - ax) / len, tz = (bz - az) / len;
    for (let s = carry; s <= len; s += step) {
      const x = ax + tx * s, z = az + tz * s;
      let nx = -tz, nz = tx;
      if (!pointInPolygon([x + nx * 0.4, z + nz * 0.4], polygon)) { nx = -nx; nz = -nz; }
      out.push({ x, z, tx, tz, nx, nz });
    }
    carry = (carry - len) % step; if (carry < 0) carry += step;
  }
  return out;
}

/**
 * Terrasopstelling voor één plein.
 * opts: paths/roads ([{points, width}]), buildings ([ring]), anchors ([{x, z, name}] horeca), pitch (rasterstap midden),
 * centreMin (min. afstand middenset tot pleinrand), centre (false = geen middenblok: alleen gevelterrassen, voor grote open pleinen), anchorRadius (zijterras alleen binnen deze afstand van een horecazaak).
 * Retourneert { sets: [{x,z,rot,tint,zone}], bistros: [{x,z,rot}], screens: [{x,z,rot,len}], planters: [{x,z,rot}], heaters: [{x,z}] }.
 * tint = parasolkleurindex (midden per blok kolommen, zijkant per horecazaak).
 */
export function plazaTerraces(polygon, { paths = [], roads = [], buildings = [], anchors = [], pitch = 3.0, centreMin = 5, anchorRadius = 9, colours = 5, centre: withCentre = true } = {}) {
  const { fits, facadeAt } = createFitTest(polygon, { paths, roads, buildings });
  const [ux, uz] = mainAxis(polygon);
  const nx = -uz, nz = ux;
  const rot = rotAlong(ux, uz);
  const proj = polygon.map(([x, z]) => [x * ux + z * uz, x * nx + z * nz]);
  const pb = bboxOf(proj);
  const toW = (u, n) => [u * ux + n * nx, u * uz + n * nz];

  // --- midden: raster, beste verschuiving (meeste sets) ---
  // ruimte voor een windscherm aan beide lange zijden (SCREEN_ROOM) zit in de vrij-test
  const centreOk = (x, z) => !ringCloserThan([x, z], polygon, centreMin) && fits(rectRing(x, z, rot, SET_SIZE, SET_SIZE + 2 * SCREEN_ROOM), [x, z]);
  let best = null;
  for (let ou = 0; withCentre && ou < pitch; ou += 0.75) {
    for (let on = 0; on < pitch; on += 0.75) {
      const cells = new Map();
      for (let i = 0; pb.minX + ou + i * pitch <= pb.maxX; i++) {
        for (let j = 0; pb.minZ + on + j * pitch <= pb.maxZ; j++) {
          const [x, z] = toW(pb.minX + ou + i * pitch, pb.minZ + on + j * pitch);
          if (centreOk(x, z)) cells.set(`${i},${j}`, { i, j, x, z });
        }
      }
      if (!best || cells.size > best.size) best = cells;
    }
  }
  if (!best) best = new Map();
  const centre = [...best.values()];
  const has = (i, j) => best.has(`${i},${j}`);
  const sets = centre.map((c) => ({ x: c.x, z: c.z, rot, tint: Math.floor(hash(Math.floor(c.i / 3) * 31 + 5) * colours), zone: 'midden' }));

  // windschermen langs de lange zijden van het middenblok (elke derde open als doorgang), plantenbakken aan de kopse kanten
  const screens = [], planters = [], heaters = [];
  const off = SET_SIZE / 2 + SCREEN_ROOM / 2;
  for (const c of centre) {
    for (const side of [-1, 1]) {
      if (has(c.i, c.j + side)) continue;
      if (((c.i % 3) + 3) % 3 === 1) continue; // doorgang
      const x = c.x + nx * side * off, z = c.z + nz * side * off;
      const len = pitch - 0.3;
      if (fits(rectRing(x, z, rot, len, 0.32))) screens.push({ x, z, rot, len });
    }
    for (const side of [-1, 1]) {
      if (has(c.i + side, c.j)) continue;
      const x = c.x + ux * side * off, z = c.z + uz * side * off;
      if (fits(rectRing(x, z, rot + Math.PI / 2, 1.6, 0.5))) planters.push({ x, z, rot: rot + Math.PI / 2 });
    }
    // heater midden tussen vier sets, om en om
    if (has(c.i + 1, c.j) && has(c.i, c.j + 1) && has(c.i + 1, c.j + 1) && (c.i + c.j) % 2 === 0) {
      const x = c.x + (ux + nx) * pitch / 2, z = c.z + (uz + nz) * pitch / 2;
      heaters.push({ x, z });
    }
  }

  // --- zijkanten: langs de gevels, bij horecazaken ---
  const taken = sets.map((s) => ({ x: s.x, z: s.z, r: SET_SIZE / 2 + 0.6 }));
  const free = (x, z, r) => taken.every((t) => Math.hypot(t.x - x, t.z - z) >= t.r + r);
  const anchorOf = (x, z) => {
    let bi = -1, bd = anchorRadius;
    anchors.forEach((a, i) => { const d = Math.hypot(a.x - x, a.z - z); if (d <= bd) { bd = d; bi = i; } });
    return bi;
  };
  const samples = boundarySamples(polygon, 0.5).filter((s) => facadeAt([s.x, s.z]));
  const bistros = [];
  let sideIdx = 0;
  for (const kind of ['set', 'bistro']) {
    // diepte vanaf de pleinrand: zo dicht mogelijk tegen de gevel (OSM-gevels en pleinrand vallen niet altijd samen)
    const depths = kind === 'set' ? [1.4, 1.6, 1.8, 2.0, 2.2] : [0.7, 0.9, 1.1, 1.3, 1.5];
    const w = kind === 'set' ? SET_SIZE : BISTRO_W, d = kind === 'set' ? SET_SIZE : BISTRO_D;
    const r = kind === 'set' ? SET_SIZE / 2 + 0.4 : BISTRO_W / 2 + 0.15;
    for (const s of samples) {
      const rr = rotAlong(s.tx, s.tz);
      for (const depth of depths) {
        const x = s.x + s.nx * depth, z = s.z + s.nz * depth;
        const ai = anchorOf(x, z);
        if (ai < 0 || !free(x, z, r)) continue;
        if (!fits(rectRing(x, z, rr, w, d), kind === 'set' ? [x, z] : undefined)) continue;
        if (kind === 'set') sets.push({ x, z, rot: rr, tint: ai % colours, zone: 'zij' });
        else bistros.push({ x, z, rot: rr });
        taken.push({ x, z, r });
        // heater bij elke derde zijset, naast de set tegen de gevel
        if (kind === 'set' && sideIdx++ % 3 === 1) {
          const hx = x + s.tx * (SET_SIZE / 2 + 0.45) - s.nx * 0.5, hz = z + s.tz * (SET_SIZE / 2 + 0.45) - s.nz * 0.5;
          if (fits(rectRing(hx, hz, 0, 0.5, 0.5)) && free(hx, hz, 0.3)) { heaters.push({ x: hx, z: hz }); taken.push({ x: hx, z: hz, r: 0.3 }); }
        }
        break;
      }
    }
  }
  return { sets, bistros, screens, planters, heaters };
}

/** Invoer voor plazaTerraces uit city.json: voetpaden, rijbanen, gebouwfootprints en horeca-ankers. */
export function terraceInputs(city) {
  const paths = [], roads = [];
  for (const r of city.roads ?? []) (r.group === 'road' ? roads : paths).push({ points: r.points, width: r.width ?? 3 });
  return {
    paths, roads,
    buildings: (city.buildings ?? []).map((b) => b.footprint).filter((f) => f && f.length > 2),
    anchors: (city.pois ?? []).filter((p) => HORECA.has(p.kind)).map((p) => ({ x: p.x, z: p.z, name: p.name })),
  };
}
