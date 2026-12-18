/**
 * Uitsteeksel van de echte gevelgeometrie vóór een bord: muurstukken van (buur)panden die verder naar voren staan dan
 * de footprint-zijde (erkers, vooruitspringende buurpanden) verbergen een bord dat vlak op de footprint-lijn staat.
 * Puur (geen THREE/DOM): segmenten {ax,az,bx,bz,y0,y1} in meters.
 */
export const REACH_FRONT = 2.0; // m: verder vooruit is het de overkant van de straat, geen uitsteeksel van dit gevelvlak
export const MAX_FRONT = 0.2; // m: bord hangt max. SIGN_OFFSET (0,15) + 0,2 = 0,35 m vóór zijn eigen gevelvlak; meer zou zweven
export const SHRINK = [1, 0.75, 0.55]; // breedtefactoren die we proberen als schuiven niet helpt
export const MIN_SHRUNK_W = 1.0;
const CELL = 8;
const key = (i, j) => i * 100003 + j;

/** Verticale muurstukken uit buildings.bin-driehoeken (Int16, 9 per driehoek) van alle panden met wallStart/wallCount. */
export function wallSegments(positions, buildings, scale) {
  const out = [];
  for (const b of buildings) {
    if (b.wallStart == null) continue;
    for (let i = b.wallStart; i < b.wallStart + b.wallCount; i += 9) {
      const p = [0, 3, 6].map((o) => [positions[i + o] * scale, positions[i + o + 1] * scale, positions[i + o + 2] * scale]);
      const d = (u, v) => Math.hypot(u[0] - v[0], u[2] - v[2]);
      let a = null, c = null;
      for (let u = 0; u < 3; u++) for (let v = u + 1; v < 3; v++) if (d(p[u], p[v]) > 0.05 && (!a || d(p[u], p[v]) > d(a, c))) { a = p[u]; c = p[v]; }
      if (!a) continue;
      // verticaal: het derde punt valt (in plan) op de lijn a-c
      const e = p.find((q) => q !== a && q !== c);
      const len = d(a, c);
      if (Math.abs((c[0] - a[0]) * (e[2] - a[2]) - (c[2] - a[2]) * (e[0] - a[0])) / len > 0.05) continue;
      out.push({ ax: a[0], az: a[2], bx: c[0], bz: c[2], y0: Math.min(p[0][1], p[1][1], p[2][1]), y1: Math.max(p[0][1], p[1][1], p[2][1]) });
    }
  }
  return out;
}

/** Halve cilinder (erker) als veelhoekige segmenten: middelpunt, buitennormaal, straal, y-bereik. */
export function bulgeSegments(cx, cz, nx, nz, r, y0, y1, n = 8) {
  const tx = -nz, tz = nx, out = [];
  const pt = (k) => { const a = (k / n) * Math.PI; return [cx + tx * Math.cos(a) * r + nx * Math.sin(a) * r, cz + tz * Math.cos(a) * r + nz * Math.sin(a) * r]; };
  for (let k = 0; k < n; k++) { const [ax, az] = pt(k), [bx, bz] = pt(k + 1); out.push({ ax, az, bx, bz, y0, y1 }); }
  return out;
}

export function createSegmentIndex(segments) {
  const cells = new Map();
  for (const s of segments) {
    const i0 = Math.floor(Math.min(s.ax, s.bx) / CELL), i1 = Math.floor(Math.max(s.ax, s.bx) / CELL);
    const j0 = Math.floor(Math.min(s.az, s.bz) / CELL), j1 = Math.floor(Math.max(s.az, s.bz) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = key(i, j);
      (cells.get(k) ?? cells.set(k, []).get(k)).push(s);
    }
  }
  return cells;
}

/**
 * Grootste afstand (m) waarmee muurstukken binnen het bord (langs de gevel ±half, hoogte y0..y1) vóór de lijn
 * door (x,z) met normaal (nx,nz) staan; 0 als er niets voor staat. Stukken die ≤ tol voor de lijn liggen
 * (de eigen muur, 4 cm kwantisatie) tellen niet.
 */
export function frontAt(index, { x, z, nx, nz, half, y0, y1 }, tol = 0.06) {
  const tx = -nz, tz = nx;
  const reach = half + 1;
  let best = 0;
  const seen = new Set();
  for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
    for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
      for (const s of index.get(key(i, j)) ?? []) {
        if (seen.has(s)) continue;
        seen.add(s);
        if (s.y1 <= y0 || s.y0 >= y1) continue;
        let a0 = (s.ax - x) * tx + (s.az - z) * tz, d0 = (s.ax - x) * nx + (s.az - z) * nz;
        let a1 = (s.bx - x) * tx + (s.bz - z) * tz, d1 = (s.bx - x) * nx + (s.bz - z) * nz;
        if (a0 > a1) { [a0, a1] = [a1, a0]; [d0, d1] = [d1, d0]; }
        const lo = Math.max(a0, -half), hi = Math.min(a1, half);
        if (hi <= lo || a1 - a0 < 1e-9) continue; // loodrecht op de gevel of buiten het bord
        const f = (a) => d0 + ((d1 - d0) * (a - a0)) / (a1 - a0);
        const m = Math.max(f(lo), f(hi));
        if (m > tol && m <= REACH_FRONT && m > best) best = m;
      }
    }
  }
  return best;
}

/**
 * Plaatst een bord vóór het voorste muurvlak. Volgorde: kandidaten langs de gevel (voorkeur, ±0,5, ±1, …) binnen het
 * segment (marge 0,2 m) op volle breedte; lukt dat niet, dan op 75 % en 55 % van de breedte (min. 1 m). Eerste kandidaat
 * met uitsteeksel ≤ MAX_FRONT wint. -> {along, lift, front, w} (lift = extra afstand vóór SIGN_OFFSET, gelijk aan het
 * uitsteeksel) of null als overal geblokkeerd.
 * `base` = {x,z,nx,nz,tx,tz}: midden van de footprint-zijde.
 */
export function liftSign(index, base, { w, y0, y1, edgeLen, alongPref = 0, blade = false, maxFront = MAX_FRONT }) {
  for (const k of blade ? [1] : SHRINK) {
    const wk = w * k;
    if (k < 1 && wk < MIN_SHRUNK_W) break;
    const half = blade ? 0.1 : wk / 2;
    const room = Math.max(0, edgeLen / 2 - 0.2 - half);
    const clamp = (a) => Math.max(-room, Math.min(room, a));
    const cands = [clamp(alongPref)];
    for (let i = 1, n = Math.ceil((2 * room + Math.abs(alongPref)) / 0.5); i <= n; i++) cands.push(clamp(alongPref + i * 0.5), clamp(alongPref - i * 0.5));
    const tried = new Set();
    for (const along of cands) {
      if (tried.has(along)) continue;
      tried.add(along);
      const front = frontAt(index, { x: base.x + base.tx * along, z: base.z + base.tz * along, nx: base.nx, nz: base.nz, half, y0, y1 });
      if (front <= maxFront) return { along, lift: front, front, w: wk };
    }
  }
  return null;
}
