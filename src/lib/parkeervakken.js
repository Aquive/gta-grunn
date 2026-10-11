/**
 * Parkeervakken gemeente Groningen (WFS maps.groningen.nl, CC BY 4.0) → vakken in lokale meters. Pure logica (geen three).
 * Ruwe features: polygoon (lon/lat) met GROEPERING, SOORT en MARKERING (`npm run fetch:parkeervakken`). Een vak is
 * [x, z, lengte, breedte, richting, type, soort, gemarkeerd]; richting (rad, 0 = -z, zoals auto's) is de lange as, in [0, π).
 * public/parkeervakken.json bevat alleen vakken binnen het speelgebied.
 */
import { project } from './coords.js';
import { distToSegment } from './polygon.js';

/** Type-codes (GROEPERING): b betaald, v vergunninghouder, e elektrisch (laadpaal), a autodate, l laden/lossen,
 *  i gehandicapten, t taxi, k kiss and ride, d arts, o overig. */
export const BAY_TYPES = Object.freeze({ b: 'betaald', v: 'vergunninghouder', e: 'elektrisch', a: 'autodate', l: 'laden/lossen', i: 'gehandicapten', t: 'taxi', k: 'kiss and ride', d: 'arts', o: 'overig' });
/** Soort-codes (SOORT): l langs, h haaks, v visgraat. */
export const BAY_KINDS = Object.freeze({ l: 'langsparkeren', h: 'haaksparkeren', v: 'visgraatparkeren' });

export function bayType(groepering) {
  const s = String(groepering ?? '').toLowerCase();
  if (s.includes('gehandicapt')) return 'i';
  if (s.includes('elektrisch')) return 'e';
  if (s.includes('autodate')) return 'a';
  if (s.includes('laden')) return 'l';
  if (s.includes('vergunning')) return 'v';
  if (s.includes('taxi')) return 't';
  if (s.includes('kiss')) return 'k';
  if (s.includes('arts')) return 'd';
  if (s.includes('betaald')) return 'b';
  return 'o';
}

export function bayKind(soort) {
  const s = String(soort ?? '').toLowerCase();
  return s.startsWith('haaks') ? 'h' : s.startsWith('visgraat') ? 'v' : 'l';
}

/** Kleinste omhullende rechthoek (per polygoonrand geprobeerd): { cx, cz, len, wid, dx, dz } met len >= wid, (dx, dz) = lange as. */
export function minRect(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 1e-6) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of pts) {
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area - 1e-9) best = { area, ux, uz, u0, u1, v0, v1 };
  }
  if (!best) return null;
  const { ux, uz, u0, u1, v0, v1 } = best, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  const cx = um * ux - vm * uz, cz = um * uz + vm * ux;
  return (u1 - u0) >= (v1 - v0)
    ? { cx, cz, len: u1 - u0, wid: v1 - v0, dx: ux, dz: uz }
    : { cx, cz, len: v1 - v0, wid: u1 - u0, dx: -uz, dz: ux };
}

const r2 = (n) => Math.round(n * 100) / 100;

/** Eén WFS-feature → vak, of null (geen polygoon / onbruikbare maat). */
export function bayFromFeature(f) {
  const ring = f?.geometry?.type === 'Polygon' ? f.geometry.coordinates?.[0] : f?.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates?.[0]?.[0] : null;
  if (!ring || ring.length < 4) return null;
  const pts = ring.slice(0, -1).map(([lon, lat]) => { const p = project(lat, lon); return [p.x, p.z]; });
  const r = minRect(pts);
  if (!r || r.wid < 1.2 || r.len < 2 || r.len > 40) return null;
  let h = Math.atan2(r.dx, -r.dz);
  h = ((h % Math.PI) + Math.PI) % Math.PI;
  const p = f.properties ?? {};
  return [r2(r.cx), r2(r.cz), r2(r.len), r2(r.wid), Math.round(h * 1000) / 1000, bayType(p.GROEPERING), bayKind(p.SOORT), String(p.MARKERING).toLowerCase() === 'gemarkeerd' ? 1 : 0];
}

