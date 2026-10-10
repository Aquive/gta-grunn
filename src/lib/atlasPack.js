// Atlas-packing (planken, deterministisch) en schaalkeuze binnen een maximum aantal atlassen (puur).

/**
 * Pak rechthoeken [{key, w, h}] in vierkante atlassen van `size` px met `pad` px rand. Sortering: hoogte aflopend, dan breedte, dan key.
 * @returns {{atlases: number, placements: Map<key, {atlas, x, y, w, h}>}} (x, y = linksboven van de inhoud, zonder pad)
 */
export function packShelves(rects, size = 2048, pad = 2) {
  const sorted = [...rects].sort((a, b) => b.h - a.h || b.w - a.w || String(a.key).localeCompare(String(b.key)));
  const placements = new Map();
  let atlas = 0, x = 0, y = 0, shelfH = 0;
  for (const r of sorted) {
    const w = r.w + 2 * pad, h = r.h + 2 * pad;
    if (w > size || h > size) throw new Error(`rechthoek ${r.key} (${r.w}x${r.h}) past niet in ${size}`);
    if (x + w > size) { x = 0; y += shelfH; shelfH = 0; }
    if (y + h > size) { atlas++; x = 0; y = 0; shelfH = 0; }
    placements.set(r.key, { atlas, x: x + pad, y: y + pad, w: r.w, h: r.h });
    x += w; shelfH = Math.max(shelfH, h);
  }
  return { atlases: rects.length ? atlas + 1 : 0, placements };
}

/**
 * Grootste schaal (≤ 1, stappen van 0,9×) waarbij de rechthoeken [{key, w, h}] in ≤ maxAtlases atlassen passen.
 * Retourneert {scale, rects (geschaald, ≥ 4 px), packed}.
 */
export function fitScale(rects, { size = 2048, pad = 2, maxAtlases = 12, minScale = 0.05 } = {}) {
  for (let s = 1; s >= minScale; s *= 0.9) {
    const scaled = rects.map((r) => ({ key: r.key, w: Math.max(4, Math.min(size - 2 * pad, Math.round(r.w * s))), h: Math.max(4, Math.min(size - 2 * pad, Math.round(r.h * s))) }));
    const packed = packShelves(scaled, size, pad);
    if (packed.atlases <= maxAtlases) return { scale: s, rects: scaled, packed };
  }
  throw new Error('past niet, ook niet op minimale schaal');
}
