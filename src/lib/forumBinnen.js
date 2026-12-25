// Groninger Forum van binnen (docs/panden/forum.md, "Binnen"): pure plattegrond, vloerhoogtes, botsvlakken, lift en
// camera-klem. Geen three; src/forumBinnen.js bouwt hieruit de binnenmesh, main.js koppelt het aan voeten/botsing/E.
//
// Assenstelsel: (u, v) langs het gebouw. u = vanaf de westkop (Nieuwe Markt / Martinitoren-kant) naar de oostkop,
// v = dwars, positief naar het zuiden. Wereld = O + u·D + v·N (x = oost, z = zuid). Hoogtes h boven de voet van het
// model (y0 = zelfde grondhoogte als src/panden.js, `forumBaseY`).
// Maten: dakrand, dakterras en kopgevels uit 3D BAG (scripts/bake/forum-3dbag.json via forum-vorm.mjs); de indeling
// binnen (atrium, roltrappen, vloeren, lift, balie, café) is geschat naar Commons-foto's van het interieur.
import { pointInPolygon } from './polygon.js';
import { normalFromBearing, bearingFromNormal } from './panden.js';

export const O = [221.6, 65.65];
export const D = [0.908183480583009, -0.41857229434845733];
export const N = [-D[1], D[0]];

/** (u, v) → wereld [x, z]. */
export const toWorld = (u, v) => [O[0] + u * D[0] + v * N[0], O[1] + u * D[1] + v * N[1]];
/** wereld (x, z) → [u, v]. */
export const toUV = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * D[0] + dz * D[1], dx * N[0] + dz * N[1]]; };

// ───────── plattegrond (u, v) ─────────
/** Binnenkant van de gevel op maaiveld: dakrand (3D BAG) ∩ footprint (overhellende noordoostrand), ingesprongen 1,2 m. */
export const SHELL = [[0.8, -4.7], [39.1, -9.6], [71.2, 1.0], [70.4, 7.6], [33.7, 12.8], [-0.8, 4.8]];
export const INSET = 1.2;
export const INTERIOR = insetRing(SHELL, INSET);

/** Ingangen: middellijn a (buiten) → b (binnen), breedte w. West = kop aan de Martinitoren-kant (gat in vlak 10),
 *  noord = glaspui aan de Nieuwe Markt (plint u 40–62), oost = kop aan de Schoolstraat (gat in vlak 14). */
/*  gevel = afstand (m) van a tot de buitengevel (3D BAG-footprint) langs de middellijn; daar staan de deuren. */
export const ENTRANCES = [
  { naam: 'west', a: [-2.2, 0.05], b: [2.6, 0.05], w: 6.4, h: 5.0, gevel: 2.2 },
  { naam: 'noord', a: [50.5, -7.5], b: [49.3, -3.9], w: 4.0, h: 5.0, gevel: 1.6 },
  { naam: 'oost', a: [72.9, 4.85], b: [69.0, 3.99], w: 4.0, h: 4.8, gevel: 1.85 },
];

/** Deuren in de gevel: per ingang een deuropening van `w` × `h` m (schuifdeuren) midden op de ingangsas, op de gevellijn
 *  (`gevel`); links en rechts ervan glas (botsvlak), daarboven glas. De bak (scripts/bake/forum.mjs) en de botsing
 *  (`forumColliders`) lezen deze maten. Geschat: de echte Forum-deuren zijn schuifdeuren in de glaspui. */
export const DOOR = { w: 2.6, h: 2.6, depth: 0.3 };

/** Vloeren (h boven y0). walk = beloopbaar. Gat = atrium [22, 40] × [−5, 3] met een bordes voor de roltrappen, om
 *  en om aan de west- en oostkant (zigzag: aankomen, omdraaien, volgende roltrap). */
export const ATRIUM = [22, 40, -5, 3];
export const ATRIUM_TOP = 32.2;
export const SLAB = 0.45;
export const GROUND_H = 0.25; // vloer begane grond: boven de straatlagen (belijning, stoep) onder het gebouw
const PAD_V = [-3.2, 1.7];
export const LEVELS = [
  { h: GROUND_H, walk: true, hole: null },
  { h: 5.4, walk: true, pads: [{ side: 'w', v: PAD_V, to: 26 }] },
  { h: 10.2, walk: true, pads: [{ side: 'e', v: PAD_V, to: 36 }] },
  { h: 14.6, walk: false, pads: [{ side: 'w', v: PAD_V, to: 26 }] },
  { h: 19.0, walk: false, pads: [{ side: 'e', v: PAD_V, to: 36 }] },
  { h: 23.4, walk: false, pads: [{ side: 'w', v: PAD_V, to: 26 }] },
  { h: 27.8, walk: false, pads: [{ side: 'e', v: PAD_V, to: 36 }] },
];
for (const L of LEVELS) if (L.pads) L.hole = atriumHole(L.pads);

