// Prioritering van panden en straten voor het nabouwen (docs/panden-prioriteit.md). Puur: geen fs/netwerk;
// scripts/prioriteer-panden.mjs leest de data, bouwt de kenmerken en schrijft .cache/prioriteit/plakken.json.
import { pointInPolygon, distToSegment } from './polygon.js';
import { streetOfFacade } from './streetRefIndex.js';

/** Weging van het pandscore (punten). Uitleg en ijking: docs/panden-prioriteit.md. */
export const GEWICHT = {
  landmark: 45, rijks: 30, gemeentelijk: 12, landmarkRijks: 8,
  wikidata: 8, wikidataPerS: 1.2, wikidataMax: 26,
  jaar1700: 8, jaar1850: 5, jaar1940: 2, naam: 4,
  winkelPerPoi: 2, horecaPerPoi: 1.5, poiMax: 10,
  aanPlein: 12, tegenoverPlein: 5, hoek: 6, aanWater: 6, breedteMax: 8, hoogteMax: 5,
  voetgangers: 8, bus: 2, fiets: 2, iconen: 10,
  fotoPerBeeld: 1, fotoMax: 6, commons: 2,
};

/** Weging van het straatscore: som van de top-N pandscores (bakbare panden) plus bonus. */
export const STRAAT = { topN: 10, plein: 60, gracht: 25, voetgangers: 30, winkel: 40, plakGrootte: 6 };

