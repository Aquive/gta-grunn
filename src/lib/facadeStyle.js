/**
 * Stijlparameters uit een rechtgetrokken gevelbeeld (taak 47-vervolg), puur en deterministisch. Het beeld zelf wordt
 * nooit getoond: alleen getallen/klassen (muurkleur, accentkleur, materiaal, steenschaal, raamritme, winkelpui,
 * kozijnkleur) gaan naar public/facade-styles.json en van daar naar de procedurele gevelgenerator.
 *
 * Invoer: RGBA (rij 0 = bovenrand van de gevel, onderste rij = maaiveld), W × H px op `ppm` px per meter, optioneel
 * `valid` (1 = gedekt, 0 = gat/gemaskeerd). Alles heuristisch: elk onderdeel krijgt een zekerheid (0–1); de
 * generator gebruikt een onderdeel alleen boven een drempel en valt anders terug op zijn eigen standaard.
 */

// ---------------------------------------------------------------- kleur ----------------------------------------------------------------

const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const gam = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const XN = 0.95047, ZN = 1.08883;
const fLab = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
const fInv = (t) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);

/** sRGB (0–255) → CIE Lab (D65). */
export function srgbToLab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / XN, y = 0.2126 * R + 0.7152 * G + 0.0722 * B, z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / ZN;
  const fx = fLab(x), fy = fLab(y), fz = fLab(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIE Lab → sRGB (0–255, begrensd). */
export function labToSrgb(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const x = fInv(fx) * XN, y = fInv(fy), z = fInv(fz) * ZN;
  const R = 3.2406 * x - 1.5372 * y - 0.4986 * z, G = -0.9689 * x + 1.8758 * y + 0.0415 * z, B = 0.0557 * x - 0.204 * y + 1.057 * z;
  return [R, G, B].map((c) => Math.round(Math.min(255, Math.max(0, gam(Math.min(1, Math.max(0, c)))))));
}

export const rgbToHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const labToHex = (lab) => rgbToHex(labToSrgb(...lab));
export function hexToLab(hex) { const n = parseInt(hex.slice(1), 16); return srgbToLab((n >> 16) & 255, (n >> 8) & 255, n & 255); }
export const deltaE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const chroma = (lab) => Math.hypot(lab[1], lab[2]);
/** Kleurtoonhoek in graden (0–360). */
export const hue = (lab) => ((Math.atan2(lab[2], lab[1]) * 180) / Math.PI + 360) % 360;

function median(values) {
  if (!values.length) return NaN;
  const s = Float64Array.from(values).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function quantile(values, q) {
  if (!values.length) return NaN;
  const s = Float64Array.from(values).sort();
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))))];
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------- beeld ----------------------------------------------------------------

/** RGBA → Lab-vlakken + `ok` (gedekt, alfa ≥ 128) + `excl` (lucht/groen: nooit muur of raam). */
export function toLab(rgba, W, H, valid = null) {
  const n = W * H;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), ok = new Uint8Array(n), excl = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (rgba[i * 4 + 3] < 128 || (valid && !valid[i])) continue;
    const [l, a, b] = srgbToLab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    L[i] = l; A[i] = a; B[i] = b; ok[i] = 1;
    const y = Math.floor(i / W);
    if ((l > 60 && b < -8 && a < 4 && y < H * 0.5) || (a < -9 && b > 4)) excl[i] = 1; // lucht bovenin, groen
  }
  return { L, A, B, ok, excl, W, H };
}

/** Rijbereik [r0, r1) van de zone tussen hoogte y0 en y1 m boven maaiveld. */
function rowsFor(H, ppm, y0, y1) {
  const r0 = Math.max(0, Math.floor(H - y1 * ppm)), r1 = Math.min(H, Math.ceil(H - y0 * ppm));
  return [r0, Math.max(r0, r1)];
}

/**
 * Deterministische k-means in Lab (initialisatie op L-kwantielen), op hooguit ~20 000 monsters.
 * @returns {{centers: number[][], counts: number[]}}
 */
