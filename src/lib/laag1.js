/**
 * Laag 1 (breedte-eerst, docs/backlog.md): een verbeterronde op de bestaande gevelgenerator, geen nieuw systeem.
 * Voor elk ongebakken BAG-pand zonder straatreferentie maakt `autoSpec` een *afgeleide* spec in het straatref-formaat
 * (lib/streetRef.js) uit bestaande data (BAG-bouwjaar/-hoogte/-dak, gevelclassificatie `fc`, rijks-/gemeentelijk
 * monument, OSM-kleur/-materiaal, fotometing `ps`). Die spec loopt daarna door precies dezelfde pijplijn als een
 * handgemaakte spec: fc/ps (applyStreetRefs) → shadergevel (assen) → 3D-gevel (lib/facade3d.js: lijsten, kozijnen,
 * dorpels, kroonlijst) → bouwkit (erker). Alles is geschat (`est`), niets is gezien; een echte spec gaat altijd voor.
 *
 * Wat het oplost (nulmeting Oude Boteringestraat + Paterswoldseweg, rapport fix-laag1-report.md):
 *  1. vlak: zonder spec geen 3D-reliëf → nu kroonlijst, verdiepingslijsten, kozijnen met negge, dorpels, plint;
 *  2. stijl: BAG-bouwjaar = bouwjaar van de kern (Oude Boteringestraat: 1450), maar de zichtbare gevel is bijna altijd
 *     een latere lijstgevel → `zichtbareStijl` (S01/S02 → S03/S04, tenzij het monumentregister een topgevel noemt);
 *  3. raamritme: aswijdte per stijl zoals in de straat (herenhuis ~2 m) i.p.v. de brede generatorassen (3,0–3,2 m);
 *  4. kleur: historische gevels vaker gepleisterd/geschilderd (wit, crème, grijs) en gedempte baksteen;
 *  5. buren: rijtjes uit één bouwjaar (jaren '30) krijgen één kleur per blok (`ensembles`) i.p.v. een lappendeken.
 *
 * Aan/uit: `?laag1=test` (alleen de proefstraten), `?laag1=1` (hele stad), standaard uit (oud gedrag).
 * Puur: geen three, geen DOM. three-kant: src/straatref.js (addLaag1Specs). Tests: tests/laag1.test.js.
 */
import { decodeFc, hash01 } from './facadeClass.js';
import { adjustColor } from './facadePalette.js';

/** '?laag1=…' → 'uit' | 'test' | 'stad'. */
export function laag1Mode(search = '') {
  const v = new URLSearchParams(search).get('laag1');
  if (v === 'test') return 'test';
  if (v === '1' || v === 'stad') return 'stad';
  return 'uit';
}

/**
 * Proefstraten: een pand doet mee als zijn straatgevel aan een weg met deze naam ligt (en, als `z` gegeven is,
 * het gevelmidden binnen dat z-bereik valt: het jaren-'30-stuk van de Paterswoldseweg, niet de wederopbouw verderop).
 */
export const PROEFSTRATEN = [
  { naam: 'Oude Boteringestraat' },
  { naam: 'Paterswoldseweg', z: [840, 1500] },
];

/** Hoort een straatgevel (naam van de weg ervoor, midden [x, z]) bij een proefstraat? */
export function inProef(straat, mid, straten = PROEFSTRATEN) {
  return straten.some((s) => s.naam === straat && (!s.z || (mid[1] >= s.z[0] && mid[1] <= s.z[1])));
}

const GABLE_TYPES = new Set(['trapgevel', 'klokgevel', 'halsgevel', 'tuitgevel', 'puntgevel']);
const TOP_FROM_FC = { trapgevel: 'trap', tuitgevel: 'punt', klokgevel: 'klok', ornamentale_topgevel: 'orn' };

/**
 * Zichtbare gevelstijl. De BAG kent het bouwjaar van de kern; in de binnenstad kregen bijna alle oudere panden in de
 * 18e/19e eeuw een nieuwe lijstgevel. Regel: kern vóór 1750 zonder topgevel volgens het monumentregister → S03
 * (neoclassicistisch, 65 %) of S04 (eclectisch, 35 %). Met een topgevel uit het register blijft de oude stijl.
 * @param {object} b  pand ({id, bouwjaar, monument, fc})
 * @returns {{stijl: string, verbouwd: boolean}}
 */
export function zichtbareStijl(b) {
  const fc = decodeFc(b.fc);
  const stijl = fc?.facade_style ?? 'S04';
  const n = Number(stijl.slice(1));
  if (n > 2) return { stijl, verbouwd: false };
  if (GABLE_TYPES.has(b.monument?.type)) return { stijl, verbouwd: false };
  return { stijl: hash01(b.id, 'laag1-stijl') < 0.65 ? 'S03' : 'S04', verbouwd: true };
}

/** Aswijdte (m) zoals in de straat gemeten: herenhuis ~2 m, jaren '30 ~2,5 m, wederopbouw en modern breder. */
export const ASWIJDTE = { S01: 2.2, S02: 1.9, S03: 2.1, S04: 2.0, S05: 2.2, S06: 2.5, S07: 2.8, S08: 3.2 };