/** Roltrappen kriskras door het atrium: a (onder) → b (boven), [u, v, h]. E1 komt van de begane grond, daarna
 *  wisselen ze van richting tussen de bordessen (u 26 ↔ 36). Alleen walk = beloopbaar (tot de 2e verdieping). */
export const ESCALATORS = [
  { a: [35.3, -2.5, GROUND_H], b: [26, -2.5, 5.4], walk: true },
  { a: [26, 1.0, 5.4], b: [36, 1.0, 10.2], walk: true },
  { a: [36, -2.5, 10.2], b: [26, -2.5, 14.6], walk: false },
  { a: [26, 1.0, 14.6], b: [36, 1.0, 19.0], walk: false },
  { a: [36, -2.5, 19.0], b: [26, -2.5, 23.4], walk: false },
  { a: [26, 1.0, 23.4], b: [36, 1.0, 27.8], walk: false },
];
export const ESC_W = 1.3;

/** Lift: schacht [u0, u1, v0, v1], deur aan de noordkant; stops = beloopbare vloeren + dakterras (44 m). */
export const LIFT = { box: [34.1, 35.9, 4.6, 6.4], door: [35.0, 3.8], range: 2.2 };
export const ROOF_TERRACE = 44.0;
export const ROOF_TOP = 48.4;
export const TRIBUNE_STEPS = 10;
export const ROOF_ZONE = 38; // m: daarboven telt alleen het dak

/** Balie (westkant, bij de ingang) en de bar van het café (oostkant). [u0, u1, v0, v1, hoogte] */
export const BALIE = [8.0, 12.0, 3.0, 4.0, 1.1];
export const BAR = [62.5, 64.0, -0.5, 5.0, 1.1];

/** Inrichting (ronde 2, geschat naar Commons-foto's). Alles [u, v] of [u0, u1, v0, v1] in het (u, v)-stelsel. */
/** Café (oostkant, begane grond): tafeltjes met twee stoelen (u, v), barkrukken langs de bar. */
export const CAFE_TABLES = [[48.5, 1.0], [48.5, 4.6], [51.8, 1.0], [51.8, 4.6], [55.1, 1.0], [55.1, 4.6], [58.4, 1.0], [58.4, 4.6], [53.4, 6.8], [56.8, 6.8]];
export const BAR_STOOLS = [0.3, 1.5, 2.7, 3.9].map((v) => [61.4, v]);
/** Zitjes: loungebanken (u0, u1, v0, v1, h, zitrichting ±v) op begane grond en verdieping. */
export const LOUNGES = [[13.5, 17.0, 3.6, 4.6, GROUND_H, 1], [18.0, 21.5, 3.6, 4.6, GROUND_H, 1]];
/** Leestribune (begane grond, westkant): drie treden van hout met kussens (u0, u1, v0, v1 per tree, hoogte). Niet beloopbaar, wel botsvlak. */
export const TRIBUNE_SEAT = { u: [17.0, 26.0], v0: 5.4, rows: 3, depth: 0.7, rise: 0.4 };
/** Expo-panelen op de begane grond (vrijstaand, 2,5 × 2,4 m): [u, v, kleur-index]. Dikte 0,12 m, langs u. */
export const EXPO = [[13.5, -3.4, 0], [17.0, -3.4, 1], [20.5, -3.4, 2], [45.0, 8.2, 3], [49.0, 8.3, 0]];
/** Boekenkasten (u0, u1, v0, v1, vloerhoogte): verdieping 1 en 2 langs de lamellenwand, plus de bestaande leeshoek. */
export const SHELVES = [
  [6.6, 9.4, -2.7, -2.1, 5.4], [10.6, 13.4, -2.7, -2.1, 5.4], [14.6, 17.4, -2.7, -2.1, 5.4],
  [22.0, 28.0, 7.4, 8.0, 5.4], [30.0, 36.0, 7.9, 8.5, 5.4], [38.0, 44.0, 8.7, 9.3, 5.4],
  [22.0, 28.0, 7.4, 8.0, 10.2], [30.0, 36.0, 7.9, 8.5, 10.2], [38.0, 44.0, 8.7, 9.3, 10.2],
];
/** Mensen (stilstaand, VAT-idle): [u, v, vloerhoogte, kijkt naar (u, v)]. Zittende figuren bestaan niet in de VAT-set. */
export const FORUM_PEOPLE = [
  [9.0, 2.0, GROUND_H, [10, 3.5]], [10.8, 2.2, GROUND_H, [10, 3.5]], [10.0, 5.1, GROUND_H, [10, 3.5]],
  [14.3, -2.2, GROUND_H, [13.5, -3.4]], [18.4, -2.3, GROUND_H, [17, -3.4]], [19.2, -2.1, GROUND_H, [20.5, -3.4]],
  [60.5, 0.6, GROUND_H, [63.7, 1]], [60.6, 2.4, GROUND_H, [63.7, 2.4]], [64.8, 2.0, GROUND_H, [62.5, 2.0]],
  [50.2, 2.8, GROUND_H, [51.8, 4.6]], [57.2, 2.9, GROUND_H, [58.4, 1.0]], [55.0, 5.8, GROUND_H, [53.4, 6.8]],
  [30.5, -1.0, GROUND_H, [35.3, -2.5]], [38.5, 5.0, GROUND_H, [38.5, 0]],
  [25.0, 6.4, 5.4, [25, 8.0]], [33.0, 6.8, 5.4, [33, 8.5]], [12.0, -1.6, 5.4, [12, -2.4]], [41.0, 7.5, 10.2, [41, 9.3]], [26.0, 6.4, 10.2, [25, 8.0]],
];

