// Cel-culling voor samengevoegde, niet-geïndexeerde meshes (puur, geen three): items (geometrie-stukken met een plek) worden per cel
// gesorteerd samengevoegd, zodat elke cel één aaneengesloten hoekpuntbereik is. Per frame schrijft `fillIndex` alleen de zichtbare
// cellen in een vaste indexbuffer en `setDrawRange` doet de rest: 1 draw call, maar alleen de driehoeken van zichtbare cellen.

/** Celnummer-sleutel voor (x, z) bij celgrootte `size` (m). */
export const cellKey = (x, z, size) => `${Math.floor(x / size)},${Math.floor(z / size)}`;

/**
 * Volgorde van items per cel. `items`: [{x, z, count}] (count = aantal hoekpunten). Geeft `order` (indices in `items`, per cel
 * gegroepeerd, binnen de cel op oorspronkelijke volgorde) en `cells`: [{key, start, count}] (hoekpuntbereik na samenvoegen in die volgorde).
 */
export function planCells(items, size) {
  const groups = new Map();
  items.forEach((it, i) => { const k = cellKey(it.x, it.z, size); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
  const order = [], cells = [];
  let start = 0;
  for (const [key, list] of groups) {
    let count = 0;
    for (const i of list) { order.push(i); count += items[i].count; }
    cells.push({ key, start, count });
    start += count;
  }
  return { order, cells };
}

/** Schrijft de hoekpuntbereiken van de cellen in `visible` (indices in `cells`) achter elkaar in `index`; geeft het aantal indices. */
export function fillIndex(index, cells, visible) {
  let n = 0;
  for (const ci of visible) {
    const { start, count } = cells[ci];
    for (let k = 0; k < count; k++) index[n++] = start + k;
  }
  return n;
}

/** Gelijke zichtbaarheid? (zelfde cellen in dezelfde volgorde) */
export const sameSet = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Afstand van punt (x, z) tot een rechthoek {minX, maxX, minZ, maxZ} (0 binnenin). */
export function distToBox(b, x, z) {
  const dx = Math.max(b.minX - x, 0, x - b.maxX), dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return Math.hypot(dx, dz);
}