/** Raamassen op de verdiepingen voor een straatgevel van `frontage` m in stijl `stijl` (1..12). */
export function raamAssen(frontage, stijl) {
  if (!(frontage > 0)) return 1;
  const w = ASWIJDTE[stijl] ?? 2.2;
  return Math.max(1, Math.min(12, Math.round(frontage / w)));
}

/**
 * Geveltop (spec-`top`) uit stijl, classificatie en dak:
 *  - oude stijl die bleef (S01/S02): de topgevel uit het register of de classificatie (trap/punt/klok), anders lijst;
 *  - S02–S05 als lijstgevel: 'lijst' (kroonlijst op de goot);
 *  - S05 met ornamentale top uit de classificatie: 'orn';
 *  - vanaf S06 (jaren '30 en later): 'plat' (geen topgevel; goot/daktrim, het BAG-dak doet de rest).
 */
export function dakTop(b, stijl, verbouwd = false) {
  const n = Number(stijl.slice(1));
  const fc = decodeFc(b.fc);
  if (n >= 6) return 'plat';
  if (!verbouwd && n <= 2) {
    const mt = b.monument?.type;
    if (mt === 'trapgevel') return 'trap';
    if (mt === 'klokgevel' || mt === 'halsgevel') return 'klok';
    if (mt === 'tuitgevel' || mt === 'puntgevel') return 'punt';
    return TOP_FROM_FC[fc?.facade_top] ?? 'lijst';
  }
  if (n === 5 && fc?.facade_top === 'ornamentale_topgevel') return 'orn';
  return 'lijst';
}

/** Gedempte paletten (sRGB zoals overdag bedoeld, géén kalibratie meer: ps.l1). */
export const LAAG1_PALETTEN = {
  pleister: { materiaal: 'pleister', kleuren: ['#ece8de', '#e8e1cf', '#f0ece4', '#e3dccb', '#ddd5c2', '#e9e4d8'] },
  grijs: { materiaal: 'geverfd', kleuren: ['#7b7d7c', '#8d8f8c', '#6a6e70', '#9a9893', '#5f6366', '#84807a'] },
  donkerrood: { materiaal: 'baksteen', kleuren: ['#7a3f31', '#6f3a2e', '#83473a', '#6a4136', '#5e3a32', '#76443a'] },
  oranjerood: { materiaal: 'baksteen', kleuren: ['#9b5038', '#a2573f', '#8e4a36', '#96543e'] },
  geel: { materiaal: 'baksteen', kleuren: ['#a88d68', '#9a7f5d', '#b09670', '#8f7656'] },
  jaren30: { materiaal: 'baksteen', kleuren: ['#6e3a2c', '#7a4332', '#5f372c', '#844a36', '#6b4134', '#73392e'] },
};

/** Kans per palet per zichtbare stijl (S07/S08: geen eigen kleur, het bestaande periodepalet blijft). */
export const LAAG1_GEWICHTEN = {
  S01: { oranjerood: 0.5, donkerrood: 0.2, geel: 0.15, pleister: 0.15 },
  S02: { oranjerood: 0.45, donkerrood: 0.2, geel: 0.15, pleister: 0.2 },
  S03: { pleister: 0.45, grijs: 0.15, donkerrood: 0.3, oranjerood: 0.1 },
  S04: { pleister: 0.3, grijs: 0.15, donkerrood: 0.45, geel: 0.1 },
  S05: { pleister: 0.25, donkerrood: 0.5, geel: 0.25 },
  S06: { jaren30: 0.85, geel: 0.15 },
};

function pick(weights, u) {
  const keys = Object.keys(weights);
  const total = keys.reduce((s, k) => s + weights[k], 0);
  let acc = 0;
  for (const k of keys) { acc += weights[k] / total; if (u < acc) return k; }
  return keys.at(-1);
}

const bbox = (fp) => {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of fp) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return [x0, z0, x1, z1];
};

/** Vanaf dit bouwjaar zijn aangrenzende panden uit hetzelfde jaar één bouwblok (rijtjes, jaren '30, wederopbouw). */
export const ENSEMBLE_VANAF = 1880;

/**
 * Bouwblokken: aangrenzende panden (bbox 0,4 m vergroot overlapt) met hetzelfde bouwjaar (± 1) vanaf ENSEMBLE_VANAF
 * en een hoogteverschil < 2 m. Union-find; sleutel = kleinste id van het blok. Oudere panden: eigen sleutel.
 * @returns {Map<string, string>} id → bloksleutel
 */
