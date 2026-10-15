// Lantaarnpaalposter (puur): twee kleine posterpanelen (`poster_small`, voor- en achterzijde) aan een deel van de lantaarns,
// Fase B van het reclamesysteem (docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §13.4). Hier: selectie, oriëntatie,
// surface-ids en posterkeuze. De three.js-bouw staat in src/lantaarnposter.js.
import { createCampaignRegistry, placeholderCampaigns, campaignsFor, placementFilter } from './campaigns.js';
import { PLACEHOLDERS, hash01 } from './abriPosters.js';

export const LP_FORMAT = 'poster_small';
/** Poster 2:3 (zelfde verhouding als `poster_small`). */
export const LP_POSTER_W = 0.6, LP_POSTER_H = 0.9;
/** Hoogte van de onderkant van het paneel boven de voet van de paal (m) en afstand paalas → paneelmidden (m). */
export const LP_Y0 = 2.0, LP_OFFSET = 0.4;
/** Aandeel lantaarns met poster, maximale afstand tot de oorsprong (binnenstad + ring) en afstand waarna posters wegvallen (= LAMP_LOD_DIST). */
export const LP_SHARE = 0.25, LP_MAX_DIST = 1100, LP_LOD_DIST = 70;

export const lpSurfaceId = (i, side) => `lantaarn:${i}:${side}`;

export function lpSurfaceDesc(i, side, position = null) {
  return { id: lpSurfaceId(i, side), type: 'lantaarn_poster', format: LP_FORMAT, fit: 'cover', lit: false, width: LP_POSTER_W, height: LP_POSTER_H, position };
}

/**
 * Kies lantaarns met een poster. Deterministisch (hash op positie, dus stabiel als de lijst verschuift).
 * Geen hoge wegmasten (`highway`) en geen palen waar `skip(x, z)` waar is (bruggen/opritten/kades).
 * @param {{x:number,z:number,style?:string}[]} lamps
 * @returns {number[]} lantaarnindexen
 */
export function selectPosterLamps(lamps, { share = LP_SHARE, maxDist = LP_MAX_DIST, skip = null } = {}) {
  const out = [];
  lamps.forEach((l, i) => {
    if (l.style === 'highway') return;
    if (Math.hypot(l.x, l.z) > maxDist) return;
    if (hash01(`lp|${Math.round(l.x * 10)}|${Math.round(l.z * 10)}`) >= share) return;
    if (skip?.(l.x, l.z)) return;
    out.push(i);
  });
  return out;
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

/** Eén poster per lantaarn (zelfde campagne op beide zijden), deterministisch; alleen campagnes met placement `lantaarn`. */
export function pickLanternPoster(registry, lampIndex, { date = null, filter = null } = {}) {
  return registry.pickFor(`lantaarn:${lampIndex}`, { format: LP_FORMAT, count: 1, seed: 'lantaarn', date, filter: (a) => onLantaarn(a) && (!filter || filter(a)) })[0] ?? null;
}