/** Dak (3D BAG): bovenkant 48,4 m, verdiept dakterras op 44 m, trap (schuin vlak 83) en drie kleine putten. */
export const ROOF_RING = [[33.7, 12.8], [70.4, 7.6], [73.2, -7.6], [72.6, -7.9], [39.1, -9.6], [36.2, -10.4], [36.3, -9.7], [0.8, -4.7], [-0.8, 4.8], [29.9, 11.9], [30.4, 13.3]];
export const TERRACE = [[42.1, -2.8], [42.2, -3.2], [29.6, -4.0], [28.3, 6.7], [40.5, 6.6]];
export const ROOF_STAIR = [[40.5, 6.6, 44], [40.4, 6.8, 44], [49.2, 5.4, 48.4], [50.4, -1.5, 48.4], [42.1, -2.8, 44]];
/** Terras + trap als één verlaagd vlak; muren langs alle randen behalve de bovenkant van de trap (rand 3 → 4). */
export const SUNKEN = [[29.6, -4.0], [42.2, -3.2], [50.4, -1.5], [49.2, 5.4], [40.4, 6.8], [28.3, 6.7]];
export const SUNKEN_OPEN_EDGE = 2; // index van de rand (50,4; −1,5) → (49,2; 5,4)
export const ROOF_PITS = [[56.4, 58.8, 4.0, 6.0], [62.3, 65.7, 1.4, 5.2], [7.6, 10.4, -2.0, 2.2]];

// ───────── meetkunde ─────────
function area2(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

/** Ring naar binnen verschuiven (convexe ring; elke rand d m evenwijdig, hoekpunten = snijpunten). */
export function insetRing(ring, d) {
  const sg = area2(ring) > 0 ? 1 : -1, n = ring.length;
  const lines = ring.map((a, i) => {
    const b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (-(b[1] - a[1]) / L) * sg, ny = ((b[0] - a[0]) / L) * sg; // naar binnen
    return { p: [a[0] + nx * d, a[1] + ny * d], dir: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] };
  });
  return lines.map((l1, i) => {
    const l0 = lines[(i - 1 + n) % n];
    const det = l0.dir[0] * l1.dir[1] - l0.dir[1] * l1.dir[0];
    const t = ((l1.p[0] - l0.p[0]) * l1.dir[1] - (l1.p[1] - l0.p[1]) * l1.dir[0]) / det;
    return [Math.round((l0.p[0] + l0.dir[0] * t) * 1000) / 1000, Math.round((l0.p[1] + l0.dir[1] * t) * 1000) / 1000];
  });
}

