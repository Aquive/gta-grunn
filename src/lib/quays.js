// Kademuren als binnenwand van een verdiepte gracht (pure helpers, geen three).
import { quayEdges, inWater, onBridge } from './bridges.js';

export const COPING_MIN = 0.05, COPING_MAX = 0.2;

/** Deterministische deksteenhoogte boven straat (m) per kadestrook, uit de beginhoek. */
export function copingHeight(edge) {
  const x = Math.round(edge.a[0] * 10), z = Math.round(edge.a[1] * 10);
  let h = (Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return COPING_MIN + (h % 1000) / 999 * (COPING_MAX - COPING_MIN);
}

/**
 * Ronde kappen van een waterlijn (achthoek per knoop, zoals stripGeometry ze tekent):
 * alleen de koorden buiten de rechte stroken, dus de buitenbochten en de uiteinden.
 */
export function capChords(w) {
  if (!w.line) return [];
  const h = w.width / 2, line = w.line, out = [];
  const segs = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], len = Math.hypot(bx - ax, bz - az);
    if (len >= 0.01) segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len });
  }
  const inStrip = ([px, pz]) => segs.some((s) => {
    const t = (px - s.ax) * s.dx + (pz - s.az) * s.dz, d = -(px - s.ax) * s.dz + (pz - s.az) * s.dx;
    return t > 0.01 && t < s.len - 0.01 && Math.abs(d) < h - 0.01;
  });
  for (const [cx, cz] of line) {
    for (let k = 0; k < 8; k++) {
      const t0 = (k * Math.PI) / 4, t1 = ((k + 1) * Math.PI) / 4;
      const a = [cx + h * Math.cos(t0), cz + h * Math.sin(t0)], b = [cx + h * Math.cos(t1), cz + h * Math.sin(t1)];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (inStrip(m)) continue;
      const ml = Math.hypot(m[0] - cx, m[1] - cz);
      out.push({ a, b, nx: (m[0] - cx) / ml, nz: (m[1] - cz) / ml });
    }
  }
  return out;
}

/**
 * Muurstukken (≤ `piece` m) langs alle randen van water w, met de normaal naar het land.
 * Stukken waarvan de landzijde in (ander) water ligt vallen weg: geen muren midden in een kruising.
 * `h` = deksteenhoogte van de strook, `bridge` = stuk ligt onder een brug (muur wel, deksteen niet),
 * `bank` = 'wall' | 'talud' (uit `kinds`, per quayEdges-index; kappen van lijnwater zijn altijd muur), `edge` = die index.
 */
export function wallPieces(w, waters, bridges = [], piece = 2, kinds = null, isWet = (p) => waters.some((o) => inWater(p, o))) {
  const out = [];
  for (const edge of [...quayEdges(w).map((e, i) => ({ ...e, i })), ...capChords(w)]) {
    const bank = edge.i !== undefined && kinds ? kinds[edge.i] ?? 'wall' : 'wall';
    const h = copingHeight(edge);
    const len = Math.hypot(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
    const n = Math.max(1, Math.ceil(len / piece));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const a = [edge.a[0] + (edge.b[0] - edge.a[0]) * t0, edge.a[1] + (edge.b[1] - edge.a[1]) * t0];
      const b = [edge.a[0] + (edge.b[0] - edge.a[0]) * t1, edge.a[1] + (edge.b[1] - edge.a[1]) * t1];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const probe = [m[0] + edge.nx * 0.3, m[1] + edge.nz * 0.3];
      if (isWet(probe)) continue;
      out.push({ w, a, b, nx: edge.nx, nz: edge.nz, h, bridge: bridges.some((br) => onBridge(m, br)), bank, edge: edge.i ?? -1 });
    }
  }
  return out;
}

/**
 * Ontdubbel muurstukken van verschillende wateren die (bijna) op elkaar liggen: twee overlappende waterpolygonen
 * (BGT-water onder de museumeilanden, naast elkaar liggende vlakken) geven anders twee muren in hetzelfde vlak =
 * z-fighting. Eerste stuk wint; een later stuk dat parallel, binnen `tol` m dwars en met dezelfde normaal ligt
 * wordt ingekort tot het deel dat nog niet gedekt is (< `minLen` m over = weg). Stukken van hetzelfde water
 * en stukken met een andere oeversoort worden nooit samengevoegd.
 */
