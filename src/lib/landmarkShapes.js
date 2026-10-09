// Pure hulpfuncties voor de handgemaakte landmarks rond de Grote Markt (Martinitoren, Martinikerk, Stadhuis).

/**
 * Hoofdassen van een (bijna) rechthoekige footprint. De richting komt uit alle zijden samen, gewogen naar lengte
 * en modulo 90° (hoek ×4), zodat een kartelrand van korte BAG-zijden de as niet laat verspringen. Daarna de bbox
 * in dat assenstelsel. Conventie als orientedBox: lokaal u = x·cos θ + z·sin θ, v = −x·sin θ + z·cos θ; lengteas
 * (u) is de langste afmeting.
 */
export function principalFrame(ring) {
  let sx = 0, sy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const dx = ring[i + 1][0] - ring[i][0], dz = ring[i + 1][1] - ring[i][1];
    const len = Math.hypot(dx, dz);
    if (len < 1e-9) continue;
    const a = 4 * Math.atan2(dz, dx);
    sx += len * Math.cos(a); sy += len * Math.sin(a);
  }
  let theta = Math.atan2(sy, sx) / 4;
  const box = (th) => {
    const c = Math.cos(th), s = Math.sin(th);
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [x, z] of ring) {
      const u = x * c + z * s, v = -x * s + z * c;
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
    return { theta: th, cx: cu * c - cv * s, cz: cu * s + cv * c, length: maxU - minU, width: maxV - minV };
  };
  let f = box(theta);
  if (f.width > f.length) { theta += Math.PI / 2; f = box(theta); }
  return f;
}

/** Wereld (x, z) → lokaal [u, v] t.o.v. het midden van frame f. */
export function toLocal(f, x, z) {
  const c = Math.cos(f.theta), s = Math.sin(f.theta), dx = x - f.cx, dz = z - f.cz;
  return [dx * c + dz * s, -dx * s + dz * c];
}
/** Lokaal (u, v) → wereld [x, z]. */
export function toWorld(f, u, v) {
  const c = Math.cos(f.theta), s = Math.sin(f.theta);
  return [f.cx + u * c - v * s, f.cz + u * s + v * c];
}

/** Sutherland–Hodgman tegen het halfvlak x ≥ x0 (`above`) of x ≤ x0. Gesloten ring, of [] als er niets overblijft. */
export function clipRingX(ring, x0, above) {
  const inside = (p) => (above ? p[0] >= x0 : p[0] <= x0);
  const pts = ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? ring.slice(0, -1) : ring;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const t = (x0 - a[0]) / (b[0] - a[0]);
      out.push([x0, a[1] + t * (b[1] - a[1])]);
    }
  }
  if (out.length < 3) return [];
  return [...out, out[0]];
}

/** Gelijke traveeën over `len` m, zo dicht mogelijk bij `target` m breed (minstens één). */
export function bays(len, target) {
  const n = Math.max(1, Math.round(len / target));
  return { n, w: Math.round((len / n) * 100) / 100 };
}

/**
 * Shelf-packer voor de textuuratlas: cellen {id, w, h} in px, aflopend op hoogte in rijen van `width` px breed,
 * `gutter` px ertussen. Hoogte naar boven afgerond op een macht van 2. → { rects: {id: {x, y, w, h}}, height }.
 */
export function packAtlas(cells, width, gutter) {
  const sorted = [...cells].sort((a, b) => b.h - a.h || b.w - a.w);
  const rects = {};
  let x = gutter, y = gutter, rowH = 0;
  for (const c of sorted) {
    if (c.w + 2 * gutter > width) throw new Error(`atlascel ${c.id} (${c.w} px) breder dan de atlas (${width} px)`);
    if (x + c.w + gutter > width) { x = gutter; y += rowH + gutter; rowH = 0; }
    rects[c.id] = { x, y, w: c.w, h: c.h };
    x += c.w + gutter;
    rowH = Math.max(rowH, c.h);
  }
  const used = y + rowH + gutter;
  let height = 1;
  while (height < used) height *= 2;
  return { rects, height };
}

/**
 * Martinitoren (96,8 m): zes geledingen met afnemende breedte. De onderste drie baksteen met natuurstenen banden,
 * de bovenste drie lichte (Bentheimer) zandsteen; de vijfde en zesde zijn achthoekige open lantaarns. Breedte `w`
 * in m (bij achthoeken over de platte zijden). Hoogtes geschat op de verhoudingen van het silhouet.
 */
export const MARTINI_TIERS = [
  { y0: 0, y1: 18, w: 15, shape: 'square', mat: 'brick' }, // voet met portaal naar de Grote Markt
  { y0: 18, y1: 33, w: 14.2, shape: 'square', mat: 'brick' }, // spitsboognissen
  { y0: 33, y1: 51, w: 13.4, shape: 'square', mat: 'brick' }, // galmgaten + uurwerk
  { y0: 51, y1: 64, w: 11.2, shape: 'square', mat: 'stone' }, // open galmgaten, hoekpinakels
  { y0: 64, y1: 75, w: 9.2, shape: 'octagon', mat: 'stone' }, // open lantaarn
  { y0: 75, y1: 83, w: 6.6, shape: 'octagon', mat: 'stone' }, // kleine lantaarn
];
/** Koperen koepel, lantaarntje en windvaan (paard) boven de zesde geleding. */
export const MARTINI_CROWN = { dome: [83, 89.5], lantern: [89.5, 92.5], spire: [92.5, 95.5], vane: [95.5, 97] };
export const MARTINI_HEIGHT = MARTINI_CROWN.vane[1];
