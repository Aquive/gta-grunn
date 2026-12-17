/**
 * Straatreferentie-specs (docs/straatref.md): per pand handmatig vastgelegde gevelfeiten, afgeleid uit open
 * straatbeelden (Mapillary/Commons), RCE/OSM/BAG. Alleen feiten (kleuren, klassen, tellingen, maten, tekst), nooit
 * pixels. Puur: valideren, decoderen en op de panden hangen; de generator (facadegen, facades, buildingDetails,
 * signs) leest daarna `b.sr`, `b.ps` en `b.fc`. Een spec gaat vóór de fotometing (facade-styles.json) en de gok.
 *
 * Bestand public/straatref/<slug>.json:
 *   { v: 1, straat, bron, panden: { <BAG-id>: Spec } }
 * Spec (alles optioneel behalve wat je wilt overschrijven; onbekende sleutels zijn een fout):
 *   adres        'Herestraat 27'
 *   materiaal    baksteen | pleister | natuursteen | hout | glas
 *   kleur        '#rrggbb' muurkleur zoals overdag bedoeld
 *   accent       '#rrggbb' lijst/banden (lichte natuursteen/pleister)
 *   kozijn       wit | creme | groen | donker | bruin
 *   stijl        S01..S08 (raamtype, zie docs/references/gevelreferenties.md)
 *   lagen        bouwlagen incl. begane grond (1..12)
 *   assen        raamassen op de verdiepingen (1..20)
 *   raam         recht | segment | rond (informatief; de stijl bepaalt de vorm)
 *   pui          woon | etalage | modern | horeca | kantoor | pakhuis  (→ G01..G06)
 *   top          trap | klok | hals | punt | lijst | orn | plat
 *   luifel       null (geen) | { kleur: '#rrggbb', streep?: '#rrggbb', type?: 'zonnescherm' | 'luifel', breedte?: m }
 *   reclame      null | { tekst, bg?: '#rrggbb', fg?: '#rrggbb', vorm?: 'plat' | 'letters' | 'uithang', kind?: OSM-soort }
 *   maten        { breedte?: m, goot?: m, nok?: m, bron: 'BAG' | 'AHN' | 'beeld' }
 *   plein        (alleen Grote Markt) 'gen' = gevelgenerator met deze spec | goudkantoor | noordwand | oostwand | zuidwand
 *   details      [korte tekst]   (informatief: voor de volgende ronde)
 *   bronnen      ['mapillary:<id>', 'commons:<pageid>', 'rce:<nr>', 'osm', 'bag']
 *   est          [veldnamen die geschat zijn i.p.v. gezien]
 */

export const SPEC_VERSION = 1;

export const MATERIALS = { baksteen: 'brick', pleister: 'plaster', natuursteen: 'stone', hout: 'wood', glas: 'glass' };
export const FRAMES = { wit: 'white', creme: 'cream', groen: 'green', donker: 'dark', bruin: 'brown' };
export const PUI_GROUND = { woon: 'G01', etalage: 'G02', modern: 'G03', horeca: 'G04', kantoor: 'G05', pakhuis: 'G06' };
export const TOPS = { trap: 'trapgevel', klok: 'klokgevel', hals: 'klokgevel', punt: 'tuitgevel', lijst: 'lijstgevel', orn: 'ornamentale_topgevel', plat: 'moderne_rechte_gevel' };
export const STYLES = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08'];
export const PLEIN = ['gen', 'goudkantoor', 'noordwand', 'oostwand', 'zuidwand'];
const RAAM = ['recht', 'segment', 'rond'];
const HEX = /^#[0-9a-f]{6}$/i;
const KEYS = new Set(['adres', 'materiaal', 'kleur', 'accent', 'kozijn', 'stijl', 'lagen', 'assen', 'raam', 'pui', 'top', 'luifel', 'reclame', 'maten', 'plein', 'details', 'bronnen', 'est']);
const SOURCE = /^(mapillary:\d+|commons:\d+|rce:\d+|osm|bag|ahn|luchtfoto|website:.+)$/;

