import { inflateSync } from 'node:zlib';
import { pointInPolygon, bboxOf } from './polygon.js';

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];

/** Minimale PNG-decoder (8 bit, kleurtype 0/2/4/6, niet-geïnterlinieerd) → { width, height, data: Uint8Array RGBA }. */
export function decodePng(buf) {
  for (let i = 0; i < 8; i++) if (buf[i] !== SIG[i]) throw new Error('geen PNG');
  let off = 8, width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off), name = buf.toString('latin1', off + 4, off + 8);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (name === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); depth = body[8]; type = body[9]; interlace = body[12]; }
    else if (name === 'IDAT') idat.push(body);
    else if (name === 'IEND') break;
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0 || ![0, 2, 4, 6].includes(type)) throw new Error(`PNG-variant niet ondersteund (diepte ${depth}, type ${type}, interlace ${interlace})`);
  const bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i];
      const a = i >= bpp ? px[dst + i - bpp] : 0;
      const b = y > 0 ? px[dst - stride + i] : 0;
      const c = i >= bpp && y > 0 ? px[dst - stride + i - bpp] : 0;
      let v;
      switch (f) {
        case 0: v = x; break;
        case 1: v = x + a; break;
        case 2: v = x + b; break;
        case 3: v = x + ((a + b) >> 1); break;
        case 4: {
          const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break;
        }
        default: throw new Error(`PNG-filter ${f}`);
      }
      px[dst + i] = v & 255;
    }
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = i * bpp, d = i * 4;
    if (type === 6) data.set(px.subarray(s, s + 4), d);
    else if (type === 2) { data[d] = px[s]; data[d + 1] = px[s + 1]; data[d + 2] = px[s + 2]; data[d + 3] = 255; }
    else { data[d] = data[d + 1] = data[d + 2] = px[s]; data[d + 3] = type === 4 ? px[s + 1] : 255; }
  }
  return { width, height, data };
}

/**
 * Gemiddelde kleur [r,g,b] van `sample(x, z)` over de punten van een `step`-meter-grid binnen `footprint`.
 * `sample` geeft [r,g,b] of null (buiten beeld). Zonder bruikbare punten: null.
 */
export function averageFootprintColor(footprint, sample, step = 0.5) {
  const { minX: x0, minZ: z0, maxX: x1, maxZ: z1 } = bboxOf(footprint);
  let r = 0, g = 0, b = 0, n = 0;
  for (let z = z0 + step / 2; z < z1; z += step) {
    for (let x = x0 + step / 2; x < x1; x += step) {
      if (!pointInPolygon([x, z], footprint)) continue;
      const c = sample(x, z);
      if (!c) continue;
      r += c[0]; g += c[1]; b += c[2]; n++;
    }
  }
  return n ? [r / n, g / n, b / n] : null;
}

export const toHex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export const AERIAL_COLS = 4, AERIAL_ROWS = 4, AERIAL_SIZE = 1024;

/** Korte tag van de bbox + rasterafmeting: verandert de kaart, dan verandert de cachenaam (oude tegels blijven staan, ongebruikt). */
export function aerialTag(bbox, cols = AERIAL_COLS, rows = AERIAL_ROWS) {
  return `${[bbox.minLon, bbox.minLat, bbox.maxLon, bbox.maxLat].map((v) => Math.round(v * 1e5)).join('_')}-${cols}x${rows}`;
}

/** Tegel-bboxen [minLon,minLat,maxLon,maxLat], rij 0 = noord, kolom 0 = west. */
export function aerialTiles(bbox, cols = AERIAL_COLS, rows = AERIAL_ROWS) {
  const out = [];
  const dx = (bbox.maxLon - bbox.minLon) / cols, dy = (bbox.maxLat - bbox.minLat) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    out.push({ col: c, row: r, bbox: [bbox.minLon + c * dx, bbox.maxLat - (r + 1) * dy, bbox.minLon + (c + 1) * dx, bbox.maxLat - r * dy] });
  }
  return out;
}

/**
 * Sampler (x, z lokale meters) over een tegelraster. `images[row * cols + col]` = {width,height,data} of null.
 * `toLonLat(x, z)` → [lon, lat] (omgekeerde van project()).
 */
export function makeAerialSampler(images, bbox, toLonLat, cols = AERIAL_COLS, rows = AERIAL_ROWS) {
  return (x, z) => {
    const [lon, lat] = toLonLat(x, z);
    const fx = (lon - bbox.minLon) / (bbox.maxLon - bbox.minLon) * cols;
    const fy = (bbox.maxLat - lat) / (bbox.maxLat - bbox.minLat) * rows;
    if (fx < 0 || fy < 0 || fx >= cols || fy >= rows) return null;
    const col = Math.floor(fx), row = Math.floor(fy);
    const img = images[row * cols + col];
    if (!img) return null;
    const px = Math.min(img.width - 1, Math.floor((fx - col) * img.width));
    const py = Math.min(img.height - 1, Math.floor((fy - row) * img.height));
    const i = (py * img.width + px) * 4;
    return [img.data[i], img.data[i + 1], img.data[i + 2]];
  };
}
