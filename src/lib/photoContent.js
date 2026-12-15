// Deterministische inhoudsanalyse van een rechtgetrokken RGBA-gevel. Conservatief: twijfel valt terug op de generator.

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export function contentMetrics(rgba, width, height, { cellsX = 12, cellsY = 8 } = {}) {
  const n = width * height;
  if (!n || rgba.length < n * 4) throw new Error('Ongeldige RGBA-gevel');
  const gray = new Float32Array(n);
  const histogram = new Uint32Array(512);
  let valid = 0, dark = 0, grayish = 0;
  for (let i = 0; i < n; i++) {
    if (rgba[i * 4 + 3] < 128) continue;
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    gray[i] = luma(r, g, b);
    valid++;
    if (gray[i] < 38) dark++;
    if (Math.max(r, g, b) - Math.min(r, g, b) < 16) grayish++;
    histogram[((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)]++;
  }
  let edges = 0, horizontal = 0, vertical = 0, edgeSamples = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x;
    if (rgba[i * 4 + 3] < 128) continue;
    const dx = Math.abs(gray[i + 1] - gray[i - 1]);
    const dy = Math.abs(gray[i + width] - gray[i - width]);
    if (Math.max(dx, dy) > 28) edges++;
    if (dx > 32) vertical++;
    if (dy > 32) horizontal++;
    edgeSamples++;
  }
  let flatCells = 0, detailedCells = 0, usedCells = 0;
  for (let cy = 0; cy < cellsY; cy++) for (let cx = 0; cx < cellsX; cx++) {
    const x0 = Math.floor(cx * width / cellsX), x1 = Math.floor((cx + 1) * width / cellsX);
    const y0 = Math.floor(cy * height / cellsY), y1 = Math.floor((cy + 1) * height / cellsY);
    let count = 0, sum = 0, sum2 = 0;
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      const i = y * width + x;
      if (rgba[i * 4 + 3] < 128) continue;
      const value = gray[i]; count++; sum += value; sum2 += value * value;
    }
    if (count < 4) continue;
    const deviation = Math.sqrt(Math.max(0, sum2 / count - (sum / count) ** 2));
    usedCells++;
    if (deviation < 9) flatCells++;
    if (deviation >= 18) detailedCells++;
  }
  const dominant = Math.max(...histogram);
  const ratio = (value, total = valid) => total ? value / total : 0;
  return {
    validPixels: valid,
    darkFraction: ratio(dark),
    grayFraction: ratio(grayish),
    dominantColorFraction: ratio(dominant),
    edgeFraction: ratio(edges, edgeSamples),
    horizontalEdgeFraction: ratio(horizontal, edgeSamples),
    verticalEdgeFraction: ratio(vertical, edgeSamples),
    flatCellFraction: ratio(flatCells, usedCells),
    detailedCellFraction: ratio(detailedCells, usedCells),
  };
}

export function contentGate(metrics, limits = {}) {
  const g = {
    maxDark: 0.55,
    maxDominantColor: 0.48,
    maxFlatCells: 0.68,
    minDetailedCells: 0.12,
    maxGridEdges: 0.4,
    minGrayPanel: 0.5,
    minGrayPanelDominance: 0.18,
    ...limits,
  };
  if (metrics.darkFraction > g.maxDark) return { ok: false, reason: 'inhoud-donker' };
  if (metrics.grayFraction > g.minGrayPanel && metrics.dominantColorFraction > g.minGrayPanelDominance) return { ok: false, reason: 'inhoud-bouwpaneel' };
  if (metrics.dominantColorFraction > g.maxDominantColor) return { ok: false, reason: 'inhoud-dominant-vlak' };
  if (metrics.flatCellFraction > g.maxFlatCells) return { ok: false, reason: 'inhoud-te-vlak' };
  if (metrics.detailedCellFraction < g.minDetailedCells) return { ok: false, reason: 'inhoud-weinig-detail' };
  if (Math.min(metrics.horizontalEdgeFraction, metrics.verticalEdgeFraction) > g.maxGridEdges) return { ok: false, reason: 'inhoud-rooster' };
  return { ok: true };
}