export function kmeansLab(samples, k, iters = 12) {
  const n = samples.length / 3;
  if (n === 0) return { centers: [], counts: [] };
  const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => samples[p * 3] - samples[q * 3]);
  const centers = [];
  for (let c = 0; c < k; c++) { const i = order[Math.min(n - 1, Math.floor(((c + 0.5) / k) * n))]; centers.push([samples[i * 3], samples[i * 3 + 1], samples[i * 3 + 2]]); }
  const assign = new Int32Array(n);
  let counts = new Array(k).fill(0);
  for (let it = 0; it < iters; it++) {
    const sum = centers.map(() => [0, 0, 0]);
    counts = new Array(k).fill(0);
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) {
        const d = (samples[i * 3] - centers[c][0]) ** 2 + (samples[i * 3 + 1] - centers[c][1]) ** 2 + (samples[i * 3 + 2] - centers[c][2]) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      assign[i] = best; counts[best]++;
      sum[best][0] += samples[i * 3]; sum[best][1] += samples[i * 3 + 1]; sum[best][2] += samples[i * 3 + 2];
    }
    for (let c = 0; c < k; c++) if (counts[c]) centers[c] = sum[c].map((s) => s / counts[c]);
  }
  return { centers, counts, assign };
}

/** Lijkt een Lab-kleur op een raam/glas (heel donker, of koel glas met luchtreflectie)? */
const windowLike = (c) => c[0] < 18 || (c[2] < -6 && c[1] < 2 && c[0] >= 30 && c[0] < 60); // donkere baksteen in de schaduw (L ≈ 20–30) is géén raam

/**
 * Dominante muurkleur + accentkleur. Muur = grootste k-means-cluster dat niet op een raam lijkt, daarna robuust
 * verfijnd: component-mediaan van de pixels binnen ΔE 18 van dat cluster. Accent = grootste overige cluster
 * (≥ 3 % van de pixels, ΔE > 15 van de muur, niet raamachtig).
 * @returns {{wall: number[]|null, accent: number[]|null, wallFrac: number, accentFrac: number, n: number, spread: number}}
 */
export function wallAndAccent(img, { r0 = 0, r1 = img.H } = {}) {
  const { L, A, B, ok, excl, W } = img;
  const idx = [];
  for (let y = r0; y < r1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (ok[i] && !excl[i] && L[i] > 8) idx.push(i); }
  if (idx.length < 50) return { wall: null, accent: null, wallFrac: 0, accentFrac: 0, n: idx.length, spread: 0 };
  const step = Math.max(1, Math.floor(idx.length / 20000));
  const pick = idx.filter((_, j) => j % step === 0);
  const s = new Float32Array(pick.length * 3);
  pick.forEach((i, j) => { s[j * 3] = L[i]; s[j * 3 + 1] = A[i]; s[j * 3 + 2] = B[i]; });
  const km = kmeansLab(s, 5);
  // clusters die op elkaar lijken (ΔE < 10, k-means splitst een grote steenkleur soms in tweeën) samenvoegen
  const cl = [];
  for (const o of km.centers.map((c, k) => ({ c, n: km.counts[k] })).filter((q) => q.n > 0).sort((p, q) => q.n - p.n)) {
    const same = cl.find((q) => deltaE(q.c, o.c) < 10);
    if (same) { const t = same.n + o.n; same.c = same.c.map((v, k) => (v * same.n + o.c[k] * o.n) / t); same.n = t; } else cl.push({ ...o });
  }
  cl.sort((p, q) => q.n - p.n);
  let wallC = cl.find((o) => !windowLike(o.c));
  if (!wallC) wallC = cl[0];
  // verfijnen: alle pixels dicht bij het muurcluster (ook naburige clusters van dezelfde steen), mediaan per component
  const near = { L: [], A: [], B: [] };
  for (const i of idx) if (deltaE([L[i], A[i], B[i]], wallC.c) < 18) { near.L.push(L[i]); near.A.push(A[i]); near.B.push(B[i]); }
  const wall = [median(near.L), median(near.A), median(near.B)];
  const spread = Math.sqrt(near.L.reduce((t, v) => t + (v - wall[0]) ** 2, 0) / Math.max(1, near.L.length));
  const acc = cl.find((o) => o !== wallC && !windowLike(o.c) && o.n >= 0.03 * pick.length && deltaE(o.c, wall) > 15);
  let accent = null, accentFrac = 0;
  if (acc) {
    const an = { L: [], A: [], B: [] };
    for (const i of idx) if (deltaE([L[i], A[i], B[i]], acc.c) < 12) { an.L.push(L[i]); an.A.push(A[i]); an.B.push(B[i]); }
    accent = [median(an.L), median(an.A), median(an.B)];
    accentFrac = an.L.length / idx.length;
  }
  return { wall, accent, wallFrac: near.L.length / idx.length, accentFrac, n: idx.length, spread };
}