/** Atriumgat als polygoon (u, v), linksom, met inkepingen voor de bordessen (pad aan de west- of oostrand). */
export function atriumHole(pads) {
  const [u0, u1, v0, v1] = ATRIUM;
  // linksom in (u, v): (u0,v0) → (u1,v0) → (u1,v1) → (u0,v1); oostrand loopt v0→v1, westrand v1→v0
  const east = [], west = [];
  for (const p of pads) {
    if (p.side === 'e') east.push([u1, p.v[0]], [p.to, p.v[0]], [p.to, p.v[1]], [u1, p.v[1]]);
    else west.push([u0, p.v[1]], [p.to, p.v[1]], [p.to, p.v[0]], [u0, p.v[0]]);
  }
  return [[u0, v0], [u1, v0], ...east, [u1, v1], [u0, v1], ...west];
}

const inPoly = (u, v, ring) => pointInPolygon([u, v], ring);

/** Ligt (u, v) in de georiënteerde strook a → b (breedte w)? `ext` = extra lengte aan beide einden. */
function inStrip(u, v, a, b, w, ext = 0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  const t = ((u - a[0]) * dx + (v - a[1]) * dz) / L, s = (-(u - a[0]) * dz + (v - a[1]) * dx) / L;
  return t >= -ext && t <= L + ext && Math.abs(s) <= w / 2;
}

/** Hoogte (boven y0) van een roltrap op (u, v), of null. Bordes: 0,4 m vlak voorbij beide einden. */
export function escalatorH(e, u, v) {
  const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz);
  const t = ((u - e.a[0]) * dx + (v - e.a[1]) * dz) / L, s = (-(u - e.a[0]) * dz + (v - e.a[1]) * dx) / L;
  if (t < -0.4 || t > L + 0.4 || Math.abs(s) > ESC_W / 2) return null;
  const k = Math.min(1, Math.max(0, t / L));
  return e.a[2] + (e.b[2] - e.a[2]) * k;
}

/** Vlak door drie punten [u, v, h] → h(u, v). */
function plane3(p, q, r) {
  const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2];
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  return (u, v) => p[2] - (nx * (u - p[0]) + ny * (v - p[1])) / nz;
}
const stairH = plane3(ROOF_STAIR[0], ROOF_STAIR[2], ROOF_STAIR[3]);
const STAIR_RING = ROOF_STAIR.map((p) => [p[0], p[1]]);

/** Begane grond: binnen de binnenring of in een ingang. */
export const inGroundUV = (u, v) => inPoly(u, v, INTERIOR) || ENTRANCES.some((e) => inStrip(u, v, e.a, e.b, e.w));
const inAtriumHole = (L, u, v) => !!L.hole && inPoly(u, v, L.hole);

/** Alle beloopbare oppervlakken (h boven y0) op (u, v). */
export function surfacesAt(u, v, out = []) {
  out.length = 0;
  if (inGroundUV(u, v)) out.push(GROUND_H);
  if (inPoly(u, v, INTERIOR)) {
    for (let i = 1; i < LEVELS.length; i++) if (LEVELS[i].walk && !inAtriumHole(LEVELS[i], u, v)) out.push(LEVELS[i].h);
    for (const e of ESCALATORS) if (e.walk) { const h = escalatorH(e, u, v); if (h !== null) out.push(h); }
  }
  if (inPoly(u, v, ROOF_RING)) {
    if (inPoly(u, v, TERRACE)) out.push(ROOF_TERRACE);
    else if (inPoly(u, v, STAIR_RING)) { // tribune: TRIBUNE_STEPS treden op het schuine vlak (zelfde als de mesh)
      const k = Math.min(1, Math.max(0, (stairH(u, v) - ROOF_TERRACE) / (ROOF_TOP - ROOF_TERRACE)));
      out.push(ROOF_TERRACE + (Math.ceil(k * TRIBUNE_STEPS - 1e-6) / TRIBUNE_STEPS) * (ROOF_TOP - ROOF_TERRACE));
    }
    else if (!inPoly(u, v, SUNKEN)) out.push(ROOF_TOP);
  }
  return out;
}

export const STEP_UP = 0.8;
/**
 * Kies het oppervlak voor wie op hoogte `hHint` staat: het hoogste dat niet meer dan STEP_UP boven hHint ligt (traptreden,
 * roltrap op); is er geen, dan het dichtstbijzijnde. Zonder hint het laagste (spawn op de begane grond). null = buiten.
 */
