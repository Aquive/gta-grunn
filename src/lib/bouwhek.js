// Bouwhek met reclamedoek (reclamesysteem Fase C), puur: vaste bouwplaatsen (rechthoek + hoek), panelen langs de omtrek,
// welke panelen een doek krijgen (banner 3:1 over twee panelen, billboard 16:9 op één paneel), surface-ids en de keuze.
// De three.js-bouw staat in src/bouwhek.js.
import { createCampaignRegistry, placementFilter } from './campaigns.js';

export const PANEL_W = 3.5, PANEL_H = 2.0;
export const BOUW_FORMATS = Object.freeze(['banner', 'billboard']);
export const BOUW_CATEGORY = 'fictional_bouw';
/** Doek: afstand tot de hekdraad (m, aan de buitenkant) en maximale breedte per formaat. */
export const CLOTH_DIST = 0.05, BANNER_W = 5.7, BILLBOARD_W = 3.1;
const FORMAT_ASPECT = { banner: 3, billboard: 16 / 9 };

export const bouwhekSurfaceId = (n, k) => `bouwhek:${n}:${k}`;

/**
 * Fictieve bouwplaatsen op BGT-`verhard` (erf/terrein) zonder gebouw, water, terras of halte: midden (x, z), hoek `a` van de
 * lange as in het xz-vlak (rad), w × d in meter. Gekozen met een scan van public/city.json + ground.bin (marge 1,2 m rondom).
 */
export const BOUWHEK_SITES = Object.freeze([
  { id: 'forum-erf', name: 'Erf bij het Forum', x: 268, z: 29, a: -0.379, w: 10, d: 6 }, // langs de noordgevel van het gebakken Forum (3D BAG)
  { id: 'noorderplantsoen-west', name: 'Erf Hoogkerk-zijde', x: -153, z: 618, a: 1.309, w: 10, d: 6 },
  { id: 'oost-hoek', name: 'Hoekperceel oost', x: 480, z: -9, a: 1.047, w: 10, d: 6 },
  { id: 'oosterpoort-erf', name: 'Erf Oosterpoort-zuid', x: 621, z: 561, a: 2.618, w: 10, d: 6 },
  { id: 'zuid-erf', name: 'Erf Meerstad-zuid', x: 114, z: 936, a: 0, w: 10, d: 6 },
  { id: 'zuidwest-erf', name: 'Erf zuidwest', x: -144, z: 885, a: 2.094, w: 10, d: 6 },
]);

/** Hoeken van de bouwplaats [[x, z] × 4], in volgorde langs de omtrek (zijde i = hoek i → hoek i+1; zijde 0 en 2 zijn w lang). */
export function siteRing(s) {
  const c = Math.cos(s.a), sn = Math.sin(s.a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => {
    const u = p * s.w / 2, v = q * s.d / 2;
    return [s.x + u * c - v * sn, s.z + u * sn + v * c];
  });
}

/**
 * Panelen langs de omtrek: per zijde round(L / 3,5) gelijke panelen. -> [{ i, side, k, x, z (midden), nx, nz (naar buiten), tx, tz
 * (langs het hek), w, yaw }]
 */
export function planPanels(s) {
  const ring = siteRing(s), out = [];
  for (let side = 0; side < 4; side++) {
    const a = ring[side], b = ring[(side + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    let nx = tz, nz = -tx;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if ((mx - s.x) * nx + (mz - s.z) * nz < 0) { nx = -nx; nz = -nz; }
    const n = Math.max(1, Math.round(L / PANEL_W)), w = L / n;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * w;
      out.push({ i: out.length, side, k, x: a[0] + tx * t, z: a[1] + tz * t, nx, nz, tx, tz, w, yaw: Math.atan2(nx, nz) });
    }
  }
  return out;
}

/** Botsingsring (wereldcoördinaten) van een paneel: rechthoek w × 0,2 m. */
export function panelRing(p, half = 0.1) {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + p.tx * a * p.w / 2 + p.nx * b * half, p.z + p.tz * a * p.w / 2 + p.nz * b * half]);
}

/** Punten waar een voetblok staat: elke paneelgrens (begin van elk paneel, langs de omtrek). */
export function postPoints(panels) {
  return panels.map((p) => ({ x: p.x - p.tx * p.w / 2, z: p.z - p.tz * p.w / 2, tx: p.tx, tz: p.tz, nx: p.nx, nz: p.nz }));
}