export function dedupeWallPieces(pieces, tol = 0.45, minLen = 0.15) {
  const CELL = 4, grid = new Map(), out = [];
  const key = (cx, cz) => cx + ',' + cz;
  const cells = (p) => {
    const x0 = Math.floor(Math.min(p.a[0], p.b[0]) / CELL), x1 = Math.floor(Math.max(p.a[0], p.b[0]) / CELL);
    const z0 = Math.floor(Math.min(p.a[1], p.b[1]) / CELL), z1 = Math.floor(Math.max(p.a[1], p.b[1]) / CELL);
    const r = [];
    for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) r.push(key(x, z));
    return r;
  };
  for (const p of pieces) {
    let cur = p;
    const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
    if (L > 1e-6) {
      const dx = (p.b[0] - p.a[0]) / L, dz = (p.b[1] - p.a[1]) / L;
      const covered = [], seen = new Set();
      for (const c of cells(p)) for (const k of grid.get(c) ?? []) {
        if (seen.has(k)) continue;
        seen.add(k);
        if (k.w === p.w || k.bank !== p.bank || k.nx * p.nx + k.nz * p.nz < 0.9) continue;
        const perp = (q) => -(q[0] - p.a[0]) * dz + (q[1] - p.a[1]) * dx, al = (q) => (q[0] - p.a[0]) * dx + (q[1] - p.a[1]) * dz;
        const d1 = perp(k.a), d2 = perp(k.b);
        if (Math.abs(d1) > tol || Math.abs(d2) > tol) continue;
        const t0 = Math.max(0, Math.min(al(k.a), al(k.b))), t1 = Math.min(L, Math.max(al(k.a), al(k.b)));
        if (t1 - t0 > 1e-6) covered.push([t0, t1]);
      }
      if (covered.length) {
        covered.sort((u, v) => u[0] - v[0]);
        let best = null, pos = 0;
        const gap = (g0, g1) => { if (g1 - g0 >= minLen && (!best || g1 - g0 > best[1] - best[0])) best = [g0, g1]; };
        for (const [t0, t1] of covered) { if (t0 > pos) gap(pos, t0); pos = Math.max(pos, t1); }
        if (pos < L) gap(pos, L);
        if (!best) continue;
        if (best[0] > 1e-6 || best[1] < L - 1e-6) {
          cur = { ...p, a: [p.a[0] + dx * best[0], p.a[1] + dz * best[0]], b: [p.a[0] + dx * best[1], p.a[1] + dz * best[1]] };
        }
      }
    }
    out.push(cur);
    for (const c of cells(cur)) { if (!grid.has(c)) grid.set(c, []); grid.get(c).push(cur); }
  }
  return out;
}

/** Ligt een hoekpunt van ring in water? (gebouwen die de gracht raken: grond eronder niet uitsparen) */
export function overlapsWater(ring, waters) {
  return ring.some((p) => waters.some((w) => inWater(p, w)));
}

// --- oevertype, trappen, bolders, hekken (deterministisch, pure helpers) ---

/** Breedte (m) van een talud (grasoever, ~1:1,5 bij 2 m peilverschil). */
export const TALUD_W = 3;

