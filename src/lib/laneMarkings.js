import { turnLaneField } from './turnLaneArrows.js';
import { offsetPolyline } from './roadGraph.js';
import { noMarkings } from './streetProfiles.js';
import { onOtherRoad, rectQuad, sampleAlong, createSegIndex } from './roadDetails.js';

// Datagedreven belijning uit OSM-tags (pure, vlak in x/z; hoogte en BGT-rijbaanfilter doet src/roadDetails.js).
// Alles werkt op city.roads (met de velden die osm.js uit de tags haalt: lanes, bl, psv, lm, rb), nooit op losse tags,
// zodat het zonder OSM-herbouw testbaar is en de data klein blijft. Offsets: positief = rechts van de rijrichting
// (offsetPolyline: (-dz, dx)). Puntvolgorde van een oneway-weg is de rijrichting.

const COBBLE = new Set(['paving_stones', 'sett', 'cobblestone', 'unhewn_cobblestone', 'cobblestone:flattened', 'brick', 'bricks', 'clinker']);
const CENTRE_KINDS = new Set(['primary', 'secondary', 'tertiary', 'unclassified']);
const NO_MARKS = new Set(['service', 'busway', 'living_street', 'track']);

export const LANE = {
  line: 0.12,            // streepbreedte (NL: 10-15 cm)
  dash: { on: 2, period: 6 },
  doubleGap: 0.12,       // tussenruimte dubbele doorgetrokken middenstreep
  inset: 0.3,            // afstand van de buitenrand tot de rand van fiets-/busstrook (kantstreep/goot)
  bike: { exclusive: 1.7, advisory: 1.5, dash: { on: 1, period: 2 }, line: 0.15, minRoad: 5, step: 2.5, symbolEvery: 32, symbolFirst: 12, symbolEnd: 10 },
  bus: { width: 3, textEvery: 80, textFirst: 14, endGap: 12, minRun: 24 },
  minRoad: 6,
};

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Dichte polyline: punten om de ≤ step m (houdt de originele hoekpunten), zodat strips lokaal weggelaten kunnen worden. */
export function densify(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.ceil(dist(pts[i - 1], pts[i]) / step));
    for (let k = 1; k <= n; k++) out.push([pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / n, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / n]);
  }
  return out;
}

const cum = (pts) => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1], pts[i])); return c; };

/** Mag deze weg lijnen krijgen? (geen erven, steegjes, busbanen, klinkerstraten; lane_markings=no wint). */
export function markableRoad(r) {
  return r.group === 'road' && r.points?.length >= 2 && !NO_MARKS.has(r.kind) && r.access !== 'none' && r.lm !== 0 && !COBBLE.has(r.surface) && !noMarkings(r.name);
}

/**
 * Lijnplan van een weg: { centre: 'dash'|'double'|null, dividers: [offset…] (onderbroken), lanes }.
 * - tweerichtingsweg: middenstreep bij lanes ≥ 2 (of secondary zonder tag) en breedte ≥ 6 m, niet op woonstraten;
 *   lanes ≥ 4: dubbele doorgetrokken streep + onderbroken scheiding per richting.
 * - eenrichtingsweg met lanes ≥ 2: onderbroken scheiding tussen de stroken (ook zonder kind-beperking: de tag zegt het).
 */
export function lanePlan(r) {
  const plan = { centre: null, dividers: [], lanes: r.lanes ?? null };
  if (!markableRoad(r) || r.width < LANE.minRoad) return plan;
  const w = r.width;
  if (r.oneway) {
    const n = r.lanes ?? 1;
    for (let k = 1; k < n; k++) plan.dividers.push(-w / 2 + (k * w) / n);
    return plan;
  }
  if (!CENTRE_KINDS.has(r.kind)) return plan;
  const n = r.lanes ?? (r.kind === 'secondary' || r.kind === 'primary' ? 2 : null);
  if (!n || n < 2) return plan;
  plan.lanes = n;
  if (n >= 4) {
    plan.centre = 'double';
    const per = Math.floor(n / 2);
    for (let k = 1; k < per; k++) plan.dividers.push((k * (w / 2)) / per, -(k * (w / 2)) / per);
  } else plan.centre = 'dash';
  return plan;
}

