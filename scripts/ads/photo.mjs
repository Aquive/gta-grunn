// Foto-laag voor de reclame: optionele foto-masters in .cache/ad-photos/<brand>/{portrait,landscape}.png (tekstvrij,
// door de gebruiker gegenereerd, niet gecommit). Bestaat de foto, dan gebruiken de ontwerpen hem als achtergrond; anders
// blijft het vectorontwerp staan. De bestanden worden als file://-URL in de HTML gezet (snel en deterministisch).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const registry = new Map();

/** PNG-afmetingen uit de IHDR-chunk. */
export function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error('geen PNG');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

/** Leest de aanwezige foto-masters in `dir` (= .cache/ad-photos); geeft het aantal gevonden foto's terug. */
export function loadPhotos(dir) {
  registry.clear();
  let n = 0;
  const fs = readdirSafe(dir);
  for (const brand of fs) {
    for (const kind of ['portrait', 'landscape']) {
      const p = join(dir, brand, `${kind}.png`);
      if (!existsSync(p)) continue;
      const [w, h] = pngSize(readFileSync(p));
      registry.set(`${brand}/${kind}`, { url: pathToFileURL(p).href, w, h });
      n++;
    }
  }
  return n;
}
function readdirSafe(dir) { try { return readdirSync(dir).sort(); } catch { return []; } }

/** Foto-master van een merk (`kind` = 'portrait' | 'landscape') of null. */
export const photoFor = (brand, kind) => registry.get(`${brand}/${kind}`) ?? null;

/**
 * Plaatsing (px, in het vak W × H) van een foto van sw × sh zo dat hij het vak volledig dekt (cover). Het brandpunt
 * (fx, fy ∈ 0..1 in de foto) komt op (px, py ∈ 0..1 in het vak); `zoom` ≥ 1 vergroot boven de cover-schaal. De
 * foto schuift nooit buiten het vak (geclampt); met `freeY` mag hij verticaal wel verschuiven (de ontwerper vult de rest).
 */
export function placePhoto(sw, sh, W, H, { fx = 0.5, fy = 0.5, px = 0.5, py = 0.5, zoom = 1, freeY = false } = {}) {
  const scale = Math.max(W / sw, H / sh) * Math.max(1, zoom);
  const w = sw * scale, h = sh * scale;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return { left: clamp(px * W - fx * w, W - w, 0), top: freeY ? py * H - fy * h : clamp(py * H - fy * h, H - h, 0), width: w, height: h };
}

/** HTML van de achtergrondfoto; leeg als er geen foto is. `data-photo` markeert het ontwerp voor de webp-kwaliteit. */
export function photoLayer(brand, kind, W, H, opts) {
  const ph = photoFor(brand, kind);
  if (!ph) return '';
  const p = placePhoto(ph.w, ph.h, W, H, opts);
  return `<img data-photo="1" src="${ph.url}" style="position:absolute;left:${p.left.toFixed(1)}px;top:${p.top.toFixed(1)}px;width:${p.width.toFixed(1)}px;height:${p.height.toFixed(1)}px;max-width:none">`;
}
