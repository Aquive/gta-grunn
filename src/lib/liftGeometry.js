// Geometrie op het hoogteveld leggen (pure functies op platte arrays, geen three).
// Driehoeken die een oprit-zone raken worden gehalveerd (4-deling) tot hun horizontale randen ≤ maxEdge m zijn;
// daarna krijgt elke vertex y += lift(x, z). Alle overige attributen (uv, kleur, normaal, eigen attributen)
// worden lineair geïnterpoleerd. Driehoeken buiten de zones blijven exact zoals ze waren.

/**
 * @param {Float32Array|number[]} pos  non-indexed posities (xyz per vertex, 3 vertices per driehoek)
 * @param {Record<string, {array: ArrayLike<number>, itemSize: number}>} attrs  overige attributen (zelfde vertexvolgorde)
 * @param {(x: number, z: number) => number} lift
 * @param {(minX: number, maxX: number, minZ: number, maxZ: number) => boolean} touches  raakt dit bbox een zone?
 * @param {number} maxEdge
 * @returns {{ pos, attrs, changed: boolean }}  changed = false: niets geraakt, de invoer komt ongewijzigd terug
 */
export function liftTriangles(pos, attrs, lift, touches, maxEdge = 2) {
  const names = Object.keys(attrs);
  const nTri = pos.length / 9;
  const hit = new Uint8Array(nTri);
  let any = false;
  for (let t = 0; t < nTri; t++) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let k = 0; k < 3; k++) {
      const x = pos[t * 9 + k * 3], z = pos[t * 9 + k * 3 + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    if (touches(minX, maxX, minZ, maxZ)) { hit[t] = 1; any = true; }
  }
  if (!any) return { pos, attrs, changed: false };
  const outPos = [];
  const outAttr = Object.fromEntries(names.map((n) => [n, []]));
  const m2 = maxEdge * maxEdge;
  // vertex = { p: [x,y,z], a: {name: [..]} }
  const vert = (t, k) => {
    const i = t * 3 + k;
    const v = { p: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], a: {} };
    for (const n of names) { const { array, itemSize } = attrs[n]; v.a[n] = Array.from({ length: itemSize }, (_, j) => array[i * itemSize + j]); }
    return v;
  };
  const mid = (u, v) => ({
    p: [(u.p[0] + v.p[0]) / 2, (u.p[1] + v.p[1]) / 2, (u.p[2] + v.p[2]) / 2],
    a: Object.fromEntries(names.map((n) => [n, u.a[n].map((x, j) => (x + v.a[n][j]) / 2)])),
  });
  const h2 = (u, v) => (u.p[0] - v.p[0]) ** 2 + (u.p[2] - v.p[2]) ** 2;
  const emit = (v) => {
    outPos.push(v.p[0], v.p[1] + lift(v.p[0], v.p[2]), v.p[2]);
    for (const n of names) outAttr[n].push(...v.a[n]);
  };
  const split = (a, b, c, depth) => {
    if (depth < 12 && (h2(a, b) > m2 || h2(b, c) > m2 || h2(c, a) > m2)) {
      const minX = Math.min(a.p[0], b.p[0], c.p[0]), maxX = Math.max(a.p[0], b.p[0], c.p[0]);
      const minZ = Math.min(a.p[2], b.p[2], c.p[2]), maxZ = Math.max(a.p[2], b.p[2], c.p[2]);
      if (touches(minX, maxX, minZ, maxZ)) {
        const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        split(a, ab, ca, depth + 1); split(ab, b, bc, depth + 1); split(ca, bc, c, depth + 1); split(ab, bc, ca, depth + 1);
        return;
      }
    }
    emit(a); emit(b); emit(c);
  };
  // Ongeraakte driehoeken worden als aaneengesloten blokken uit de invoer gekopieerd (geen push per getal);
  // onderverdeelde driehoeken komen uit outPos/outAttr. chunks: [bron, van, tot] in driehoeken, of null = gesplitst deel.
  const chunks = [];
  for (let t = 0; t < nTri;) {
    if (!hit[t]) {
      const t0 = t;
      while (t < nTri && !hit[t]) t++;
      chunks.push([t0, t]);
    } else {
      const p0 = outPos.length, a0 = names.map((n) => outAttr[n].length);
      while (t < nTri && hit[t]) { split(vert(t, 0), vert(t, 1), vert(t, 2), 0); t++; }
      chunks.push({ p0, p1: outPos.length, a0, a1: names.map((n) => outAttr[n].length) });
    }
  }
  const assemble = (src, gen, per, from, to) => {
    let len = 0;
    for (const c of chunks) len += Array.isArray(c) ? (c[1] - c[0]) * per : to(c) - from(c);
    const out = new Float32Array(len);
    let o = 0;
    for (const c of chunks) {
      if (Array.isArray(c)) {
        const a = c[0] * per, b = c[1] * per;
        if (ArrayBuffer.isView(src)) out.set(src.subarray(a, b), o); else for (let k = a; k < b; k++) out[o + k - a] = src[k];
        o += b - a;
      } else {
        const a = from(c), b = to(c);
        for (let k = a; k < b; k++) out[o + k - a] = gen[k];
        o += b - a;
      }
    }
    return out;
  };
  return {
    pos: assemble(pos, outPos, 9, (c) => c.p0, (c) => c.p1),
    attrs: Object.fromEntries(names.map((n, j) => [n, {
      array: assemble(attrs[n].array, outAttr[n], 3 * attrs[n].itemSize, (c) => c.a0[j], (c) => c.a1[j]),
      itemSize: attrs[n].itemSize,
    }])),
    changed: true,
  };
}

/**
 * Normalen van opgetilde, (bijna) horizontale driehoeken gelijkzetten aan hun vlaknormaal, zodat de belichting de
 * helling volgt. Alleen driehoeken waarvan alle normalen omhoog wezen (ny > 0,98) worden aangepast.
 */
export function slopeNormals(pos, normal) {
  for (let t = 0; t < pos.length; t += 9) {
    if (normal[t + 1] < 0.98 || normal[t + 4] < 0.98 || normal[t + 7] < 0.98) continue;
    const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2];
    const vx = pos[t + 6] - pos[t], vy = pos[t + 7] - pos[t + 1], vz = pos[t + 8] - pos[t + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (!l) continue;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    for (let k = 0; k < 9; k += 3) { normal[t + k] = nx / l; normal[t + k + 1] = ny / l; normal[t + k + 2] = nz / l; }
  }
  return normal;
}
