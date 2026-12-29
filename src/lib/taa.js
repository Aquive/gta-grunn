// Temporele anti-aliasing (`?aa=taa`, in ?mooi=1; pure delen). De GPU-kant staat in src/post.js (`mTaa`).
// Elk beeld wordt een deel van een pixel verschoven getekend (Halton 2/3, 16 standen) en over de vorige beelden gelegd,
// langs de weg die de camera gemaakt heeft (diepte + vorige view-projectie). Wat de geschiedenis meebrengt moet lijken op
// de buurt in het nieuwe beeld (YCoCg-klem), anders wordt het erheen gebogen: dat houdt spookbeelden weg.
// Naar Volta (https://github.com/jcllobet/volta, src/light/steady.js `steady`/`shake`, docs/LIGHT.md "the memory of the
// pictures before"), vereenvoudigd: geen opschalen, geen bewegingsvectoren per object, geen dunne-draad-noot.
//
//   MIT License
//   Copyright (c) 2026 jcllobet
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
//   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
//   to permit persons to whom the Software is furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
//   THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
//   CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
//   DEALINGS IN THE SOFTWARE.

/** `?aa=` lezen: 'taa' = temporeel (MSAA uit), 'msaa' = alleen MSAA (TAA expliciet uit); anders null = volg de rest. */
export function parseAaParam(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === 'taa' || s === 'msaa' ? s : null;
}

/** Postinstelling met de AA-keuze erin: TAA zet MSAA op 0 (goedkoper, zelfde randen; gemeten in fix-vtaa-report). */
export function applyAa(cfg, aa) {
  if (!cfg) return cfg;
  if (aa === 'taa') return { ...cfg, taa: true, msaa: 0 };
  return { ...cfg, taa: false };
}

/** Radical inverse (Halton) van i in grondtal `base`, in [0, 1). */
export function halton(i, base) {
  let f = 1, r = 0;
  for (let n = i; n > 0; n = Math.floor(n / base)) { f /= base; r += f * (n % base); }
  return r;
}

export const TAA_JITTER_N = 16;

/** Verschuiving van beeld `frame` in pixels, elk in [-0.5, 0.5): Halton 2/3, 16 standen (Volta `shake`). */
export function taaJitter(frame, out = { x: 0, y: 0 }) {
  const i = (((frame % TAA_JITTER_N) + TAA_JITTER_N) % TAA_JITTER_N) + 1;
  out.x = halton(i, 2) - 0.5; out.y = halton(i, 3) - 0.5;
  return out;
}

/**
 * Projectiematrix (three, kolom-major `elements`) een deel van een pixel verschuiven: +jx/+jy pixels op het scherm bij
 * een doel van w × h. Alleen elementen 8 en 9 (de z-kolom); geeft de oude waarden terug om te herstellen.
 */
export function jitterProjection(e, jx, jy, w, h) {
  const was = [e[8], e[9]];
  e[8] -= (2 * jx) / w; e[9] -= (2 * jy) / h;
  return was;
}

export const TAA_TUNING = {
  kMin: 0.08,      // aandeel van het nieuwe beeld bij stilstand (~12 beelden geschiedenis)
  kMax: 0.16,      // … bij snelle camera (≥ ~7 px per beeld)
  speedPx: 0.15,   // px/beeld → 0..1 tussen kMin en kMax
  clipBoost: 1.6,  // geschiedenis die ver buiten de buurt viel (disocclusie): nieuw beeld telt zwaarder
  jumpM: 12,       // camera > 12 m in één beeld: sprong (respawn, snelreis), geschiedenis weg
  settle: 12,      // na een reset zo veel beelden snel opbouwen (k = 1/(n+1)); ook voor foto's
};

/** Gewicht van het nieuwe beeld na `age` beelden sinds een reset (0 = alleen het nieuwe beeld). */
export function taaAgeK(age, t = TAA_TUNING) {
  return age >= t.settle ? 0 : 1 / (age + 1);
}

/**
 * Gewicht van het nieuwe beeld per pixel (zelfde formule als de shader in src/post.js): `speed` = beweging in px per
 * beeld, `best` = hoe dicht het pixelmidden bij een monster lag (0..1), `out` = hoe ver de geschiedenis buiten de
 * buurt viel (≤ 1 = erbinnen), `age` = beelden sinds een reset.
 */
export function taaBlend(speed, best, out, age = Infinity, t = TAA_TUNING) {
  const c = (x) => Math.min(1, Math.max(0, x));
  let k = (t.kMin + (t.kMax - t.kMin) * c(speed * t.speedPx)) * (0.35 + 0.65 * best);
  k += (Math.min(1, k * t.clipBoost) - k) * c((out - 1) * 0.5);
  return Math.max(k, taaAgeK(age, t));
}
