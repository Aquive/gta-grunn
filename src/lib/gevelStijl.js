/*
 * Gevelstijlen per bouwjaar, hoogte en ligging (?stijl=1), naar de werkwijze van Volta (src/facade/styles/*.js,
 * docs/FACADES.md): elke stijl is één bestand met `meta`, `fits(p)`, `layout(p, h)` en `dress(f, h)`; de helpers `H`
 * (rnd/range/chance/pick/mix/tone) zijn een port van Volta's `H` (src/facade/layout.js), op onze hash.
 *
 * MIT License, Copyright (c) 2026 jcllobet (https://github.com/jcllobet/volta). Aangepast voor GTA Grunn: de layout
 * levert geen eigen shader-record maar een afgeleide straatref-spec (lib/streetRef.js: atlasstijl S01–S08, materiaal,
 * kleur, kozijn, assen, pui, top, erker) plus een bandcode voor de gevelshader; de dress legt dozen (dorpels, lateien,
 * lijsten, banden, puilijst) precies op de shaderindeling (lib/stijlDress.js).
 *
 * Puur: geen three, geen DOM. three-kant: src/stijlDress.js; aanhaking: src/straatref.js (addStijlSpecs).
 */
import { hash01 } from './facadeClass.js';
import * as koopmanshuis from './gevelStijlen/grn_koopmanshuis.js';
import * as neorenaissance from './gevelStijlen/grn_neorenaissance.js';
import * as amsterdamseSchool from './gevelStijlen/grn_amsterdamse_school.js';
import * as wederopbouw from './gevelStijlen/grn_wederopbouw.js';
import * as systeembouw from './gevelStijlen/grn_systeembouw.js';
import * as modern from './gevelStijlen/grn_modern.js';
import * as winkelplint from './gevelStijlen/grn_winkelplint.js';

/** '?stijl=…' → 'uit' | 'proef' | 'stad'. Standaard uit. */
export function stijlMode(search = '') {
  const v = new URLSearchParams(search).get('stijl');
  if (v === 'proef') return 'proef';
  if (v === '1' || v === 'stad') return 'stad';
  return 'uit';
}

/** Proefstraten (`?stijl=proef`): één binnen de Diepenring, één erbuiten (Oosterpoort). */
export const STIJL_PROEF = ['Oude Boteringestraat', 'Polderstraat'];

