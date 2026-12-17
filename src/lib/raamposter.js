// Winkelraamposter (puur): poster in de etalageruit van winkels en horeca (Fase C van het reclamesysteem,
// docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §13). Hier: selectie van de puien, positie op de straatgevel naast
// de deur, surface-ids `raam:<n>:<k>` en de keuze van de poster. De three.js-bouw staat in src/raamposter.js.
import { createCampaignRegistry, campaignsFor, placementFilter } from './campaigns.js';
import { createRoadIndex } from './nearestRoad.js';
import { streetEdge } from './streetEdge.js';
import { hash01 } from './abriPosters.js';
import { assignShopAds, shopRole, shopTint, isShopAsset } from './shopAds.js';

export const RAAM_FORMAT = 'poster_vertical';
export const RAAM_CAT_WINKEL = 'fictional_winkel', RAAM_CAT_HORECA = 'fictional_horeca';
/** Postermaat (m), tussenruimte bij twee posters, hoogte van het midden boven de grond en afstand voor het gevelvlak (m). */
export const RAAM_W = 0.5, RAAM_H = 0.75, RAAM_GAP = 0.08, RAAM_Y = 1.2;
/** Boven de gevel (deuren liggen op +0,04 m): voorkomt z-fighting; de poster hangt als sticker in de ruit. */
export const RAAM_OFFSET = 0.06;
/** Aandeel zaken met een raamposter, minimale gevelbreedte, deur op 1/3 van de gevel (facades.js `door`) en vrije marge ernaast. */
export const RAAM_AANDEEL = 1 / 7, RAAM_MIN_GEVEL = 4, RAAM_DEUR_T = 1 / 3, RAAM_DEUR_MARGE = 0.9, RAAM_RAND = 0.5;
export const RAAM_USES = new Set(['winkel', 'horeca']);

export const raamSurfaceId = (n, k) => `raam:${n}:${k}`;

export function raamSurfaceDesc(n, k, position = null) {
  return { id: raamSurfaceId(n, k), type: 'raamposter', format: RAAM_FORMAT, fit: 'cover', lit: false, width: RAAM_W, height: RAAM_H, position };
}

const SRC = { author: 'GTA Grunn', license: 'eigen werk (procedureel getekend)', origin: 'canvas-placeholder in src/lib/raamposter.js' };
/** Fictieve winkelcampagnes (zelfde als in public/campaigns.json; terugval als het bestand ze niet heeft). */
export const RAAM_DESIGNS = Object.freeze([
  { id: 'raam-uitverkoop', name: 'Uitverkoop', slogan: 'Alles tot 50% korting', design: { kind: 'zon', title: 'Mode Noord', big: 'UITVERKOOP', sub: 'Alles tot 50% korting', bg: '#b3202a', accent: '#ffe14d', ink: '#ffffff' } },
  { id: 'raam-nieuwe-collectie', name: 'Nieuwe collectie', slogan: 'De nieuwe collectie is binnen', design: { kind: 'zon', title: 'Boetiek Vrouwe', big: 'NIEUWE COLLECTIE', sub: 'Nu in de winkel', bg: '#2f3a5a', accent: '#e8c7a0', ink: '#f7f2ea' } },
  { id: 'raam-personeel', name: 'Personeel gezocht', slogan: 'Kom ons team versterken', design: { kind: 'zon', title: 'Bij ons werken', big: 'PERSONEEL GEZOCHT', sub: 'Vraag naar de eigenaar', bg: '#1f6f5b', accent: '#fff3b0', ink: '#ffffff' } },
  { id: 'raam-zondag', name: 'Geopend op zondag', slogan: 'Elke zondag van 12 tot 17 uur open', design: { kind: 'zon', title: 'Moi, welkom', big: 'ZONDAG OPEN', sub: '12:00–17:00', bg: '#6a3d8f', accent: '#ffd166', ink: '#ffffff' } },
]);

/** Campagnes uit campaigns.json met winkelcategorie; zonder die de ingebouwde ontwerpen. */
export function raamRegistry(json) {
  const list = campaignsFor(json, 'raam');
  const base = createCampaignRegistry(list);
  if (base.assets(RAAM_FORMAT).length) return base;
  const extra = RAAM_DESIGNS.map((d) => ({ id: d.id, name: d.name, slogan: d.slogan, category: RAAM_CAT_WINKEL, source: SRC, assets: { [RAAM_FORMAT]: { placeholder: d.design } } }));
  return createCampaignRegistry([...list, ...extra]);
}