/** Streepjes langs een offset-lijn: quads (on/period), met uitval op kruisende wegen. */
function dashAlong(pts, d, { on, period, width }, index, selfId, margin, phase = 0) {
  const line = offsetPolyline(pts, d), c = cum(line), out = [];
  for (let s = phase; s + on <= c.at(-1); s += period) {
    const m = sampleAlong(line, c, s + on / 2);
    if (index && onOtherRoad(index, m.x, m.z, selfId, margin)) continue;
    out.push(rectQuad(m.x, m.z, m.dx, m.dz, on, width));
  }
  return out;
}

/** Doorgetrokken lijn als quads van ≤ 3 m (zodat het BGT-filter lokaal werkt). */
function solidAlong(pts, d, width, index, selfId, margin) {
  const line = densify(offsetPolyline(pts, d), 3), out = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = dist(a, b);
    if (l < 0.05) continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (index && onOtherRoad(index, mx, mz, selfId, margin)) continue;
    out.push(rectQuad(mx, mz, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l + 0.02, width));
  }
  return out;
}

/** Midden- en rijstrookscheidingslijnen van alle wegen (quads). */
export function laneLines(roads, index = createSegIndex(roads)) {
  const out = [];
  for (const r of roads) {
    const plan = lanePlan(r);
    if (!plan.centre && !plan.dividers.length) continue;
    const dash = { ...LANE.dash, width: LANE.line };
    if (plan.centre === 'dash') out.push(...dashAlong(r.points, 0, dash, index, r.id, 0.5, 1));
    if (plan.centre === 'double') for (const s of [-1, 1]) out.push(...solidAlong(r.points, s * (LANE.doubleGap / 2 + LANE.line / 2), LANE.line, index, r.id, 0.5));
    for (const d of plan.dividers) out.push(...dashAlong(r.points, d, dash, index, r.id, 0.5, 1));
  }
  return out;
}

// Fietssymbool (zijaanzicht, plat op het wegdek): twee wielen (achthoek), frame, zadel en stuur; u = rijrichting, v = dwars (rechts).
const BIKE_W = 0.07;
const WHEEL = Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2) * 0.27, Math.sin((i / 8) * Math.PI * 2) * 0.27]);
const BIKE_BARS = [[-0.1, 0], [0.12, 0.2], [-0.28, 0.2], [-0.1, 0], [-0.28, 0.2], [-0.5, 0], [0.12, 0.2], [0.5, 0], [0.12, 0.2], [0.18, 0.34], [0.18, 0.34], [0.06, 0.38]];
/** Quads van één fietssymbool op (x, z) met voorwaartse richting (dx, dz). ~1,3 m lang, 0,6 m breed. */
export function bikeSymbolQuads(x, z, dx, dz) {
  const out = [];
  const seg = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.01) return;
    const mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2, ux = (b[0] - a[0]) / l, uv = (b[1] - a[1]) / l;
    // lokaal (u, v) → wereld: u langs (dx, dz), v langs (-dz, dx)
    const wx = (u, v) => x + dx * u - dz * v, wz = (u, v) => z + dz * u + dx * v;
    const cx = wx(mu, mv), cz = wz(mu, mv), ex = dx * ux - dz * uv, ez = dz * ux + dx * uv;
    out.push(rectQuad(cx, cz, ex, ez, l + BIKE_W, BIKE_W));
  };
  for (const cu of [-0.5, 0.5]) for (let i = 0; i < 8; i++) { const a = WHEEL[i], b = WHEEL[(i + 1) % 8]; seg([a[0] + cu, a[1] - 0.05], [b[0] + cu, b[1] - 0.05]); }
  for (let i = 0; i < BIKE_BARS.length; i += 2) seg([BIKE_BARS[i][0], BIKE_BARS[i][1] - 0.05], [BIKE_BARS[i + 1][0], BIKE_BARS[i + 1][1] - 0.05]);
  return out;
}