/** Raammasker: duidelijk donkerder dan de muur, of koel glas dat niet lichter is dan de muur. */
export function windowMask(img, wall) {
  const { L, A, B, ok, excl, W, H } = img;
  const m = new Uint8Array(W * H);
  const dark = wall[0] - Math.max(12, 0.3 * wall[0]);
  for (let i = 0; i < W * H; i++) {
    if (!ok[i] || excl[i] && !(B[i] < -8)) continue;
    if (L[i] < dark || (B[i] < wall[2] - 14 && L[i] < wall[0] + 4 && Math.abs(A[i] - wall[1]) + Math.abs(B[i] - wall[2]) > 16)) m[i] = 1;
  }
  return m;
}

/**
 * Textuur van de muurpixels: hoogfrequente energie (|Laplace| / L) en anisotropie (verticale t.o.v. horizontale
 * gradiënt; liggende voegen geven > 1). Alleen pixels waarvan de vier buren ook muur zijn (ΔE < 30 incl. voegen).
 */
export function wallTexture(img, wall, { r0 = 0, r1 = img.H } = {}) {
  const { L, A, B, ok, W } = img;
  const isWall = (i) => ok[i] && deltaE([L[i], A[i], B[i]], wall) < 30; // ruimer dan de kleurmeting: voegen tellen mee
  let lap = 0, gx = 0, gy = 0, n = 0;
  for (let y = Math.max(1, r0); y < Math.min(img.H - 1, r1); y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (!isWall(i) || !isWall(i - 1) || !isWall(i + 1) || !isWall(i - W) || !isWall(i + W)) continue;
    lap += Math.abs(4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W]);
    gx += Math.abs(L[i + 1] - L[i]); gy += Math.abs(L[i + W] - L[i]);
    n++;
  }
  if (!n) return { hf: 0, aniso: 1, n: 0 };
  return { hf: lap / n / Math.max(10, wall[0]), aniso: (gy + 1e-6) / (gx + 1e-6), n };
}

// ---------------------------------------------------------------- materiaal ----------------------------------------------------------------

/** Drempels voor de hoogfrequente energie (|Laplace| / L) op 40 px/m; afgesteld op de Mapillary-gevels. */
export const HF = { smooth: 0.09, fine: 0.13, coarse: 0.26 };

/**
 * Materiaalklasse uit muurkleur (Lab) en textuur.
 * @returns {{mat: 'brick'|'plaster'|'stone'|'wood'|'glass', tone: string, scale: 'fine'|'normal'|'coarse', glazed: boolean}}
 *   tone: baksteen red|brown|yellow|dark, pleister white|cream|colour, natuursteen grey|sand, hout brown, glas dark|light
 */
export function classifyMaterial(wall, { hf = 0.15, aniso = 1, glassFrac = 0, specFrac = 0 } = {}) {
  const [L, a, b] = wall;
  const C = chroma(wall), h = hue(wall);
  const scale = hf < HF.fine ? 'fine' : hf > HF.coarse ? 'coarse' : 'normal';
  const out = (mat, tone, glazed = false) => ({ mat, tone, scale: mat === 'brick' ? scale : 'normal', glazed });
  if (glassFrac > 0.6) return out('glass', L < 45 ? 'dark' : 'light');
  const smooth = hf < HF.smooth;
  if (L >= 72 && C < 20) return out('plaster', C < 8 ? 'white' : 'cream');
  if (L >= 62 && C < 28 && smooth) return out('plaster', C < 8 ? 'white' : 'cream');
  if (L >= 55 && C >= 18 && smooth && (h < 50 || h > 100)) return out('plaster', 'colour');
  if (h >= 45 && h <= 95 && L >= 25 && L <= 55 && aniso < 0.6 && C >= 12) return out('wood', 'brown');
  if (C < 8) {
    if (L < 38) return out('brick', 'dark', specFrac > 0.1);
    return out('stone', 'grey');
  }
  if (h >= 60 && h <= 100 && C < 14 && L >= 45 && smooth) return out('stone', 'sand');
  if (h >= 58 && h <= 100) return out('brick', L >= 50 ? 'yellow' : 'brown');
  if (h > 100) return out(L > 55 ? 'plaster' : 'brick', L > 55 ? 'colour' : 'dark');
  if (L < 36 || C < 16) return out('brick', L < 30 && C < 12 ? 'dark' : 'brown', specFrac > 0.1 && L < 36);
  return out('brick', 'red');
}