/** Een Mapillary-beeld telt als bruikbaar vanaf deze selectiescore (select-diepenring.json, ~10e percentiel). */
export const MIN_BEELD_SCORE = 15;
/** Commons: indicatie van "dichtbij" (de script-regels voor sterke foto's staan in prioriteer-panden.mjs). */
export const COMMONS_AFSTAND = 25;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Oppervlakte van een ring (m²). */
export function ringArea(ring) {
  let a = 0;
  for (let i = 0; i + 1 < ring.length; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(a) / 2;
}

/** Afstand van punt tot een open/gesloten polylijn. */
export function distToPolyline(p, line) {
  let d = Infinity;
  for (let i = 0; i + 1 < line.length; i++) d = Math.min(d, distToSegment(p, line[i], line[i + 1]));
  return d;
}

/** Afstand van punt tot de rand van een polygoon (0 erin). */
export function distToPolygon(p, poly) {
  if (pointInPolygon(p, poly)) return 0;
  return distToPolyline(p, poly);
}

/**
 * Pandscore uit kenmerken. `f`: {landmark, rijks, gemeentelijk, naam, bouwjaar, wd: {s}|null, winkels, horeca,
 * breedte, hoogte, hoek, aanPlein, tegenoverPlein, aanWater, voetgangers, bus, fiets, iconen (0..1),
 * mapillary, commons}. Geeft {score, delen}: delen = bijdrage per categorie (voor de uitleg in het document).
 */
export function pandScore(f, W = GEWICHT) {
  const jaar = f.bouwjaar ?? 9999;
  const delen = {
    // een landmark met rijksstatus telt niet dubbel: het zwaarste telt, plus een kleine opslag voor het tweede
    monument: Math.max(f.landmark ? W.landmark : 0, f.rijks ? W.rijks : f.gemeentelijk ? W.gemeentelijk : 0) + (f.landmark && (f.rijks || f.gemeentelijk) ? W.landmarkRijks : 0),
    cultuur: (f.wd ? Math.min(W.wikidataMax, W.wikidata + (f.wd.s ?? 0) * W.wikidataPerS) : 0)
      + (jaar <= 1700 ? W.jaar1700 : jaar <= 1850 ? W.jaar1850 : jaar <= 1940 ? W.jaar1940 : 0) + (f.naam ? W.naam : 0),
    winkels: Math.min(W.poiMax, (f.winkels ?? 0) * W.winkelPerPoi + (f.horeca ?? 0) * W.horecaPerPoi),
    zicht: (f.aanPlein ? W.aanPlein : f.tegenoverPlein ? W.tegenoverPlein : 0) + (f.hoek ? W.hoek : 0) + (f.aanWater ? W.aanWater : 0)
      + clamp(((f.breedte ?? 0) - 6) / 1.5, 0, W.breedteMax) + clamp(((f.hoogte ?? 0) - 8) / 2, 0, W.hoogteMax),
    drukte: (f.voetgangers ? W.voetgangers : 0) + (f.bus ? W.bus : 0) + (f.fiets ? W.fiets : 0) + clamp(f.iconen ?? 0, 0, 1) * W.iconen,
    foto: Math.min(W.fotoMax, (f.mapillary ?? 0) * W.fotoPerBeeld) + ((f.commons ?? 0) > 0 ? W.commons : 0),
  };
  const score = Object.values(delen).reduce((s, v) => s + v, 0);
  return { score: Math.round(score * 10) / 10, delen };
}

/** Echt icoon: landmark, of een Wikidata-item met gewicht ≥ 8, of een rijksmonument-kerk/poort/museum/toren/klooster/station. */
export function isIcoon(f) {
  if (f.landmark) return true;
  if (f.wd && (f.wd.s ?? 0) >= 8) return true;
  return !!(f.rijks && f.wd && ['kerk', 'poort', 'museum', 'toren', 'klooster', 'station'].includes(f.wd.c) && (f.wd.s ?? 0) >= 4);
}

/** Heeft het pand een bruikbare foto? (Mapillary met voldoende beeldscore, of Commons dichtbij.) */
export const heeftFoto = (f) => (f.mapillary ?? 0) > 0 || (f.commons ?? 0) > 0;

/**
 * Straat per pand: de straat van de langste gevel (de voorgevel). Een gevel die aan een plein ligt (punt 2 m voor
 * de gevel in of ≤ 3 m van de polygoon) hoort bij dat plein; pleingevels tellen 1,25× zwaarder zodat een
 * hoekpand aan een plein bij het plein hoort. `forced` = Map pandId → straat (Grote Markt).
 * @param facades select-diepenring.json facades ({id, len, mid, normal, ...})
 * @param plazas [{name, polygon}] met naam
 * @returns Map<id, {straat, plein:boolean, len, gevels:[{len, straat, normal, mid}]}>
 */
export function wijsStraten(facades, { roadIndex, plazas = [], forced = new Map(), minLen = 2.5 }) {
  const out = new Map();
  for (const f of facades) {
    if (f.len < minLen) continue;
    const id = String(f.id);
    let straat = null, plein = false;
    const px = f.mid[0] + f.normal[0] * 2, pz = f.mid[1] + f.normal[1] * 2;
    for (const pl of plazas) {
      if (!pl.name) continue;
      if (distToPolygon([px, pz], pl.polygon) <= 3) { straat = pl.name; plein = true; break; }
    }
    if (!straat) straat = streetOfFacade(f, roadIndex);
    if (forced.has(id)) { straat = forced.get(id); plein = true; }
    if (!straat) continue;
    let e = out.get(id);
    if (!e) out.set(id, (e = { straat: null, plein: false, len: 0, gevels: [] }));
    e.gevels.push({ len: f.len, straat, plein, normal: f.normal, mid: f.mid });
  }
  for (const e of out.values()) {
    let best = null, bw = -1;
    for (const g of e.gevels) { const w = g.len * (g.plein ? 1.25 : 1); if (w > bw) { bw = w; best = g; } }
    e.straat = best.straat; e.plein = best.plein; e.len = best.len;
  }
  return out;
}

/** Hoek: twee gevels (≥ 4 m) die aan een weg of plein liggen en ≥ ~45° uit elkaar staan. */
export function isHoek(gevels) {
  const g = gevels.filter((x) => x.len >= 4);
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const c = Math.abs(g[i].normal[0] * g[j].normal[0] + g[i].normal[1] * g[j].normal[1]);
    if (c < 0.75) return true;
  }
  return false;
}

/**
 * Eén as per straat om de panden in straatvolgorde te zetten: de wegen met die naam worden aan elkaar geregen
 * (eindpunten ≤ 15 m) tot een ketting; de positie = booglengte van de dichtstbijzijnde projectie. Zonder wegen
 * (plein, of geen ketting) valt het terug op de hoofdas (PCA) en voor pleinen op de hoek rond het midden.
 * @param points [[x,z]] zwaartepunten
 * @param polylines [[[x,z],...]] wegen met deze naam
 * @returns number[] positie per punt
 */
