// Fusie van meerdere gerectificeerde gevelbeelden: kleurharmonisatie, gewogen mediaan met maskers, witbalans (puur).

/** Index van het gewogen-mediaanelement van vals (gewichten ws > 0); deterministisch bij gelijke waarden (laagste index). */
export function weightedMedianIndex(vals, ws) {
  const idx = vals.map((_, i) => i).filter((i) => ws[i] > 0).sort((a, b) => vals[a] - vals[b] || a - b);
  if (!idx.length) return -1;
  const total = idx.reduce((s, i) => s + ws[i], 0);
  let acc = 0;
  for (const i of idx) { acc += ws[i]; if (acc >= total / 2) return i; }
  return idx[idx.length - 1];
}

/**
 * Harmoniseer kleur van elke laag naar referentielaag `ref` (gain/offset per kanaal op de overlap, gain 0,6..1,6).
 * layers: [{rgb: Uint8ClampedArray (n*3), valid: Uint8Array (n)}]; past rgb in-place aan; retourneert [{gain, offset}].
 */
export function harmonize(layers, ref, n, minOverlap = 200) {
  const R = layers[ref];
  return layers.map((L, li) => {
    const id = { gain: [1, 1, 1], offset: [0, 0, 0] };
    if (li === ref) return id;
    const s = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // per kanaal: sumL, sumR, sumLL, sumRR
    let m = 0;
    for (let i = 0; i < n; i++) {
      if (!L.valid[i] || !R.valid[i]) continue;
      m++;
      for (let c = 0; c < 3; c++) { const a = L.rgb[i * 3 + c], b = R.rgb[i * 3 + c]; s[c * 4] += a; s[c * 4 + 1] += b; s[c * 4 + 2] += a * a; s[c * 4 + 3] += b * b; }
    }
    if (m < minOverlap) return id;
    const gain = [], offset = [];
    for (let c = 0; c < 3; c++) {
      const ma = s[c * 4] / m, mb = s[c * 4 + 1] / m;
      const sa = Math.sqrt(Math.max(1, s[c * 4 + 2] / m - ma * ma)), sb = Math.sqrt(Math.max(1, s[c * 4 + 3] / m - mb * mb));
      const g = Math.max(0.6, Math.min(1.6, sb / sa));
      gain.push(g); offset.push(mb - g * ma);
    }
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) L.rgb[i * 3 + c] = L.rgb[i * 3 + c] * gain[c] + offset[c];
    return { gain, offset };
  });
}

/**
 * Gewogen mediaan per pixel over de lagen (op luminantie; het gekozen monster levert de hele RGB, dus geen kleurmenging).
 * layers: [{rgb, valid, weight (scalair), wmap?: Float32Array (gewicht per pixel)}]. Pixels zonder geldig monster: count 0.
 */
export function fuseLayers(layers, n) {
  const rgb = new Uint8ClampedArray(n * 3), count = new Uint8Array(n);
  const vals = new Array(layers.length), ws = new Array(layers.length);
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let l = 0; l < layers.length; l++) {
      const L = layers[l];
      const w = L.valid[i] ? L.weight * (L.wmap ? L.wmap[i] : 1) : 0;
      ws[l] = w;
      vals[l] = w > 0 ? 0.299 * L.rgb[i * 3] + 0.587 * L.rgb[i * 3 + 1] + 0.114 * L.rgb[i * 3 + 2] : 0;
      if (w > 0) k++;
    }
    if (!k) continue;
    const m = weightedMedianIndex(vals, ws);
    const s = layers[m].rgb;
    rgb[i * 3] = s[i * 3]; rgb[i * 3 + 1] = s[i * 3 + 1]; rgb[i * 3 + 2] = s[i * 3 + 2];
    count[i] = k;
  }
  return { rgb, count };
}

/**
 * Milde witbalans: schaal elk kanaal zodat het 98e percentiel van de gedekte pixels gelijk wordt aan dat van de helderste
 * (schaal 0,85..1,15, met `strength` gemengd). Gevels mogen gekleurd blijven; dit haalt alleen een kleurzweem weg.
 */
export function whiteBalance(rgb, count, n, strength = 0.5) {
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let m = 0;
  for (let i = 0; i < n; i++) { if (!count[i]) continue; m++; for (let c = 0; c < 3; c++) hist[c][rgb[i * 3 + c]]++; }
  if (m < 50) return [1, 1, 1];
  const p98 = hist.map((h) => { let acc = 0; for (let v = 255; v >= 0; v--) { acc += h[v]; if (acc >= m * 0.02) return Math.max(1, v); } return 255; });
  const top = Math.max(...p98);
  const k = p98.map((p) => 1 + (Math.max(0.85, Math.min(1.15, top / p)) - 1) * strength);
  for (let i = 0; i < n; i++) { if (!count[i]) continue; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = rgb[i * 3 + c] * k[c]; }
  return k;
}