/** Kozijnklasse uit een Lab-kleur: white | cream | green | dark | brown | colour. */
export function frameClass(lab) {
  const [L, a] = lab;
  const C = chroma(lab), h = hue(lab);
  if (L > 70 && C < 14) return 'white';
  if (L > 64 && C < 30 && h > 50 && h < 110) return 'cream';
  if (a < -5 && L < 65) return 'green';
  if (L < 32) return 'dark';
  if (h < 80 && L < 55) return 'brown';
  return 'colour';
}

// ---------------------------------------------------------------- ramen ----------------------------------------------------------------

function smooth1(arr, r) {
  if (r < 1) return arr;
  const out = new Float32Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    let s = 0, c = 0;
    for (let k = Math.max(0, i - r); k <= Math.min(arr.length - 1, i + r); k++) if (Number.isFinite(arr[k])) { s += arr[k]; c++; }
    out[i] = c ? s / c : NaN;
  }
  return out;
}

/** Runs [start, end) waar `on(i)`; gaten korter dan `gap` worden gedicht, runs korter dan `min` vallen af. */
export function runs(n, on, { gap = 0, min = 1 } = {}) {
  const out = [];
  let s = -1;
  for (let i = 0; i <= n; i++) {
    const v = i < n && on(i);
    if (v && s < 0) s = i;
    if (!v && s >= 0) { out.push([s, i]); s = -1; }
  }
  const merged = [];
  for (const r of out) { const p = merged[merged.length - 1]; if (p && r[0] - p[1] < gap) p[1] = r[1]; else merged.push([...r]); }
  return merged.filter(([a, b]) => b - a >= min);
}

const cv = (xs) => { if (xs.length < 2) return 0; const m = xs.reduce((s, v) => s + v, 0) / xs.length; return m ? Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length) / m : 0; };

/**
 * Raamritme uit een raammasker via rij- en kolomprojecties.
 * Rijprojectie boven de begane grond → raambanden (verdiepingen); per band een kolomprojectie → ramen.
 * Begane grond (0,4–3 m): veel glas over een lange doorlopende breedte = winkelpui.
 * @returns {{floors, floorH, winH, winW, ar, bays, bayW, shop, conf, shopConf}}
 */
