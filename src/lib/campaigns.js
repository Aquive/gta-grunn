// Campagnes (puur): campagnes uit JSON lezen (schema §6.1 van docs/gta-grunn-reclame-en-uitingen-systeem.md) en per
// surface deterministisch een asset kiezen (gewogen, per formaat, optioneel op geldigheidsdatum). Zonder campagnes
// leveren de procedurele PLACEHOLDERS (abriPosters.js) placeholder-campagnes.
import { FORMATS } from './adAtlas.js';
import { hash01 } from './abriPosters.js';

const IMG_EXT = /\.(jpe?g|png|webp)$/i;
const str = (v) => typeof v === 'string' && v.trim() !== '';

/** Herkomst is geldig met een licentie en een herkomst (`origin`); auteur is optioneel. */
function validSource(s) {
  return !!s && typeof s === 'object' && str(s.license) && str(s.origin);
}

/** Relatief pad onder public/ (geen leidende /, geen .., geen URL), jpg/png/webp. */
function validPath(p) {
  return str(p) && !p.startsWith('/') && !p.includes('\\') && !p.includes('://') && !p.split('/').includes('..') && IMG_EXT.test(p);
}

/** YYYY-MM-DD (lokale datum) van een Date of string; anders null. */
function dayKey(d) {
  if (d instanceof Date && !isNaN(d)) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
    assets[format] = { path: placeholder ? null : a.path.trim(), source, ...(placeholder ? { placeholder } : {}) };
  }
  if (!Object.keys(assets).length) { errors.push(`${id}: geen bruikbare assets`); return null; }
  const w = Number(c.weight ?? 1);
  const valid = c.valid && typeof c.valid === 'object' ? { from: dayKey(c.valid.from), to: dayKey(c.valid.to) } : null;
  return {
    id, name: str(c.name) ? c.name : id, category: c.category ?? null, weight: Number.isFinite(w) ? Math.max(0, w) : 1,
    valid, tags: Array.isArray(c.tags) ? c.tags.filter(str) : [], source: campSource, assets,
  };
}

/**
 * Lees campagnes: `{campaigns: [...]}`, een array of een JSON-string daarvan.
 * @returns {{campaigns: object[], errors: string[]}} ongeldige campagnes/assets vallen weg met een melding
 */
export function parseCampaigns(json) {
  let data = json;
  if (typeof data === 'string') { try { data = JSON.parse(data); } catch { return { campaigns: [], errors: ['campagnes: geen geldige JSON'] }; } }
  const list = Array.isArray(data) ? data : Array.isArray(data?.campaigns) ? data.campaigns : [];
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
        path: c.assets[format].path, placeholder: c.assets[format].placeholder ?? null, source: c.assets[format].source, campaign: c,
      })));
    }
    return byFormat.get(format);
  };
  return {
    campaigns, errors, assets,
    get: (id) => campaigns.find((c) => c.id === id) ?? null,
    pickFor(key, { format, count = 1, seed = '', date = null, filter = null } = {}) {
      const day = dayKey(date);
      const cands = assets(format).filter((a) => a.weight > 0 && activeOn(a.campaign, day) && (!filter || filter(a)));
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