/** Breedte van de fietsstrook: gebod (exclusive) breder dan advies; nooit meer dan een derde van de rijbaan. */
export const bikeLaneWidth = (code, roadWidth) => Math.min(code === 2 ? LANE.bike.exclusive : LANE.bike.advisory, roadWidth / 3);

/**
 * Fietsstroken (cycleway=lane): rood vlak langs de rand van de rijbaan + witte lijn aan de binnenkant (onderbroken bij
 * adviesstrook, doorgetrokken bij gebodsstrook). `bl` = [links, rechts] (0 geen, 1 advies, 2 gebod) t.o.v. de rijrichting.
 * @returns {{red: number[][][], lines: number[][][]}} quads
 */
export function bikeLanes(roads, index = createSegIndex(roads)) {
  const red = [], lines = [], symbols = [];
  for (const r of roads) {
    if (!r.bl || r.group !== 'road' || r.points?.length < 2 || r.width < LANE.bike.minRoad || NO_MARKS.has(r.kind)) continue;
    const dense = densify(r.points, LANE.bike.step);
    [[0, -1], [1, 1]].forEach(([i, side]) => {
      const code = r.bl[i];
      if (!code) return;
      const bw = bikeLaneWidth(code, r.width);
      const d0 = side * (r.width / 2 - LANE.inset), d1 = side * (r.width / 2 - LANE.inset - bw);
      const a = offsetPolyline(dense, d0), b = offsetPolyline(dense, d1);
      for (let k = 0; k + 1 < dense.length; k++) {
        const mx = (dense[k][0] + dense[k + 1][0]) / 2, mz = (dense[k][1] + dense[k + 1][1]) / 2;
        if (onOtherRoad(index, mx, mz, r.id, 0.6)) continue;
        red.push([a[k], a[k + 1], b[k + 1], b[k]]);
      }
      const inner = side * (r.width / 2 - LANE.inset - bw);
      lines.push(...(code === 2
        ? solidAlong(r.points, inner, LANE.bike.line, index, r.id, 0.6)
        : dashAlong(r.points, inner, { ...LANE.bike.dash, width: LANE.bike.line }, index, r.id, 0.6, 0.5)));
      // fietssymbool in het midden van de strook, in de rijrichting van de fietser (tegen de weg in: links op een tweerichtingsweg)
      const centre = offsetPolyline(r.points, side * (r.width / 2 - LANE.inset - bw / 2)), c = cum(centre);
      const flip = side < 0 && !r.oneway;
      for (let s = LANE.bike.symbolFirst; s <= c.at(-1) - LANE.bike.symbolEnd; s += LANE.bike.symbolEvery) {
        const m = sampleAlong(centre, c, s);
        if (onOtherRoad(index, m.x, m.z, r.id, 1.2)) continue;
        symbols.push(...bikeSymbolQuads(m.x, m.z, flip ? -m.dx : m.dx, flip ? -m.dz : m.dz));
      }
    });
  }
  return { red, lines, symbols };
}

// --- "BUS"-tekst: lijnletters op een rooster van 1 (breed, dwars) × 1 (lang, in rijrichting; 1 = vooruit) ---
const GLYPHS = {
  B: [[[0, 0], [0, 1], [0.7, 1], [1, 0.88], [1, 0.62], [0.7, 0.5], [0, 0.5]], [[0.7, 0.5], [1, 0.38], [1, 0.12], [0.7, 0], [0, 0]]],
  U: [[[0, 1], [0, 0.12], [0.2, 0], [0.8, 0], [1, 0.12], [1, 1]]],
  S: [[[1, 0.88], [0.8, 1], [0.2, 1], [0, 0.88], [0, 0.62], [0.2, 0.5], [0.8, 0.5], [1, 0.38], [1, 0.12], [0.8, 0], [0.2, 0], [0, 0.12]]],
};
export const BUS_TEXT = { letterW: 0.9, letterL: 1.3, gap: 0.35, stroke: 0.17 };