export function windowLayout(mask, valid, W, H, ppm, { groundTop = 3.2 } = {}) {
  const len = W / ppm;
  const rowFrac = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    let m = 0, v = 0;
    for (let x = 0; x < W; x++) { const i = y * W + x; if (valid[i]) { v++; m += mask[i]; } }
    rowFrac[y] = v > W * 0.3 ? m / v : NaN;
  }
  const rs = smooth1(rowFrac, Math.round(0.08 * ppm));
  const [u0, u1] = rowsFor(H, ppm, groundTop, Infinity);
  let mx = 0;
  for (let y = u0; y < u1; y++) if (rs[y] > mx) mx = rs[y];
  const thr = Math.max(0.12, 0.45 * mx);
  const bands = runs(u1 - u0, (k) => rs[u0 + k] >= thr, { gap: Math.round(0.3 * ppm), min: Math.round(0.6 * ppm) })
    .map(([a, b]) => [a + u0, b + u0]).filter(([a, b]) => (b - a) / ppm <= 4);
  const perBand = [];
  for (const [a, b] of bands) {
    const col = new Float32Array(W);
    for (let x = 0; x < W; x++) { let m = 0, v = 0; for (let y = a; y < b; y++) { const i = y * W + x; if (valid[i]) { v++; m += mask[i]; } } col[x] = v ? m / v : NaN; }
    const cs = smooth1(col, Math.round(0.05 * ppm));
    let cm = 0; for (const v of cs) if (v > cm) cm = v;
    const ct = Math.max(0.3, 0.5 * cm);
    const wins = runs(W, (x) => cs[x] >= ct, { gap: Math.round(0.12 * ppm), min: Math.round(0.35 * ppm) }).filter(([p, q]) => (q - p) / ppm <= 3.5);
    perBand.push({ top: (H - a) / ppm, bottom: (H - b) / ppm, h: (b - a) / ppm, wins: wins.map(([p, q]) => ({ c: (p + q) / 2 / ppm, w: (q - p) / ppm })) });
  }
  const used = perBand.filter((b) => b.wins.length);
  // begane grond
  const [g0, g1] = rowsFor(H, ppm, 0.4, Math.min(3, groundTop));
  let gm = 0, gv = 0, gt = 0;
  const gcol = new Float32Array(W);
  for (let x = 0; x < W; x++) { let m = 0, v = 0; for (let y = g0; y < g1; y++) { const i = y * W + x; gt++; if (valid[i]) { v++; m += mask[i]; } } gcol[x] = v ? m / v : 0; gm += m; gv += v; }
  const gFrac = gv ? gm / gv : 0;
  const longest = runs(W, (x) => gcol[x] >= 0.5, { gap: Math.round(0.25 * ppm) }).reduce((m, [p, q]) => Math.max(m, (q - p) / ppm), 0);
  const shop = gFrac > 0.55 && longest >= Math.max(3, 0.45 * len); // streng: schaduw, fietsen en mensen maken de pui ook donker
  const shopConf = gt ? clamp01((gv / gt - 0.3) / 0.5) * clamp01(Math.abs(gFrac - 0.4) / 0.25) : 0;
  if (!used.length) return { floors: 0, floorH: null, winH: null, winW: null, ar: null, bays: 0, bayW: null, shop, conf: 0, shopConf };
  const bays = Math.round(median(used.map((b) => b.wins.length)));
  const spacings = used.flatMap((b) => b.wins.slice(1).map((w, k) => w.c - b.wins[k].c));
  const bayW = spacings.length ? median(spacings) : len / Math.max(1, bays);
  const centers = used.map((b) => (b.top + b.bottom) / 2).sort((p, q) => p - q);
  const diffs = centers.slice(1).map((c, k) => c - centers[k]).filter((d) => d >= 2.3 && d <= 5.5);
  const floorH = diffs.length ? median(diffs) : null;
  const winH = median(used.map((b) => b.h));
  const winW = median(used.flatMap((b) => b.wins.map((w) => w.w)));
  const conf = clamp01(0.4 + (used.length >= 2 ? 0.2 : 0) + 0.2 * (1 - Math.min(1, cv(used.map((b) => b.wins.length)) * 2)) + 0.2 * (1 - Math.min(1, cv(spacings) * 2)) - (bays < 1 ? 0.4 : 0));
  return { floors: used.length, floorH, winH, winW, ar: winW ? winH / winW : null, bays, bayW, shop, conf, shopConf };
}

/** Kozijnring: pixels 1–3 px rond het raammasker die niet zelf raam zijn en duidelijk anders dan de muur. */
export function frameColor(img, mask, wall, { r0 = 0, r1 = img.H } = {}) {
  const { L, A, B, ok, excl, W } = img;
  const v = { L: [], A: [], B: [] };
  let ringN = 0;
  for (let y = Math.max(3, r0); y < Math.min(img.H - 3, r1); y++) for (let x = 3; x < W - 3; x++) {
    const i = y * W + x;
    if (!ok[i] || excl[i] || mask[i]) continue;
    let near = false;
    for (let d = 1; d <= 3 && !near; d++) near = mask[i - d] || mask[i + d] || mask[i - d * W] || mask[i + d * W];
    if (!near) continue;
    ringN++;
    const c = [L[i], A[i], B[i]];
    if (deltaE(c, wall) < 14) continue;
    v.L.push(c[0]); v.A.push(c[1]); v.B.push(c[2]);
  }
  if (v.L.length < 30) return null;
  // lichte kozijnen vallen op: als ≥ 25 % van de afwijkende ringpixels licht is, de mediaan van die lichte groep
  const bright = v.L.map((l, k) => k).filter((k) => v.L[k] > Math.max(65, wall[0] + 12));
  const sel = bright.length >= 0.25 * v.L.length ? bright : v.L.map((_, k) => k);
  const lab = [median(sel.map((k) => v.L[k])), median(sel.map((k) => v.A[k])), median(sel.map((k) => v.B[k]))];
  return { lab, cls: frameClass(lab), frac: v.L.length / Math.max(1, ringN) };
}

