// Winkel-eigen uitingen (puur): het gros van de stoepborden en etalageposters is géén campagne maar straataankleding van
// de zaak zelf (krijtbord "Dagmenu", "Open", "Sale", "Personeel gezocht", openingstijden, menukaart). Die ontwerpen staan in
// campaigns.json met categorie `shop` (id `shop-…`, scripts/ads/data.mjs) en zijn in grijstinten gerenderd; elke zaak kleurt
// ze met een eigen tint (vertexkleur, deterministisch per pand). Een klein deel (`SHOP_CAMPAIGN_SHARE`) krijgt een campagne,
// en alleen een die bij het soort zaak past (`shops` in de data: horeca/winkel). Keuze via de verdeler (lib/adMix.js).
import { hash01 } from './abriPosters.js';
import { assignCampaigns, MIX_MIN_DIST } from './adMix.js';

export const SHOP_CATEGORY = 'shop';
/** Aandeel borden/ramen met een campagne in plaats van een eigen uiting (≤ 20 %). */
export const SHOP_CAMPAIGN_SHARE = 0.18;
/** Zelfde eigen ontwerp niet binnen deze afstand (m) op dezelfde drager. */
export const SHOP_MIN_DIST = 40;

/** Tinten per dragersoort: krijt (licht op een donker bord) en papier (achter de etalageruit). */
export const SHOP_TINTS = Object.freeze({
  krijt: ['#ffffff', '#fff3cf', '#ffdfe6', '#d9f0ff', '#e2fbd4', '#fff7a8', '#ffd9b0'],
  papier: ['#ffffff', '#ffffff', '#ffe066', '#ff8a7a', '#8fd3ff', '#a6e39a', '#f6b3dc', '#ffc061', '#d1c4ff', '#f4ead2'],
});

export const isShopAsset = (a) => (a?.campaign?.category ?? a?.category) === SHOP_CATEGORY;
/** Past asset `a` bij een zaak met `use` (horeca/winkel)? Zonder `shops` in de data: overal. */
export const fitsUse = (a, use) => {
  const s = a?.campaign?.shops ?? a?.shops ?? [];
  return !s.length || !use || s.includes(use);
};

/** Rol van een zaak op een drager: 'campaign' (≈ 18 %) of 'shop'. Deterministisch per pand. */
export const shopRole = (buildingId, carrier, share = SHOP_CAMPAIGN_SHARE) => (hash01(`${carrier}-rol|${buildingId}`) < share ? 'campaign' : 'shop');

/** Tint (hex) van de eigen uitingen van een pand. */
export function shopTint(buildingId, kind = 'papier') {
  const list = SHOP_TINTS[kind] ?? SHOP_TINTS.papier;
  return list[Math.floor(hash01(`tint|${kind}|${buildingId}`) * list.length)];
}

/**
 * Kies per plek een asset: campagnes (alleen passend bij de zaak, verdeler met 60 m-regel en gebieden) op plekken met
 * rol 'campaign', anders een eigen ontwerp (passend bij de zaak, zelfde ontwerp niet binnen 30 m).
 * Een campagneplek zonder passende campagne (of waar alle passende al binnen 60 m hangen) krijgt een eigen ontwerp.
 * @param {{key, x, z, use, role, street?}[]} sites
 * @param {object[]} candidates  registry.candidates(format, ...)
 * @returns {(object|null)[]}
 */
export function assignShopAds(sites, candidates, { seed = 'shop', areasAt = null, streetAt = null, minDist = MIX_MIN_DIST } = {}) {
  const shop = candidates.filter(isShopAsset), camp = candidates.filter((a) => !isShopAsset(a));
  const campSites = sites.filter((s) => s.role === 'campaign' && camp.some((a) => fitsUse(a, s.use)));
  const picks = new Map();
  assignCampaigns(campSites.map((s) => ({ ...s, tags: [s.use], allow: (a) => fitsUse(a, s.use) })), camp, { seed: `${seed}-c`, areasAt, streetAt, minDist, strict: true })
    .forEach((a, i) => { if (a) picks.set(campSites[i], a); }); // te dichtbij dezelfde campagne: dan een eigen uiting
  const own = shop.length ? shop : camp; // zonder eigen ontwerpen (oude campaigns.json/terugval): dan de campagnes
  const rest = sites.filter((s) => !picks.has(s));
  assignCampaigns(rest.map((s) => ({ ...s, allow: (a) => fitsUse(a, s.use) })), own, { seed: `${seed}-s`, minDist: SHOP_MIN_DIST, runLen: 0 })
    .forEach((a, i) => picks.set(rest[i], a));
  return sites.map((s) => picks.get(s) ?? null);
}
