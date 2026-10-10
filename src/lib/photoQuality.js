// Kwaliteitspoort voor fotogevels (deterministisch, puur).

export const GATE = {
  minCover: 0.85, // dekking boven de pui
  plinth: 3, // onderste 3 m (pui) mag lager scoren
  plinthMinCover: 0.4,
  minPxPerM: 20,
  minAxis: 0.27, // as-uitlijning van de fusie (photoAlign.axisScore)
  minConsistency: 0.4, // gemiddelde NCC (gradiënten) van de bronnen met de fusie, alleen bij ≥ 2 bronnen
  minPartialHeight: 4, // gedeeltelijke foto (bovenste verdiepingen ontbreken) moet ≥ 4 m hoog zijn
  minPartialFrac: 0.4, // en ≥ 40 % van de gevelhoogte
  minSources: 2, // één losse foto: geen mediaan tegen auto's/bomen/palen vlak voor de camera
};

/** Dekking per rij (rij 0 = bovenrand) uit count (gevelpixels met ≥ 1 monster). */
export function rowCoverage(count, W, H) {
  const rows = new Float32Array(H);
  for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) if (count[y * W + x]) s++; rows[y] = s / W; }
  return rows;
}

/**
 * @param {{rows: Float32Array, y0: number, y1: number, pxPerM: number, axis: number, consistency: number|null}} m
 * @returns {{ok: boolean, mode?: 'full'|'partial', top?: number, coverage: number, reason?: string}}
 */
export function qualityGate({ rows, y0, y1, pxPerM, axis, consistency, sources = 2 }, g = GATE) {
  const H = rows.length, rowH = (y1 - y0) / H;
  const yOf = (r) => y1 - (r + 0.5) * rowH;
  let up = 0, nUp = 0, pl = 0, nPl = 0;
  for (let r = 0; r < H; r++) { if (yOf(r) < y0 + g.plinth) { pl += rows[r]; nPl++; } else { up += rows[r]; nUp++; } }
  const coverage = nUp ? up / nUp : nPl ? pl / nPl : 0;
  const plinth = nPl ? pl / nPl : 1;
  if (coverage === 0 && plinth === 0) return { ok: false, coverage, reason: 'geen-dekking' };
  if (sources < g.minSources) return { ok: false, coverage, reason: 'een-bron' };
  if (pxPerM < g.minPxPerM) return { ok: false, coverage, reason: 'lage-resolutie' };
  if (axis < g.minAxis) return { ok: false, coverage, reason: 'uitlijning' };
  if (consistency != null && consistency < g.minConsistency) return { ok: false, coverage, reason: 'inconsistent' };
  if (plinth < g.plinthMinCover && coverage < g.minCover) return { ok: false, coverage, reason: 'te-weinig-dekking' };
  if (coverage >= g.minCover && plinth >= g.plinthMinCover) return { ok: true, mode: 'full', top: y1, coverage };
  // gedeeltelijk: hoogste top waarbij de band [pui .. top] gemiddeld ≥ minCover gedekt is
  let best = null, sum = 0, cnt = 0;
  for (let r = H - 1; r >= 0; r--) {
    const y = yOf(r);
    if (y < y0 + g.plinth) continue;
    sum += rows[r]; cnt++;
    if (sum / cnt >= g.minCover && rows[r] >= 0.6) best = y + rowH / 2;
  }
  if (best != null && plinth >= g.plinthMinCover && best - y0 >= g.minPartialHeight && (best - y0) / (y1 - y0) >= g.minPartialFrac) {
    return { ok: true, mode: 'partial', top: Math.round(best * 100) / 100, coverage };
  }
  return { ok: false, coverage, reason: 'te-weinig-dekking' };
}

/**
 * Lucht bovenaan het gevelbeeld (BAG-goot hoger dan de echte gevel, of kleine pose-fout): pixels die helder, weinig
 * getextureerd en niet warm van kleur zijn, verbonden met de bovenrand (4-buren flood fill). Zet count op 0, retourneert aantal.
 */
export function removeSky(rgb, count, W, H, { minLum = 165, maxGrad = 10 } = {}) {
  const lum = (i) => 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  const skyLike = (i) => {
    if (!count[i]) return true; // ongedekt mag de vulling doorgeven
    const x = i % W, y = (i - x) / W;
    if (lum(i) < minLum || rgb[i * 3 + 2] + 8 < rgb[i * 3]) return false;
    const r = x + 1 < W ? i + 1 : i - 1, d = y > 0 ? i - W : i + W; // rechts en boven (richting lucht)
    return Math.abs(lum(i) - lum(r)) + Math.abs(lum(i) - lum(d)) <= maxGrad;
  };
  const seen = new Uint8Array(W * H), stack = [];
  for (let x = 0; x < W; x++) if (skyLike(x)) { seen[x] = 1; stack.push(x); }
  let removed = 0;
  while (stack.length) {
    const i = stack.pop();
    if (count[i]) { count[i] = 0; removed++; }
    const x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x + 1 < W ? i + 1 : -1, i - W, i + W]) {
      if (j < 0 || j >= W * H || seen[j]) continue;
      if (skyLike(j)) { seen[j] = 1; stack.push(j); }
    }
  }
  return removed;
}
