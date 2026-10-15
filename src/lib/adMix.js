// Reclameverdeler (puur, §8 van docs/gta-grunn-reclame-en-uitingen-systeem.md): kiest per drager (stoepbord, raam,
// lantaarn, billboard, abri, zuil) deterministisch een campagne zodat
//  - dezelfde campagne (merk) niet binnen `minDist` m op dezelfde dragersoort hangt,
//  - langs één straat niet `runLen` keer op rij dezelfde campagne staat,
//  - campagnes met voorkeurslocaties (`areas`) daar vaker komen (× `boost`) en elders zelden (× `off`);
//    campagnes zonder (bekende) gebieden zijn stadsbreed.
// Elke drager roept `assignCampaigns` aan met zijn eigen plekken; zo werkt de regel overal gelijk.
import { hash01 } from './abriPosters.js';
import { canonicalAreas } from './adAreas.js';

export const MIX_MIN_DIST = 60, MIX_RUN = 5;
/** Gewicht in / buiten een voorkeursgebied: specifieke plekken (straten, pleinen) sterk, brede gebieden mild. */
export const AREA_BOOST = 4, AREA_OFF = 0.5;
export const AREA_STRENGTH = Object.freeze({ binnenstad: [1, 0.5], hoofdroute: [1.5, 0.6] });

/** Herhalingssleutel van een asset: het merk (KamerKrap op abri en raam telt als dezelfde), anders de campagne-id. */
export const mixKey = (a) => a?.campaign?.brand ?? a?.campaignId ?? a?.id ?? null;
const areasOfAsset = (a) => a?.campaign?.areas ?? a?.areas ?? [];
const weightOfAsset = (a) => a?.weight ?? a?.campaign?.weight ?? 1;

/**
 * Gebiedsfactor van een kandidaat met voorkeursgebieden `areas` op een plek met gebieden `here` (Set van canonieke
 * namen): het sterkste gevonden gebied (× boost; binnenstad × 1, hoofdroute × 1,5, de rest × `boost`), anders de mildste
 * buitenfactor (× off). Zonder bekende gebieden (of `hele_stad`): 1 = stadsbreed.
 */
export function areaWeight(areas, here, { boost = AREA_BOOST, off = AREA_OFF } = {}) {
  const want = canonicalAreas(areas);
  if (!want.length || want.includes('hele_stad')) return 1;
  const [inW, outW] = [(a) => AREA_STRENGTH[a]?.[0] ?? boost, (a) => AREA_STRENGTH[a]?.[1] ?? off];
  const hit = want.filter((a) => here.has(a));
  return hit.length ? Math.max(...hit.map(inW)) : Math.max(...want.map(outW));
}

function weighted(list, ws, r) {
  const total = ws.reduce((s, w) => s + w, 0);
  if (!(total > 0)) return list[Math.min(list.length - 1, Math.floor(r * list.length))];
  let x = r * total;
  for (let i = 0; i < list.length; i++) { x -= ws[i]; if (x < 0) return list[i]; }
  return list[list.length - 1];
}

/**
 * Verdeel campagnes over plekken.
 * @param {{key: string, x: number, z: number, street?: string|null, tags?: string[], allow?: (c) => boolean}[]} sites
 *   vaste volgorde (bepaalt de uitkomst); `tags` = extra gebieden (bv. 'horeca' voor een café), `allow` = past deze kandidaat hier?
 * @param {object[]} candidates  assets (lib/campaigns.js `registry.candidates`) of {id, weight, areas}
 * @param {{minDist?: number, runLen?: number, seed?: string, areasAt?: (x, z) => string[], streetAt?: (x, z) => string|null, keyOf?: Function,
 *   areasOf?: Function, weightOf?: Function, boost?: number, off?: number, strict?: boolean}} [opts]
 *   strict = null als alle passende campagnes te dichtbij hangen (anders: de verst weg hangende)
 * @returns {(object|null)[]} per plek de kandidaat (null als er geen past)
 */