/** "BUS" als streepquads, middelpunt (x, z), leesrichting (dx, dz) = rijrichting (B het dichtst bij de bestuurder). */
export function busTextQuads(x, z, dx, dz, T = BUS_TEXT) {
  const px = -dz, pz = dx; // rechts
  const total = 3 * T.letterL + 2 * T.gap;
  const quads = [];
  'BUS'.split('').forEach((ch, li) => {
    const v0 = -total / 2 + li * (T.letterL + T.gap);
    for (const poly of GLYPHS[ch]) {
      for (let i = 0; i + 1 < poly.length; i++) {
        const P = (p) => [(p[0] - 0.5) * T.letterW, v0 + p[1] * T.letterL];
        const [u0, w0] = P(poly[i]), [u1, w1] = P(poly[i + 1]);
        const a = [x + px * u0 + dx * w0, z + pz * u0 + dz * w0], b = [x + px * u1 + dx * w1, z + pz * u1 + dz * w1];
        const l = dist(a, b);
        if (l < 1e-6) continue;
        quads.push(rectQuad((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l + T.stroke, T.stroke));
      }
    }
  });
  return quads;
}

/**
 * Busbaan: (1) highway=busway: "BUS" op elke rijstrook, (2) busstrook in de rijbaan (lanes:psv / busway=lane, `psv` =
 * 'l'/'r'/'lr'): doorgetrokken lijn langs de strook + "BUS". Tekst om de ~80 m, eerste na een kruising.
 * @returns {{lines: number[][][], text: number[][][]}} quads
 */
export function busLanes(roads, index = createSegIndex(roads)) {
  const lines = [], text = [];
  const B = LANE.bus;
  const texts = (pts, d, sign, selfId) => {
    const line = offsetPolyline(pts, d), c = cum(line), L = c.at(-1);
    if (L < B.minRun) return;
    const at = [];
    for (let s = Math.min(B.textFirst, L / 2); s <= L - B.endGap + 1e-6; s += B.textEvery) at.push(s);
    if (!at.length) at.push(L / 2);
    for (const s of at) {
      const m = sampleAlong(line, c, s);
      if (onOtherRoad(index, m.x, m.z, selfId, 1.5)) continue;
      text.push(...busTextQuads(m.x, m.z, m.dx * sign, m.dz * sign));
    }
  };
  for (const r of roads) {
    if (r.group !== 'road' || r.points?.length < 2 || r.access === 'none' && r.kind !== 'busway') continue;
    if (r.kind === 'busway') {
      if (r.width < 4) continue;
      if (r.oneway) texts(r.points, 0, 1, r.id);
      else { texts(r.points, r.width / 4, 1, r.id); texts(r.points, -r.width / 4, -1, r.id); }
    } else if (r.psv && r.width >= 6) {
      const bw = Math.min(B.width, r.width / 3);
      for (const [ch, side] of [['l', -1], ['r', 1]]) {
        if (!r.psv.includes(ch)) continue;
        lines.push(...solidAlong(r.points, side * (r.width / 2 - LANE.inset - bw), LANE.line * 1.2, index, r.id, 0.6));
        texts(r.points, side * (r.width / 2 - LANE.inset - bw / 2), 1, r.id);
      }
    }
  }
  return { lines, text };
}

// --- markeringen op een punt (uit city.markings) ---
export const CROSSING = { block: 0.5, pitch: 1, rows: 1.4, dash: 0.6, dashGap: 0.3, dashThick: 0.25 };
const frame = (m) => { const dx = Math.sin(m.rot), dz = Math.cos(m.rot); return { dx, dz, px: -dz, pz: dx }; };

/** NL-blokmarkering (oversteek bij verkeerslichten): twee rijen vierkante blokken (0,5 m) dwars op de weg, rijen ±1,4 m uit elkaar. */
export function blockQuads(m) {
  const { dx, dz, px, pz } = frame(m);
  const n = Math.floor((m.w + 1) / CROSSING.pitch), start = -((n - 1) * CROSSING.pitch) / 2;
  const out = [];
  for (const row of [-CROSSING.rows, CROSSING.rows]) {
    for (let i = 0; i < n; i++) {
      const o = start + i * CROSSING.pitch;
      out.push(rectQuad(m.x + px * o + dx * row, m.z + pz * o + dz * row, dx, dz, CROSSING.block, CROSSING.block));
    }
  }
  return out;
}

/** Fietsoversteek (crossing:markings=dashes): twee onderbroken lijnen dwars op de weg, ± 1 m uit elkaar. */
export function bikeCrossingQuads(m) {
  const { dx, dz, px, pz } = frame(m);
  const per = CROSSING.dash + CROSSING.dashGap, n = Math.floor((m.w + CROSSING.dashGap) / per), start = -((n * per - CROSSING.dashGap) / 2) + CROSSING.dash / 2;
  const out = [];
  for (const row of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const o = start + i * per;
      out.push(rectQuad(m.x + px * o + dx * row, m.z + pz * o + dz * row, dx, dz, CROSSING.dashThick, CROSSING.dash));
    }
  }
  return out;
}