/**
 * Twee panden in één beeld (uitlijning schuift een buurpand mee): muurkleur van de linker- en rechterhelft apart;
 * geeft ΔE tussen beide (0 als een helft te weinig muur heeft). Groot verschil → kleurzekerheid omlaag.
 */
export function halfSplit(img, { r0 = 0, r1 = img.H } = {}) {
  const { W } = img;
  const part = (x0, x1) => {
    const sub = { ...img, W: x1 - x0, L: new Float32Array((x1 - x0) * img.H), A: new Float32Array((x1 - x0) * img.H), B: new Float32Array((x1 - x0) * img.H), ok: new Uint8Array((x1 - x0) * img.H), excl: new Uint8Array((x1 - x0) * img.H) };
    for (let y = 0; y < img.H; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, j = y * (x1 - x0) + (x - x0);
      sub.L[j] = img.L[i]; sub.A[j] = img.A[i]; sub.B[j] = img.B[i]; sub.ok[j] = img.ok[i]; sub.excl[j] = img.excl[i];
    }
    return wallAndAccent(sub, { r0, r1 }).wall;
  };
  const h = Math.floor(W / 2);
  if (h < 10) return 0;
  const a = part(0, h), b = part(h, W);
  return a && b ? deltaE(a, b) : 0;
}

/**
 * Witreferentie: lichtste bijna-kleurloze pixels (kozijnen, dorpels, lijsten; geen lucht). Null als er te weinig zijn.
 */
export function whiteReference(img, { r0 = 0, r1 = img.H } = {}) {
  const { L, A, B, ok, excl, W } = img;
  const ls = [];
  for (let y = r0; y < r1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (ok[i] && !excl[i]) ls.push(L[i]); }
  if (ls.length < 200) return null;
  const thr = Math.max(50, quantile(ls, 0.97));
  const v = { L: [], A: [], B: [] };
  for (let y = r0; y < r1; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!ok[i] || excl[i] || L[i] < thr || Math.hypot(A[i], B[i]) > 15) continue;
    v.L.push(L[i]); v.A.push(A[i]); v.B.push(B[i]);
  }
  if (v.L.length < Math.max(20, ls.length * 0.003)) return null;
  return [median(v.L), median(v.A), median(v.B)];
}

/**
 * Schaduwcorrectie met de witreferentie: een gevel in de schaduw is donker en blauw (hemellicht). Is de referentie
 * donkerder dan 82 of koel (b < 0), dan L omhoog (≤ ×1,3) en de koele zweem eraf; een referentie onder L 55 is geen wit en telt niet. Warme referenties (crème
 * kozijnen) laten de kleur ongemoeid, zodat crème geen blauwe muur maakt.
 */
export function shadeCorrect(wall, ref) {
  if (!ref || ref[0] < 55) return { wall, applied: false }; // te donkere 'witreferentie' (geen kozijnen in beeld): niet vertrouwen
  const gain = ref[0] < 82 ? Math.min(1.3, 82 / ref[0]) : 1;
  const da = ref[2] < 0 ? Math.max(-6, Math.min(6, ref[1])) : 0, db = Math.max(-12, Math.min(0, ref[2]));
  if (gain === 1 && !db) return { wall, applied: false };
  return { wall: [Math.min(95, wall[0] * gain), wall[1] - da, wall[2] - db], applied: true };
}

// ---------------------------------------------------------------- alles samen ----------------------------------------------------------------

/**
 * Volledige analyse van één gevelbeeld.
 * @param {{rgba: Uint8Array, W: number, H: number, ppm: number, valid?: Uint8Array}} o
 */
