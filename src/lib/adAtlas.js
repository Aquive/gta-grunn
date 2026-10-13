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
 * Eén atlas voor meerdere formaten: per formaat een eigen raster (slotbreedte uit FORMATS × `scale`), onder elkaar.
 * Past het niet binnen `maxSize`, dan worden alle slots evenredig verkleind.
 * @param {{format: string, count: number}[]} groups
 * @returns {{width, height, scale, formats: string[], slot(f): {w,h}|null, rect(f, i): {x,y,w,h}|null, uv(f, i)|null}}
 */
export function packAtlas(groups, { maxSize = 4096, pad = 2, scale = 1 } = {}) {
  const list = groups.filter((g) => FORMATS[g.format] && g.count > 0);
  let s = scale, grids, width, height;
  for (let tries = 0; tries < 12; tries++) {
    grids = new Map(); width = 0; height = 0;
    for (const { format, count } of list) {
      const f = FORMATS[format];
      const G = gridLayout(count, { aspect: f.aspect, slotW: Math.max(8, Math.round(f.slot[0] * s)), maxSize: Infinity, pad });
      grids.set(format, { G, y: height, count: Math.max(1, count | 0) });
      width = Math.max(width, G.width); height += G.height;
    }
    if (width <= maxSize && height <= maxSize) break;
    s *= Math.min(maxSize / width, maxSize / height) * 0.999;
  }
  width = Math.max(1, width); height = Math.max(1, height);
  const rect = (format, i) => {
    const e = grids.get(format);
    if (!e || !(i >= 0 && i < e.count)) return null;
    const r = e.G.rect(i);
    return { x: r.x, y: r.y + e.y, w: r.w, h: r.h };
  };
  const uv = (format, i) => {
    const q = rect(format, i);
    return q && { u0: q.x / width, u1: (q.x + q.w) / width, v0: 1 - (q.y + q.h) / height, v1: 1 - q.y / height };
  };
  const slot = (format) => { const e = grids.get(format); return e ? { w: e.G.slotW, h: e.G.slotH } : null; };
  return { width, height, scale: s, formats: [...grids.keys()], slot, rect, uv };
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