export function ensembles(buildings, { pad = 0.4, cell = 40 } = {}) {
  const parent = new Map();
  const find = (a) => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) { if (ra < rb) parent.set(rb, ra); else parent.set(ra, rb); } };
  const grid = new Map(), items = [];
  for (const b of buildings) {
    const id = String(b.id);
    parent.set(id, id);
    if (!(b.bouwjaar >= ENSEMBLE_VANAF) || !b.footprint?.length) continue;
    const [x0, z0, x1, z1] = bbox(b.footprint);
    const it = { id, b, bx: [x0 - pad, z0 - pad, x1 + pad, z1 + pad] };
    for (let i = Math.floor(it.bx[0] / cell); i <= Math.floor(it.bx[2] / cell); i++) {
      for (let j = Math.floor(it.bx[1] / cell); j <= Math.floor(it.bx[3] / cell); j++) {
        const k = `${i},${j}`;
        for (const o of grid.get(k) ?? []) {
          if (o.bx[0] > it.bx[2] || o.bx[2] < it.bx[0] || o.bx[1] > it.bx[3] || o.bx[3] < it.bx[1]) continue;
          if (Math.abs(o.b.bouwjaar - b.bouwjaar) > 1) continue;
          if (Math.abs((o.b.height ?? 0) - (b.height ?? 0)) >= 2) continue;
          union(o.id, id);
        }
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(it);
      }
    }
    items.push(it);
  }
  const out = new Map();
  for (const id of parent.keys()) out.set(id, find(id));
  return out;
}

/**
 * Gevelkleur, materiaal, accent en kozijn voor een zichtbare stijl. Een bouwblok (sleutel `blok`) deelt palet, kleur
 * en kozijn; per pand alleen ±3 % helderheid. Geeft null voor S07/S08 (bestaande kleuren blijven).
 */
export function gevelKleur(id, stijl, blok = id) {
  const w = LAAG1_GEWICHTEN[stijl];
  if (!w) return null;
  const palet = pick(w, hash01(blok, 'laag1-palet'));
  const p = LAAG1_PALETTEN[palet];
  const basis = p.kleuren[Math.floor(hash01(blok, 'laag1-kleur') * p.kleuren.length)];
  const kleur = blok === id ? basis : adjustColor(basis, 0.03 * (2 * hash01(id, 'laag1-var') - 1), 0);
  const n = Number(stijl.slice(1));
  // lijsten en banden: wit stucwerk op baksteen (Groningen, 19e eeuw), bij pleister rekent facade3d zelf een tint uit
  const accent = p.materiaal === 'baksteen' && n >= 3 && n <= 5 ? '#e6e0d2' : undefined;
  const kozijn = n <= 2 ? (hash01(blok, 'laag1-kozijn') < 0.7 ? 'wit' : 'creme') : n === 6 ? (hash01(blok, 'laag1-kozijn') < 0.7 ? 'wit' : 'creme') : 'wit';
  return { palet, materiaal: p.materiaal, kleur, accent, kozijn };
}

/**
 * Afgeleide spec voor één pand (straatref-formaat, lib/streetRef.js), of null als het pand niet meedoet.
 * @param {object} b  pand uit city.json (id, bouwjaar, height, use, monument, fc, ps, colour, material)
 * @param {{frontage: number, straat: string, blok?: string}} ctx  straatgevelbreedte (m), straatnaam, bloksleutel
 */
export function autoSpec(b, ctx) {
  if (!b || b.sr || b.landmark || !Array.isArray(b.fc) || !(ctx?.frontage >= 3)) return null;
  const { stijl, verbouwd } = zichtbareStijl(b);
  const n = Number(stijl.slice(1));
  const spec = {
    stijl, top: dakTop(b, stijl, verbouwd), assen: raamAssen(ctx.frontage, stijl),
    bronnen: ['bag'], est: ['stijl', 'top', 'assen'], auto: true,
  };
  if (b.monument?.nr) spec.bronnen.push(`rce:${b.monument.nr}`);
  // kleur alleen als er niets gemetens is: fotometing (ps), OSM-kleur of -materiaal, monumentmateriaal gaan voor
  const gemeten = (b.ps && b.ps.c >= 0.45) || b.colour || b.material || b.monument?.materiaal;
  const k = gemeten ? null : gevelKleur(String(b.id), stijl, ctx.blok ?? String(b.id));
  if (k) {
    Object.assign(spec, { materiaal: k.materiaal, kleur: k.kleur, kozijn: k.kozijn });
    if (k.accent) spec.accent = k.accent;
    spec.est.push('materiaal', 'kleur', 'kozijn', ...(k.accent ? ['accent'] : []));
  } else if (b.monument?.materiaal === 'pleister') spec.materiaal = 'pleister';
  // jaren '30-woning: erker op de eerste verdieping, per bouwblok aan dezelfde kant (de helft van de blokken)
  const blok = ctx.blok ?? String(b.id);
  if (n === 6 && b.use === 'wonen' && ctx.frontage >= 4.5 && ctx.frontage <= 9 && hash01(blok, 'laag1-erker') < 0.5) {
    spec.erker = { laag: 1, pos: hash01(blok, 'laag1-erkerpos') < 0.5 ? 'links' : 'rechts', breedte: Math.min(2.6, ctx.frontage * 0.45), diepte: 0.55, ...(spec.kleur ? { kleur: spec.kleur } : {}) };
    spec.est.push('erker');
  }
  return spec;
}
