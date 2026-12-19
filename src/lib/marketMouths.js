// Mondingen van een plein: waar een straat (weg, fietspad of voetgangersstraat uit city.roads) tussen de gevels vandaan het open plein op komt.
// Puur (geen three). Gebruikt door lib/kerstmarkt.js: per monding een vrije corridor die fitLayout als hindernis behandelt.
//
// Werkwijze (uit de data, niet uit het hoofd): elk wegstuk binnen `radius` van het plein wordt in stapjes van 1 m afgelopen; op elk punt
// meten we de *opening* = afstand tussen de gevels links en rechts (loodrechte stralen tegen de gebouwvoetafdrukken, max. `probe`).
// Opening < `streetGap` = straat, anders = plein. Een overgang straat → plein is een monding; de corridor volgt de lijn vanaf
// `back` m vóór de overgang tot `reach` m het plein op (bij het einde van een lijn verder over de best aansluitende lijn).
// Breedte: de gemeten straatbreedte (minstens wegbreedte) + marge aan elke kant, begrensd op `maxHalf`.

const ROUTE_GROUPS = new Set(['road', 'cycleway', 'pedestrian']);

function bbox(pts, pad = 0) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; }
  return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
}

/** Afstand langs straal (o + t·d, |d| = 1) tot segment a-b, of Infinity. */
function rayHit(ox, oz, dx, dz, a, b) {
  const ex = b[0] - a[0], ez = b[1] - a[1];
  const den = dx * ez - dz * ex;
  if (Math.abs(den) < 1e-9) return Infinity;
  const wx = a[0] - ox, wz = a[1] - oz;
  const t = (wx * ez - wz * ex) / den, s = (wx * dz - wz * dx) / den;
  return t >= 0 && s >= 0 && s <= 1 ? t : Infinity;
}

/** Lijnen in stapjes van ~`step` m: [{p:[x,z], dir:[dx,dz]}]. */
function densify(points, step) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = Math.max(1, Math.ceil(L / step));
    for (let k = 0; k < n; k++) out.push({ p: [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)], dir });
  }
  const last = points.at(-1);
  if (out.length) out.push({ p: [last[0], last[1]], dir: out.at(-1).dir });
  return out;
}

const key = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;

/**
 * Mondingen van het plein rond `centre`.
 * @param {{roads?: object[], buildings?: {footprint:number[][]}[]}} city
 * @returns {{name:string|null, streets:string[], roadId:any, group:string, at:number[], dir:number[], gap:number, half:number, line:number[][]}[]}
 */
