// Procedurele, naadloos herhalende ruis voor de grastextuur (src/grass.js). Puur: geen THREE, geen DOM.
//
// Eén RGBA-tegel van size × size met vier onafhankelijke ruiskanalen, elk op een andere schaal binnen de tegel.
// De shader leest de tegel op vier wereldschalen (sprietjes, plukjes, vlekken, droge plekken), zodat herhaling
// op geen enkele afstand opvalt.

/** Integer-hash → [0, 1). */
export function hash2(ix, iz, seed = 0) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Naadloze value-noise in [0, 1): rooster van `freq` (× `freqV` langs v) cellen per tegel, wrap op de rand. u, v in [0, 1).
 */
export function tileNoise(u, v, freq, seed = 0, freqV = freq) {
  const x = u * freq, z = v * freqV;
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smooth(x - ix), fz = smooth(z - iz);
  const w = (i) => ((i % freq) + freq) % freq, wv = (i) => ((i % freqV) + freqV) % freqV;
  const a = hash2(w(ix), wv(iz), seed), b = hash2(w(ix + 1), wv(iz), seed);
  const c = hash2(w(ix), wv(iz + 1), seed), d = hash2(w(ix + 1), wv(iz + 1), seed);
  return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
}

/** Naadloze fbm: octaven met dubbele frequentie en halve amplitude, genormaliseerd naar [0, 1]. */
export function tileFbm(u, v, freq, octaves, seed = 0) {
  let sum = 0, amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * tileNoise(u, v, freq << o, seed + o * 17);
    norm += amp; amp *= 0.5;
  }
  return sum / norm;
}

/** Contrast rond 0,5 oprekken en klemmen (fbm zit vooral rond het midden). */
const stretch = (x, k) => Math.min(1, Math.max(0, 0.5 + (x - 0.5) * k));

/**
 * Grasdetail-tegel. Kanalen:
 *  r: fijne sprietjes (hoge frequentie, korte streepjes langs v: gras staat niet als ronde vlekjes),
 *  g: plukjes/pollen, b: vlekken lichter/donkerder, a: droge plekken.
 * @returns {Uint8Array} size*size*4
 */
export function grassDetailData(size = 256, seed = 7) {
  const out = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const u = i / size, v = j / size;
      // sprietjes: ruis met 4× meer cellen dwars dan langs → korte streepjes; plus fijne korrel
      const blade = 0.65 * tileNoise(u, v, 96, seed, 24) + 0.35 * tileNoise(u, v, 128, seed + 3);
      const clump = tileFbm(u, v, 8, 3, seed + 31);
      const patch = tileFbm(u, v, 4, 3, seed + 61);
      const dry = tileFbm(u, v, 3, 3, seed + 97);
      const k = (j * size + i) * 4;
      out[k] = Math.round(255 * stretch(blade, 1.8));
      out[k + 1] = Math.round(255 * stretch(clump, 2.2));
      out[k + 2] = Math.round(255 * stretch(patch, 2.2));
      out[k + 3] = Math.round(255 * stretch(dry, 2.4));
    }
  }
  return out;
}

/** Gemiddelde per kanaal (0..1) van een RGBA-buffer; de shader rekent erop dat dit ≈ 0,5 is (helderheid blijft gelijk). */
export function channelMeans(data) {
  const m = [0, 0, 0, 0], n = data.length / 4;
  for (let i = 0; i < data.length; i++) m[i & 3] += data[i];
  return m.map((s) => s / n / 255);
}