/** Deterministische hash (0..1) van een punt; zelfde punt → zelfde waarde. */
export function hash01(x, z, salt = 0) {
  let h = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ Math.imul(salt + 1, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/**
 * Oevertype per kadestrook van water w (zelfde volgorde als quayEdges(w)): 'talud' of 'wall'.
 * Bron: `w.banks` (AHN, build-city: 't' talud, 'w' muur, '?' onbekend); anders de heuristiek: talud als de
 * landzijde (3 m landinwaarts) groen is. Nooit een talud waar binnen TALUD_W + 1 m een weg/pad of pand ligt
 * (een oever mag niets ondergraven).
 * ctx: { inGreen(x, z), nearPaved(x, z, r), inBuilding(x, z) }
 */
export function bankKinds(w, edges, ctx = {}) {
  const kinds = rawBankKinds(w, edges, ctx);
  // losse snippers talud (< TALUD_MIN m achter elkaar) worden muur: geen groene vlekjes in een kademuur
  const seqs = w.polygon ? [edges.map((_, i) => i)] : [0, 1].map((par) => edges.map((_, i) => i).filter((i) => i % 2 === par));
  const len = (i) => Math.hypot(edges[i].b[0] - edges[i].a[0], edges[i].b[1] - edges[i].a[1]);
  for (const seq of seqs) {
    for (let k = 0; k < seq.length;) {
      if (kinds[seq[k]] !== 'talud') { k++; continue; }
      let j = k, total = 0;
      while (j < seq.length && kinds[seq[j]] === 'talud') total += len(seq[j++]);
      if (total < TALUD_MIN && !(k === 0 && j === seq.length)) for (let m = k; m < j; m++) kinds[seq[m]] = 'wall';
      k = j;
    }
  }
  return kinds;
}
/** Kortste aaneengesloten talud (m). */
export const TALUD_MIN = 8;

function rawBankKinds(w, edges, ctx) {
  const grass = !!ctx.grassBank?.(w); // parkgracht (Noorderplantsoen): gras tot aan het water, ook naast een pad
  return edges.map((e, i) => {
    if (grass) {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2;
      return len >= 1 && !ctx.inBuilding?.(mx + e.nx * 0.5, mz + e.nz * 0.5) && !ctx.nearPaved?.(mx + e.nx * 0.5, mz + e.nz * 0.5, 0.3) ? 'talud' : 'wall';
    }
    const code = w.banks?.[i];
    const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
    const probes = [0.2, 0.5, 0.8].map((t) => [e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t]);
    const blocked = probes.some(([x, z]) => {
      for (const d of [0.5, TALUD_W / 2, TALUD_W + 0.5]) {
        const px = x + e.nx * d, pz = z + e.nz * d;
        if (ctx.nearPaved?.(px, pz, 1) || ctx.inBuilding?.(px, pz)) return true;
      }
      return false;
    });
    if (blocked || len < 1) return 'wall';
    if (code === 't') return 'talud';
    if (code === 'w') return 'wall';
    const green = probes.filter(([x, z]) => ctx.inGreen?.(x + e.nx * 3, z + e.nz * 3)).length;
    return green >= 2 ? 'talud' : 'wall';
  });
}

/**
 * Punten om de `spacing` m langs strook e (vanaf `offset` m), met t (0..1) en de positie: voor bolders en ringen.
 * Deterministisch: de fase volgt uit de wereldpositie, zodat aangrenzende stroken niet allemaal op 0 beginnen.
 */
export function alongEdge(e, spacing, offset = 0) {
  const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
  if (len < 0.5) return [];
  const phase = (offset + hash01(e.a[0], e.a[1], 7) * spacing) % spacing;
  const out = [];
  for (let s = phase; s < len - 0.3; s += spacing) {
    const t = s / len;
    out.push({ t, x: e.a[0] + (e.b[0] - e.a[0]) * t, z: e.a[1] + (e.b[1] - e.a[1]) * t });
  }
  return out;
}

/**
 * Trap naar het water op strook e? Lange rechte muurstroken (≥ 10 m), ongeveer één op de 90 m kade, niet bij een
 * brug (kant: `nearBridge(x, z)`). Geeft { x, z, t } (midden van de trap) of null.
 */
export function stairSpot(e, nearBridge = () => false) {
  const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
  if (len < 10) return null;
  if (hash01(e.a[0], e.a[1], 3) > len / 90) return null;
  const t = 0.3 + 0.4 * hash01(e.b[0], e.b[1], 5);
  const x = e.a[0] + (e.b[0] - e.a[0]) * t, z = e.a[1] + (e.b[1] - e.a[1]) * t;
  if (nearBridge(x, z)) return null;
  return { x, z, t };
}
