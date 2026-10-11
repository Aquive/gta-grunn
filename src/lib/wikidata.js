import { project } from './coords.js';
import { pointInPolygon } from './polygon.js';

/**
 * Wikidata (CC0) → bezienswaardigheden met herkenbare namen. Pure logica voor het fetch-script
 * (`scripts/fetch-wikidata.mjs`) en de koppeling aan het spel (`landmarkInfo.js`).
 * Afgeleid bestand `public/wikidata.json`: { items: [{q, n, d?, y?, a?, r?, i?, w?, c, s, x, z}] } met x/z in lokale meters.
 */

/** P31-waarde (QID) → categorie. Volgorde: eerste treffer wint. */
export const TYPE_CATEGORY = {
  Q16970: 'kerk', Q2977: 'kerk', Q1128397: 'kerk', Q44613: 'klooster', Q33506: 'museum', Q82117: 'poort',
  Q12280: 'brug', Q1068842: 'brug', Q2502622: 'brug', Q158438: 'brug', Q174782: 'plein', Q860861: 'beeld', Q2293362: 'beeld',
  Q5003624: 'monument', Q575759: 'monument', Q574990: 'hofje', Q1244442: 'school', Q18761864: 'gebouw', Q1362225: 'gebouw',
  Q3947: 'huis', Q1202402: 'huis', Q3950: 'huis', Q18760306: 'huis', Q17456783: 'huis', Q17450736: 'huis', Q17391474: 'huis',
  Q41176: 'gebouw', Q811979: 'gebouw', Q1497364: 'gebouw', Q1021645: 'gebouw', Q517820: 'gebouw', Q213441: 'gebouw',
  Q11707: 'gebouw', Q27686: 'gebouw',
  Q797765: 'toren', Q72926449: 'toren', Q55488: 'station', Q34627: 'kerk', Q56242215: 'kerk', Q56242275: 'kerk',
  Q16917: 'gebouw', Q24354: 'gebouw', Q4990623: 'gebouw', Q5171053: 'gebouw', Q25550691: 'gebouw', Q856234: 'gebouw',
  Q1060829: 'gebouw', Q3098879: 'hofje', Q866133: 'museum', Q1863818: 'museum', Q26987258: 'plein', Q184644: 'school', Q1107656: 'park',
};
/** Geen bezienswaardigheid: straten, wijken, grachten, gevelstenen, reliëfs, platen, muurschilderingen, beschermd gezicht. */
export const EXCLUDED_TYPES = new Set(['Q79007', 'Q123705', 'Q523166', 'Q2849607', 'Q245117', 'Q721747', 'Q219423', 'Q133067', 'Q2584998', 'Q838948']);
/** Categorieën die op de kaart een naam kunnen krijgen (huizen en gewone gebouwen alleen bij veel sitelinks). */
const LABEL_CATEGORIES = new Set(['toren', 'station', 'park', 'kerk', 'museum', 'poort', 'brug', 'plein', 'beeld', 'monument', 'hofje', 'klooster', 'school', 'gebouw']);
const CATEGORY_WEIGHT = { toren: 6, station: 6, park: 3, kerk: 6, museum: 6, poort: 5, plein: 4, brug: 3, klooster: 3, hofje: 2, beeld: 1, monument: 1, school: 1, gebouw: 0, huis: -2 };

const qid = (uri) => uri.slice(uri.lastIndexOf('/') + 1);
const val = (b, k) => b?.[k]?.value;

/** Categorie uit P31-QID's; null = uitsluiten (alleen uitgesloten of onbekende types). */
export function categoryOf(types) {
  if (!types?.length) return null;
  for (const t of types) if (TYPE_CATEGORY[t]) return TYPE_CATEGORY[t];
  return null;
}

/** Stap A (basis, per item meerdere rijen door P31) → Map QID → ruw item. */
export function parseBase(bindings) {
  const out = new Map();
  for (const b of bindings) {
    const q = qid(val(b, 'item'));
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(val(b, 'coord') ?? '');
    if (!m) continue;
    let it = out.get(q);
    if (!it) out.set(q, (it = { q, nl: val(b, 'nl'), desc: val(b, 'desc'), lon: +m[1], lat: +m[2], sl: +val(b, 'sl') || 0, types: [] }));
    if (val(b, 'type')) { const t = qid(val(b, 'type')); if (!it.types.includes(t)) it.types.push(t); }
  }
  return out;
}

/** Stap B (details, één rij per item dankzij GROUP BY) → vult de ruwe items aan. */
export function mergeDetails(items, bindings) {
  for (const b of bindings) {
    const it = items.get(qid(val(b, 'item')));
    if (!it) continue;
    const y = /^(-?\d{1,4})/.exec(val(b, 'incy') ?? '');
    if (y) it.inception = +y[1];
    if (val(b, 'archs')) {
      const seen = new Set();
      it.architects = val(b, 'archs').split('; ').filter((a) => a && !seen.has(a.toLowerCase()) && seen.add(a.toLowerCase()));
    }
    if (val(b, 'rijks')) it.rijksnr = val(b, 'rijks').split('; ')[0];
    if (val(b, 'img')) it.image = decodeURIComponent(val(b, 'img').split('/Special:FilePath/').pop());
    if (val(b, 'wp')) it.wp = decodeURIComponent(val(b, 'wp').split('/wiki/').pop()).replace(/_/g, ' ');
  }
}

