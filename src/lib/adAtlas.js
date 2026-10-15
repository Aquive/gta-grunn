// Reclame-atlas (puur): contentformaten (§4 van docs/gta-grunn-reclame-en-uitingen-systeem.md), atlasgroepen (§13.1),
// rasterindeling per formaat en beeldpassing (cover/contain/stretch). Gegeneraliseerd uit de abri-atlas.

/**
 * Contentformaten: `aspect` = breedte/hoogte, `slot` = atlasslot in het spel (px), `source` = aanbevolen exportmaat.
 * `poster_abri` is het Abri-formaat 118,5 × 175 cm (zie POSTER_W_M/POSTER_H_M in abriPosters.js).
 */
export const FORMATS = Object.freeze({
  poster_abri: { aspect: 1185 / 1750, slot: [512, 756], source: [1024, 1512] },
  poster_vertical: { aspect: 2 / 3, slot: [512, 768], source: [1024, 1536] },
  poster_small: { aspect: 2 / 3, slot: [256, 384], source: [512, 768] },
  billboard: { aspect: 16 / 9, slot: [1024, 576], source: [2048, 1152] },
  banner: { aspect: 3, slot: [768, 256], source: [1536, 512] },
  square: { aspect: 1, slot: [256, 256], source: [512, 512] },
  flag: { aspect: 2 / 3, slot: [256, 384], source: [512, 768] },
});

/** Hooguit twee atlassen van 4096² voor alle reclame samen (§13.1): staande en liggende/vierkante formaten. */
export const ATLAS_GROUPS = Object.freeze({
  portrait: ['poster_abri', 'poster_vertical', 'poster_small', 'flag'],
  wide: ['billboard', 'banner', 'square'],
});

export const FITS = ['contain', 'cover', 'stretch'];

/** Atlasgroep van een formaat, of null. */
export function atlasGroupOf(format) {
  for (const [g, list] of Object.entries(ATLAS_GROUPS)) if (list.includes(format)) return g;
  return null;
}

/**
 * Raster voor `count` vakken in verhouding `aspect`. Vakbreedte `slotW` (hoogte volgt), kolommen ≈ vierkante atlas,
 * verkleind tot de atlas binnen `maxSize` past; `pad` px rand per vak tegen uitlopen.
 * @returns {{cols, rows, slotW, slotH, width, height, rect(i): {x,y,w,h}, uv(i): {u0,u1,v0,v1}}} (v = 0 onderaan, flipY-textuur)
 */
export function gridLayout(count, { aspect, slotW = 512, maxSize = 4096, pad = 2 } = {}) {
  const n = Math.max(1, count | 0);
  const cols = Math.min(n, Math.max(1, Math.round(Math.sqrt(n / aspect)))); // ≈ vierkante atlas
  const rows = Math.ceil(n / cols);
  let w = slotW, h = Math.round(slotW / aspect);
  const scale = Math.min(1, maxSize / (cols * w), maxSize / (rows * h));
  w = Math.max(8, Math.floor(w * scale)); h = Math.max(8, Math.floor(w / aspect));
  const width = cols * w, height = rows * h;
  const rect = (i) => {
    const c = i % cols, r = Math.floor(i / cols);
    return { x: c * w + pad, y: r * h + pad, w: w - 2 * pad, h: h - 2 * pad };
  };
  const uv = (i) => {
    const q = rect(i);
    return { u0: q.x / width, u1: (q.x + q.w) / width, v0: 1 - (q.y + q.h) / height, v1: 1 - q.y / height };
  };
  return { cols, rows, slotW: w, slotH: h, width, height, rect, uv };
}

/**
 * Eén atlas voor meerdere rasters (gedeelde reclame-atlas, src/adAtlas.js): per groep een eigen raster, als planken
 * (shelves) naast en onder elkaar. Een groep is `{format, count}` (slotbreedte uit FORMATS × `scale`) of met eigen
 * `key` (meerdere rasters van hetzelfde formaat, bv. andere tekenstijl of resolutie), `slotW` (px vóór `scale`) en/of
 * `aspect` (vrij formaat, bv. een kopstrook). Past het niet binnen `maxSize`, dan worden alle slots evenredig verkleind.
 * @param {{format: string, count: number, key?: string, slotW?: number, aspect?: number}[]} groups
 * @returns {{width, height, scale, formats: string[], slot(k): {w,h}|null, rect(k, i): {x,y,w,h}|null, uv(k, i)|null}}
 *   k = `key` (standaard het formaat)
 */
