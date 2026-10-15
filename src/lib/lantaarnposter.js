// Lantaarnpaalposter (puur): twee kleine posterpanelen (`poster_small`, voor- en achterzijde) aan een deel van de lantaarns,
// Fase B van het reclamesysteem (docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §13.4). Hier: selectie, oriëntatie,
// surface-ids en posterkeuze. De three.js-bouw staat in src/lantaarnposter.js.
import { createCampaignRegistry, placeholderCampaigns, campaignsFor, placementFilter } from './campaigns.js';
import { PLACEHOLDERS, hash01 } from './abriPosters.js';
import { assignCampaigns } from './adMix.js';

export const LP_FORMAT = 'poster_small';
/** Poster 2:3 (zelfde verhouding als `poster_small`). */
export const LP_POSTER_W = 0.6, LP_POSTER_H = 0.9;
/** Hoogte van de onderkant van het paneel boven de voet van de paal (m) en afstand paalas → paneelmidden (m). */
export const LP_Y0 = 2.0, LP_OFFSET = 0.4;
/** Aandeel lantaarns met poster (zonder gebiedsindex), maximale afstand tot de oorsprong (binnenstad + ring) en afstand waarna posters wegvallen (= LAMP_LOD_DIST). */
export const LP_SHARE = 0.1, LP_MAX_DIST = 1100, LP_LOD_DIST = 70;
/** Aandeel per gebied (lib/adAreas.js): vooral binnenstad en hoofdroutes, elders zelden; samen ≈ 1 op 10. */
export const LP_SHARE_AREA = Object.freeze({ binnenstad: 0.17, hoofdroute: 0.13, elders: 0.03 });
/** Minimale afstand tussen twee posterlantaarns (m): geen rij posters aan opeenvolgende palen. */
export const LP_MIN_GAP = 22;

export const lpSurfaceId = (i, side) => `lantaarn:${i}:${side}`;

export function lpSurfaceDesc(i, side, position = null) {
  return { id: lpSurfaceId(i, side), type: 'lantaarn_poster', format: LP_FORMAT, fit: 'cover', lit: false, width: LP_POSTER_W, height: LP_POSTER_H, position };
}

/** Aandeel posterlantaarns op (x, z): per gebied (`LP_SHARE_AREA`) met een gebiedsindex, anders `share`. */
export function lampShare(x, z, { areasAt = null, share = LP_SHARE } = {}) {
  if (!areasAt) return share;
  const a = areasAt(x, z);
  return a.includes('binnenstad') ? LP_SHARE_AREA.binnenstad : a.includes('hoofdroute') ? LP_SHARE_AREA.hoofdroute : LP_SHARE_AREA.elders;
}

/**
 * Kies lantaarns met een poster. Deterministisch (hash op positie, dus stabiel als de lijst verschuift).
 * Geen hoge wegmasten (`highway`), geen palen waar `skip(x, z)` waar is (bruggen/opritten/kades) en niet binnen
 * `minGap` m van een andere posterlantaarn. Met `areasAt` (lib/adAreas.js) vooral binnenstad en hoofdroutes.
 * @param {{x:number,z:number,style?:string}[]} lamps
 * @returns {number[]} lantaarnindexen (oplopend)
 */
export function selectPosterLamps(lamps, { share = LP_SHARE, maxDist = LP_MAX_DIST, skip = null, areasAt = null, minGap = LP_MIN_GAP } = {}) {
  const cand = [];
  lamps.forEach((l, i) => {
    if (l.style === 'highway') return;
    if (Math.hypot(l.x, l.z) > maxDist) return;
    const h = hash01(`lp|${Math.round(l.x * 10)}|${Math.round(l.z * 10)}`);
    if (h >= lampShare(l.x, l.z, { areasAt, share })) return;
    if (skip?.(l.x, l.z)) return;
    cand.push([h, i]);
  });
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]); // laagste hash eerst: stabiel bij een verschuivende lijst
  const out = [];
  for (const [, i] of cand) if (!out.some((j) => Math.hypot(lamps[j].x - lamps[i].x, lamps[j].z - lamps[i].z) < minGap)) out.push(i);
  return out.sort((a, b) => a - b);
}

