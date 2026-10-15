// Stoepbord (puur): dubbelzijdig A-bord op de stoep vóór winkels en horeca (Fase C van het reclamesysteem,
// docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §13). Hier: plaatsing uit de panden (`use` winkel/horeca, `oh` =
// openingstijden-index), maten, surface-ids en de deterministische keuze van de poster. De three.js-bouw staat in src/stoepbord.js.
import { createCampaignRegistry, campaignsFor, placementFilter } from './campaigns.js';
import { createSiteIndex } from './abriGround.js';
import { cityTerraces } from './terrace.js';
import { hash01 } from './abriPosters.js';
import { assignShopAds, shopRole, shopTint, isShopAsset } from './shopAds.js';

export const STOEP_FORMAT = 'poster_vertical';
export const STOEP_CATEGORY = 'fictional_horeca';
/** A-bord: paneelbreedte, paneelhoogte langs de schuine kant en uitspreiding van de voeten (m); poster 2:3 op elk paneel. */
export const STOEP_W = 0.6, STOEP_H = 1.0, STOEP_SPREAD = 0.25;
export const STOEP_POSTER_W = 0.46, STOEP_POSTER_H = 0.69;
/** Afstand van de gevel tot het midden van het bord (m) en minimale onderlinge afstand. */
export const STOEP_GEVEL_AFSTAND = 0.8, STOEP_MIN_ONDERLING = 4;
/** Aandeel zaken met een bord per soort: horeca vaker (krijtbord met menu), winkels minder; na de plekcontrole ≈ 1 op 8 zaken. */
export const STOEP_AANDEEL = Object.freeze({ horeca: 0.28, winkel: 0.12 });
const shareOf = (fraction, use) => (typeof fraction === 'number' ? fraction : fraction?.[use] ?? 0);
/** Ondergrond (BGT-klasse) waarop een bord mag staan: nooit rijbaan, fietspad of parkeerplaats. */
export const STOEP_GROND = new Set(['trottoir', 'voetgangers', 'verhard']);
/** Zaken waar een bord voor staat. */
export const STOEP_USES = new Set(['winkel', 'horeca']);

export const stoepSurfaceId = (n, side) => `stoepbord:${n}:${side}`; // side 'a' | 'b'

export function stoepSurfaceDesc(n, side, position = null) {
  return { id: stoepSurfaceId(n, side), type: 'stoepbord_poster', format: STOEP_FORMAT, fit: 'cover', lit: false, width: STOEP_POSTER_W, height: STOEP_POSTER_H, position };
}

/** Fictieve horeca-campagnes (zelfde als in public/campaigns.json; terugval als het bestand ze niet heeft). */
export const STOEP_DESIGNS = Object.freeze([
  { id: 'stoep-dagmenu', name: 'Dagmenu', slogan: 'Soep, hoofdgerecht en toetje voor een tientje', design: { kind: 'zon', title: 'Café De Hoek', big: 'DAGMENU', sub: 'Soep + hoofd + toetje · € 12,50', bg: '#2d4a3a', accent: '#f2c230', ink: '#fdf6e3' } },
  { id: 'stoep-koffie-koek', name: 'Koffie + koek', slogan: 'Een bakkie met een plak Grunneger koek', design: { kind: 'koek', title: 'Moi Koffie', big: 'KOFFIE+KOEK', sub: 'Samen € 4,00 · elke dag', bg: '#5a3418', accent: '#e9b36a', ink: '#fff4e0' } },
  { id: 'stoep-happy-hour', name: 'Happy hour', slogan: 'Alle tapbieren € 2,50 van vijf tot zeven', design: { kind: 'zon', title: 'Bruine Kroeg', big: 'HAPPY HOUR', sub: '17:00–19:00 · bier € 2,50', bg: '#7a1f1f', accent: '#ffd23f', ink: '#ffffff' } },
]);

/** Campagnes in campaigns.json met placement `stoepbord`, anders de ingebouwde ontwerpen. */
export function stoepRegistry(json) {
  const list = campaignsFor(json, 'stoepbord');
  const base = createCampaignRegistry(list);
  if (base.assets(STOEP_FORMAT).length) return base;
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel getekend)', origin: 'canvas-placeholder in src/lib/stoepbord.js' };
  const extra = STOEP_DESIGNS.map((d) => ({ id: d.id, name: d.name, slogan: d.slogan, category: STOEP_CATEGORY, source, assets: { [STOEP_FORMAT]: { placeholder: d.design } } }));
  return createCampaignRegistry([...list, ...extra]);
}

/** Alleen campagnes met placement `stoepbord` (de ingebouwde terugval heeft geen placements en mag dus ook). */
export const stoepFilter = placementFilter('stoepbord');

/**
 * Posters voor alle borden (één per bord, beide zijden gelijk): het gros een eigen krijtbord van de zaak, ≈ 18 % (rol
 * 'campaign') een campagne die bij de zaak past; dezelfde campagne niet binnen 60 m, eigen ontwerp niet binnen 40 m.
 * @param {{x, z, buildingId, use, role?}[]} plan  planStoepborden
 * @param {{date?, filter?, areas?: {areasAt, streetAt}}} [opts]
 * @returns {(object|null)[]} per bord
 */
export function assignStoepPosters(registry, plan, { date = null, filter = null, areas = null } = {}) {
  const cands = registry.candidates(STOEP_FORMAT, { date, filter: (a) => stoepFilter(a) && (!filter || filter(a)) });
  const sites = plan.map((s, n) => ({ key: `stoepbord:${n}`, x: s.x, z: s.z, use: s.use, role: s.role ?? shopRole(s.buildingId, 'stoep') }));
  return assignShopAds(sites, cands, { seed: 'stoep', areasAt: areas?.areasAt, streetAt: areas?.streetAt });
}

