// Projectie van een gevelrechthoek naar een Mapillary-beeld en bemonstering naar een frontaal gevelbeeld (pure functies).
import { projectToPixel } from './photoCamera.js';

/** Wereldpunt [x, y, z] op de gevel: u meter langs a->b, y hoogte (m), `off` m voor de gevel (langs de normaal). */
export function facadePoint(f, u, y, off = 0) {
  const t = u / f.len;
  return [f.a[0] + (f.b[0] - f.a[0]) * t + f.normal[0] * off, y, f.a[1] + (f.b[1] - f.a[1]) * t + f.normal[1] * off];
}

/** Bilineair bemonsteren van RGBA- of RGB-beeld {data, width, height, channels?} op subpixel (x, y); null buiten beeld. */
export function sampleBilinear(img, x, y, out) {
  const w = img.width, h = img.height, ch = img.channels ?? 4;
  if (!(x >= 0 && y >= 0 && x <= w - 1 && y <= h - 1)) return null;
  const x0 = Math.min(Math.floor(x), w - 2), y0 = Math.min(Math.floor(y), h - 2);
  const fx = x - x0, fy = y - y0;
  const i00 = (y0 * w + x0) * ch, i10 = i00 + ch, i01 = i00 + w * ch, i11 = i01 + ch;
  const d = img.data;
  for (let c = 0; c < 3; c++) {
    out[c] = (d[i00 + c] * (1 - fx) + d[i10 + c] * fx) * (1 - fy) + (d[i01 + c] * (1 - fx) + d[i11 + c] * fx) * fy;
  }
  return out;
}

/**
 * Bemonster de gevel (u 0..len, y y0..y1) op `ppm` px/m naar een frontaal beeld. Kolom 0 = punt a, rij 0 = bovenrand.
 * De projectie gebeurt op een rooster van `grid` px en wordt daartussen bilineair geïnterpoleerd (distorsie is glad).
 * mask (optioneel): {data: Uint8Array, width, height} in beeldverhouding; > 0 = storend object (gewicht 0).
 * @returns {{W, H, rgb: Uint8ClampedArray, valid: Uint8Array, src: Float32Array}} src = beeldpixel per gevelpixel (x,y) of NaN.
 */
export function sampleFacade(img, cam, f, { ppm = 40, y0 = 0, y1 = 10, grid = 8, mask = null, maxW = 2048 } = {}) {
  let W = Math.max(2, Math.round(f.len * ppm)), H = Math.max(2, Math.round((y1 - y0) * ppm));
  if (W > maxW) { H = Math.max(2, Math.round((H * maxW) / W)); W = maxW; }
  const sx = f.len / W, sy = (y1 - y0) / H;
  const gw = Math.ceil(W / grid) + 1, gh = Math.ceil(H / grid) + 1;
  const gp = new Float32Array(gw * gh * 2).fill(NaN);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const u = Math.min(W, i * grid) * sx, y = y1 - Math.min(H, j * grid) * sy;
      const p = projectToPixel(cam, facadePoint(f, u, y));
      if (p) { gp[(j * gw + i) * 2] = p[0]; gp[(j * gw + i) * 2 + 1] = p[1]; }
    }
  }
  const rgb = new Uint8ClampedArray(W * H * 3), valid = new Uint8Array(W * H), src = new Float32Array(W * H * 2).fill(NaN);
  const px = [0, 0, 0];
  for (let y = 0; y < H; y++) {
    const gy = (y + 0.5) / grid, j0 = Math.min(gh - 2, Math.floor(gy)), ty = gy - j0;
    for (let x = 0; x < W; x++) {
      const gx = (x + 0.5) / grid, i0 = Math.min(gw - 2, Math.floor(gx)), tx = gx - i0;
      const k00 = (j0 * gw + i0) * 2, k10 = k00 + 2, k01 = k00 + gw * 2, k11 = k01 + 2;
      const ix = (gp[k00] * (1 - tx) + gp[k10] * tx) * (1 - ty) + (gp[k01] * (1 - tx) + gp[k11] * tx) * ty;
      const iy = (gp[k00 + 1] * (1 - tx) + gp[k10 + 1] * tx) * (1 - ty) + (gp[k01 + 1] * (1 - tx) + gp[k11 + 1] * tx) * ty;
      if (!Number.isFinite(ix) || !Number.isFinite(iy)) continue;
      if (!sampleBilinear(img, ix, iy, px)) continue;
      const o = y * W + x;
      src[o * 2] = ix; src[o * 2 + 1] = iy;
      if (mask) {
        const mx = Math.min(mask.width - 1, Math.floor((ix / img.width) * mask.width)), my = Math.min(mask.height - 1, Math.floor((iy / img.height) * mask.height));
        if (mask.data[my * mask.width + mx]) continue;
      }
      rgb[o * 3] = px[0]; rgb[o * 3 + 1] = px[1]; rgb[o * 3 + 2] = px[2];
      valid[o] = 1;
    }
  }
  return { W, H, rgb, valid, src };
}

/** Lokale beeldresolutie (px per meter) op gevelpunt (u, y): meetkundig gemiddelde van horizontale en verticale schaal. */
export function localPxPerM(cam, f, u, y) {
  const p = projectToPixel(cam, facadePoint(f, u, y));
  const pu = projectToPixel(cam, facadePoint(f, Math.min(f.len, u + 0.5), y));
  const pv = projectToPixel(cam, facadePoint(f, u, y + 0.5));
  if (!p || !pu || !pv) return 0;
  return 2 * Math.sqrt(Math.hypot(pu[0] - p[0], pu[1] - p[1]) * Math.hypot(pv[0] - p[0], pv[1] - p[1]));
}