export const STOP = { thick: 0.5 };
/** Stopstreep (highway=stop): doorgetrokken streep over de rechterhelft van de weg (de rijstrook van het naderende verkeer). */
export function stopLineQuads(m) {
  const { dx, dz, px, pz } = frame(m);
  const half = m.w / 2 - 0.3;
  return [rectQuad(m.x + px * (half / 2 + 0.05), m.z + pz * (half / 2 + 0.05), dx, dz, STOP.thick, half)];
}

// --- OSM-tags → compacte wegvelden (osm.js) ---
const num = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const flip = (s) => s.split('').map((c) => (c === 'l' ? 'r' : c === 'r' ? 'l' : c)).join('');

/** Fietsstroken: [links, rechts] (0 geen, 1 advies, 2 gebod) uit cycleway(:left/:right/:both)=lane; null zonder. */
export function bikeLaneTags(tags) {
  const code = (side) => {
    const v = tags[`cycleway:${side}`] ?? tags[`cycleway:both`] ?? tags.cycleway;
    const kind = tags[`cycleway:${side}:lane`] ?? tags['cycleway:both:lane'] ?? tags['cycleway:lane'];
    if (v !== 'lane' && !(v === undefined && kind)) return 0;
    return kind === 'advisory' ? 1 : 2;
  };
  const l = code('left'), r = code('right');
  return l || r ? [l, r] : null;
}

/** Busstrook in de rijbaan: 'l' | 'r' | 'lr' (t.o.v. de wayrichting) uit lanes:psv / lanes:bus / busway=lane; null zonder. */
export function psvLaneSides(tags, oneway) {
  const f = num(tags['lanes:psv:forward'] ?? tags['lanes:bus:forward']), b = num(tags['lanes:psv:backward'] ?? tags['lanes:bus:backward']);
  const both = num(tags['lanes:psv'] ?? tags['lanes:bus']);
  let s = '';
  if (f) s += 'r';
  if (b) s += 'l';
  if (!s) {
    const l = tags['busway:left'] === 'lane' || tags['busway:both'] === 'lane', r = tags['busway:right'] === 'lane' || tags['busway:both'] === 'lane';
    if (l || r) s = (l ? 'l' : '') + (r ? 'r' : '');
    else if (tags.busway === 'lane' || both >= 2) s = oneway ? 'r' : 'lr';
    else if (both) s = 'r';
  }
  return s ? [...new Set(s)].sort().join('') : null;
}

