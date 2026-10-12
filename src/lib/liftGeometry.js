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
 * @param {{ grid?: boolean|number }} [opts]  grid: een geraakte driehoek in rastercellen van maxEdge/√2 (of `grid` m)
 *   knippen (randen ≤ maxEdge) i.p.v. 4-deling. Een lange smalle driehoek (earcut van een grote weide of gracht) blijft bij 4-deling
 *   even smal en levert ~(L/maxEdge)² stukjes op; knippen op het raster ~L/maxEdge. Buren knippen hun gedeelde rand op
 *   dezelfde rasterlijnen (geen T-knooppunten); kolommen die geen zone raken en reeksen cellen met lift 0 op alle
 *   hoekpunten blijven één veelhoek. Cellen waar `fine.test` waar is gaan daarna nog door de gewone 4-deling.
 *   Ook voor staande vlakken (banden): het knippen gaat op x en z, de waaier en de ontaardingstest in 3D. Alleen zinvol
 *   voor lange driehoeken; meshes van kleine driehoeken (rijbaanstroken, markering) worden er juist groter van.
 * @returns {{ pos, attrs, changed: boolean }}  changed = false: niets geraakt, de invoer komt ongewijzigd terug
 */
export function liftTriangles(pos, attrs, liftFn, touches, maxEdge = 2, fine = null, { grid = false } = {}) {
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
  // --- raster-knippen (opts.grid) ---
  const G = typeof grid === 'number' ? grid : maxEdge / Math.SQRT2;
  // snijpunt van rand u-v met de lijn coördinaat[axis] = c; altijd vanaf het 'kleinste' eindpunt, zodat beide buren
  // van een gedeelde rand exact hetzelfde punt krijgen
  const cut = (u, v, axis, c) => {
    if (u[axis] > v[axis] || (u[axis] === v[axis] && u[2 - axis] > v[2 - axis])) { const w = u; u = v; v = w; }
    const t = (c - u[axis]) / (v[axis] - u[axis]);
    const m = new Array(stride);
    for (let j = 0; j < stride; j++) m[j] = u[j] + (v[j] - u[j]) * t;
    m[axis] = c;
    return m;
  };
  // Sutherland-Hodgman tegen één halfvlak: sign * (coördinaat - c) >= 0
  const clip = (poly, axis, c, sign) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const u = poly[i], v = poly[(i + 1) % poly.length];
      const du = sign * (u[axis] - c), dv = sign * (v[axis] - c);
      if (du >= 0) out.push(u);
      if ((du > 0 && dv < 0) || (du < 0 && dv > 0)) out.push(cut(u, v, axis, c));
    }
    return out;
  };
  const bbox = (poly) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const v of poly) { if (v[0] < minX) minX = v[0]; if (v[0] > maxX) maxX = v[0]; if (v[2] < minZ) minZ = v[2]; if (v[2] > maxZ) maxZ = v[2]; }
    return [minX, maxX, minZ, maxZ];
  };
  const emitPoly = (poly, refine) => { // convexe (ook staande) veelhoek als waaier; ontaarde driehoeken vallen weg
    for (let i = 1; i < poly.length - 1; i++) {
      const a = poly[0], b = poly[i], c = poly[i + 1];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-18) continue; // 3D-oppervlak: staande vlakken (banden) blijven
      if (refine) split(a, b, c, 0); else { emit(a); emit(b); emit(c); }
    }
  };
  // lift op een roosterpunt (geheugen per cel-index)
  const cornerMemo = new Map();
  const corner = (i, j) => {
    const k = (i + 1048576) * 2097152 + (j + 1048576);
    let v = cornerMemo.get(k);
    if (v === undefined) { v = lift(i * G, j * G); cornerMemo.set(k, v); }
    return v;
  };
  // driehoek over hooguit 64 cellen met lift 0 op zijn hoekpunten én op alle roosterpunten eromheen (de omhullende van
  // een zone is veel ruimer dan de oprit): ongeknipt, net als een lift-0-reeks
  const zeroTri = (tri, minX, maxX, minZ, maxZ) => {
    const i0 = Math.floor(minX / G), i1 = Math.floor(maxX / G) + 1, j0 = Math.floor(minZ / G), j1 = Math.floor(maxZ / G) + 1;
    if ((i1 - i0) * (j1 - j0) > 64) return false;
    for (const v of tri) if (lift(v[0], v[2]) !== 0) return false;
    if (fine && fine.test(minX, maxX, minZ, maxZ)) return false;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (corner(i, j) !== 0) return false;
    return true;
  };
  const gridSplit = (a, b, c) => {
    const tri = [a, b, c];
    const [minX, maxX, minZ, maxZ] = bbox(tri);
    if (zeroTri(tri, minX, maxX, minZ, maxZ)) { emitPoly(tri, false); return; }
    for (let i = Math.floor(minX / G), i1 = Math.floor(maxX / G); i <= i1; i++) {
      let col = i * G > minX ? clip(tri, 0, i * G, 1) : tri;
      if ((i + 1) * G < maxX) col = clip(col, 0, (i + 1) * G, -1);
      if (col.length < 3) continue;
      const [cx0, cx1, cz0, cz1] = bbox(col);
      if (!touches(cx0, cx1, cz0, cz1)) { emitPoly(col, false); continue; }
      // cellen waarvan elk hoekpunt lift 0 heeft (zone-omhullende naast de oprit) worden per aaneengesloten reeks één
      // veelhoek: de weggelaten punten liggen op rechte randen met lift 0, dus buren sluiten nog steeds aan
      let run = -1; // eerste rij van de lopende lift-0-reeks
      const flush = (jEnd) => {
        if (run < 0) return;
        let p = run * G > cz0 ? clip(col, 2, run * G, 1) : col;
        if (jEnd * G < cz1) p = clip(p, 2, jEnd * G, -1);
        if (p.length >= 3) emitPoly(p, false);
        run = -1;
      };
      const j0 = Math.floor(cz0 / G), j1 = Math.floor(cz1 / G);
      for (let j = j0; j <= j1; j++) {
        let cell = j * G > cz0 ? clip(col, 2, j * G, 1) : col;
        if ((j + 1) * G < cz1) cell = clip(cell, 2, (j + 1) * G, -1);
        if (cell.length < 3) { flush(j); continue; }
        const [x0, x1, z0, z1] = bbox(cell);
        const refine = !!fine && fine.test(x0, x1, z0, z1) && touches(x0, x1, z0, z1);
        if (!refine && cell.every((v) => lift(v[0], v[2]) === 0)) { if (run < 0) run = j; continue; }
        flush(j);
        emitPoly(cell, refine);
      }
      flush(j1 + 1);
    }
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
      while (t < nTri && hit[t]) { if (grid) gridSplit(vert(t, 0), vert(t, 1), vert(t, 2)); else split(vert(t, 0), vert(t, 1), vert(t, 2), 0); t++; }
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