/** Categorie van de zaak: horeca → horecacampagnes, winkel → winkelcampagnes, onbekend → algemeen (null = alles behalve de beide). */
export const raamCategory = (use) => (use === 'horeca' ? RAAM_CAT_HORECA : use === 'winkel' ? RAAM_CAT_WINKEL : null);
export const raamFilter = (use) => {
  const cat = raamCategory(use);
  const onRaam = placementFilter('raam');
  // campagnes met placement `raam` hangen overal; alleen de ingebouwde terugval (zonder placements) volgt de zaak
  return (a) => onRaam(a) && (Array.isArray(a.campaign?.placements) ? true : cat ? a.campaign?.category === cat : a.campaign?.category !== RAAM_CAT_HORECA && a.campaign?.category !== 'prikbord');
};

/**
 * Posters voor alle ramen (vlakken in plan-volgorde: raam n, plek k): het gros eigen bordjes van de zaak (sale,
 * openingstijden, personeel gezocht, menu …), ≈ 18 % (rol 'campaign') een campagne die bij de zaak past; dezelfde
 * campagne niet binnen 60 m, eigen ontwerp niet binnen 40 m (twee posters in één raam dus altijd verschillend).
 * @returns {(object|null)[]} per vlak
 */
export function assignRaamPosters(registry, plan, { date = null, filter = null, areas = null } = {}) {
  const onRaam = placementFilter('raam');
  const cands = registry.candidates(RAAM_FORMAT, { date, filter: (a) => onRaam(a) && a.campaign?.category !== 'prikbord' && (!filter || filter(a)) });
  const sites = plan.flatMap((s, n) => s.posters.map((p, k) => ({ key: `raam:${n}:${k}`, x: p.x, z: p.z, use: s.use, role: s.role ?? shopRole(s.buildingId, 'raam') })));
  return assignShopAds(sites, cands, { seed: 'raam', areasAt: areas?.areasAt, streetAt: areas?.streetAt });
}

/** Papierkleur van de zaak als het een eigen uiting is, anders null (wit). */
export const raamTint = (s, asset) => (isShopAsset(asset) ? shopTint(s.buildingId, 'papier') : null);

/** Poster voor raam n, plek k, zonder verdeler (oud; tests/terugval). Twee posters in één raam krijgen verschillende campagnes als dat kan. */
export function pickRaamPoster(registry, n, k, { use = null, date = null, filter = null } = {}) {
  const base = raamFilter(use);
  const f = (a) => base(a) && (!filter || filter(a));
  return registry.pickFor(`raam:${n}:${k}`, { format: RAAM_FORMAT, count: 1, seed: 'raam', date, filter: f })[0] ?? null;
}

/**
 * Plan de raamposters: ~1 op 7 van de panden met `use` winkel/horeca (na de gevelcontrole ≈ 1 op 8) (andere hash dan het stoepbord) met een straatgevel
 * ≥ 4 m; de rest van de etalages blijft leeg. Posters staan op het ruitdeel naast de deur (de deur zit op 1/3 van de gevel,
 * zie facades.js `door`), op de grotere kant; bij ≥ 6 m twee naast elkaar (alleen eigen bordjes; een campagne hangt alleen).
 * @returns {{x, z, nx, nz, buildingId, use, role, count, posters: {x, z}[]}[]} vaste volgorde (op pand-id); n = index in de lijst
 */
export function planRaamposters(city, { fraction = RAAM_AANDEEL, roadIndex = createRoadIndex(city.roads ?? []) } = {}) {
  const cands = (city.buildings ?? []).filter((b) => RAAM_USES.has(b.use) && !b.pand3d && b.footprint?.length > 3 && hash01(`raam|${b.id}`) < fraction)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const out = [];
  for (const b of cands) {
    const e = streetEdge(b.footprint, roadIndex);
    if (!e || e.length < RAAM_MIN_GEVEL) continue;
    const L = e.length, door = L * RAAM_DEUR_T;
    // ruitdeel: de langste kant van de deur, met marges
    const left = [RAAM_RAND, door - RAAM_DEUR_MARGE], right = [door + RAAM_DEUR_MARGE, L - RAAM_RAND];
    const seg = right[1] - right[0] >= left[1] - left[0] ? right : left;
    const room = seg[1] - seg[0];
    if (room < RAAM_W) continue;
    const role = shopRole(b.id, 'raam');
    const count = role === 'shop' && room >= 2 * RAAM_W + RAAM_GAP + 0.4 ? 2 : 1;
    const mid = (seg[0] + seg[1]) / 2, off = (RAAM_W + RAAM_GAP) / 2;
    const ts = count === 2 ? [mid - off, mid + off] : [mid];
    const posters = ts.map((t) => ({
      x: Math.round((e.a[0] + e.u[0] * t + e.n[0] * RAAM_OFFSET) * 100) / 100,
      z: Math.round((e.a[1] + e.u[1] * t + e.n[1] * RAAM_OFFSET) * 100) / 100,
    }));
    out.push({ buildingId: b.id, use: b.use, role, nx: e.n[0], nz: e.n[1], count, posters, x: posters[0].x, z: posters[0].z });
  }
  return out;
}
