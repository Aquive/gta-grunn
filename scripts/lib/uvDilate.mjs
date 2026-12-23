// UV-dilatie: vult de pixels buiten het UV-eiland met de kleur van de dichtstbijzijnde pixel erbinnen, zodat de
// mipmaps en het bilineaire filter aan een UV-naad geen kleur van buiten het eiland in het model mengen.
import { execFileSync } from 'node:child_process';

/**
 * @param {Uint8Array|Uint8ClampedArray} rgba  w*h*4 pixels (rij 0 = bovenkant, zoals het beeld)
 * @param {number} w @param {number} h
 * @param {ArrayLike<number>} uv   [u,v, u,v, ...] per vertex (glTF: v=0 is de bovenkant van het beeld)
 * @param {ArrayLike<number>} index  driehoeksindices (3 per driehoek)
 * @param {{maxDist?: number}} [opt]  maxDist = aantal dilatiestappen (px); standaard tot alles gevuld is
 * @returns {{data: Uint8Array, mask: Uint8Array}} nieuw beeld (pixels in het masker ongewijzigd) en het masker
 */
export function uvDilate(rgba, w, h, uv, index, opt = {}) {
  const mask = rasterMask(w, h, uv, index);
  const data = Uint8Array.from(rgba);
  let filled = Uint8Array.from(mask);
  const max = opt.maxDist ?? Math.max(w, h);
  for (let pass = 0; pass < max; pass++) {
    const next = Uint8Array.from(filled);
    let added = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (filled[y * w + x]) continue;
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if ((!dx && !dy) || xx < 0 || yy < 0 || xx >= w || yy >= h || !filled[yy * w + xx]) continue;
        const o = (yy * w + xx) * 4; r += data[o]; g += data[o + 1]; b += data[o + 2]; a += data[o + 3]; n++;
      }
      if (!n) continue;
      const o = (y * w + x) * 4;
      data[o] = Math.round(r / n); data[o + 1] = Math.round(g / n); data[o + 2] = Math.round(b / n); data[o + 3] = Math.round(a / n);
      next[y * w + x] = 1; added++;
    }
    filled = next;
    if (!added) break;
  }
  return { data, mask };
}

/** Masker: pixel (x,y) is binnen als zijn middelpunt in een UV-driehoek ligt (kleine marge tegen gaatjes op de randen). */
export function rasterMask(w, h, uv, index) {
  const mask = new Uint8Array(w * h);
  const eps = 1e-6;
  for (let t = 0; t + 2 < index.length; t += 3) {
    const P = [0, 1, 2].map((k) => [uv[index[t + k] * 2] * w, uv[index[t + k] * 2 + 1] * h]);
    const [[ax, ay], [bx, by], [cx, cy]] = P;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy) + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
      const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
      const l3 = 1 - l1 - l2;
      if (l1 >= -eps && l2 >= -eps && l3 >= -eps) mask[y * w + x] = 1;
    }
  }
  return mask;
}

/** Beeldbytes (jpg/png) → {w,h,rgba} via ImageMagick. */
export function decodeImage(bytes) {
  const [w, h] = execFileSync('magick', ['-', '-format', '%w %h', 'info:'], { input: bytes }).toString().trim().split(' ').map(Number);
  const rgba = execFileSync('magick', ['-', '-depth', '8', 'rgba:-'], { input: bytes, maxBuffer: 1 << 28 });
  return { w, h, rgba: new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.length) };
}

/** {w,h,rgba} → jpg- of png-bytes. */
export function encodeImage(w, h, rgba, mime = 'image/jpeg', quality = 88) {
  const fmt = mime === 'image/png' ? 'png:-' : 'jpg:-';
  const q = mime === 'image/png' ? [] : ['-quality', String(quality)];
  return execFileSync('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', ...q, fmt], { input: Buffer.from(rgba), maxBuffer: 1 << 28 });
}

/** Beeldbytes dilateren met de UV's van één mesh; geeft nieuwe bytes (zelfde mimetype). */
export function dilateImageBytes(bytes, mime, uv, index, opt = {}) {
  const { w, h, rgba } = decodeImage(bytes);
  const { data } = uvDilate(rgba, w, h, uv, index, opt);
  return encodeImage(w, h, data, mime);
}
