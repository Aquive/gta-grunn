// Ruimtelijke cellen (x/z-raster) voor het opknippen van stadsbrede meshes, zodat culling per cel werkt
// (src/cellCull.js). Pure logica: geen three.

/** Celsleutel (geheel getal) voor punt (x, z) bij celmaat `size` (m). Werkt voor |x|, |z| < size·32768. */
export function cellKey(x, z, size) {
  const cx = Math.floor(x / size) + 32768, cz = Math.floor(z / size) + 32768;
  return cx * 65536 + cz;
}

/** Midden (x, z) van de cel met sleutel `key`. */
export function cellCenter(key, size) {
  const cx = Math.floor(key / 65536) - 32768, cz = (key % 65536) - 32768;
  return [(cx + 0.5) * size, (cz + 0.5) * size];
}

/**
 * Driehoeken per cel op hun zwaartepunt (x/z).
 * @param {ArrayLike<number>} pos  posities (xyz per vertex)
 * @param {ArrayLike<number>|null} index  index (3 per driehoek) of null (niet-geïndexeerd)
 * @param {number} size  celmaat in meters
 * @returns {Map<number, number[]>} celsleutel → driehoeknummers (oplopend)
 */
export function partitionTriangles(pos, index, size) {
  const nTri = index ? Math.floor(index.length / 3) : Math.floor(pos.length / 9);
  const cells = new Map();
  for (let t = 0; t < nTri; t++) {
    const a = index ? index[t * 3] : t * 3, b = index ? index[t * 3 + 1] : t * 3 + 1, c = index ? index[t * 3 + 2] : t * 3 + 2;
    const x = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, z = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const k = cellKey(x, z, size);
    let list = cells.get(k);
    if (!list) cells.set(k, (list = []));
    list.push(t);
  }
  return cells;
}

/**
 * Vertexlijst en nieuwe index voor een deel van de driehoeken (geïndexeerde bron): elke gebruikte vertex één keer,
 * in volgorde van eerste gebruik.
 * @param {ArrayLike<number>} index  bronindex
 * @param {number[]} tris  driehoeknummers
 * @param {Int32Array} remap  werkbuffer (lengte = aantal bronvertices, gevuld met -1; wordt teruggezet)
 * @returns {{ verts: Uint32Array, index: Uint32Array }}
 */
export function compactTriangles(index, tris, remap) {
  const verts = [], out = new Uint32Array(tris.length * 3);
  for (let i = 0; i < tris.length; i++) {
    for (let k = 0; k < 3; k++) {
      const v = index[tris[i] * 3 + k];
      let n = remap[v];
      if (n < 0) { n = remap[v] = verts.length; verts.push(v); }
      out[i * 3 + k] = n;
    }
  }
  for (const v of verts) remap[v] = -1;
  return { verts: Uint32Array.from(verts), index: out };
}

/**
 * Instances gesorteerd op cel, zodat elke cel een aaneengesloten reeks is.
 * @param {ArrayLike<number>} xz  x, z per instance (2 per instance)
 * @param {number} size  celmaat
 * @returns {{ order: Uint32Array, pos: Uint32Array, cells: { key: number, start: number, end: number }[] }}
 *   order[k] = oorspronkelijke instance op plek k; pos[i] = plek van instance i; cel = plekken [start, end)
 */
export function sortByCell(xz, size) {
  const n = Math.floor(xz.length / 2);
  const keys = new Float64Array(n);
  for (let i = 0; i < n; i++) keys[i] = cellKey(xz[i * 2], xz[i * 2 + 1], size);
  const order = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => keys[a] - keys[b] || a - b);
  const pos = new Uint32Array(n), cells = [];
  for (let k = 0; k < n; k++) {
    pos[order[k]] = k;
    const key = keys[order[k]];
    if (!cells.length || cells[cells.length - 1].key !== key) cells.push({ key, start: k, end: k + 1 });
    else cells[cells.length - 1].end = k + 1;
  }
  return { order, pos, cells };
}
