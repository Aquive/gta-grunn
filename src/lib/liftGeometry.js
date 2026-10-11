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
 * @param {{ test: Function, edge: number }|null} fine  extra fijne onderverdeling (rand ≤ edge m) voor driehoeken waarvoor
 *   test(minX, maxX, minZ, maxZ) waar is: langs een sprong in het veld (dekrand van een onderdoorgang) blijven zo de
 *   schuine driehoeken smal in plaats van 2 m brede 'vinnen'
 * @returns {{ pos, attrs, changed: boolean }}  changed = false: niets geraakt, de invoer komt ongewijzigd terug
 */
export function liftTriangles(pos, attrs, liftFn, touches, maxEdge = 2, fine = null) {
  const names = Object.keys(attrs);
  const lift = memoXZ(liftFn); // onderverdeelde driehoeken delen hun hoekpunten: elk punt één keer door het veld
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
  // uitvoer in groeiende Float64Array's (zelfde getallen als een gewone array, maar zonder push/boxing)
  const grow = () => ({ a: new Float64Array(4096), n: 0 });
  const outPos = grow();
  const outAttr = Object.fromEntries(names.map((n) => [n, grow()]));
  const outList = names.map((n) => outAttr[n]);
  const m2 = maxEdge * maxEdge, f2 = fine ? fine.edge * fine.edge : Infinity;
  // vertex = array [x, y, z, ...attributen achter elkaar] (offset per naam): geen objecten per hoekpunt
  const offs = [], sizes = [];
  let stride = 3;
  for (const n of names) { offs.push(stride); sizes.push(attrs[n].itemSize); stride += attrs[n].itemSize; }
  const vert = (t, k) => {
    const i = t * 3 + k;
    const v = new Array(stride);
    v[0] = pos[i * 3]; v[1] = pos[i * 3 + 1]; v[2] = pos[i * 3 + 2];
    for (let q = 0; q < names.length; q++) { const { array } = attrs[names[q]], sz = sizes[q]; for (let j = 0; j < sz; j++) v[offs[q] + j] = array[i * sz + j]; }
    return v;
  };
  const mid = (u, v) => {
    const m = new Array(stride);
    for (let j = 0; j < stride; j++) m[j] = (u[j] + v[j]) / 2;
    return m;
  };
  const h2 = (u, v) => (u[0] - v[0]) ** 2 + (u[2] - v[2]) ** 2;
  const room = (buf, k) => { // ruimte voor k getallen (één keer per hoekpunt i.p.v. per getal)
    if (buf.n + k <= buf.a.length) return buf.a;
    let len = buf.a.length * 2;
    while (len < buf.n + k) len *= 2;
    const b = new Float64Array(len); b.set(buf.a); buf.a = b;
    return b;
  };
  const emit = (v) => {
    let a = room(outPos, 3), n = outPos.n;
    a[n] = v[0]; a[n + 1] = v[1] + lift(v[0], v[2]); a[n + 2] = v[2]; outPos.n = n + 3;
    for (let q = 0; q < outList.length; q++) {
      const out = outList[q], sz = sizes[q], o = offs[q];
      a = room(out, sz); n = out.n;
      for (let j = 0; j < sz; j++) a[n + j] = v[o + j];
      out.n = n + sz;
    }
  };
  const split = (a, b, c, depth) => {
    const e2 = Math.max(h2(a, b), h2(b, c), h2(c, a));
    if (depth < 12 && (e2 > m2 || e2 > f2)) {
      const minX = Math.min(a[0], b[0], c[0]), maxX = Math.max(a[0], b[0], c[0]);
      const minZ = Math.min(a[2], b[2], c[2]), maxZ = Math.max(a[2], b[2], c[2]);
      if ((e2 > m2 || fine.test(minX, maxX, minZ, maxZ)) && touches(minX, maxX, minZ, maxZ)) {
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
      const p0 = outPos.n, a0 = outList.map((b) => b.n);
      while (t < nTri && hit[t]) { split(vert(t, 0), vert(t, 1), vert(t, 2), 0); t++; }
      chunks.push({ p0, p1: outPos.n, a0, a1: outList.map((b) => b.n) });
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
    pos: assemble(pos, outPos.a, 9, (c) => c.p0, (c) => c.p1),
    attrs: Object.fromEntries(names.map((n, j) => [n, {
      array: assemble(attrs[n].array, outAttr[n].a, 3 * attrs[n].itemSize, (c) => c.a0[j], (c) => c.a1[j]),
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

/**
 * Staande geometrie (panden, gevel-details) op het oprit-veld zetten, zonder onderverdeling: elke vertex schuift
 * lift(x, z) omhoog, zodat de voet van een gevel de oprit volgt en het pand er niet meer ~1 m in wegzakt. Muren
 * blijven verticaal (x, z ongewijzigd); daken en raamlijnen kantelen mee met de oprit (≤ 5 %, bij het bruggenhoofd
 * vrijwel vlak). Vertices op de voet (y < `base`) zakken `tuck` m onder het veld (max. lift): een lange muur volgt de
 * gebogen oprit als koorde en zou anders een kier boven de grond laten. Muteert `pos` (xyz); geeft het aantal
 * verschoven vertices.
 */
export function liftStanding(pos, liftFn, { base = 0.05, tuck = 0.3 } = {}) {
  const lift = memoXZ(liftFn); // non-indexed muren: elke (x, z) komt 4–6× voor
  let n = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const L = lift(pos[i], pos[i + 2]);
    if (!(L > 0.002)) continue;
    const y = pos[i + 1];
    pos[i + 1] = y + L - (y < base ? Math.min(tuck, L) : 0);
    n++;
  }
  return n;
}

/**
 * Geheugen voor een veld f(x, z) op exact dezelfde coördinaten (gedeelde hoekpunten): hashtabel met open adressering
 * op de bits van x en z (geen string-sleutels). Zelfde uitkomst als f, want f is puur (0 en −0 gelden als gelijk);
 * NaN wordt niet onthouden.
 */
export function memoXZ(f) {
  let size = 1 << 12, mask = size - 1, n = 0;
  let kx = new Float64Array(size), kz = new Float64Array(size), val = new Float64Array(size), used = new Uint8Array(size);
  const f64 = new Float64Array(2), u32 = new Uint32Array(f64.buffer);
  const slot = (x, z) => {
    f64[0] = x; f64[1] = z;
    let h = (Math.imul(u32[0] ^ u32[1], 0x9e3779b1) ^ Math.imul(u32[2] ^ u32[3], 0x85ebca6b)) >>> 0;
    h = (h ^ (h >>> 15)) & mask;
    while (used[h] && !(kx[h] === x && kz[h] === z)) h = (h + 1) & mask;
    return h;
  };
  const grow = () => {
    const ox = kx, oz = kz, ov = val, ou = used;
    size <<= 1; mask = size - 1;
    kx = new Float64Array(size); kz = new Float64Array(size); val = new Float64Array(size); used = new Uint8Array(size);
    for (let i = 0; i < ou.length; i++) if (ou[i]) { const h = slot(ox[i], oz[i]); used[h] = 1; kx[h] = ox[i]; kz[h] = oz[i]; val[h] = ov[i]; }
  };
  return (x, z) => {
    let h = slot(x, z);
    if (used[h]) return val[h];
    const v = f(x, z);
    if (x !== x || z !== z) return v; // NaN: nooit gelijk, dus niet bewaren
    used[h] = 1; kx[h] = x; kz[h] = z; val[h] = v;
    if (++n * 2 > size) grow();
    return v;
  };
}