const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const isNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/** Fouten in één spec (lege lijst = geldig). */
export function validateSpec(s, where = 'spec') {
  const err = [];
  const bad = (k, why) => err.push(`${where}.${k}: ${why}`);
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [`${where}: geen object`];
  for (const k of Object.keys(s)) if (!KEYS.has(k)) bad(k, 'onbekende sleutel');
  if (s.adres != null && typeof s.adres !== 'string') bad('adres', 'tekst');
  if (s.materiaal != null && !MATERIALS[s.materiaal]) bad('materiaal', Object.keys(MATERIALS).join('|'));
  for (const k of ['kleur', 'accent']) if (s[k] != null && !HEX.test(s[k])) bad(k, '#rrggbb');
  if (s.kozijn != null && !FRAMES[s.kozijn]) bad('kozijn', Object.keys(FRAMES).join('|'));
  if (s.stijl != null && !STYLES.includes(s.stijl)) bad('stijl', 'S01..S08');
  if (s.lagen != null && !isInt(s.lagen, 1, 12)) bad('lagen', 'geheel getal 1..12');
  if (s.assen != null && !isInt(s.assen, 1, 20)) bad('assen', 'geheel getal 1..20');
  if (s.raam != null && !RAAM.includes(s.raam)) bad('raam', RAAM.join('|'));
  if (s.pui != null && !PUI_GROUND[s.pui]) bad('pui', Object.keys(PUI_GROUND).join('|'));
  if (s.top != null && !TOPS[s.top]) bad('top', Object.keys(TOPS).join('|'));
  if (s.plein != null && !PLEIN.includes(s.plein)) bad('plein', PLEIN.join('|'));
  if (s.luifel != null) {
    const l = s.luifel;
    if (typeof l !== 'object' || !HEX.test(l.kleur ?? '')) bad('luifel', '{kleur: #rrggbb} of null');
    else {
      if (l.streep != null && !HEX.test(l.streep)) bad('luifel.streep', '#rrggbb');
      if (l.type != null && !['zonnescherm', 'luifel'].includes(l.type)) bad('luifel.type', 'zonnescherm|luifel');
      if (l.breedte != null && !isNum(l.breedte, 0.8, 30)) bad('luifel.breedte', 'meters 0,8..30');
    }
  }
  if (s.reclame != null) {
    const r = s.reclame;
    if (typeof r !== 'object' || typeof r.tekst !== 'string' || !r.tekst.trim()) bad('reclame', '{tekst} of null');
    else {
      for (const k of ['bg', 'fg']) if (r[k] != null && !HEX.test(r[k])) bad(`reclame.${k}`, '#rrggbb');
      if (r.vorm != null && !['plat', 'letters', 'uithang'].includes(r.vorm)) bad('reclame.vorm', 'plat|letters|uithang');
    }
  }
  if (s.maten != null) {
    const m = s.maten;
    if (typeof m !== 'object') bad('maten', 'object');
    else {
      for (const k of ['breedte', 'goot', 'nok']) if (m[k] != null && !isNum(m[k], 0.5, 120)) bad(`maten.${k}`, 'meters');
      if (!['BAG', 'AHN', 'beeld'].includes(m.bron)) bad('maten.bron', 'BAG|AHN|beeld');
    }
  }
  if (s.details != null && !(Array.isArray(s.details) && s.details.every((d) => typeof d === 'string'))) bad('details', 'lijst tekst');
  if (s.bronnen != null && !(Array.isArray(s.bronnen) && s.bronnen.every((d) => SOURCE.test(d)))) bad('bronnen', 'mapillary:<id>|commons:<pageid>|rce:<nr>|osm|bag|ahn|luchtfoto|website:<url>');
  if (s.est != null && !(Array.isArray(s.est) && s.est.every((k) => KEYS.has(k)))) bad('est', 'lijst veldnamen van de spec');
  return err;
}

/** Fouten in een heel bestand. */
export function validateFile(o) {
  if (!o || o.v !== SPEC_VERSION) return ['v: moet 1 zijn'];
  if (typeof o.straat !== 'string') return ['straat: ontbreekt'];
  if (!o.panden || typeof o.panden !== 'object') return ['panden: ontbreekt'];
  const err = [];
  for (const [id, s] of Object.entries(o.panden)) {
    if (!/^\d{16}$/.test(id)) err.push(`${id}: geen BAG-pand-id (16 cijfers)`);
    err.push(...validateSpec(s, id));
  }
  return err;
}