/** Dichtstbijzijnde andere lantaarn binnen `max` m (voor de straatrichting bij masten zonder arm). */
function nearestOther(lamps, i, max) {
  let best = null, bd = max * max;
  for (let j = 0; j < lamps.length; j++) {
    if (j === i) continue;
    const dx = lamps[j].x - lamps[i].x, dz = lamps[j].z - lamps[i].z, d = dx * dx + dz * dz;
    if (d > 4 && d < bd) { bd = d; best = [dx, dz]; }
  }
  return best;
}

/**
 * Draaiing (rad om y) van het paneel van lantaarn i. Lokaal: paneelbreedte langs +x (naar het paneelmidden, `LP_OFFSET`),
 * voorzijde naar +z. Masten met arm (`rot` ≠ 0): breedte langs de arm (naar de weg), voorzijde dwars op de weg, naar het
 * verkeer. Klassieke masten zonder arm: voorzijde langs de straat (richting dichtstbijzijnde buurlantaarn), kant naar hash.
 */
export function posterYaw(lamps, i) {
  const l = lamps[i];
  if (l.rot) return l.rot;
  const nb = nearestOther(lamps, i, 60);
  const base = nb ? Math.atan2(nb[0], nb[1]) : hash01(`lp-yaw|${l.x}|${l.z}`) * Math.PI;
  return base + (hash01(`lp-side|${Math.round(l.x * 10)}|${Math.round(l.z * 10)}`) < 0.5 ? 0 : Math.PI);
}

/** Alle posterlantaarns: `{ lamp, x, z, yaw }`. */
export function lanternPosterSites(lamps, opts) {
  return selectPosterLamps(lamps, opts).map((i) => ({ lamp: i, x: lamps[i].x, z: lamps[i].z, yaw: posterYaw(lamps, i) }));
}

/** Campagnes voor de lantaarnposters: die uit `campaigns.json` plus placeholders tot er `min` verschillende `poster_small`-assets zijn. */
export function lpRegistry(json, min = 4) {
  const list = campaignsFor(json, 'lantaarn');
  const base = createCampaignRegistry(list);
  if (base.assets(LP_FORMAT).length >= min) return base;
  return createCampaignRegistry([...base.campaigns.map((c) => list.find((x) => x?.id === c.id) ?? c), ...placeholderCampaigns(PLACEHOLDERS, LP_FORMAT)]);
}

const onLantaarn = placementFilter('lantaarn');

/**
 * Posters voor alle posterlantaarns (één campagne per paal, beide zijden gelijk) via de verdeler (lib/adMix.js): niet
 * dezelfde campagne binnen 60 m of vijf keer op rij langs een straat; PTT vaker in de binnenstad, KEI in de uitgaansstraten.
 * @param {{lamp: number, x, z}[]} sites  lanternPosterSites
 * @returns {(object|null)[]} per site
 */
export function assignLanternPosters(registry, sites, { date = null, filter = null, areas = null } = {}) {
  const cands = registry.candidates(LP_FORMAT, { date, filter: (a) => onLantaarn(a) && (!filter || filter(a)) });
  return assignCampaigns(sites.map((s) => ({ key: `lantaarn:${s.lamp}`, x: s.x, z: s.z })), cands, { seed: 'lantaarn', areasAt: areas?.areasAt, streetAt: areas?.streetAt });
}

/** Eén poster per lantaarn (zelfde campagne op beide zijden), deterministisch; alleen campagnes met placement `lantaarn`. */
export function pickLanternPoster(registry, lampIndex, { date = null, filter = null } = {}) {
  return registry.pickFor(`lantaarn:${lampIndex}`, { format: LP_FORMAT, count: 1, seed: 'lantaarn', date, filter: (a) => onLantaarn(a) && (!filter || filter(a)) })[0] ?? null;
}
