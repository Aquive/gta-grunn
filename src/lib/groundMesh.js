// Grondvlakken (BGT, src/lib/bgt.js) → vlakke driehoeksbuffers per materiaalsleutel. Puur (alleen ShapeUtils van three).
import { ShapeUtils, Vector2 } from 'three';

/**
 * items: [{cls, rings}] (buitenring + gaten, lokale meters). Opties:
 *  keyOf(cls)    → materiaalsleutel (vlakken met dezelfde sleutel komen in één buffer),
 *  heightOf(cls) → y (m),
 *  colorOf(cls, surf) → [r, g, b] (surf = fysiek voorkomen, bv. 'gebakken klinkers').
 * Geeft Map(sleutel → { position: Float32Array, color: Float32Array, uv: Float32Array, count }) met
 * non-indexed driehoeken, normaal omhoog (winding tegen de klok in van boven), uv = (x, z) in meters.
 */
export function groundBuffers(items, { keyOf, heightOf, colorOf }) {
  const acc = new Map();
  const colors = new Map();
  for (const it of items) {
    const key = keyOf(it.cls);
    if (key == null) continue;
    const y = heightOf(it.cls);
    const ck = `${it.cls}|${it.surf ?? ''}`;
    let col = colors.get(ck);
    if (!col) { col = colorOf(it.cls, it.surf ?? ''); colors.set(ck, col); }
    const contour = it.rings[0].map(([x, z]) => new Vector2(x, z));
    const holes = it.rings.slice(1).map((r) => r.map(([x, z]) => new Vector2(x, z)));
    let faces;
    try { faces = ShapeUtils.triangulateShape(contour, holes); } catch { continue; }
    if (!faces.length) continue;
    const pts = [...contour, ...holes.flat()];
    let a = acc.get(key);
    if (!a) { a = { pos: [], col: [] }; acc.set(key, a); }
    for (const [i, j, k] of faces) {
      const p = pts[i], q = pts[j], r = pts[k];
      // omhoog gericht: (q − p) × (r − p) heeft positieve y als (dz1·dx2 − dx1·dz2) > 0
      const up = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y) > 0;
      const tri = up ? [p, q, r] : [p, r, q];
      for (const v of tri) { a.pos.push(v.x, y, v.y); a.col.push(col[0], col[1], col[2]); }
    }
  }
  const out = new Map();
  for (const [key, a] of acc) {
    const n = a.pos.length / 3;
    const uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = a.pos[i * 3]; uv[i * 2 + 1] = a.pos[i * 3 + 2]; }
    out.set(key, { position: new Float32Array(a.pos), color: new Float32Array(a.col), uv, count: n });
  }
  return out;
}