export function findMouths(city, {
  centre, radius = 100, streetGap = 24, probe = 30, reach = 18, back = 6, margin = 1.5, minHalf = 3.5, maxHalf = 8, step = 1.5,
} = {}) {
  const near = (p) => Math.hypot(p[0] - centre.x, p[1] - centre.z) < radius;
  const ways = (city.roads ?? []).filter((r) => ROUTE_GROUPS.has(r.group) && r.points?.length >= 2 && r.points.some(near));
  const box = bbox([[centre.x, centre.z]], radius + probe + 10);
  const edges = [];
  for (const b of city.buildings ?? []) {
    const fp = b.footprint;
    if (!fp?.length) continue;
    const bb = bbox(fp);
    if (bb.maxX < box.minX || bb.minX > box.maxX || bb.maxZ < box.minZ || bb.minZ > box.maxZ) continue;
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], c = fp[(i + 1) % fp.length];
      if (a[0] !== c[0] || a[1] !== c[1]) edges.push([a, c]);
    }
  }
  // rooster (CELL m) met de gevelranden, zodat een straal alleen de randen in de buurt test
  const CELL = 10, grid = new Map();
  const cellKey = (i, j) => i * 100003 + j;
  for (const e of edges) {
    const [a, b] = e;
    for (let i = Math.floor(Math.min(a[0], b[0]) / CELL); i <= Math.floor(Math.max(a[0], b[0]) / CELL); i++) {
      for (let j = Math.floor(Math.min(a[1], b[1]) / CELL); j <= Math.floor(Math.max(a[1], b[1]) / CELL); j++) {
        const k = cellKey(i, j);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(e);
      }
    }
  }
  const around = (p) => {
    const out = new Set();
    const r = Math.ceil(probe / CELL), ci = Math.floor(p[0] / CELL), cj = Math.floor(p[1] / CELL);
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (const e of grid.get(cellKey(i, j)) ?? []) out.add(e);
    return [...out];
  };
  const side = (p, dx, dz, list) => {
    let m = probe;
    for (const [a, b] of list) {
      const t = rayHit(p[0], p[1], dx, dz, a, b);
      if (t < m) m = t;
    }
    return m;
  };
  /** Gemeten opening (m) loodrecht op `dir`, als minimum over drie licht gekantelde stralen per kant (gaten tussen panden tellen niet). */
  const gapAt = (p, dir) => {
    const list = around(p);
    let best = Infinity;
    for (const tilt of [-0.18, 0, 0.18]) {
      const c = Math.cos(tilt), s = Math.sin(tilt);
      const nx = -dir[1] * c - dir[0] * s, nz = dir[0] * c - dir[1] * s;
      const mx = dir[1] * c - dir[0] * s, mz = -dir[0] * c - dir[1] * s;
      best = Math.min(best, side(p, nx, nz, list) + side(p, mx, mz, list));
    }
    return best;
  };

  // Aansluitingen: eindpunt → lijnen die daar beginnen of eindigen (voor het doortrekken van een corridor het plein op).
  const ends = new Map();
  for (const r of ways) for (const [i, p] of [[0, r.points[0]], [r.points.length - 1, r.points.at(-1)]]) {
    const k = key(p);
    if (!ends.has(k)) ends.set(k, []);
    ends.get(k).push({ r, i });
  }
  /** Volg vanaf punt p in richting dir `len` m over het netwerk; begint op lijn `pts` (al georiënteerd) bij index `from`. */
  const follow = (pts, from, start, len) => {
    const line = [start];
    let cur = start, left = len, seq = pts, j = from, guard = 0;
    while (left > 1e-6 && guard++ < 50) {
      if (j >= seq.length) {
        // einde van de lijn: kies de aansluitende lijn met de kleinste knik
        const last = seq.at(-1), prev = seq.at(-2) ?? cur;
        const d0 = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
        let best = null, bestTurn = 1.2;
        for (const { r, i } of ends.get(key(last)) ?? []) {
          const o = i === 0 ? r.points : [...r.points].reverse();
          if (o === seq || o.length < 2 || (o[1][0] === prev[0] && o[1][1] === prev[1])) continue;
          const d1 = Math.atan2(o[1][1] - o[0][1], o[1][0] - o[0][0]);
          const turn = Math.abs(Math.atan2(Math.sin(d1 - d0), Math.cos(d1 - d0)));
          if (turn < bestTurn) { bestTurn = turn; best = o; }
        }
        if (!best) {
          // doodlopend: recht door
          const L = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1;
          line.push([cur[0] + ((last[0] - prev[0]) / L) * left, cur[1] + ((last[1] - prev[1]) / L) * left]);
          break;
        }
        seq = best; j = 1;
        continue;
      }
      const nxt = seq[j], L = Math.hypot(nxt[0] - cur[0], nxt[1] - cur[1]);
      if (L >= left) { line.push([cur[0] + ((nxt[0] - cur[0]) / L) * left, cur[1] + ((nxt[1] - cur[1]) / L) * left]); break; }
      line.push(nxt); left -= L; cur = nxt; j++;
    }
    return line;
  };

  const mouths = [];
  for (const r of ways) {
    for (const forward of [true, false]) {
      const own = forward ? r.points : [...r.points].reverse();
      // doorgetrokken over de aansluitende lijn: een straat die precies aan de pleinrand eindigt, krijgt zo toch haar overgang
      const pts = [...own, ...follow(own, own.length, own.at(-1), reach).slice(1)];
      const samples = densify(pts, step);
      // alleen binnen bereik meten (NaN telt als straat noch plein, dus geen overgang op de bereikgrens)
      const gaps = samples.map((s) => (Math.hypot(s.p[0] - centre.x, s.p[1] - centre.z) < radius + back + 4 ? gapAt(s.p, s.dir) : NaN));
      const width = r.width ?? (r.group === 'road' ? 6 : 3);
      // overgang: ≥ 3 straatpunten gevolgd door ≥ 3 pleinpunten (ruis van losse gaten tussen panden onderdrukt)
      for (let k = 3; k < samples.length - 2; k++) {
        const street = gaps[k - 1] < streetGap && gaps[k - 2] < streetGap && gaps[k - 3] < streetGap;
        const open = gaps[k] >= streetGap && gaps[k + 1] >= streetGap && gaps[k + 2] >= streetGap;
        if (!street || !open) continue;
        const at = samples[k].p;
        if (!near(at)) continue;
        const gap = Math.max(gaps[k - 1], gaps[k - 2], gaps[k - 3]);
        const half = Math.min(maxHalf, Math.max(minHalf, Math.max(width, gap) / 2 + margin));
        // corridor: `back` m terug de straat in, dan `reach` m het plein op
        let s0 = k;
        for (let acc = 0; s0 > 0 && acc < back; s0--) acc += Math.hypot(samples[s0].p[0] - samples[s0 - 1].p[0], samples[s0].p[1] - samples[s0 - 1].p[1]);
        const startIdx = (() => { // index in pts na samples[k]
          let acc = 0, j = 1;
          const target = samples.slice(0, k + 1).reduce((s, q, i) => (i ? s + Math.hypot(q.p[0] - samples[i - 1].p[0], q.p[1] - samples[i - 1].p[1]) : 0), 0);
          for (; j < pts.length; j++) { acc += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); if (acc > target + 1e-6) break; }
          return j;
        })();
        const line = [samples[s0].p, ...follow(pts, startIdx, at, reach)];
        const dup = mouths.find((m) => Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < 4 && m.dir[0] * samples[k].dir[0] + m.dir[1] * samples[k].dir[1] > 0.7);
        if (dup) { if (r.name && !dup.streets.includes(r.name)) dup.streets.push(r.name); if (!dup.name && r.name) dup.name = r.name; continue; }
        mouths.push({ name: r.name ?? null, streets: r.name ? [r.name] : [], roadId: r.id, group: r.group, at, dir: samples[k].dir, gap, half, line });
      }
    }
  }
  return mouths;
}