/** Velden voor de belijning op een weg (osm.js): alleen aanwezig als de tag het zegt. `rev` = oneway=-1 (links/rechts om). */
export function laneRoadFields(tags, rev = false) {
  const out = {};
  const lanes = num(tags.lanes);
  if (lanes && lanes <= 6) out.lanes = lanes;
  if (tags.lane_markings === 'no') out.lm = 0;
  if (tags.junction === 'roundabout') out.rb = 1;
  const bl = bikeLaneTags(tags);
  if (bl) out.bl = rev ? [bl[1], bl[0]] : bl;
  const psv = psvLaneSides(tags, tags.oneway === 'yes' || tags.oneway === '-1' || tags.oneway === '1');
  if (psv) out.psv = rev ? flip(psv) : psv;
  const tl = turnLaneField(tags, tags.oneway === 'yes' || tags.oneway === '-1' || tags.oneway === '1');
  if (tl) out.tl = tl; // voorsorteerpijlen (lib/turnLaneArrows.js)
  return out;
}

// --- haaientanden op voorrangskruispunten zonder give_way-node ---
const RANK = { primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2 };
const rankOf = (r) => (r.rb ? 6 : RANK[r.kind] ?? 0);
const keyOf = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);
// Alleen een echte voorrangsweg (secondary/primary of rotonde) geeft tanden zonder give_way-node; tertiary-aansluitingen in woonbuurten niet.
const MAJOR_MIN = 4;
export const JUNCTION = { back: 0.8, minLen: 8, nodeClear: 14 };

/**
 * Haaientanden waar een mindere weg eindigt op een hogere (secondary/primary/rotonde): op de mindere weg, net buiten de
 * rijbaan van de hogere. Overgeslagen bij een give_way/stop/verkeerslicht-node (`known` = [{x, z}]) binnen 14 m of een eenrichtingsweg
 * die van het kruispunt af loopt. Geeft {k:'g', x, z, rot, w} zoals extractMarkings.
 */
export function junctionTeeth(roads, known = []) {
  const at = new Map(); // sleutel → { mid: [road], ends: [{road, end}] }
  const slot = (k) => { let v = at.get(k); if (!v) at.set(k, v = { mid: [], ends: [] }); return v; };
  for (const r of roads) {
    if (r.group !== 'road' || !rankOf(r)) continue;
    const last = r.points.length - 1;
    r.points.forEach((p, i) => { const s = slot(keyOf(p)); if (i === 0 || i === last) s.ends.push({ r, end: i === 0 ? 'start' : 'end' }); else s.mid.push(r); });
  }
  const out = [];
  for (const { mid, ends } of at.values()) {
    for (const { r, end } of ends) {
      const rank = rankOf(r);
      if (rank < 2 || rank > 4 || r.rb || r.kind === 'busway') continue;
      if (r.oneway && end === 'start') continue; // rijdt van het kruispunt af
      const major = [...mid, ...ends.filter((e) => e.r !== r).map((e) => e.r)].filter((m) => rankOf(m) > rank && rankOf(m) >= MAJOR_MIN && m !== r);
      if (!major.length) continue;
      // een weg die aan beide kanten even hoog doorloopt (T-kruispunt van twee hogere) kan ook de mindere zijn; alleen mid-vertex telt als doorgaand
      if (!major.some((m) => mid.includes(m))) continue;
      const hub = major.reduce((a, m) => (rankOf(m) > rankOf(a) ? m : a));
      const pts = r.points, j = end === 'end' ? pts.at(-1) : pts[0];
      const near = end === 'end' ? pts.at(-2) : pts[1];
      const len = Math.hypot(j[0] - near[0], j[1] - near[1]);
      if (len < 1) continue;
      const dx = (j[0] - near[0]) / len, dz = (j[1] - near[1]) / len; // rijrichting naar het kruispunt
      const back = hub.width / 2 + JUNCTION.back;
      const x = j[0] - dx * back, z = j[1] - dz * back;
      if (back + 1 > roadLen(pts) ) continue;
      if (known.some((n) => Math.hypot(n.x - x, n.z - z) < JUNCTION.nodeClear)) continue;
      out.push({ k: 'g', x: Math.round(x * 10) / 10 + 0, z: Math.round(z * 10) / 10 + 0, rot: Math.round(Math.atan2(dx, dz) * 100) / 100, w: r.width });
    }
  }
  return out;
}
const roadLen = (pts) => { let l = 0; for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]); return l; };