/** Een of meer bestanden → Map id → spec; ongeldige specs vallen weg (met waarschuwing via onError). */
export function decodeStreetRefs(files, onError = () => {}) {
  const out = new Map();
  for (const o of [files].flat()) {
    if (!o || o.v !== SPEC_VERSION || !o.panden) { if (o) onError(`straatref: onbekende versie in ${o?.straat ?? '?'}`); continue; }
    for (const [id, s] of Object.entries(o.panden)) {
      const e = validateSpec(s, id);
      if (e.length) { onError(`straatref ${o.straat}: ${e.join('; ')}`); continue; }
      out.set(id, { ...s, straat: o.straat });
    }
  }
  return out;
}

/**
 * fc-array (facadeClass encodeFc: [B, S, G, top, dak, lagen, ornament]) met de spec erin. Zonder fc (geen
 * classificatie) een nieuwe met neutrale waarden: B10 winkelpand, ornament 'medium'.
 */
export function fcWithSpec(fc, s) {
  const out = Array.isArray(fc) && fc.length >= 7 ? [...fc] : [9, 3, 0, 0, 0, 3, 1];
  if (s.stijl) out[1] = STYLES.indexOf(s.stijl);
  if (s.pui) out[2] = Number(PUI_GROUND[s.pui].slice(1)) - 1;
  if (s.top) out[3] = ['lijstgevel', 'trapgevel', 'tuitgevel', 'klokgevel', 'ornamentale_topgevel', 'moderne_rechte_gevel'].indexOf(TOPS[s.top]);
  if (s.lagen) out[5] = s.lagen;
  return out;
}

/**
 * Fotorecord (facadeStyleData-formaat) met de spec erover: kleur/materiaal/kozijn met zekerheid 1, zodat
 * photoFacadeChoice/frameHex/accentHex/photoLayout ze altijd overnemen. Winkelpui ja/nee uit `pui`.
 */
export function psWithSpec(ps, s) {
  const out = { ...(ps ?? {}) };
  if (s.kleur) { out.w = s.kleur; out.c = 1; out.m = MATERIALS[s.materiaal] ?? out.m ?? 'brick'; out.sr = 1; }
  else if (s.materiaal && out.w) out.m = MATERIALS[s.materiaal];
  if (s.accent) out.a = s.accent;
  if (s.kozijn) { out.f = FRAMES[s.kozijn]; out.c = Math.max(out.c ?? 0, 0.3); }
  if (s.pui) { out.shop = ['etalage', 'modern', 'horeca'].includes(s.pui) ? 1 : 0; out.sc = 1; }
  return out;
}

/**
 * Hang de specs aan de panden: b.sr = spec, b.fc en b.ps bijgewerkt. Geeft het aantal gekoppelde panden.
 * Landmarks houden hun eigen model: alleen b.sr (gegevens), geen fc/ps.
 */
export function applyStreetRefs(buildings, specs) {
  let n = 0;
  if (!specs?.size) return 0;
  for (const b of buildings) {
    const s = specs.get(String(b.id));
    if (!s) continue;
    b.sr = s;
    n++;
    if (b.landmark) continue;
    b.fc = fcWithSpec(b.fc, s);
    if (s.kleur || s.kozijn || s.pui || s.materiaal || s.accent) b.ps = psWithSpec(b.ps, s);
  }
  return n;
}

/**
 * Indeling-overrides voor de straatgevel (layoutPlane): aantal raamassen en verdiepingen boven de begane grond.
 * null = generator beslist.
 */
export function specLayout(sr) {
  return { bays: sr?.assen ?? null, floors: sr?.lagen ? Math.max(0, sr.lagen - 1) : null };
}

/** Geveltop uit de spec in facades.js-termen ('trap' | 'klok' | 'hals' | 'punt' | 'lijst' | 'orn' | null), undefined = geen spec. */
export function specGable(sr) {
  if (!sr?.top) return undefined;
  return sr.top === 'plat' ? null : sr.top;
}

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Gevelreclame: koppel spec-reclame aan bestaande OSM-pois in het pand (zelfde naam → poi.sr) en maak een poi
 * voor panden met reclame zonder OSM-poi. `inside(b, x, z)` test of een poi bij pand b hoort.
 * @returns {{pois: object[], added: number, linked: number}} nieuwe poi-lijst (origineel ongemoeid)
 */