export function analyzeFacade({ rgba, W, H, ppm = 40, valid = null }) {
  const img = toLab(rgba, W, H, valid);
  const heightM = H / ppm;
  // muurkleur boven de pui (winkels, auto's, mensen); bij een lage gevel het hele beeld
  const [r0, r1] = heightM > 6 ? rowsFor(H, ppm, 3.2, heightM) : [0, H];
  const wa = wallAndAccent(img, { r0, r1 });
  if (!wa.wall) return null;
  const measured = wa.wall;
  const mask = windowMask(img, wa.wall);
  const tex = wallTexture(img, wa.wall, { r0, r1 });
  let wm = 0, wv = 0, spec = 0;
  for (let y = r0; y < r1; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!img.ok[i]) continue;
    wv++; wm += mask[i];
    if (!mask[i] && img.L[i] > wa.wall[0] + 25 && Math.hypot(img.A[i], img.B[i]) < 12) spec++;
  }
  const glassFrac = wv ? wm / wv : 0;
  // schaduw/blauwzweem corrigeren met de witreferentie (alleen voor kleur en materiaal; maskers gebruiken de gemeten kleur)
  const ref = whiteReference(img, { r0, r1 });
  const shade = shadeCorrect(wa.wall, ref);
  wa.wall = shade.wall;
  if (wa.accent && shade.applied) wa.accent = shadeCorrect(wa.accent, ref).wall;
  const material = classifyMaterial(wa.wall, { hf: tex.hf, aniso: tex.aniso, glassFrac, specFrac: wv ? spec / wv : 0 });
  const okv = img.ok;
  const win = windowLayout(mask, okv, W, H, ppm);
  const frame = frameColor(img, mask, measured, { r0, r1 });
  if (frame && shade.applied) { frame.lab = shadeCorrect(frame.lab, ref).wall; frame.cls = frameClass(frame.lab); }
  let cover = 0; for (let i = 0; i < W * H; i++) cover += okv[i];
  const split = halfSplit(img, { r0, r1 });
  const colorConf = clamp01(wa.wallFrac * 1.6) * clamp01(wa.n / 2000) * clamp01(1.4 - wa.spread / 25) * clamp01(cover / (W * H) / 0.6) * (split > 25 ? 0.4 : 1);
  return {
    wall: wa.wall, measured, shaded: shade.applied, accent: wa.accent, accentFrac: wa.accentFrac, wallFrac: wa.wallFrac, spread: wa.spread,
    hf: tex.hf, aniso: tex.aniso, glassFrac, ...material,
    windows: win, frame, colorConf, split, len: W / ppm, height: heightM, area: (W * H) / ppm / ppm,
  };
}

/** Compacte JSON-record (alleen getallen/klassen) uit een analyse; null bij te weinig zekerheid over alles. */
export function styleRecord(r) {
  if (!r) return null;
  const r2 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
  const w = r.windows;
  const rec = {
    w: labToHex(r.wall), m: r.mat, t: r.tone, s: r.scale, g: r.glazed ? 1 : 0,
    c: r2(r.colorConf),
  };
  if (r.accent) rec.a = labToHex(r.accent);
  if (r.frame) { rec.f = r.frame.cls; rec.fh = labToHex(r.frame.lab); }
  if (w.conf > 0) { rec.bays = w.bays; rec.bw = r2(w.bayW); rec.fl = r2(w.floorH); rec.ar = r2(w.ar); rec.wc = r2(w.conf); }
  rec.shop = w.shop ? 1 : 0; rec.sc = r2(w.shopConf);
  return rec;
}

/**
 * Meerdere gevelsegmenten van één pand samenvoegen: kleur/materiaal van het segment met de hoogste kleurzekerheid ×
 * oppervlak, raamritme van het segment met de hoogste raamzekerheid, winkelpui van de zekerste pui-meting.
 */
export function mergeRecords(list) {
  const ok = list.filter(Boolean);
  if (!ok.length) return null;
  const best = (score) => ok.reduce((p, q) => (score(q) > score(p) ? q : p));
  const col = best((r) => (r.c ?? 0) * Math.sqrt(r._area ?? 1));
  const out = { ...col };
  const win = best((r) => r.wc ?? 0);
  for (const k of ['bays', 'bw', 'fl', 'ar', 'wc']) { delete out[k]; if (win[k] != null) out[k] = win[k]; }
  const sh = best((r) => r.sc ?? 0);
  out.shop = sh.shop; out.sc = sh.sc;
  delete out._area;
  return out;
}