export function pickSurface(list, hHint) {
  if (!list.length) return null;
  if (hHint === undefined || hHint === null || !Number.isFinite(hHint)) return Math.min(...list);
  let best = -Infinity;
  for (const h of list) if (h <= hHint + STEP_UP && h > best) best = h;
  if (best > -Infinity) return best;
  let near = list[0];
  for (const h of list) if (Math.abs(h - hHint) < Math.abs(near - hHint)) near = h;
  return near;
}

/** Vallen: naar een lager oppervlak met zwaartekracht i.p.v. in één frame. state = { vy }. */
export function fallStep(state, prevY, targetY, dt, g = 9.81) {
  if (prevY === null || prevY === undefined || targetY >= prevY - 0.9 && !(state.vy > 0)) { state.vy = 0; return targetY; }
  state.vy = (state.vy || 0) + g * dt;
  const y = prevY - state.vy * dt;
  if (y <= targetY) { state.vy = 0; return targetY; }
  return y;
}

/** Grondhoogte van het model: zelfde rekensom als src/panden.js buildPanden (0,4 m vóór de gevel, footprintY). */
export function forumBaseY(deel, groundAt) {
  if (Number.isFinite(deel.y)) return deel.y;
  const [nx, nz] = normalFromBearing(deel.richting);
  const heading = (bearingFromNormal([nz, -nx]) * Math.PI) / 180;
  return groundAt(deel.anker[0] + nx * 0.4, deel.anker[1] + nz * 0.4, heading, deel.breedte / 2, 0.3);
}

// ───────── botsvlakken (wereld) ─────────
/** Rechthoek in (u, v) als wereldring. */
const boxW = ([u0, u1, v0, v1]) => [toWorld(u0, v0), toWorld(u1, v0), toWorld(u1, v1), toWorld(u0, v1)];
/** Muurstrook langs a → b (u, v), `t` dik naar de kant `side` (+1 = links van a→b, −1 = rechts). */
function wallUV(a, b, t, side) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / L) * side * t, nv = ((b[0] - a[0]) / L) * side * t;
  return [toWorld(a[0], a[1]), toWorld(b[0], b[1]), toWorld(b[0] + nx, b[1] + nv), toWorld(a[0] + nx, a[1] + nv)];
}
/** Rand a → b in stukken buiten de intervallen `gaps` ([s0, s1] in m langs de rand). */
function splitEdge(a, b, gaps) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s) => [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L];
  const cuts = gaps.map(([s0, s1]) => [Math.max(0, s0), Math.min(L, s1)]).filter(([s0, s1]) => s1 > s0).sort((p, q) => p[0] - q[0]);
  const out = []; let s = 0;
  for (const [s0, s1] of cuts) { if (s0 > s + 0.05) out.push([at(s), at(s0)]); s = Math.max(s, s1); }
  if (L > s + 0.05) out.push([at(s), b]);
  return out;
}
/** Waar de strook (a, b, w) de rand p → q kruist: [s0, s1] langs de rand, of null. */
function stripGap(p, q, a, b, w, margin = 0) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L;
  // snijpunt van de middellijn met de rand
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const det = dx * ez - dz * ex;
  if (Math.abs(det) < 1e-9) return null;
  const t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / det;
  if (t < 0 || t > 1) return null;
  const cx = a[0] + dx * t, cz = a[1] + dz * t, s = (cx - p[0]) * ex + (cz - p[1]) * ez;
  if (s < -w || s > L + w) return null;
  const sin = Math.abs(det) / Math.hypot(dx, dz), half = w / 2 / Math.max(0.2, sin) + margin;
  return [s - half, s + half];
}
const RING_SIDE = (ring) => (area2(ring) > 0 ? -1 : 1); // kant 'buiten' t.o.v. a → b

/** Gaten in een atriumrand p → q op hoogte h: waar een beloopbare roltrap op die rand aankomt of vertrekt. */
function escalatorGaps(p, q, h, all = false) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / L, ez = (q[1] - p[1]) / L, out = [];
  for (const e of ESCALATORS) for (const end of [e.a, e.b]) {
    if (!(e.walk || all) || Math.abs(end[2] - h) > 0.1) continue;
    const s = (end[0] - p[0]) * ex + (end[1] - p[1]) * ez, d = Math.abs(-(end[0] - p[0]) * ez + (end[1] - p[1]) * ex);
    if (d < 0.5 && s > -1 && s < L + 1) out.push([s - ESC_W / 2 - 0.1, s + ESC_W / 2 + 0.1]);
  }
  return out;
}

