// Campagnes (puur): campagnes uit JSON lezen (schema §6.1 van docs/gta-grunn-reclame-en-uitingen-systeem.md) en per
// surface deterministisch een asset kiezen (gewogen, per formaat, optioneel op geldigheidsdatum). Zonder campagnes
// leveren de procedurele PLACEHOLDERS (abriPosters.js) placeholder-campagnes.
import { FORMATS } from './adAtlas.js';
import { hash01 } from './abriPosters.js';

const IMG_EXT = /\.(jpe?g|png|webp)$/i;

/**
 * Objecten waarop een campagne kan hangen (`placements` in campaigns.json). Elk object kiest alleen uit campagnes met
 * zijn eigen placement (`campaignsFor`/`placementFilter`); een campagne zonder `placements` mag overal (oud schema).
 */
export const PLACEMENT_FORMATS = Object.freeze({
  abri: ['poster_abri'], zuil: ['poster_vertical'], lantaarn: ['poster_small'], verkiezingsbord: ['poster_small'], prikbord: ['poster_small', 'square'],
  stoepbord: ['poster_vertical'], raam: ['poster_vertical'], billboard: ['billboard'], bouwhek: ['banner', 'billboard'], spandoek: ['banner'], vlag: ['flag'],
});
export const PLACEMENTS = Object.freeze(Object.keys(PLACEMENT_FORMATS));
const listOf = (json) => (Array.isArray(json) ? json : Array.isArray(json?.campaigns) ? json.campaigns : []);

/** Mag campagne `c` (ruw uit JSON of genormaliseerd) op object `placement`? Zonder `placements` = overal. */
export function allowsPlacement(c, placement) {
  return !Array.isArray(c?.placements) || c.placements.includes(placement);
}
/** Ruwe campagnes (JSON, array of `{campaigns}`) voor één object: de invoer voor `createCampaignRegistry`. */
export const campaignsFor = (json, placement) => listOf(json).filter((c) => allowsPlacement(c, placement));
/** Assetfilter (voor `pickFor({filter})`): alleen assets van campagnes met deze placement. */
export const placementFilter = (placement) => (a) => allowsPlacement(a?.campaign ?? a, placement);
/** Register met alleen de campagnes voor `placement` (zo komen er ook alleen hun assets in de atlas). */
export const placementRegistry = (json, placement) => createCampaignRegistry(campaignsFor(json, placement));
const str = (v) => typeof v === 'string' && v.trim() !== '';

/** Herkomst is geldig met een licentie en een herkomst (`origin`); auteur is optioneel. */
function validSource(s) {
  return !!s && typeof s === 'object' && str(s.license) && str(s.origin);
}

/** Relatief pad onder public/ (geen leidende /, geen .., geen URL), jpg/png/webp. */
function validPath(p) {
  return str(p) && !p.startsWith('/') && !p.includes('\\') && !p.includes('://') && !p.split('/').includes('..') && IMG_EXT.test(p);
}

const p2 = (n) => String(n).padStart(2, '0');
/** YYYY-MM-DD (lokale datum) van een Date, een speldatum {y, m, d} (`day.date`) of een string; anders null. */
export function dayKey(d) {
  if (d instanceof Date && !isNaN(d)) return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  if (d && typeof d === 'object' && Number.isFinite(d.y) && Number.isFinite(d.m) && Number.isFinite(d.d)) return `${d.y}-${p2(d.m)}-${p2(d.d)}`;
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null;
}

function normalizeCampaign(c, errors) {
  if (!c || typeof c !== 'object' || !str(c.id)) { errors.push('campagne zonder id overgeslagen'); return null; }
  const id = c.id.trim();
  const campSource = validSource(c.source) ? c.source : null;
  const assets = {};
  for (const [format, raw] of Object.entries(c.assets ?? {})) {
    if (!FORMATS[format]) { errors.push(`${id}: onbekend formaat ${format}`); continue; }
    const a = typeof raw === 'string' ? { path: raw } : raw && typeof raw === 'object' ? raw : null;
    if (!a) { errors.push(`${id}.${format}: ongeldig asset`); continue; }
    const placeholder = a.placeholder && typeof a.placeholder === 'object' ? a.placeholder : null;
    if (!placeholder && !validPath(a.path)) { errors.push(`${id}.${format}: ongeldig pad ${a.path}`); continue; }
    const source = validSource(a.source) ? a.source : campSource;
    if (!source) { errors.push(`${id}.${format}: geen herkomst/licentie (source.license + source.origin)`); continue; }
    assets[format] = { path: placeholder ? null : a.path.trim(), source, slogan: str(a.slogan) ? a.slogan.trim() : null, ...(placeholder ? { placeholder } : {}) };
  }
  if (!Object.keys(assets).length) { errors.push(`${id}: geen bruikbare assets`); return null; }
  const w = Number(c.weight ?? 1);
  const valid = c.valid && typeof c.valid === 'object' ? { from: dayKey(c.valid.from), to: dayKey(c.valid.to) } : null;
  let placements = null;
  if (Array.isArray(c.placements)) {
    placements = c.placements.filter(str);
    for (const p of placements) if (!PLACEMENTS.includes(p)) errors.push(`${id}: onbekende placement ${p}`);
  }
  return {
    id, name: str(c.name) ? c.name : id, brand: str(c.brand) ? c.brand : id, slogan: str(c.slogan) ? c.slogan.trim() : null, category: c.category ?? null, weight: Number.isFinite(w) ? Math.max(0, w) : 1,
    valid, tags: Array.isArray(c.tags) ? c.tags.filter(str) : [], placements, areas: Array.isArray(c.areas) ? c.areas.filter(str) : [],
    shops: Array.isArray(c.shops) ? c.shops.filter(str) : [], source: campSource, assets,
  };
}

