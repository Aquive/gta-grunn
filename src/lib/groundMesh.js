// Grondvlakken (BGT, src/lib/bgt.js) → vlakke driehoeksbuffers per materiaalsleutel. Puur (alleen ShapeUtils van three).
import { ShapeUtils, Vector2 } from 'three';

/**
 * items: [{cls, rings}] (buitenring + gaten, lokale meters). Opties (het vlak zelf komt steeds als laatste argument mee):
 *  keyOf(cls, it)    → materiaalsleutel (vlakken met dezelfde sleutel komen in één buffer),
 *  heightOf(cls, it) → y (m),
 *  colorOf(cls, surf, it) → [r, g, b] (surf = fysiek voorkomen, bv. 'gebakken klinkers'),
 *  kindOf(cls, it)   → optioneel getal per vertex (attribuut `kind`, bv. de grassoort-index voor grass.js),
 *  frameOf(it)       → optioneel straatframe [dx, dz, ox, oz]: uv = (p·d, (p − o)·n) met n = (−dz, dx).
 * Geeft Map(sleutel → { position, color, kind, uv (Float32Array's), count }) met
 * non-indexed driehoeken, normaal omhoog (winding tegen de klok in van boven), uv in meters (standaard (x, z)).
 */
export function groundBuffers(items, { keyOf, heightOf, colorOf, kindOf = () => 0, frameOf = () => null }) {
  const acc = new Map();
  const colors = new Map();
  for (const it of items) {
    const key = keyOf(it.cls, it);
    if (key == null) continue;
    const y = heightOf(it.cls, it);
    const ck = `${it.cls}|${it.surf ?? ''}|${it.mat ?? ''}`;
    let col = colors.get(ck);
    if (!col) { col = colorOf(it.cls, it.surf ?? '', it); colors.set(ck, col); }
    const contour = it.rings[0].map((c) => new Vector2(c[0], c[1]));
    const holes = it.rings.slice(1).map((r) => r.map((c) => new Vector2(c[0], c[1])));
    let faces;
    try { faces = ShapeUtils.triangulateShape(contour, holes); } catch { continue; }
    if (!faces.length) continue;
    const pts = [...contour, ...holes.flat()];
    let a = acc.get(key);
    if (!a) { a = { pos: [], col: [], kind: [], uv: [] }; acc.set(key, a); }
    const kind = kindOf(it.cls, it);
    const f = frameOf(it);
    const emit = (v) => {
      a.pos.push(v.x, y, v.y); a.col.push(col[0], col[1], col[2]); a.kind.push(kind);
      if (f) a.uv.push(v.x * f[0] + v.y * f[1], (v.y - f[3]) * f[0] - (v.x - f[2]) * f[1]);
      else a.uv.push(v.x, v.y);
    };
    for (let t = 0; t < faces.length; t++) {
      const face = faces[t], p = pts[face[0]], q = pts[face[1]], r = pts[face[2]];
      // omhoog gericht: (q − p) × (r − p) heeft positieve y als (dz1·dx2 − dx1·dz2) > 0
      const up = (q.y - p.y) * (r.x - p.x) - (q.x - p.x) * (r.y - p.y) > 0;
      emit(p);
      if (up) { emit(q); emit(r); } else { emit(r); emit(q); }
    }
  }
  const out = new Map();
  for (const [key, a] of acc) {
    const n = a.pos.length / 3;
    out.set(key, { position: new Float32Array(a.pos), color: new Float32Array(a.col), kind: new Float32Array(a.kind), uv: new Float32Array(a.uv), count: n });
  }
  return out;
}