export function volgordeOpAs(points, polylines, { plein = false } = {}) {
  const n = points.length;
  if (n === 0) return [];
  const mx = points.reduce((s, p) => s + p[0], 0) / n, mz = points.reduce((s, p) => s + p[1], 0) / n;
  if (plein) return points.map((p) => Math.atan2(p[1] - mz, p[0] - mx));
  const chain = bouwKetting(polylines);
  if (chain && chain.length >= 2) {
    const cum = [0];
    for (let i = 1; i < chain.length; i++) cum.push(cum[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1]));
    return points.map((p) => {
      let best = Infinity, t = 0;
      for (let i = 0; i + 1 < chain.length; i++) {
        const a = chain[i], b = chain[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
        const u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2, 0, 1);
        const d = Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dz));
        if (d < best) { best = d; t = cum[i] + u * Math.sqrt(l2); }
      }
      return t;
    });
  }
  let xx = 0, xz = 0, zz = 0;
  for (const p of points) { xx += (p[0] - mx) ** 2; xz += (p[0] - mx) * (p[1] - mz); zz += (p[1] - mz) ** 2; }
  const ang = 0.5 * Math.atan2(2 * xz, xx - zz);
  let ux = Math.cos(ang), uz = Math.sin(ang);
  if (uz < 0 || (Math.abs(uz) < 1e-9 && ux < 0)) { ux = -ux; uz = -uz; }
  return points.map((p) => (p[0] - mx) * ux + (p[1] - mz) * uz);
}

/** Rijg polylijnen aan elkaar (greedy, eindpunten ≤ maxGap m); begin met de langste. */
export function bouwKetting(polylines, maxGap = 15) {
  const len = (l) => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
  const todo = polylines.filter((l) => l.length >= 2).map((l) => l.slice()).sort((a, b) => len(b) - len(a));
  if (!todo.length) return null;
  let chain = todo.shift();
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (let guard = 0; guard < 500 && todo.length; guard++) {
    let best = null;
    for (let i = 0; i < todo.length; i++) {
      const l = todo[i], h = chain[0], t = chain[chain.length - 1];
      for (const [dist, where, rev] of [[d(t, l[0]), 'end', false], [d(t, l[l.length - 1]), 'end', true], [d(h, l[l.length - 1]), 'start', false], [d(h, l[0]), 'start', true]]) {
        if (dist <= maxGap && (!best || dist < best.dist)) best = { dist, where, rev, i };
      }
    }
    if (!best) break;
    let l = todo.splice(best.i, 1)[0];
    if (best.rev) l = l.slice().reverse();
    chain = best.where === 'end' ? chain.concat(l) : l.concat(chain);
  }
  return chain;
}

/**
 * Straatscore uit de bakbare (nog niet klare, met foto) panden: som van de top-N pandscores plus bonus voor
 * winkel-/voetgangersstraten, pleinen en grachten. `k`: {plein, gracht, voetgangers, winkel} (booleans).
 */
export function straatScore(scores, k, S = STRAAT) {
  const top = [...scores].sort((a, b) => b - a).slice(0, S.topN);
  const som = top.reduce((s, v) => s + v, 0);
  const bonus = (k.plein ? S.plein : 0) + (k.gracht ? S.gracht : 0) + (k.voetgangers ? S.voetgangers : 0) + (k.winkel ? S.winkel : 0);
  // een straat zonder één bakbaar pand krijgt geen bonus (er valt niets te doen)
  return scores.length ? Math.round((som + bonus) * 10) / 10 : 0;
}

/**
 * Plakken van ~`grootte` buren in straatvolgorde. Een staartje < ⌈grootte/2⌉ gaat bij de vorige plak.
 * @param items [{...}] al in straatvolgorde
 * @returns {Array<Array>}
 */
export function knipPlakken(items, grootte = STRAAT.plakGrootte) {
  if (!items.length) return [];
  const n = Math.max(1, Math.round(items.length / grootte));
  const out = [];
  // gelijkmatig verdelen: n plakken van (bijna) gelijke grootte, dichtst bij `grootte`
  let start = 0;
  for (let i = 0; i < n; i++) {
    const end = Math.round(((i + 1) * items.length) / n);
    out.push(items.slice(start, end));
    start = end;
  }
  return out.filter((p) => p.length);
}

/** Straatnaam → korte slug voor plaknamen (`p-<straat>-<n>`). */
export function plakSlug(naam) {
  return String(naam).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