export function signPoisWithSpecs(pois, buildings, inside) {
  const out = pois.map((p) => ({ ...p }));
  let added = 0, linked = 0;
  for (const b of buildings) {
    const r = b.sr?.reclame;
    if (!r) continue;
    const own = out.filter((p) => inside(b, p.x, p.z));
    const same = own.find((p) => norm(p.name) === norm(r.tekst));
    if (same) { same.sr = r; linked++; continue; }
    const c = centroidOf(b.footprint);
    out.push({ name: r.tekst, kind: r.kind ?? own[0]?.kind ?? 'shop', x: c[0], z: c[1], sr: r, specOf: String(b.id) });
    added++;
  }
  return { pois: out, added, linked };
}

function centroidOf(ring) {
  const n = ring.length - (ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? 1 : 0);
  let x = 0, z = 0;
  for (let i = 0; i < n; i++) { x += ring[i][0]; z += ring[i][1]; }
  return [x / n, z / n];
}

/** Bordstijl (brandStyles.resolveStyle) met de spec erover: kleuren en vorm uit het beeld. */
export function signStyleWithSpec(style, r) {
  if (!r) return style;
  const s = { ...style };
  if (r.bg) s.bg = r.bg;
  if (r.fg) s.fg = r.fg;
  if (r.vorm === 'letters') { s.shape = 'letters'; s.bg = null; s.mount = 'flat'; }
  else if (r.vorm === 'uithang') { s.mount = 'blade'; if (s.shape === 'letters') s.shape = 'rect'; if (!s.bg) s.bg = '#1a1a1a'; s.height = Math.min(Math.max(s.height, 0.6), 0.9); }
  else if (r.vorm === 'plat') { s.mount = 'flat'; if (s.shape === 'letters' && r.bg) s.shape = 'rect'; }
  return s;
}

/**
 * Bouwkit (cf. leuven.site): zonnescherm of vaste luifel langs een gevelzijde als lijst quads in wereldmeters.
 * edge = {a:[x,z], u:[ux,uz], n:[nx,nz], length}; geeft [{pos: number[12], color}] (4 hoeken, tegen de klok in van
 * buiten gezien). Zonnescherm: schuin doek (2,6 → 2,25 m, 1,1 m diep) + valletje 0,25 m; luifel: vlak 0,12 m op 2,9 m.
 */
export function awningQuads(edge, l, { inset = 0.3 } = {}) {
  const w = Math.min(l.breedte ?? edge.length - 2 * inset, edge.length - 0.2);
  if (!(w > 0.6)) return [];
  const t0 = (edge.length - w) / 2, t1 = t0 + w;
  const P = (t, out, y) => [edge.a[0] + edge.u[0] * t + edge.n[0] * out, y, edge.a[1] + edge.u[1] * t + edge.n[1] * out];
  const quad = (p0, p1, p2, p3, color) => ({ pos: [...p0, ...p1, ...p2, ...p3], color });
  const out = [];
  if (l.type === 'luifel') {
    const y = 2.9, d = 1.0;
    out.push(quad(P(t0, 0.02, y), P(t1, 0.02, y), P(t1, d, y), P(t0, d, y), l.kleur)); // bovenkant
    out.push(quad(P(t0, d, y), P(t1, d, y), P(t1, d, y - 0.12), P(t0, d, y - 0.12), l.kleur)); // voorrand
    return out;
  }
  const yTop = 2.6, yLow = 2.25, d = 1.1, n = l.streep ? Math.max(2, Math.round(w / 0.45)) : 1;
  for (let i = 0; i < n; i++) {
    const a = t0 + (w * i) / n, b = t0 + (w * (i + 1)) / n, c = l.streep && i % 2 ? l.streep : l.kleur;
    out.push(quad(P(a, 0.02, yTop), P(b, 0.02, yTop), P(b, d, yLow), P(a, d, yLow), c)); // doek
    out.push(quad(P(a, d, yLow), P(b, d, yLow), P(b, d, yLow - 0.25), P(a, d, yLow - 0.25), c)); // valletje
  }
  return out;
}