/**
 * Lees campagnes: `{campaigns: [...]}`, een array of een JSON-string daarvan.
 * @returns {{campaigns: object[], errors: string[]}} ongeldige campagnes/assets vallen weg met een melding
 */
export function parseCampaigns(json) {
  let data = json;
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return { campaigns: [], errors: ['campagnes: geen geldige JSON'] }; } }
  const list = listOf(data);
  const errors = [], campaigns = [], seen = new Set();
  for (const raw of list) {
    const c = normalizeCampaign(raw, errors);
    if (!c) continue;
    if (seen.has(c.id)) { errors.push(`${c.id}: dubbele id overgeslagen`); continue; }
    seen.add(c.id); campaigns.push(c);
  }
  return { campaigns, errors };
}

/** Procedurele placeholder-ontwerpen als campagnes (asset zonder pad, met `placeholder` = het ontwerp). */
export function placeholderCampaigns(designs, format = 'poster_abri') {
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel)', origin: 'procedureel getekend (src/abri.js)' };
  return designs.map((d, i) => ({ id: `placeholder-${i}-${d.kind}`, name: d.title, category: 'placeholder', source, assets: { [format]: { placeholder: d } } }));
}

/**
 * Slogan van een gekozen asset (bekijkmodus): `slogan` van het asset (tekst per formaat), dan die van de campagne, anders uit het placeholder-ontwerp
 * (`sub`, of de regels na de eerste van een billboard). Null als er niets is.
 */
export function sloganOf(asset) {
  if (!asset) return null;
  if (str(asset.slogan)) return asset.slogan;
  if (str(asset.campaign?.slogan)) return asset.campaign.slogan;
  const p = asset.placeholder;
  if (str(p?.sub)) return p.sub;
  if (Array.isArray(p?.lines) && p.lines.length > 1) return p.lines.slice(1).filter(str).join(' ') || null;
  return null;
}

const activeOn = (c, day) => !day || !c.valid || ((!c.valid.from || day >= c.valid.from) && (!c.valid.to || day <= c.valid.to));

function weighted(list, r) {
  const total = list.reduce((s, a) => s + a.weight, 0);
  let x = r * total;
  for (const a of list) { x -= a.weight; if (x < 0) return a; }
  return list[list.length - 1];
}

/**
 * Register van campagnes. `assets(format)` = alle assets van dat formaat (vaste volgorde, = atlasvolgorde);
 * `pickFor(surfaceKey, {format, count, seed, date, filter})` = `count` assets, deterministisch per surface en seed,
 * gewogen op `weight` (0 = nooit), zolang mogelijk zonder herhaling. `date` filtert op `valid.from/to` (inclusief).
 */
export function createCampaignRegistry(input = []) {
  const { campaigns, errors } = Array.isArray(input) || typeof input === 'string' || input?.campaigns ? parseCampaigns(input) : { campaigns: [], errors: [] };
  const byFormat = new Map();
  const assets = (format) => {
    if (!byFormat.has(format)) {
      byFormat.set(format, campaigns.filter((c) => c.assets[format]).map((c, index) => Object.freeze({
        campaignId: c.id, name: c.name, category: c.category, format, index, weight: c.weight,
        path: c.assets[format].path, placeholder: c.assets[format].placeholder ?? null, source: c.assets[format].source, slogan: c.assets[format].slogan ?? null, campaign: c,
      })));
    }
    return byFormat.get(format);
  };
  /** Kiesbare assets van `format` (gewicht > 0, geldig op `date`, `filter`): invoer voor de verdeler (lib/adMix.js). */
  const candidates = (format, { date = null, filter = null } = {}) => {
    const day = dayKey(date);
    return assets(format).filter((a) => a.weight > 0 && activeOn(a.campaign, day) && (!filter || filter(a)));
  };
  return {
    campaigns, errors, assets,
    /** Heeft een campagne een geldigheidsdatum? Alleen dan maakt de speldatum uit voor de keuze. */
    dated: campaigns.some((c) => c.valid && (c.valid.from || c.valid.to)),
    get: (id) => campaigns.find((c) => c.id === id) ?? null,
    candidates,
    pickFor(key, { format, count = 1, seed = '', date = null, filter = null } = {}) {
      const cands = candidates(format, { date, filter });
      if (!cands.length) return [];
      const out = [];
      for (let k = 0; k < count; k++) {
        const rest = cands.filter((a) => !out.includes(a));
        out.push(weighted(rest.length ? rest : cands, hash01(`${seed}|${key}|${k}`)));
      }
      return out;
    },
  };
}