export function packAtlas(groups, { maxSize = 4096, pad = 2, scale = 1 } = {}) {
  const list = groups.map((g) => ({
    key: g.key ?? g.format, count: Math.max(1, g.count | 0), ok: g.count > 0,
    aspect: g.aspect ?? FORMATS[g.format]?.aspect, slotW: g.slotW ?? FORMATS[g.format]?.slot[0],
  })).filter((g) => g.ok && g.aspect > 0 && g.slotW > 0);
  const tryScale = (k) => shelfPack(list.map((g) => ({ g, G: gridLayout(g.count, { aspect: g.aspect, slotW: Math.max(8, Math.round(g.slotW * k)), maxSize: Infinity, pad }) })), maxSize);
  const fits = (r) => r.width <= maxSize && r.height <= maxSize;
  let s = scale, fail = null, r = tryScale(s);
  for (let tries = 0; tries < 16 && !fits(r); tries++) {
    fail = s;
    s *= Math.min(1, maxSize / r.width, maxSize / r.height) * 0.999;
    r = tryScale(s);
  }
  // De verkleiningsstap kan ver doorschieten (plankindeling springt): zoek tussen passend en te groot de grootste schaal die past.
  if (fail !== null && fits(r)) {
    let lo = s, hi = fail;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) / 2, t = tryScale(mid);
      if (fits(t)) { lo = mid; r = t; } else hi = mid;
    }
    s = lo;
  }
  let { grids, width, height } = r;
  width = Math.max(1, width); height = Math.max(1, height);
  const rect = (key, i) => {
    const e = grids.get(key);
    if (!e || !(i >= 0 && i < e.count)) return null;
    const r = e.G.rect(i);
    return { x: r.x + e.x, y: r.y + e.y, w: r.w, h: r.h };
  };
  const uv = (key, i) => {
    const q = rect(key, i);
    return q && { u0: q.x / width, u1: (q.x + q.w) / width, v0: 1 - (q.y + q.h) / height, v1: 1 - q.y / height };
  };
  const slot = (key) => { const e = grids.get(key); return e ? { w: e.G.slotW, h: e.G.slotH } : null; };
  return { width, height, scale: s, formats: [...grids.keys()], slot, rect, uv };
}

/**
 * Rasters op planken (hoogste eerst). Probeert een paar plankbreedtes tussen het breedste raster en `maxSize` en kiest
 * de indeling die binnen `maxSize` past met het kleinste oppervlak (anders de minst te grote).
 */
function shelfPack(gs, maxSize) {
  const area = gs.reduce((a, { G }) => a + G.width * G.height, 0);
  const widest = gs.reduce((a, { G }) => Math.max(a, G.width), 0);
  const order = gs.map((x, i) => i).sort((a, b) => gs[b].G.height - gs[a].G.height || a - b);
  const tryWidth = (shelfW) => {
    const grids = new Map();
    let x = 0, y = 0, rowH = 0, width = 0;
    for (const i of order) {
      const { g, G } = gs[i];
      if (x > 0 && x + G.width > shelfW) { y += rowH; x = 0; rowH = 0; }
      grids.set(g.key, { G, x, y, count: g.count });
      x += G.width; rowH = Math.max(rowH, G.height); width = Math.max(width, x);
    }
    return { grids, width, height: y + rowH };
  };
  const cap = Math.max(widest, maxSize);
  const widths = new Set([widest, Math.max(widest, Math.min(cap, Math.ceil(Math.sqrt(area))))]);
  for (let k = 1; k <= 8; k++) widths.add(Math.round(widest + (cap - widest) * k / 8));
  let best = null, bestScore = Infinity;
  for (const w of widths) {
    const r = tryWidth(w);
    const over = Math.max(r.width, r.height) > maxSize;
    const score = (over ? 1e12 * Math.max(r.width, r.height) : 0) + r.width * r.height + Math.abs(r.width - r.height);
    if (score < bestScore) { best = r; bestScore = score; }
  }
  return best;
}

/**
 * Plaats een afbeelding (iw × ih) zo in een vak (w × h) dat hij het vak vult (cover, gecentreerd bijsnijden).
 * @returns {{sx, sy, sw, sh}} bronrechthoek in de afbeelding
 */
export function coverCrop(iw, ih, w, h) {
  const target = w / h, src = iw / ih;
  if (src > target) { const sw = ih * target; return { sx: (iw - sw) / 2, sy: 0, sw, sh: ih }; }
  const sh = iw / target;
  return { sx: 0, sy: (ih - sh) / 2, sw: iw, sh };
}

/**
 * Bron- en doelrechthoek voor een afbeelding in een vak van w × h, per fit:
 * cover = vullen en gecentreerd bijsnijden; contain = heel beeld, gecentreerd met randen; stretch = uitrekken.
 * Doel is relatief aan het vak. Onbekende fit → contain (nooit onbedoeld bijsnijden).
 */
export function fitRect(iw, ih, w, h, fit = 'contain') {
  if (fit === 'cover') return { ...coverCrop(iw, ih, w, h), dx: 0, dy: 0, dw: w, dh: h };
  if (fit === 'stretch') return { sx: 0, sy: 0, sw: iw, sh: ih, dx: 0, dy: 0, dw: w, dh: h };
  const k = Math.min(w / iw, h / ih), dw = iw * k, dh = ih * k;
  return { sx: 0, sy: 0, sw: iw, sh: ih, dx: (w - dw) / 2, dy: (h - dh) / 2, dw, dh };
}
