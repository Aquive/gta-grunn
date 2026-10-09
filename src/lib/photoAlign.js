// Uitlijnmaten voor gerectificeerde gevelbeelden (pure functies op grijswaardenrasters).

/** RGB (3 kanalen) -> luminantie Float32Array. */
export function toGray(rgb, n) {
  const g = new Float32Array(n);
  for (let i = 0; i < n; i++) g[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  return g;
}

/** Halveer resolutie (box 2x2). */
export function downsample(g, W, H, valid) {
  const w = W >> 1, h = H >> 1, o = new Float32Array(w * h), v = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let k = 0; k < 4; k++) { const i = (2 * y + (k >> 1)) * W + 2 * x + (k & 1); if (!valid || valid[i]) { s += g[i]; n++; } }
    o[y * w + x] = n ? s / n : 0; v[y * w + x] = n === 4 ? 1 : 0;
  }
  return { g: o, W: w, H: h, valid: v };
}

/**
 * As-uitlijning: hoe sterk wijzen de beeldgradiënten naar horizontaal/verticaal? Σ|g|² cos(4θ) / Σ|g|², -1..1.
 * Een goed gerectificeerde gevel (verticale stijlen, horizontale verdiepingsvoegen) scoort hoog; scheefstand of keystone lager.
 */
export function axisScore(g, W, H, valid = null) {
  let num = 0, den = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (valid && !(valid[i - 1] && valid[i + 1] && valid[i - W] && valid[i + W])) continue;
    const gx = g[i + 1] - g[i - 1], gy = g[i + W] - g[i - W];
    const a = gx * gx, b = gy * gy, m = a + b;
    if (m < 4) continue; // ruis
    num += ((a - b) * (a - b) - 4 * a * b) / m;
    den += m;
  }
  return den ? num / den : 0;
}

/** Gradiëntgrootte (voor registratie: robuuster dan intensiteit bij belichtingsverschillen). */
export function gradMag(g, W, H) {
  const o = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    o[i] = Math.hypot(g[i + 1] - g[i - 1], g[i + W] - g[i - W]);
  }
  return o;
}

/** Genormaliseerde kruiscorrelatie van a en b (zelfde maat) waar beide geldig zijn, met b verschoven over (dx, dy). */
export function ncc(a, va, b, vb, W, H, dx = 0, dy = 0) {
  let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (let y = Math.max(0, -dy); y < Math.min(H, H - dy); y++) {
    for (let x = Math.max(0, -dx); x < Math.min(W, W - dx); x++) {
      const i = y * W + x, j = (y + dy) * W + x + dx;
      if (!va[i] || !vb[j]) continue;
      const p = a[i], q = b[j];
      n++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q;
    }
  }
  if (n < 50) return { r: -1, n };
  const cov = sab - (sa * sb) / n, d = Math.sqrt((saa - (sa * sa) / n) * (sbb - (sb * sb) / n));
  return { r: d > 1e-9 ? cov / d : -1, n };
}

/**
 * Beste verschuiving (dx, dy in px, |d| ≤ max) van b t.o.v. a op NCC; `peak` = beste r, `margin` = winst t.o.v. (0, 0).
 * Deterministisch: bij gelijke score wint de kleinste verschuiving.
 */
export function bestShift(a, va, b, vb, W, H, max = 4) {
  const zero = ncc(a, va, b, vb, W, H, 0, 0).r;
  let best = { dx: 0, dy: 0, r: zero };
  for (let dy = -max; dy <= max; dy++) for (let dx = -max; dx <= max; dx++) {
    const { r } = ncc(a, va, b, vb, W, H, dx, dy);
    if (r > best.r + 1e-9 || (Math.abs(r - best.r) <= 1e-9 && Math.abs(dx) + Math.abs(dy) < Math.abs(best.dx) + Math.abs(best.dy))) best = { dx, dy, r };
  }
  return { ...best, margin: best.r - zero };
}

/**
 * Randenergie van een gerectificeerd gevelbeeld: verticale randen (|gx|) in de kolommen bij de gevelgrenzen links/rechts en
 * horizontale randen (|gy|) in de bovenste rij (goot), elk gedeeld door het gemiddelde in het hele beeld. Klopt de positie,
 * dan vallen pandgrenzen en goot op de rand en is de score hoog. band = breedte van de randstrook in px.
 */
export function boundaryScore(g, W, H, valid = null, band = 2) {
  let sx = 0, nx = 0, sy = 0, ny = 0, tx = 0, ty = 0, n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (valid && !(valid[i - 1] && valid[i + 1] && valid[i - W] && valid[i + W])) continue;
    const ax = Math.abs(g[i + 1] - g[i - 1]), ay = Math.abs(g[i + W] - g[i - W]);
    tx += ax; ty += ay; n++;
    if (x <= band || x >= W - 1 - band) { sx += ax; nx++; }
    if (y <= band) { sy += ay; ny++; }
  }
  if (!n) return 0;
  const mx = tx / n || 1e-9, my = ty / n || 1e-9;
  return (nx ? sx / nx / mx : 0) + (ny ? sy / ny / my : 0);
}