/** Is dit item relevant genoeg voor het afgeleide bestand? */
export function isRelevant(it, cat = categoryOf(it.types)) {
  if (it.force) return !!it.nl; // handmatige override (EXTRA_QIDS in fetch-wikidata.mjs)
  if (!cat || !it.nl) return false;
  if (/^Q\d+$/.test(it.nl)) return false;
  if (it.sl >= 3 || (cat !== 'huis' && cat !== 'gebouw')) return true;
  return !!(it.rijksnr && (it.architects?.length || it.inception));
}

/** Ruwe items → compacte lijst binnen het speelgebied (ring in lokale meters; null = alles). */
export function deriveItems(raw, ring = null) {
  const out = [];
  for (const it of raw) {
    const c = categoryOf(it.types) ?? (it.force ? 'gebouw' : null);
    if (!isRelevant(it, c)) continue;
    const { x, z } = project(it.lat, it.lon);
    if (ring && !pointInPolygon([x, z], ring)) continue;
    const e = { q: it.q, n: it.nl, c, s: it.sl, x: Math.round(x * 10) / 10 + 0, z: Math.round(z * 10) / 10 + 0 };
    if (it.desc) e.d = it.desc;
    if (it.inception) e.y = it.inception;
    if (it.architects?.length) e.a = [...new Set(it.architects.map((a) => a.trim()))].slice(0, 3).join(', ');
    if (it.rijksnr) e.r = String(it.rijksnr);
    if (it.image) e.i = it.image;
    if (it.wp) e.w = it.wp;
    out.push(e);
  }
  return out.sort((a, b) => b.s - a.s || a.q.localeCompare(b.q, 'en', { numeric: true }));
}

/** Belang voor kaartlabels (hoger = eerder tonen); null = geen kaartlabel. */
export function labelScore(it) {
  if (!LABEL_CATEGORIES.has(it.c)) return it.c !== 'huis' && it.s >= 12 ? it.s : null;
  const sl = it.s;
  if (it.c === 'gebouw' && sl < 6) return null;
  if ((it.c === 'beeld' || it.c === 'monument' || it.c === 'school') && sl < 5) return null;
  if (it.c === 'brug' && sl < 3) return null;
  return sl + (CATEGORY_WEIGHT[it.c] ?? 0) * 2;
}

/** Korte kaartnaam: "Sint-Jozefkerk (Groningen)" → "Sint-Jozefkerk"; lange namen afkappen. */
export function shortName(n, max = 26) {
  let s = n.replace(/\s*\([^)]*\)\s*$/, '').trim();
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Kaartlabels uit Wikidata-items. Handmatige labels gaan voor: een item binnen `near` m van een handmatige
 * label, of met dezelfde naam, vervalt. Resultaat gesorteerd op belang (aflopend), met `score`.
 */
export function mapLabelCandidates(items, manual = [], { near = 45 } = {}) {
  const manualNames = new Set(manual.map((m) => m.label.toLowerCase()));
  const out = [];
  for (const it of items) {
    const score = labelScore(it);
    if (score == null) continue;
    const label = shortName(it.n);
    const low = label.toLowerCase();
    if (manualNames.has(low) || [...manualNames].some((m) => m.length > 4 && (low.includes(m) || m.includes(low)))) continue;
    if (manual.some((m) => Math.hypot(m.x - it.x, m.z - it.z) < near)) continue;
    out.push({ label, x: it.x, z: it.z, score, q: it.q });
  }
  return out.sort((a, b) => b.score - a.score);
}

/**
 * Dichtheidsregel: bij `scale` px/m maximaal de beste labels met minstens `minGapPx` schermafstand ertussen
 * en score >= minScore(scale). Greedy op score. Gebruikt door de grote kaart.
 */
export function pickLabels(cands, scale, { minGapPx = 90, view = null, charPx = 0, lineH = 16, avoid = [], avoidCharPx = charPx } = {}) {
  const minScore = scale < 0.35 ? 30 : scale < 0.7 ? 15 : scale < 1.4 ? 8 : 0;
  // Tekstrechthoek in schermpixels (label rechts van het punt, 7 px offset); zonder charPx of label alleen het punt.
  const rect = (c, cw) => { const w = c.label && cw ? c.label.length * cw : 0; return { x0: c.x * scale - 4, x1: c.x * scale + 7 + w, y0: c.y0 ?? c.z * scale - lineH / 2, y1: c.z * scale + lineH / 2 }; };
  const hit = (a, b) => a.x0 < b.x1 + 2 && b.x0 < a.x1 + 2 && a.y0 < b.y1 && b.y0 < a.y1;
  const placed = avoid.map((m) => rect(m, avoidCharPx));
  const chosen = [];
  for (const c of cands) {
    if (c.score < minScore) break;
    if (view && (c.x < view.minX || c.x > view.maxX || c.z < view.minZ || c.z > view.maxZ)) continue;
    if (chosen.some((o) => Math.hypot(o.x - c.x, o.z - c.z) * scale < (charPx ? minGapPx / 3 : minGapPx))) continue;
    if (charPx) { const r = rect(c, charPx); if (placed.some((p) => hit(r, p))) continue; placed.push(r); }
    chosen.push(c);
  }
  return chosen;
}
