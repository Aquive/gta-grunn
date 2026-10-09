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
 * `h` = deksteenhoogte van de strook, `bridge` = stuk ligt onder een brug (muur wel, deksteen niet).
 */
export function wallPieces(w, waters, bridges = [], piece = 2) {
  const out = [];
  for (const edge of [...quayEdges(w), ...capChords(w)]) {
    const h = copingHeight(edge);
    const len = Math.hypot(edge.b[0] - edge.a[0], edge.b[1] - edge.a[1]);
    const n = Math.max(1, Math.ceil(len / piece));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const a = [edge.a[0] + (edge.b[0] - edge.a[0]) * t0, edge.a[1] + (edge.b[1] - edge.a[1]) * t0];
      const b = [edge.a[0] + (edge.b[0] - edge.a[0]) * t1, edge.a[1] + (edge.b[1] - edge.a[1]) * t1];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const probe = [m[0] + edge.nx * 0.3, m[1] + edge.nz * 0.3];
      if (waters.some((o) => inWater(probe, o))) continue;
      out.push({ a, b, nx: edge.nx, nz: edge.nz, h, bridge: bridges.some((br) => onBridge(m, br)) });
    }
  }
  return out;
}

/** Ligt een hoekpunt van ring in water? (gebouwen die de gracht raken: grond eronder niet uitsparen) */
export function overlapsWater(ring, waters) {
  return ring.some((p) => waters.some((w) => inWater(p, w)));
}