/** Balustradestukken [[a, b], ...] (u, v) langs het atriumgat van verdieping L, open bij de roltrappen. `all` = ook
 *  de niet-beloopbare (beeld). */
export function holeSegments(L, all = false) {
  const out = [];
  if (!L.hole) return out;
  for (let i = 0; i < L.hole.length; i++) {
    const p = L.hole[i], q = L.hole[(i + 1) % L.hole.length];
    out.push(...splitEdge(p, q, escalatorGaps(p, q, L.h, all)));
  }
  return out;
}

/**
 * Alle botsvlakken van het interieur (wereldringen, met hoogtebanden in absolute meters via y0) plus `open`: de
 * test voor de footprint-botsing van het model (binnen of boven de begane grond botst de buitenring niet).
 */
export function forumColliders(y0) {
  const polys = [];
  const add = (ring, band = {}) => { if (band.minY !== undefined) ring.minY = y0 + band.minY; if (band.maxY !== undefined) ring.maxY = y0 + band.maxY; ring.forumBinnen = true; polys.push(ring); };
  // 1. binnenkant gevel: 0,6 m dik naar buiten, met gaten bij de ingangen; boven de deur een latei voor de verdiepingen
  const side = RING_SIDE(INTERIOR);
  for (let i = 0; i < INTERIOR.length; i++) {
    const p = INTERIOR[i], q = INTERIOR[(i + 1) % INTERIOR.length];
    const gaps = ENTRANCES.map((e) => stripGap(p, q, e.a, e.b, e.w, -0.05)).filter(Boolean);
    for (const [a, b] of splitEdge(p, q, gaps)) add(wallUV(a, b, 0.6, side), { maxY: 40 });
    for (const g of gaps) for (const [a, b] of splitEdge(p, q, [[-1e9, g[0]], [g[1], 1e9]])) add(wallUV(a, b, 0.6, side), { minY: 2, maxY: 40 });
  }
  // 2. zijwanden van de ingangen (alleen begane grond) en paaltjes tegen auto's aan de buitenkant
  for (const e of ENTRANCES) {
    const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (const sg of [-1, 1]) {
      const o = (e.w / 2) * sg;
      const a = [e.a[0] + nx * o, e.a[1] + nz * o], b = [e.b[0] + nx * o, e.b[1] + nz * o];
      add(wallUV(a, b, 0.3, sg), { maxY: 3 }); // naar buiten (weg van de middellijn)
    }
    for (const [x, z] of bollards(e)) add(boxW([x - 0.12, x + 0.12, z - 0.12, z + 0.12]), { maxY: 3 });
    // 2b. de glaswand met de schuifdeuren op de gevellijn: alleen de deuropening is open
    const s0 = e.gevel, P = (s, o) => [e.a[0] + (dx / L) * s + nx * o, e.a[1] + (dz / L) * s + nz * o];
    for (const sg of [-1, 1]) add(wallUV(P(s0, sg * DOOR.w / 2), P(s0, sg * e.w / 2), DOOR.depth, -sg), { maxY: 3 });
  }
  // 3. balustrades rond het atrium op de beloopbare verdiepingen (glas 1,1 m), open waar een roltrap aankomt
  for (const L of LEVELS) {
    if (!L.walk || !L.hole) continue;
    const hs = RING_SIDE(L.hole);
    for (const [a, b] of holeSegments(L)) add(wallUV(a, b, 0.25, -hs), { minY: L.h - 0.6, maxY: L.h + 0.6 }); // strook in het gat: de vloer blijft vrij
  }
  // 4. roltrapzijden: wie ernaast staat loopt er niet doorheen (begane grond resp. de verdieping onderaan)
  for (const e of ESCALATORS) {
    if (!e.walk) continue;
    const a = [e.a[0], e.a[1]], b = [e.b[0], e.b[1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
    for (const sg of [-1, 1]) {
      const o = (ESC_W / 2 + 0.05) * sg;
      const pa = [a[0] + nx * o, a[1] + nz * o], pb = [b[0] + nx * o, b[1] + nz * o];
      add(wallUV(pa, pb, 0.2, sg), { minY: e.a[2] - 0.6, maxY: e.a[2] + 0.5 });
    }
  }
  // 5. lift, balie, bar
  add(boxW(LIFT.box));
  add(boxW(BALIE.slice(0, 4)), { maxY: 3 });
  add(boxW(BAR.slice(0, 4)), { maxY: 3 });
  // 5b. inrichting: caféTafeltjes (met stoelen), loungebanken, leestribune, expo-panelen, boekenkasten
  for (const [u, v] of CAFE_TABLES) add(boxW([u - 0.45, u + 0.45, v - 1.05, v + 1.05]), { maxY: 3 });
  for (const v of BAR_STOOLS) add(boxW([v[0] - 0.25, v[0] + 0.25, v[1] - 0.25, v[1] + 0.25]), { maxY: 3 });
  for (const [u0, u1, v0, v1] of LOUNGES) add(boxW([u0, u1, v0, v1]), { maxY: 3 });
  add(boxW([TRIBUNE_SEAT.u[0], TRIBUNE_SEAT.u[1], TRIBUNE_SEAT.v0, TRIBUNE_SEAT.v0 + TRIBUNE_SEAT.rows * TRIBUNE_SEAT.depth]), { maxY: 3 });
  for (const [u, v] of EXPO) add(boxW([u - 1.25, u + 1.25, v - 0.15, v + 0.15]), { maxY: 3 });
  for (const [u0, u1, v0, v1, h] of SHELVES) add(boxW([u0, u1, v0, v1]), { minY: h - 0.6, maxY: h + 2.6 });
  // 6. dak: glazen balustrade langs de dakrand, wanden van het verdiepte terras (open aan de bovenkant van de trap), putten
  const rs = RING_SIDE(ROOF_RING);
  for (let i = 0; i < ROOF_RING.length; i++) {
    const p = ROOF_RING[i], q = ROOF_RING[(i + 1) % ROOF_RING.length];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05) continue;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / L) * rs * -0.2, nz = ((q[0] - p[0]) / L) * rs * -0.2; // 0,2 m naar binnen
    add(wallUV([p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], 1.0, rs), { minY: 40 });
  }
  const ss = RING_SIDE(SUNKEN);
  for (let i = 0; i < SUNKEN.length; i++) {
    if (i === SUNKEN_OPEN_EDGE) continue;
    add(wallUV(SUNKEN[i], SUNKEN[(i + 1) % SUNKEN.length], 0.3, -ss), { minY: 40 }); // naar binnen: de rand van het bovendak blijft beloopbaar
  }
  for (const b of ROOF_PITS) add(boxW(b), { minY: 40 });
  return polys;
}