/** Alle features → { bays, stats }; `inside(x, z)` (optioneel) filtert op het speelgebied. */
export function deriveBays(features, { inside = null } = {}) {
  const bays = [], stats = { totaal: features.length, weg: 0, types: {}, soorten: {} };
  for (const f of features) {
    const b = bayFromFeature(f);
    if (!b || (inside && !inside(b[0], b[1]))) { stats.weg++; continue; }
    bays.push(b);
    stats.types[b[5]] = (stats.types[b[5]] ?? 0) + 1;
    stats.soorten[b[6]] = (stats.soorten[b[6]] ?? 0) + 1;
  }
  return { bays, stats };
}

// ---------- vakken → plekken (voor markering en geparkeerde auto's) ----------

/** Een vak breder dan dit (m) bij haaks/visgraat is een strook van meerdere vakken naast elkaar (diepte = breedte). */
const STRIP_WID = 3.6;
const HASH_MUL = 2654435761;
/** Deterministische hash 0..1 (geen Math.random: dezelfde stad bij elke start). */
export function hash01(a, b = 0) {
  let h = (Math.imul(a | 0, HASH_MUL) ^ Math.imul((b | 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const bayHash = (b, k = 0) => hash01(Math.round(b[0] * 10), Math.round(b[1] * 10) + k * 7919);

/** Visgraat: auto's staan onder deze hoek (rad) ten opzichte van de diepte-as. */
export const FISHBONE_ANGLE = 0.7;

/**
 * Plekken van een vak: [{ x, z, ax, az, depth, width, type, kind, marked, key }]. (ax, az) = eenheidsvector van de
 * autoas (langs: langs het vak; haaks/visgraat: van de weg het vak in of terug, de aanroeper kiest de zin);
 * depth = ruimte langs de autoas, width = ruimte ernaast. Langsvakken van ~11 m = twee plekken, haaksstroken van 12 m = 5.
 */
export function baySlots(bay) {
  const [cx, cz, len, wid, h, type, kind, marked] = bay;
  const ux = Math.sin(h), uz = -Math.cos(h), vx = Math.cos(h), vz = Math.sin(h);
  const out = [];
  const langs = kind === 'l' || (len > 6.5 && wid <= STRIP_WID);
  if (langs) {
    const n = len < 4.4 ? 1 : Math.max(1, Math.round(len / 5.6)), pitch = len / n;
    for (let i = 0; i < n; i++) {
      const s = -len / 2 + pitch * (i + 0.5);
      out.push({ x: cx + ux * s, z: cz + uz * s, ax: ux, az: uz, depth: pitch, width: wid, type, kind: 'l', marked, key: i });
    }
    return out;
  }
  const strip = wid > STRIP_WID;
  const [rx, rz] = strip ? [ux, uz] : [vx, vz], [dx, dz] = strip ? [vx, vz] : [ux, uz];
  const run = strip ? len : wid, depth = strip ? wid : len;
  const n = Math.max(1, Math.round(run / 2.5)), pitch = run / n;
  let ax = dx, az = dz;
  if (kind === 'v') {
    const ang = (bayHash(bay, 3) < 0.5 ? 1 : -1) * FISHBONE_ANGLE, c = Math.cos(ang), s = Math.sin(ang);
    ax = dx * c - dz * s; az = dx * s + dz * c;
  }
  for (let i = 0; i < n; i++) {
    const s = -run / 2 + pitch * (i + 0.5);
    out.push({ x: cx + rx * s, z: cz + rz * s, ax, az, depth, width: pitch, type, kind, marked, key: i, rx, rz });
  }
  return out;
}

/** Kans (0..1) dat een plek bezet is, per type: gehandicapten- en laad-/losvakken zijn vaak vrij. */
export const OCCUPANCY = Object.freeze({ b: 0.78, v: 0.85, e: 0.55, a: 0.5, l: 0.15, i: 0.05, t: 0.1, k: 0.1, d: 0.3, o: 0.6 });

// ---------- markering ----------

export const BAY_COLORS = Object.freeze({ line: '#f2f2ee', yellow: '#e2b91f', blue: '#1f5fb4', green: '#2f9a55' });
const LINE_W = 0.1, INSET = 0.12;

/** Rechthoek (a langs (ux, uz), b ernaast) rond (cx, cz) → twee driehoeken, tegen de klok in gezien van boven. */
export function quadTris(cx, cz, ux, uz, a, b) {
  const wx = -uz, wz = ux, ha = a / 2, hb = b / 2;
  const q = [[cx - ux * ha - wx * hb, cz - uz * ha - wz * hb], [cx + ux * ha - wx * hb, cz + uz * ha - wz * hb], [cx + ux * ha + wx * hb, cz + uz * ha + wz * hb], [cx - ux * ha + wx * hb, cz - uz * ha + wz * hb]];
  const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  return area > 0 ? [[q[0], q[2], q[1]], [q[0], q[3], q[2]]] : [[q[0], q[1], q[2]], [q[0], q[2], q[3]]];
}
const triUp = (t) => ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t);

/** Symbool in plek-coördinaten (s = langs de autoas "boven", t = ernaast), als quads [s, t, grootte-s, grootte-t] en driehoeken. Schaal per plek: zie iconScale. */
const ICON_MAX = 2.1, ICON_SIZE = [1.1, 0.9]; // ruwe omvang van het symbool (s, t) bij schaal 1
export const iconScale = (a, b) => Math.max(0.5, Math.min(ICON_MAX, a / ICON_SIZE[0], b / ICON_SIZE[1]));
const ISA_QUADS = [[0.4, -0.02, 0.2, 0.2], [0.14, -0.02, 0.42, 0.15], [-0.06, 0.12, 0.14, 0.36], [-0.2, 0.3, 0.34, 0.13]]; // [s-midden, t-midden, s-maat, t-maat]: hoofd, romp, zitting, been
const ISA_WHEEL = { s: -0.14, t: 0, r: 0.3, seg: 16, w: 0.11 }; // ring van 16 stukjes
// bliksemschicht: polygoon (x = t, y = s) in twee vierhoeken → vier driehoeken
const BOLT_PTS = [[0.15, 1], [-0.45, -0.1], [-0.05, -0.1], [-0.15, -1], [0.45, 0.15], [0.05, 0.15]].map(([x, y]) => [y * 0.5, x * 0.62]);
const BOLT = [[0, 1, 2], [0, 2, 5], [2, 3, 4], [2, 4, 5]].map((t) => t.map((i) => BOLT_PTS[i]));

// 3×5-letters voor 'LADEN LOSSEN' op laad-/losvakken (rijen van boven naar beneden, 1 = verf)
const GLYPHS = { L: ['100', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], N: ['101', '111', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], S: ['111', '100', '111', '001', '111'] };
export const LOAD_TEXT = ['LADEN', 'LOSSEN'];
/** Tekstblokken als rechthoeken [x-midden, y-midden, breedte, hoogte] in cellen (x = leesrichting, y = omhoog), regels gecentreerd rond 0. */
export function textRuns(lines = LOAD_TEXT) {
  const runs = [];
  lines.forEach((word, li) => {
    const w = word.length * 4 - 1, y0 = li === 0 ? 5.5 : -1.5;
    [...word].forEach((ch, ci) => {
      const g = GLYPHS[ch]; if (!g) return;
      const x0 = -w / 2 + ci * 4;
      g.forEach((row, r) => {
        for (let c = 0; c < 3; c++) {
          if (row[c] !== '1') continue;
          let e = c; while (e + 1 < 3 && row[e + 1] === '1') e++;
          runs.push([x0 + (c + e + 1) / 2, y0 - r, e - c + 1, 1]);
          c = e;
        }
      });
    });
  });
  return runs;
}

/**
 * Markering van alle vakken: { line: { tris, colors }, fill: { tris, colors } } (kleuren als hex). `accept(x, z)` laat
 * vakken weg waar niet gemarkeerd kan worden (verhoogde stoep). `fill` (blauw/groen vlak) ligt onder `line` (lijnen en
 * symbolen): twee meshes met een eigen polygonOffset. Alleen gemarkeerde vakken en laden/lossen/taxi (gele lijnen) krijgen lijnen.
 */
export function bayMarkings(bays, accept = () => true, roadPoint = null) {
  const line = { tris: [], colors: [] }, fill = { tris: [], colors: [] };
  const add = (set, tris, color) => { for (const t of tris) { set.tris.push(t); set.colors.push(color); } };
  for (const bay of bays) {
    const [cx, cz, len, wid, h, type, kind, marked] = bay;
    if (!accept(cx, cz)) continue;
    const yellow = type === 'l' || type === 't';
    if (!marked && !yellow) continue;
    const col = yellow ? BAY_COLORS.yellow : BAY_COLORS.line;
    const slots = baySlots(bay);
    const first = slots[0];
    if (first.kind === 'l') {
      const ux = Math.sin(h), uz = -Math.cos(h), vx = Math.cos(h), vz = Math.sin(h);
      for (const sd of [-1, 1]) add(line, quadTris(cx + vx * sd * (wid / 2 - LINE_W / 2), cz + vz * sd * (wid / 2 - LINE_W / 2), ux, uz, len, LINE_W), col);
      if (!yellow || marked) {
        const n = slots.length, pitch = len / n;
        for (let i = 0; i <= n; i++) {
          const s = -len / 2 + pitch * i, e = i === 0 ? LINE_W / 2 : i === n ? -LINE_W / 2 : 0;
          add(line, quadTris(cx + ux * (s + e), cz + uz * (s + e), ux, uz, LINE_W, wid), col);
        }
      }
    } else {
      // scheidingslijnen tussen de vakken (haaks/visgraat), geen lijn langs de weg
      const n = slots.length, pitch = first.width, { rx, rz } = first;
      for (let i = 0; i <= n; i++) {
        const s = -pitch * n / 2 + pitch * i, e = i === 0 ? LINE_W / 2 : i === n ? -LINE_W / 2 : 0;
        add(line, quadTris(cx + rx * (s + e), cz + rz * (s + e), first.ax, first.az, first.depth, LINE_W), col);
      }
    }
    if (type === 'l' && len >= 3.6 && wid >= 1.5) {
      // 'LADEN LOSSEN' één keer per vak, in de lengterichting van het vak, letterbovenkant naar de weg (-v)
      const ux = Math.sin(h), uz = -Math.cos(h), vx = Math.cos(h), vz = Math.sin(h), cs = Math.min(0.16, (wid - 0.3) / 12);
      // wegkant per vak (`roadPoint(x, z)` = dichtstbijzijnde wegpunt [x, z]): ligt de weg aan de +v-kant, dan de tekst 180° draaien
      const rp = roadPoint?.(cx, cz), f = rp && (rp[0] - cx) * vx + (rp[1] - cz) * vz > 0 ? -1 : 1;
      for (const [x, y, w, hh] of textRuns()) add(line, quadTris(cx + (ux * x - vx * y) * cs * f, cz + (uz * x - vz * y) * cs * f, ux, uz, w * cs, hh * cs), BAY_COLORS.line);
    }
    const tint = type === 'i' ? BAY_COLORS.blue : type === 'e' ? BAY_COLORS.green : null;
    if (!tint) continue;
    for (const s of slots) {
      const a = s.depth - 2 * INSET, b = s.width - 2 * INSET;
      if (a < 0.5 || b < 0.5) continue;
      const wx = -s.az, wz = s.ax; // dwars op de autoas
      add(fill, quadTris(s.x, s.z, s.ax, s.az, a, b), tint);
      const sc = iconScale(a, b);
      const at = (ps, pt) => [s.x + s.ax * ps * sc + wx * pt * sc, s.z + s.az * ps * sc + wz * pt * sc];
      if (type === 'i') {
        for (const [ps, pt, qs, qt] of ISA_QUADS) { const c = at(ps, pt); add(line, quadTris(c[0], c[1], s.ax, s.az, qs, qt), BAY_COLORS.line); }
        const { seg, r } = ISA_WHEEL;
        for (let k = 0; k < seg; k++) {
          const mid = ((k + 0.5) / seg) * Math.PI * 2;
          const c = at(ISA_WHEEL.s + Math.cos(mid) * r, ISA_WHEEL.t + Math.sin(mid) * r);
          const tx = -Math.sin(mid) * s.ax + Math.cos(mid) * wx, tz = -Math.sin(mid) * s.az + Math.cos(mid) * wz;
          add(line, quadTris(c[0], c[1], tx, tz, 2 * Math.PI * r / seg * sc * 1.15, ISA_WHEEL.w * sc), BAY_COLORS.line);
        }
      } else {
        for (const t of BOLT) add(line, [triUp(t.map(([ps, pt]) => at(ps, pt)))], BAY_COLORS.line);
      }
    }
  }
  return { line, fill };
}

// ---------- geparkeerde auto's ----------

const CELL = 24;
const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;

/** Rastert vakken op hun middelpunt (cel 24 m), voor opzoeken in de buurt. */
export function bayGrid(bays) {
  const cells = new Map();
  for (const b of bays) {
    const k = key(Math.floor(b[0] / CELL), Math.floor(b[1] / CELL));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(b);
  }
  return cells;
}
function nearBays(cells, x, z, r) {
  const out = [];
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) {
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) out.push(...(cells.get(key(i, j)) ?? []));
  }
  return out;
}

/** Ligt (x, z) in of vlak naast een vak (marge `m` rondom)? Dekt de oude straatrand-auto's die door echte vakken vervangen worden. */
export function inBay(cells, x, z, m = 1) {
  for (const b of nearBays(cells, x, z, 10)) {
    const dx = x - b[0], dz = z - b[1], ux = Math.sin(b[4]), uz = -Math.cos(b[4]);
    if (Math.abs(dx * ux + dz * uz) <= b[2] / 2 + m && Math.abs(dx * -uz + dz * ux) <= b[3] / 2 + m) return true;
  }
  return false;
}

/**
 * Geparkeerde auto's uit de vakken: per plek `OCCUPANCY[type]` kans op een auto, gecentreerd op de plek, langs de autoas
 * (langsvakken: in de rijrichting van de dichtstbijzijnde weg als `flowDir(x, z)` een { dx, dz, side } geeft, anders
 * hash; haaks: neus in of uit, hash). `size(id)` = { length, width } van de carrosserie; `blocked(ring)` weert gebouwen.
 * @returns {Array<{id:number, x:number, z:number, heading:number, ring:number[][], bay:true}>}
 */
export function parkedFromBays(bays, { size = null, blocked = () => false, ringOf, flowDir = null, occupancy = OCCUPANCY } = {}) {
  const out = [];
  for (const bay of bays) {
    const slots = baySlots(bay);
    const bi = Math.round(bay[0] * 10) * 31 + Math.round(bay[1] * 10);
    for (const s of slots) {
      const id = Math.abs(Math.imul(bi, 7919) + s.key * 104729 + 17) | 0;
      if (hash01(id, 1) >= (occupancy[s.type] ?? 0.6)) continue;
      let flip = hash01(id, 2) < 0.5 ? 1 : -1;
      if (s.kind === 'l' && flowDir) {
        const f = flowDir(s.x, s.z);
        if (f) flip = (s.ax * f.dx + s.az * f.dz) * f.side >= 0 ? 1 : -1; // rechts van de weg: mee, links: tegen de tekenrichting
      }
      const heading = Math.atan2(s.ax * flip, -s.az * flip);
      const dims = size?.(id);
      const ring = ringOf(s.x, s.z, heading, dims?.length, dims?.width);
      if (blocked(ring)) continue;
      out.push({ id, x: s.x, z: s.z, heading, ring, bay: true });
    }
  }
  return out;
}

/** Oude straatrand-auto's weg waar echte vakken liggen, daarna de vak-auto's erbij. */
export function mergeParked(roadCars, bayCars, cells) {
  return [...roadCars.filter((c) => !inBay(cells, c.x, c.z, 1.4)), ...bayCars];
}

/** Dichtstbijzijnde wegpunt [x, z] (binnen `max` m) voor `bayMarkings`; `index` = createSegIndex(roads). */
export function roadPointNear(index, max = 25) {
  return (x, z) => {
    let best = null, bd = max;
    const ci = Math.floor(x / index.cell), cj = Math.floor(z / index.cell), r = Math.ceil(max / index.cell);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const s of index.cells.get(`${ci + i},${cj + j}`) ?? []) {
      const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], l2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / l2));
      const px = s.a[0] + ex * t, pz = s.a[1] + ez * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = [px, pz]; }
    }
    return best;
  };
}

/**
 * Rijrichting van de dichtstbijzijnde weg (binnen 18 m) voor `parkedFromBays`: { dx, dz, side } met side +1 als (x, z) rechts
 * van de tekenrichting ligt (rechts rijdt men mee met de tekenrichting, links ertegenin). `index` = createSegIndex(roads).
 */
export function roadFlow(index) {
  return (x, z) => {
    let best = null, bd = 18;
    const ci = Math.floor(x / index.cell), cj = Math.floor(z / index.cell);
    for (const s of index.cells.get(`${ci},${cj}`) ?? []) {
      const d = distToSegment([x, z], s.a, s.b);
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) return null;
    const l = Math.hypot(best.b[0] - best.a[0], best.b[1] - best.a[1]) || 1;
    const dx = (best.b[0] - best.a[0]) / l, dz = (best.b[1] - best.a[1]) / l;
    return { dx, dz, side: (x - best.a[0]) * -dz + (z - best.a[1]) * dx >= 0 ? 1 : -1 };
  };
}