export function assignCampaigns(sites, candidates, {
  minDist = MIX_MIN_DIST, runLen = MIX_RUN, seed = 'mix', areasAt = null, streetAt = null, strict = false,
  keyOf = mixKey, areasOf = areasOfAsset, weightOf = weightOfAsset, boost = AREA_BOOST, off = AREA_OFF,
} = {}) {
  const cell = Math.max(1, minDist);
  const grid = new Map(); // cel → [{x, z, k}]
  const streets = new Map(); // straat → [{x, z, k}]
  const placed = (x, z) => {
    const out = [];
    for (let cx = Math.floor((x - minDist) / cell); cx <= Math.floor((x + minDist) / cell); cx++) {
      for (let cz = Math.floor((z - minDist) / cell); cz <= Math.floor((z + minDist) / cell); cz++) out.push(...(grid.get(`${cx},${cz}`) ?? []));
    }
    return out;
  };
  const nearestOf = (x, z, k) => { // afstand tot de dichtstbijzijnde zelfde campagne (alle geplaatste)
    let d = Infinity;
    for (const list of grid.values()) for (const p of list) if (p.k === k) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
    return d;
  };
  // gewicht per merk: drie Fiets Vermist-flyers samen even zwaar als één andere campagne
  const perKey = new Map();
  for (const c of candidates) perKey.set(keyOf(c), (perKey.get(keyOf(c)) ?? 0) + 1);
  const cands = candidates.map((c) => ({ c, k: keyOf(c), areas: areasOf(c), w: Math.max(0, weightOf(c)) / perKey.get(keyOf(c)) })).filter((e) => e.w > 0);
  return sites.map((site) => {
    const s = site.street === undefined && streetAt ? { ...site, street: streetAt(site.x, site.z) } : site;
    const allowed = cands.filter((e) => !s.allow || s.allow(e.c));
    if (!allowed.length) return null;
    const near = minDist > 0 ? placed(s.x, s.z) : [];
    const blocked = new Set(near.filter((p) => Math.hypot(p.x - s.x, p.z - s.z) < minDist).map((p) => p.k));
    if (s.street && runLen > 1) { // §8: niet runLen keer op rij langs dezelfde straat
      const prev = (streets.get(s.street) ?? []).map((p) => [Math.hypot(p.x - s.x, p.z - s.z), p.k]).sort((a, b) => a[0] - b[0]).slice(0, runLen - 1);
      if (prev.length === runLen - 1 && prev.every((p) => p[1] === prev[0][1])) blocked.add(prev[0][1]);
    }
    let pool = allowed.filter((e) => !blocked.has(e.k));
    if (!pool.length && strict) return null; // liever niets (de aanroeper vult zelf aan) dan te dichtbij
    if (!pool.length) { // alles te dichtbij: de campagne die het verst weg hangt
      const d = allowed.map((e) => nearestOf(s.x, s.z, e.k));
      const best = Math.max(...d);
      pool = allowed.filter((e, i) => d[i] === best);
    }
    const here = new Set([...(areasAt ? areasAt(s.x, s.z) : []), ...canonicalAreas(s.tags ?? [])]);
    const pick = weighted(pool, pool.map((e) => e.w * areaWeight(e.areas, here, { boost, off })), hash01(`${seed}|${s.key}`));
    const p = { x: s.x, z: s.z, k: pick.k };
    const gk = `${Math.floor(s.x / cell)},${Math.floor(s.z / cell)}`;
    if (!grid.has(gk)) grid.set(gk, []);
    grid.get(gk).push(p);
    if (s.street) { if (!streets.has(s.street)) streets.set(s.street, []); streets.get(s.street).push(p); }
    return pick.c;
  });
}

/**
 * Verdelingscijfers (`__ads.stats()`): per drager het aantal en per campagne het aantal, en de grootste groep van
 * dezelfde campagne op dezelfde drager waarin elk exemplaar binnen `link` m van een ander hangt.
 * @param {{carrier: string, campaign: string|null, x: number, z: number}[]} items
 */
export function mixStats(items, { link = MIX_MIN_DIST } = {}) {
  const carriers = {}, campaigns = {};
  let worst = { carrier: null, campaign: null, size: 0 };
  const groups = new Map();
  for (const it of items) {
    const c = (carriers[it.carrier] ??= { count: 0, campaigns: {}, maxCluster: { campaign: null, size: 0 } });
    const k = it.campaign ?? '(leeg)';
    c.count++; c.campaigns[k] = (c.campaigns[k] ?? 0) + 1;
    campaigns[k] = (campaigns[k] ?? 0) + 1;
    const g = `${it.carrier}\u0000${k}`;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(it);
  }
  for (const [g, L] of groups) {
    const [carrier, campaign] = g.split('\u0000');
    const seen = new Uint8Array(L.length);
    for (let s = 0; s < L.length; s++) {
      if (seen[s]) continue;
      let size = 0;
      const stack = [s]; seen[s] = 1;
      while (stack.length) {
        const a = stack.pop(); size++;
        for (let j = 0; j < L.length; j++) if (!seen[j] && Math.hypot(L[a].x - L[j].x, L[a].z - L[j].z) < link) { seen[j] = 1; stack.push(j); }
      }
      if (size > carriers[carrier].maxCluster.size) carriers[carrier].maxCluster = { campaign, size };
      if (size > worst.size) worst = { carrier, campaign, size };
    }
  }
  return { total: items.length, carriers, campaigns, maxCluster: worst };
}
