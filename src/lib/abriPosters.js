// Abri-posters (puur): manifest lezen, poster per halte kiezen, atlas-indeling en placeholder-ontwerpen.

/** Abri-formaat (A0-achtig, JCDecaux/Clear Channel): 118,5 × 175 cm. */
export const POSTER_W_M = 1.185, POSTER_H_M = 1.75;
export const POSTER_ASPECT = POSTER_W_M / POSTER_H_M; // ≈ 0,677
export const POSTER_EXT = /\.(jpe?g|png|webp)$/i;

/**
 * Manifest `public/abri/index.json` → lijst bestandsnamen (alleen jpg/png/webp, zonder paden of dubbelen, volgorde behouden).
 * Accepteert een array of `{ posters: [...] }`; elementen mogen strings of `{ file }` zijn. Ongeldig → [].
 */
export function parseManifest(json) {
  let data = json;
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return []; } }
  const list = Array.isArray(data) ? data : Array.isArray(data?.posters) ? data.posters : [];
  const out = [], seen = new Set();
  for (const item of list) {
    const name = typeof item === 'string' ? item : typeof item?.file === 'string' ? item.file : null;
    if (!name) continue;
    const f = name.trim();
    if (!f || f.includes('/') || f.includes('\\') || f.startsWith('.') || !POSTER_EXT.test(f) || seen.has(f)) continue;
    seen.add(f); out.push(f);
  }
  return out;
}

/** FNV-1a + avalanche → [0, 1); deterministisch. */
export function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Stabiele halte-id: naam + afgeronde positie (OSM-haltes hebben geen eigen id in city.json). */
export function stopId(stop) {
  return `${stop.name ?? ''}@${Math.round(stop.x ?? 0)},${Math.round(stop.z ?? 0)}`;
}

/**
 * Poster per halte: {front, back} = posterindex 0..n-1 voor voorzijde (wegkant) en achterzijde.
 * Bij n ≥ 2 verschillen voor en achter altijd; n = 0 → {front: -1, back: -1}.
 */
export function pickPosters(id, n) {
  if (!(n > 0)) return { front: -1, back: -1 };
  const front = Math.floor(hash01(`abri:${id}`) * n) % n;
  if (n === 1) return { front, back: front };
  const back = (front + 1 + (Math.floor(hash01(`abri-back:${id}`) * (n - 1)) % (n - 1))) % n;
  return { front, back };
}

/**
 * Atlas-indeling voor `count` vakken in posterverhouding (portret). Vakbreedte `slotW` (hoogte volgt uit de verhouding),
 * kolommen ≈ vierkante atlas, verkleind tot de atlas binnen `maxSize` past. `pad` px rand per vak tegen uitlopen.
 * @returns {{cols, rows, slotW, slotH, width, height, rect(i): {x,y,w,h}, uv(i): {u0,u1,v0,v1}}} (v = 0 onderaan, flipY-textuur)
 */
export function atlasLayout(count, { slotW = 512, maxSize = 4096, pad = 2 } = {}) {
  const n = Math.max(1, count | 0);
  const cols = Math.min(n, Math.max(1, Math.round(Math.sqrt(n / POSTER_ASPECT)))); // ≈ vierkante atlas
  const rows = Math.ceil(n / cols);
  let w = slotW, h = Math.round(slotW / POSTER_ASPECT);
  const scale = Math.min(1, maxSize / (cols * w), maxSize / (rows * h));
  w = Math.max(8, Math.floor(w * scale)); h = Math.max(8, Math.floor(w / POSTER_ASPECT));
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
 * Plaats een afbeelding (iw × ih) zo in een vak (w × h) dat hij het vak vult (cover, gecentreerd bijsnijden).
 * @returns {{sx, sy, sw, sh}} bronrechthoek in de afbeelding
 */
export function coverCrop(iw, ih, w, h) {
  const target = w / h, src = iw / ih;
  if (src > target) { const sw = ih * target; return { sx: (iw - sw) / 2, sy: 0, sw, sh: ih }; }
  const sh = iw / target;
  return { sx: 0, sy: (ih - sh) / 2, sw: iw, sh };
}

/** Procedurele placeholder-reclames (parodieën, geen echte merken). Kleuren: achtergrond, accent, tekst. */
export const PLACEHOLDERS = [
  { kind: 'game', title: 'GTA', big: 'GRUNN', sub: 'Nu te spelen in de Stad', bg: '#14101f', accent: '#f5c400', ink: '#ffffff' },
  { kind: 'koek', title: 'Grunneger', big: 'KOEK', sub: 'Al sinds de Martini nog klein was', bg: '#7a3b12', accent: '#e9b36a', ink: '#fff4e0' },
  { kind: 'fiets', title: 'Fietsverhuur', big: 'TRAPPEN', sub: 'Zonder slot · met tegenwind', bg: '#1f6f8b', accent: '#ffd23f', ink: '#ffffff' },
  { kind: 'event', title: 'Zomerzon', big: 'FEEST', sub: 'Noorderplantsoen · aug', bg: '#e8483b', accent: '#2b1d52', ink: '#fff7ef' },
  { kind: 'event', title: 'Bommen Berend', big: '28 AUG', sub: 'Vuurwerk · kermis · ontzet', bg: '#0f2a5c', accent: '#ff7a1a', ink: '#ffffff' },
  { kind: 'koffie', title: 'Moi Koffie', big: 'MOI!', sub: 'Bakkie op de Vismarkt', bg: '#2f2a26', accent: '#d9a441', ink: '#f6efe6' },
  { kind: 'event', title: 'Stadsonic', big: 'MUZIEK', sub: 'Januari · overal in de Stad', bg: '#6b2bd9', accent: '#2fe3c3', ink: '#ffffff' },
  { kind: 'mosterd', title: 'Mosterdsoep', big: 'HEET', sub: 'Echt Grunnegs · nait soez\'n', bg: '#f2c230', accent: '#5a3d0a', ink: '#2a1c00' },
  { kind: 'stad', title: 'Er gaat niets', big: 'BOVEN', sub: 'Groningen', bg: '#1a7f3c', accent: '#ffffff', ink: '#ffffff' },
  { kind: 'zwemmen', title: 'Diepswim', big: 'PLONS', sub: 'Zwemmen in het Reitdiep (niet doen)', bg: '#3aa6d9', accent: '#0b3a5b', ink: '#ffffff' },
];

/**
 * Bestandenlijst van public/abri/ → manifestinhoud (gesorteerd). Bij dezelfde naam in meerdere formaten wint de kleinste
 * gebruikelijke spelversie: webp > jpg/jpeg > png (zo kan een groot origineel naast de geconverteerde versie blijven staan).
 */
export function manifestFromFiles(files) {
  const rank = (f) => (/\.webp$/i.test(f) ? 0 : /\.jpe?g$/i.test(f) ? 1 : 2);
  const best = new Map();
  for (const f of parseManifest(files)) {
    const stem = f.replace(POSTER_EXT, '').toLowerCase();
    const cur = best.get(stem);
    if (!cur || rank(f) < rank(cur)) best.set(stem, f);
  }
  return { posters: [...best.values()].sort((a, b) => a.localeCompare(b)) };
}