/** Paaltjes net achter de deuren (h.o.h. ~1,5 m): voetgangers erdoor, auto's niet. [u, v] */
export function bollards(e) {
  const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  const out = [], n = 2 * Math.floor(e.w / 3) + 1, s = e.gevel + DOOR.depth + 0.35; // even aantal paaltjes: de deur staat tussen de middelste twee
  for (let i = 1; i < n; i++) { const o = -e.w / 2 + (e.w * i) / n; out.push([e.a[0] + nx * o + (dx / L) * s, e.a[1] + nz * o + (dz / L) * s]); }
  return out;
}

/**
 * Het hele binnenstelsel voor een model op hoogte y0. Alles in wereldcoördinaten (x, z) en absolute hoogtes.
 */
export function createForumBinnen(y0) {
  const tmp = [];
  const fall = { vy: 0 };
  const [bx0, bz0, bx1, bz1] = (() => {
    const pts = [...ROOF_RING, ...ENTRANCES.flatMap((e) => [e.a, e.b])].map(([u, v]) => toWorld(u, v));
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    return [Math.min(...xs) - 3, Math.min(...zs) - 3, Math.max(...xs) + 3, Math.max(...zs) + 3];
  })();
  const near = (x, z) => x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
  const api = {
    y0,
    near,
    /** Vloerhoogte (absoluut) op (x, z) voor wie op hoogte `yHint` staat, of null buiten het Forum. */
    floorY(x, z, yHint) {
      if (!near(x, z)) return null;
      const [u, v] = toUV(x, z);
      const list = surfacesAt(u, v, tmp);
      const hint = yHint === undefined || yHint === null ? undefined : yHint - y0;
      // dak en binnen nooit door elkaar: wie boven 38 m staat ziet alleen het dak, wie eronder staat alleen het interieur
      if (hint !== undefined) { let k = 0; for (const h of list) if ((h > ROOF_ZONE) === (hint > ROOF_ZONE)) list[k++] = h; list.length = k; }
      else { let k = 0; for (const h of list) if (h < ROOF_ZONE) list[k++] = h; list.length = k; }
      const h = pickSurface(list, hint);
      return h === null ? null : y0 + h;
    },
    /** Voethoogte met vallen (per frame): null buiten het Forum. */
    footY(x, z, prevY, dt) {
      const t = api.floorY(x, z, prevY);
      if (t === null) { fall.vy = 0; return null; }
      return fallStep(fall, prevY, t, dt);
    },
    /** Binnen de gevel (begane grond, verdiepingen) of in een ingang. */
    inside(x, z) { if (!near(x, z)) return false; const [u, v] = toUV(x, z); return inGroundUV(u, v); },
    /** Binnenmodus: binnen en onder het dak. */
    indoors(x, z, y) { return y !== null && y !== undefined && y < y0 + 40 && api.inside(x, z); },
    /** Op het dak (dakterras of bovendak). */
    onRoof(x, z, y) { return near(x, z) && y !== null && y !== undefined && y > y0 + 40; },
    /** Footprint-botsing van het model niet toepassen op deze actor? */
    open(actor) { return near(actor.x, actor.z) && ((actor.surfY ?? 0) > y0 + 2 || api.inside(actor.x, actor.z)); },
    colliders: () => forumColliders(y0),
    /** Liftstops (absolute hoogtes) en wat E nu doet: { label, to: {x, z, y} } of null. */
    liftAction(x, z, y) {
      if (!near(x, z) || y === null || y === undefined) return null;
      const [dx, dz] = toWorld(...LIFT.door);
      if (Math.hypot(x - dx, z - dz) > LIFT.range) return null;
      const h = y - y0;
      const stops = [GROUND_H, ...LEVELS.filter((L, i) => i > 0 && L.walk).map((L) => L.h), ROOF_TERRACE];
      if (!stops.some((s) => Math.abs(s - h) < 1.0)) return null;
      const up = h < 40;
      return { label: up ? 'Lift naar het dakterras' : 'Lift naar de begane grond', to: { x: dx, z: dz, y: y0 + (up ? ROOF_TERRACE : GROUND_H) }, up };
    },
    /** Spawnplek van de auto bij een spawn in het Forum: buiten de westingang. */
    outsideSpot() { const e = ENTRANCES[0]; const [x, z] = toWorld(e.a[0] - 5, e.a[1]); return { x, z }; },
    /**
     * Camera binnen houden: niet door de gevel (xz op de lijn speler → camera tot binnen de binnenring) en niet door het
     * plafond van de vloer waarop de speler staat (behalve in het atrium). Past `cam` ({x, y, z}) aan; true = geklemd.
     */
    clampCamera(cam, px, pz, py) {
      if (!api.indoors(px, pz, py)) return false;
      const [pu, pv] = toUV(px, pz);
      if (!inPoly(pu, pv, INTERIOR)) return false;
      let [cu, cv] = toUV(cam.x, cam.z), moved = false;
      const ring = CAM_RING;
      if (!inPoly(cu, cv, ring)) {
        let lo = 0, hi = 1; // bisectie op de lijn speler → camera
        for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (inPoly(pu + (cu - pu) * m, pv + (cv - pv) * m, ring)) lo = m; else hi = m; }
        cu = pu + (cu - pu) * lo; cv = pv + (cv - pv) * lo; moved = true;
        const [x, z] = toWorld(cu, cv); cam.x = x; cam.z = z;
      }
      const ceil = y0 + ceilingAt(cu, cv, py - y0) - 0.35;
      if (cam.y > ceil) { cam.y = Math.max(py + 0.6, ceil); moved = true; }
      return moved;
    },
  };
  return api;
}
const CAM_RING = insetRing(INTERIOR, 0.35);

/** Plafond (boven y0) boven (u, v) voor wie op hoogte h staat: onderkant van de eerstvolgende vloer zonder gat. */
export function ceilingAt(u, v, h) {
  for (const L of LEVELS) {
    if (L.h <= h + 0.3) continue;
    if (L.hole && inPoly(u, v, L.hole)) continue;
    return L.h - SLAB;
  }
  return ATRIUM_TOP;
}

/** ?forumbinnen=0 = oud gedrag (dicht botsvlak, geen interieur). */
export const forumBinnenEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('forumbinnen') !== '0';