/** Tint van het bord (krijtkleur van de zaak) als het een eigen uiting is, anders null (wit). */
export const stoepTint = (s, asset) => (isShopAsset(asset) ? shopTint(s.buildingId, 'krijt') : null);

/** Poster voor bord n (beide zijden dezelfde): deterministisch per bord, zonder verdeler (oud; tests/terugval). */
export function pickStoepPoster(registry, n, { date = null, filter = null } = {}) {
  const f = (a) => stoepFilter(a) && (!filter || filter(a));
  return registry.pickFor(`stoepbord:${n}`, { format: STOEP_FORMAT, count: 1, seed: 'stoep', date, filter: f })[0] ?? null;
}

const ringOf = (fp) => (fp.length > 1 && fp[0][0] === fp[fp.length - 1][0] && fp[0][1] === fp[fp.length - 1][1] ? fp.slice(0, -1) : fp);

/** Staat het bord (voetafdruk ~0,6 × 0,5 m rond x, z, hoek rot) op een toegestane stoep, vrij van gebouw, water en terras? */
export function stoepSpotOk(site, terrace, x, z, rot) {
  const sx = Math.sin(rot), sz = Math.cos(rot); // lokaal +z; lokaal +x = (cos, -sin)
  for (const [a, b] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.25], [0, -0.25]]) {
    const px = x + a * sz + b * sx, pz = z - a * sx + b * sz;
    if (!STOEP_GROND.has(site.classAt(px, pz)) || site.inBuilding(px, pz, 0.1) || site.inWater(px, pz)) return false;
  }
  for (const t of terrace) if (Math.hypot(t.x - x, t.z - z) < 2.0) return false;
  return true;
}

/**
 * Plan de stoepborden: ~1 op 3,5 horecazaken en ~1 op 8 winkels (`STOEP_AANDEEL`), op de stoep naast het midden van de beste gevel.
 * Kandidaatgevel = rand ≥ 3 m met open stoep op 0,8 m; voorkeur voor de gevel die het dichtst bij een weg ligt.
 * @returns {{x, z, rot, buildingId, use, oh, role}[]} vaste volgorde (op pand-id); role = 'campaign' | 'shop' (lib/shopAds.js)
 */
export function planStoepborden(city, { site = createSiteIndex(city), terraces = null, fraction = STOEP_AANDEEL } = {}) {
  const t = terraces ?? cityTerraces(city);
  const terrace = [...(t.sets ?? []), ...(t.bistros ?? [])];
  const roads = (city.roads ?? []).filter((r) => r.group === 'road' && r.points?.length > 1);
  const roadDist = (x, z) => {
    let best = Infinity;
    for (const r of roads) {
      const p = r.points;
      for (let i = 1; i < p.length; i++) {
        const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], L2 = dx * dx + dz * dz;
        const u = L2 ? Math.max(0, Math.min(1, ((x - p[i - 1][0]) * dx + (z - p[i - 1][1]) * dz) / L2)) : 0;
        const d = Math.hypot(x - p[i - 1][0] - u * dx, z - p[i - 1][1] - u * dz);
        if (d < best) best = d;
      }
    }
    return best;
  };
  const cands = (city.buildings ?? []).filter((b) => STOEP_USES.has(b.use) && b.footprint?.length > 2 && hash01(`stoep|${b.id}`) < shareOf(fraction, b.use))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const out = [];
  for (const b of cands) {
    const ring = ringOf(b.footprint);
    let best = null;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 3) continue;
      const tx = dx / len, tz = dz / len;
      let nx = tz, nz = -tx; // naar buiten, afhankelijk van de windrichting
      const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      if (site.inBuilding(mx + nx * 0.3, mz + nz * 0.3, 0)) { nx = -nx; nz = -nz; }
      if (site.inBuilding(mx + nx * 0.3, mz + nz * 0.3, 0)) continue; // beide kanten gebouw (binnenplaats)
      const shift = Math.min(len * 0.25, 1.5) * (hash01(`stoep-kant|${b.id}|${i}`) < 0.5 ? -1 : 1);
      const x = mx + tx * shift + nx * STOEP_GEVEL_AFSTAND, z = mz + tz * shift + nz * STOEP_GEVEL_AFSTAND;
      const rot = Math.atan2(tx, tz) + (hash01(`stoep-rot|${b.id}`) < 0.5 ? -1 : 1) * (0.5 + hash01(`stoep-hoek|${b.id}`) * 0.3);
      if (!stoepSpotOk(site, terrace, x, z, rot)) continue;
      const d = roadDist(x, z);
      if (d > 15) continue; // geen binnenplaats of achterkant
      if (!best || d < best.d) best = { x, z, rot, d };
    }
    if (!best) continue;
    if (out.some((o) => Math.hypot(o.x - best.x, o.z - best.z) < STOEP_MIN_ONDERLING)) continue;
    out.push({ x: Math.round(best.x * 100) / 100, z: Math.round(best.z * 100) / 100, rot: Math.round(best.rot * 1000) / 1000, buildingId: b.id, use: b.use, oh: Number(b.oh) || 0, role: shopRole(b.id, 'stoep') });
  }
  return out;
}

/** Is de zaak open? `openData[oh]` (shopHours.js: 255 = open); zonder tijden (oh 0) altijd open. */
export const stoepOpen = (oh, openData) => !oh || !openData || openData[oh] !== 0;

/** Botsingsring (wereldcoördinaten) rond een bord: 8-hoek met straal ~0,35 m. */
export function stoepRing(s, radius = 0.35) {
  return Array.from({ length: 8 }, (_, k) => [s.x + Math.cos((k / 8) * Math.PI * 2) * radius, s.z + Math.sin((k / 8) * Math.PI * 2) * radius]);
}
