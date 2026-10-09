// Minimale Mapbox Vector Tile-decoder voor Mapillary-detecties (base64-geometrie) + polygonen rasteren (puur, geen dependencies).

function reader(buf) {
  let pos = 0;
  const varint = () => {
    let r = 0, s = 0, b;
    do { b = buf[pos++]; r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80);
    return r;
  };
  return {
    get pos() { return pos; }, set pos(p) { pos = p; }, end: buf.length, varint,
    bytes() { const n = varint(); const o = buf.subarray(pos, pos + n); pos += n; return o; },
    skip(wt) { if (wt === 0) varint(); else if (wt === 1) pos += 8; else if (wt === 2) pos += varint(); else if (wt === 5) pos += 4; else throw new Error(`wiretype ${wt}`); },
  };
}

const zz = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);

/** Geometrie-commando's (MoveTo/LineTo/ClosePath) -> ringen [[x,y],...] in tegeleenheden. */
export function decodeGeometry(cmds) {
  const rings = [];
  let x = 0, y = 0, ring = null, i = 0;
  while (i < cmds.length) {
    const c = cmds[i++], id = c & 7, count = c >> 3;
    if (id === 1 || id === 2) {
      for (let k = 0; k < count; k++) {
        x += zz(cmds[i++]); y += zz(cmds[i++]);
        if (id === 1) { ring = [[x, y]]; rings.push(ring); } else ring?.push([x, y]);
      }
    } else if (id === 7) { if (ring?.length) ring.push([...ring[0]]); }
    else break;
  }
  return rings;
}

/** Bytes van een tegel -> [{layer, extent, rings}] per feature. */
export function decodeTile(buf) {
  const out = [];
  const r = reader(buf);
  while (r.pos < r.end) {
    const tag = r.varint(), field = tag >> 3, wt = tag & 7;
    if (field !== 3 || wt !== 2) { r.skip(wt); continue; }
    const lb = reader(r.bytes());
    let name = '', extent = 4096;
    const feats = [];
    while (lb.pos < lb.end) {
      const t = lb.varint(), f = t >> 3, w = t & 7;
      if (f === 1 && w === 2) name = new TextDecoder().decode(lb.bytes());
      else if (f === 5 && w === 0) extent = lb.varint();
      else if (f === 2 && w === 2) {
        const fb = reader(lb.bytes());
        let geom = [];
        while (fb.pos < fb.end) {
          const ft = fb.varint(), ff = ft >> 3, fw = ft & 7;
          if (ff === 4 && fw === 2) { const g = reader(fb.bytes()); geom = []; while (g.pos < g.end) geom.push(g.varint()); }
          else fb.skip(fw);
        }
        feats.push(geom);
      } else lb.skip(w);
    }
    for (const g of feats) out.push({ layer: name, extent, rings: decodeGeometry(g) });
  }
  return out;
}

/** Base64-detectiegeometrie -> ringen in genormaliseerde beeldcoördinaten (0..1, y omlaag). */
export function detectionRings(b64) {
  const buf = typeof Buffer !== 'undefined' ? new Uint8Array(Buffer.from(b64, 'base64')) : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return decodeTile(buf).flatMap((f) => f.rings.map((ring) => ring.map(([x, y]) => [x / f.extent, y / f.extent])));
}

/** Klassen die we maskeren (personen, voertuigen, vegetatie, palen, borden/vlaggen van derden). */
export const MASK_PREFIXES = ['human--', 'object--vehicle--', 'nature--vegetation', 'object--support--', 'object--street-light', 'object--traffic-sign', 'object--traffic-light', 'object--banner', 'object--bike-rack', 'object--bench', 'object--trash-can', 'construction--barrier--', 'object--sign--advertisement', 'animal--', 'void--dynamic', 'object--junction-box'];
export const shouldMask = (value) => MASK_PREFIXES.some((p) => String(value).startsWith(p));

/** Rasteriseer ringen (genormaliseerd 0..1) tot masker {width, height, data} (even-odd scanline), met `dilate` px groei. */
export function rasterizeRings(rings, width, height, dilate = 1) {
  const data = new Uint8Array(width * height);
  for (const ring of rings) {
    if (ring.length < 3) continue;
    const pts = ring.map(([x, y]) => [x * width, y * height]);
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(height - 1, Math.ceil(y1)); y++) {
      const cy = y + 0.5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > cy) !== (yj > cy)) xs.push(xi + ((cy - yi) * (xj - xi)) / (yj - yi));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(width - 1, Math.floor(xs[k + 1] - 0.5)); x++) data[y * width + x] = 1;
      }
    }
  }
  if (dilate > 0) {
    const src = data.slice();
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (!src[y * width + x]) continue;
      for (let dy = -dilate; dy <= dilate; dy++) for (let dx = -dilate; dx <= dilate; dx++) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < width && Y < height) data[Y * width + X] = 1;
      }
    }
  }
  return { width, height, data };
}