/** Welke panelen krijgen een doek? Per bouwplaats n: lange zijde A banner, lange zijde B banner (n even) of billboard (n oneven), oneven n ook een billboard op een korte zijde. */
function clothPlan(n, panels) {
  const sideLen = [0, 1, 2, 3].map((sd) => panels.filter((p) => p.side === sd).reduce((a, p) => a + p.w, 0));
  const max = Math.max(...sideLen);
  const longs = [0, 1, 2, 3].filter((sd) => sideLen[sd] >= max - 1e-6), shorts = [0, 1, 2, 3].filter((sd) => !longs.includes(sd));
  const on = (sd) => panels.filter((p) => p.side === sd);
  const plan = [];
  const banner = (sd, shift) => { const ps = on(sd); if (ps.length >= 2) plan.push({ format: 'banner', panels: [ps[Math.min(shift, ps.length - 2)].i, ps[Math.min(shift, ps.length - 2) + 1].i] }); };
  const board = (sd, idx) => { const ps = on(sd); if (ps.length) plan.push({ format: 'billboard', panels: [ps[Math.min(idx, ps.length - 1)].i] }); };
  banner(longs[0], n % 2);
  if (longs[1] != null) { if (n % 2 === 0) banner(longs[1], 1 - (n % 2)); else board(longs[1], 1); }
  if (n % 2 === 1 && shorts.length) board(shorts[0], 0);
  return plan;
}

/**
 * Plan alle bouwhekken. `site` (createSiteIndex(city)) toetst de omtrek en het erf: elke 1 m op verhard/trottoir/voetgangers, ≥ 0,8 m
 * van gebouwen, niet in water; plekken die niet kloppen vervallen. `terraces` = [{x, z}] (min. 8 m afstand).
 * -> { sites: [{ n, id, name, x, z, a, w, d, panels }], cloths: [{ n(site), site, k, surfaceId, format, x, z, nx, nz, w, h, y0, dist, panels: [panel-index] }] }
 */
export function planBouwhekken({ sites = BOUWHEK_SITES, site = null, terraces = [] } = {}) {
  const out = { sites: [], cloths: [] };
  for (const s of sites) {
    if (site && !siteOk(s, site, terraces)) continue;
    const n = out.sites.length, panels = planPanels(s);
    out.sites.push({ ...s, n, panels });
    clothPlan(n, panels).forEach((c, k) => {
      const ps = c.panels.map((i) => panels[i]), first = ps[0], last = ps[ps.length - 1];
      const sum = ps.reduce((a, p) => a + p.w, 0);
      const w = Math.min(c.format === 'banner' ? BANNER_W : BILLBOARD_W, sum * 0.95), h = w / FORMAT_ASPECT[c.format];
      out.cloths.push({
        n: out.cloths.length, site: n, k, surfaceId: bouwhekSurfaceId(n, k), format: c.format,
        x: (first.x + last.x) / 2, z: (first.z + last.z) / 2, nx: first.nx, nz: first.nz, tx: first.tx, tz: first.tz,
        w, h, y0: Math.max(0, (PANEL_H - h) / 2), dist: CLOTH_DIST, panels: c.panels,
      });
    });
  }
  return out;
}

const OK_GROUND = new Set(['verhard', 'trottoir', 'voetgangers']);
function siteOk(s, site, terraces) {
  if (terraces.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 8)) return false;
  const c = Math.cos(s.a), sn = Math.sin(s.a), M = 1.2;
  for (let u = -s.w / 2 - M; u <= s.w / 2 + M + 1e-6; u += 1) {
    for (let v = -s.d / 2 - M; v <= s.d / 2 + M + 1e-6; v += 1) {
      const x = s.x + u * c - v * sn, z = s.z + u * sn + v * c;
      if (!OK_GROUND.has(site.classAt(x, z)) || site.inBuilding(x, z, 0.8) || site.inWater(x, z)) return false;
    }
  }
  return true;
}

const onBouwhek = placementFilter('bouwhek');

/**
 * Kies per doek deterministisch een asset van het formaat. Campagnes met placement `bouwhek` (of, zonder placements, de
 * categorie `fictional_bouw` van de terugval) gaan voor, anders alles.
 */
export function assignBouwhekAssets(registry, cloths, { date = null, filter = null } = {}) {
  const out = new Map();
  for (const c of cloths) {
    const bouw = (a) => (Array.isArray(a.campaign?.placements) ? onBouwhek(a) : a.campaign?.category === BOUW_CATEGORY) && (!filter || filter(a));
    let [asset] = registry.pickFor(c.surfaceId, { format: c.format, count: 1, seed: 'bouwhek', date, filter: bouw });
    if (!asset) [asset] = registry.pickFor(c.surfaceId, { format: c.format, count: 1, seed: 'bouwhek', date, filter });
    if (asset) out.set(c.surfaceId, asset);
  }
  return out;
}

/** Terugval als campaigns.json geen bouwcampagnes heeft. */
export function fallbackBouwhekCampaigns() {
  const source = { author: 'GTA Grunn', license: 'eigen werk (procedureel)', origin: 'procedureel getekend (src/bouwhek.js)' };
  return [
    ['Werk in uitvoering', 'Gemeente Grunn — fictief', '#f2c230', '#1a1a1a'],
    ['Nieuwbouw 24 appartementen', 'Grunn Vastgoed — fictief', '#1c4e8c', '#ffffff'],
  ].map(([t, sub, bg, fg], i) => ({
    id: `bouw-fallback-${i}`, name: t, category: BOUW_CATEGORY, source,
    assets: { banner: { placeholder: { kind: 'banner', lines: [t, sub], bg, fg } }, billboard: { placeholder: { kind: 'billboard', lines: [t, sub], bg, fg } } },
  }));
}