// --- helpers (port van Volta H) -----------------------------------------------------------------------------------
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbHex = (r) => `#${r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

/** Gereedschap voor elke stijl. `o` = plot of front (alles met `seed`); `k` benoemt de vraag: zelfde k = zelfde antwoord. */
export const H = {
  rnd: (o, k) => hash01(o.seed, k),
  range: (o, k, a, b) => a + (b - a) * hash01(o.seed, k),
  chance: (o, k, p) => hash01(o.seed, k) < p,
  pick: (o, k, list) => list[Math.floor(hash01(o.seed, k) * list.length) % list.length],
  clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
  /** Mengt twee kleuren ('#rrggbb'). */
  mix: (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v * (1 - t) + y[i] * t)); },
  /** Lichter (k > 1) of donkerder (k < 1). */
  tone: (a, k) => rgbHex(hexRgb(a).map((v) => v * k)),
};

/** Alle stijlen (winkelplint is een plint-stijl die over de keuze heen gaat, zie `winkelplint.applies`). */
export const STIJLEN = [koopmanshuis, neorenaissance, amsterdamseSchool, wederopbouw, systeembouw, modern];
export const PLINT = winkelplint;
export const STIJL_BY_ID = Object.fromEntries([...STIJLEN, winkelplint].map((s) => [s.meta.id, s]));

/**
 * BAG-bouwjaar 1915 is in Groningen een verzamelwaarde ("vóór 1915, onbekend": ~1000 panden in de kern, de helft binnen
 * de Diepenring). Dat jaar telt als onbekend-oud (`p.old`), niet als jaren '10.
 */
export const BAG_ONBEKEND_OUD = 1915;

/**
 * 1 binnen [a, b], zacht aflopend tot `soft` jaar erbuiten, 0 verder weg; onbekend jaar → `blind`, onbekend maar oud
 * (BAG 1915) → `old` (standaard 0: een moderne stijl past daar niet).
 */
export function built(p, a, b, { soft = 10, blind = 0.15, old = 0 } = {}) {
  if (p.old) return old;
  if (!(p.year > 0)) return blind;
  const out = Math.max(a - p.year, p.year - b);
  return out <= 0 ? 1 : out < soft ? 0.5 * (1 - out / soft) : 0;
}

/**
 * Het perceel zoals een stijl het ziet (Volta `p`). `ctx`: {frontage, street, ring ('in'|null), shopStreet, blok}.
 * `measured` = er is een gemeten kleur (foto, OSM, monument): die gaat voor de stijlkleur.
 */
export function plotOf(b, ctx = {}) {
  const id = String(b.id);
  const j = ctx.jaar; // verbeterd zichtbaar jaar (lib/gevelJaar.js schatJaren): rij, buurt, hoogte, breedte
  return {
    seed: id, id, base: ctx.blok ?? id,
    year: j ? j.year : Number.isFinite(b.bouwjaar) && b.bouwjaar !== BAG_ONBEKEND_OUD ? b.bouwjaar : 0,
    old: j ? j.old : b.bouwjaar === BAG_ONBEKEND_OUD,
    /** onzeker geschat jaar: oudere stijl zonder uitgesproken kenmerken (geen speklagen, erker, klokgevel) */
    neutraal: !!j?.neutraal, jaarBron: j?.bron ?? 'bag', buurt: j?.buurt ?? null,
    H: b.height ?? 8, W: ctx.frontage ?? 6,
    ring: ctx.ring === 'in', street: ctx.street ?? '', shopStreet: !!ctx.shopStreet,
    /** zaak in het pand: BAG-gebruik winkel/horeca of een OSM-winkel/-horeca-poi in de footprint ('winkel'|'horeca'|null) */
    shop: ctx.shop ?? (b.use === 'winkel' || b.use === 'horeca' ? b.use : b.ps?.shop && b.ps.c >= 0.45 ? 'winkel' : null),
    /** beganegrondtype van de generator (fc[2]: 0 = G01 woon, 1–3 = G02–G04 winkel/horeca) */
    fcGround: Array.isArray(b.fc) ? b.fc[2] : null,
    use: b.use ?? 'onbekend',
    measured: !!((b.ps && b.ps.c >= 0.45) || b.colour || b.material || b.monument?.materiaal),
    monumentType: b.monument?.type ?? null, monumentMat: b.monument?.materiaal ?? null,
    roof: b.dakType ?? null,
  };
}

/**
 * Beste stijl voor een perceel (Volta: de hoogste `fits` wint, met wat geluk erdoor). null = geen stijl past
 * (alles < 0,08): dan blijft de bestaande generator.
 */
export function kiesStijl(p, stijlen = STIJLEN) {
  let best = null, score = 0.08;
  for (const s of stijlen) {
    const f = s.fits(p);
    if (!(f > 0)) continue;
    const v = f * (0.85 + 0.3 * hash01(p.seed, `kies:${s.meta.id}`));
    if (v > score) { score = v; best = s; }
  }
  return best;
}

const FRAME_WORDS = new Set(['wit', 'creme', 'groen', 'donker', 'bruin', 'geel', 'rood', 'blauw']);

/**
 * Layout → afgeleide straatref-spec (zelfde pijplijn als laag 1: fc/ps → shadergevel, facades.js-top, bouwkit-erker).
 * `gs` = stijl-id, `gsBand` = band voor de gevelshader ({code, kleur}); gemeten kleur gaat voor de stijlkleur.
 * @returns {object|null}
 */
export function stijlSpec(p, stijl, plint = winkelplint) {
  if (!stijl || !(p.W >= 3)) return null;
  const L = stijl.layout(p, H);
  if (!L) return null;
  const aswijdte = L.aswijdte ?? 2.4;
  const spec = {
    stijl: L.atlas, top: L.top ?? 'plat',
    assen: L.assen ?? Math.max(1, Math.min(12, Math.round(p.W / aswijdte))),
    bronnen: ['bag'], est: ['stijl', 'top', 'assen'], auto: true, gs: stijl.meta.id,
  };
  if (!p.measured && L.kleur) {
    Object.assign(spec, { materiaal: L.materiaal ?? 'baksteen', kleur: L.kleur });
    spec.est.push('materiaal', 'kleur');
  } else if (p.monumentMat === 'pleister') spec.materiaal = 'pleister';
  if (L.kozijn && FRAME_WORDS.has(L.kozijn)) { spec.kozijn = L.kozijn; spec.est.push('kozijn'); }
  if (L.accent) { spec.accent = L.accent; spec.est.push('accent'); }
  if (L.erker) { spec.erker = { ...L.erker, ...(spec.kleur ? { kleur: spec.kleur } : {}) }; spec.est.push('erker'); }
  if (L.band?.code) spec.gsBand = { code: L.band.code, kleur: L.band.kleur };
  if (L.pui) spec.pui = L.pui;
  if (plint?.applies(p)) {
    spec.pui = plint.layout(p, H, L).pui;
    spec.gsPlint = plint.meta.id;
    spec.est.push('pui');
  } else if (!p.shop && p.fcGround >= 1 && p.fcGround <= 3) {
    spec.pui = 'woon'; // generatorwinkelpui zonder zaak (woonpand in een winkelstraat): woonbegane grond
    spec.est.push('pui');
  }
  return spec;
}

/** Stijl-id's met hun naam en jaren (voor rapporten/menu). */
export const STIJL_LIJST = [...STIJLEN, winkelplint].map((s) => ({ id: s.meta.id, naam: s.meta.name, jaren: s.meta.years }));
