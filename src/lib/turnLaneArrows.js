// Voorsorteerpijlen (pure) uit OSM `turn:lanes` (+ `:forward`/`:backward`). osm.js zet op de weg `tl: [vooruit, achteruit]`,
// elk een lijst per rijstrook (links→rechts in de rijrichting) met een code uit 'l' (links), 's' (rechtdoor), 'r' (rechts), '' (geen pijl).
// De pijlen staan 20-30 m vóór het wegeinde (= kruispunt) in de rijstrook, in de bestaande markeringsmesh.
import { ARROW } from './onewayArrows.js';

export const TURN = { dist: 24, minRoad: 40, minLane: 2.4, branch: 1.5, angle: 0.62, endGap: 8 };
const MAP = { left: 'l', slight_left: 'l', sharp_left: 'l', through: 's', right: 'r', slight_right: 'r', sharp_right: 'r' };

/** 'left|through;right|right' → ['l','sr','r'] (null als er geen enkele richting in zit). */
export function parseTurnLanes(v) {
  if (!v || typeof v !== 'string') return null;
  const lanes = v.split('|').map((tok) => {
    const set = new Set();
    for (const t of tok.split(';')) if (MAP[t.trim()]) set.add(MAP[t.trim()]);
    return ['l', 's', 'r'].filter((c) => set.has(c)).join('');
  });
  return lanes.some(Boolean) ? lanes : null;
}

/** Wegveld `tl` uit de tags: [vooruit|null, achteruit|null]; null zonder. `oneway` = eenrichtingsweg.
 *  oneway=-1: osm.js keert de punten om, dus de rijrichting is "vooruit"; daar geldt `turn:lanes:backward` (OSM-wiki) of `turn:lanes`
 *  (rijrichting, links→rechts), en een `turn:lanes:forward` (tegen de rijrichting in) wordt genegeerd. */
export function turnLaneField(tags, oneway) {
  const both = parseTurnLanes(tags['turn:lanes']);
  let f, b = null;
  if (oneway && tags.oneway === '-1') f = parseTurnLanes(tags['turn:lanes:backward']) ?? both;
  else {
    f = parseTurnLanes(tags['turn:lanes:forward']) ?? (oneway ? both : null);
    b = oneway ? null : parseTurnLanes(tags['turn:lanes:backward']);
  }
  return f || b ? [f, b] : null;
}

const key = (p) => p[0].toFixed(1) + ',' + p[1].toFixed(1);

/** Pijlen {x, z, dx, dz, code} voor alle wegen met `tl`. `roads` = alle wegen (voor de kruispunttelling). */
export function turnLaneArrows(roads, opts = {}) {
  const T = { ...TURN, ...opts };
  const count = new Map();
  for (const r of roads) if (r.group === 'road' || r.group === 'cycleway' || r.group === 'pedestrian') for (const p of r.points) count.set(key(p), (count.get(key(p)) ?? 0) + 1);
  const out = [];
  for (const r of roads) {
    if (!r.tl || r.group !== 'road' || r.points?.length < 2 || r.access === 'none') continue;
    const dirs = [[r.tl[0], false], [r.tl[1], true]];
    for (const [lanes, back] of dirs) {
      if (!lanes) continue;
      const pts = back ? [...r.points].reverse() : r.points; // reisrichting
      const end = pts.at(-1);
      if ((count.get(key(end)) ?? 0) < 2) continue; // einde is geen kruispunt
      // rijstrookverdeling: eenrichting over de hele breedte; tweerichting: rechterhelft (aantal stroken in deze richting, anders breedte/2)
      const n = lanes.length, w = r.width ?? 0;
      const lw = r.oneway ? w / n : w / Math.max(2 * n > 2 ? n + 1 : 2, r.lanes ?? 2 * n);
      if (lw < T.minLane) continue;
      const cum = [0];
      for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      const L = cum.at(-1);
      if (L < T.minRoad) continue;
      const s = L - T.dist;
      let i = 0;
      while (i < pts.length - 2 && cum[i + 1] < s) i++;
      const l = cum[i + 1] - cum[i], f = l > 0 ? (s - cum[i]) / l : 0;
      const a = pts[i], b = pts[i + 1];
      const dx = (b[0] - a[0]) / (l || 1), dz = (b[1] - a[1]) / (l || 1);
      const x0 = a[0] + (b[0] - a[0]) * f, z0 = a[1] + (b[1] - a[1]) * f;
      // zijwaartse offsets (rechts = (-dz, dx)); eenrichting gecentreerd, tweerichting vanaf de middenlijn naar rechts
      const start = r.oneway ? -(n * lw) / 2 : 0;
      for (let k = 0; k < n; k++) {
        if (!lanes[k]) continue;
        const d = start + (k + 0.5) * lw;
        out.push({ x: x0 - dz * d, z: z0 + dx * d, dx, dz, code: lanes[k] });
      }
    }
  }
  return out;
}

/** Eén pijl als driehoeken ([x, z] per hoek): steel + per richting een schuine (of rechte) tak met kop. */
export function turnArrowTris({ x, z, dx, dz, code }, A = ARROW, T = TURN) {
  const nx = -dz, nz = dx;
  const P = (f, w) => [x + dx * f + nx * w, z + dz * f + nz * w];
  const h = A.length / 2, sw = A.stemW / 2, hw = A.headW / 2, hl = A.headL;
  const tris = [];
  const quad = (a, b, c, d) => { tris.push([a, b, c], [a, c, d]); };
  const through = code.includes('s');
  const top = through ? h - hl : -0.1; // einde steel
  quad(P(-h, -sw), P(top + 0.01, -sw), P(top + 0.01, sw), P(-h, sw));
  if (through) tris.push([P(top, -hw), P(h, 0), P(top, hw)]);
  for (const c of code) {
    if (c === 's') continue;
    const sgn = c === 'r' ? 1 : -1;
    const ca = Math.cos(T.angle), sa = Math.sin(T.angle); // hoek t.o.v. de rijrichting
    const f0 = through ? -0.1 : top, bl = T.branch + (through ? 0 : 0.2);
    const ux = ca, uw = sgn * sa; // eenheidsrichting (vooruit, zijwaarts)
    const px = -uw, pw = ux;      // loodrecht daarop
    const e = [f0 + ux * bl, uw * bl];
    const base = [f0 - px * sw, -pw * sw], base2 = [f0 + px * sw, pw * sw];
    const q = (v) => P(v[0], v[1]);
    quad(q(base), q([e[0] - px * sw, e[1] - pw * sw]), q([e[0] + px * sw, e[1] + pw * sw]), q(base2));
    const hb = [e[0] - ux * 0.01, e[1] - uw * 0.01];
    tris.push([q([hb[0] - px * hw * 0.9, hb[1] - pw * hw * 0.9]), q([e[0] + ux * hl, e[1] + uw * hl]), q([hb[0] + px * hw * 0.9, hb[1] + pw * hw * 0.9])]);
  }
  return tris;
}
