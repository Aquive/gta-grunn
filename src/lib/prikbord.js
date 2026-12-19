// Prikbord (puur): kurkbord met een lijst vol kleine flyers (Fase C van het reclamesysteem, §2/§4/§13 van
// docs/gta-grunn-reclame-en-uitingen-systeem.md). Vaste plekken (gevels bij universiteit/cultuur/supermarkt, één
// vrijstaand bord op de Vismarkt), layout per bord (deterministisch, scheef en overlappend geprikt) en de keuze van de
// campagnes (categorie `prikbord`, speldatum: oude flyers verdwijnen). Geen three.js.
import { hash01 } from './abriPosters.js';
import { placementFilter } from './campaigns.js';

/** Maten (m) in lokale bordcoördinaten: x langs het bord, y vanaf de grond, z naar voren (z = 0 = muur/achterkant). */
export const PRIKBORD = Object.freeze({
  frameW: 1.6, frameH: 1.2, border: 0.07, frameD: 0.06,
  bottom: 1.0, corkD: 0.025, // kurkplaat van z 0 tot corkD; flyers liggen 1-4 cm daarvoor
  innerW: 1.46, innerH: 1.06, innerY: 1.6, // kurkvlak (zichtbaar binnen de lijst): middelpunt op 1,6 m
  postW: 0.08, postH: 2.45, postX: 0.62, // vrijstaande variant: twee houten palen (bord staat 8 cm voor de palen)
  cols: 5, rows: 3, smallH: 0.38, squareS: 0.28, maxTilt: 4 * Math.PI / 180,
  zBase: 0.012, zStep: 0.0025, minFlyers: 8, maxFlyers: 12,
  categorie: 'prikbord', fade: 150,
});

/**
 * Vaste plekken (x, z in spelmeters, uit public/city.json). `facing` = hoek θ om de y-as; de voorkant (lokaal +z) wijst
 * naar (sin θ, cos θ). `wall`: bord hangt aan de gevel (x,z ligt 5 cm buiten de muur, ≥ 2,5 m vrije ruimte ervoor);
 * `post`: vrijstaand op twee palen.
 */
export const PRIKBORD_SITES = Object.freeze([
  { name: 'Academiegebouw (Broerstraat)', x: -255.6, z: -31.1, facing: 1.98, mount: 'wall' },
  { name: 'Academiegebouw (zuidgevel)', x: -244.3, z: -61.5, facing: 0.34, mount: 'wall' },
  { name: 'Universiteitsbibliotheek', x: -222.3, z: 86.8, facing: 0.4, mount: 'wall' },
  { name: 'Harmoniecomplex', x: -380.5, z: 38.4, facing: 0.41, mount: 'wall' },
  { name: 'Forum (noord)', x: 273.02, z: 32.49, facing: -2.76, mount: 'wall' }, // gevel van het gebakken model (3D BAG, scripts/bake/forum.mjs)
  { name: 'De Oosterpoort', x: 620.7, z: 637.6, facing: -0.82, mount: 'wall' },
  { name: 'Stadsschouwburg', x: 380.1, z: -183.3, facing: -2.59, mount: 'wall' },
  { name: 'Jumbo (Handelshuis)', x: -23.08, z: 9.6, facing: 0.37, mount: 'wall' }, // gevel Het Groot Handelshuis; sinds BAG 'Verbouwing pand' meetelt (pand 0014100010941668) was de oude plek een binnenmuur
  { name: 'Albert Heijn (Oude Ebbingestraat)', x: 19.9, z: -75.8, facing: -1.29, mount: 'wall' },
  { name: 'Vismarkt', x: -124.5, z: 240.5, facing: 1.0, mount: 'post' },
].map((s, n) => Object.freeze({ ...s, n })));

export const prikbordSurfaceId = (n, slot) => `prikbord:${n}:${slot}`;

/** Lokaal punt (lx, lz) van een bord op (x, z) met hoek `facing` → wereld xz (draaiing om y zoals THREE rotation.y). */
export function toWorldP(site, lx, lz) {
  const c = Math.cos(site.facing), s = Math.sin(site.facing);
  return [site.x + lx * c + lz * s, site.z - lx * s + lz * c];
}

const FORMAT_ASPECT = { poster_small: 2 / 3, square: 1 };

/**
 * Flyers van bord `n`: `{x, y, z, w, h, rot, format, slot}` (x/y = middelpunt in lokale bordcoördinaten, z = afstand
 * vóór het kurk, rot = kanteling in het vlak in radialen). Geprikt op een geschudde 5×3-rasterindeling met jitter,
 * rotatie ±4°, binnen het kurkvlak; vierkante flyers komen als laatste (liggen bovenop), z loopt per flyer op.
 */
export function prikbordLayout(n) {
  const P = PRIKBORD, h = (k) => hash01(`prikbord|${n}|${k}`);
  const count = P.minFlyers + Math.floor(h('count') * (P.maxFlyers - P.minFlyers + 1));
  const cells = Array.from({ length: P.cols * P.rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(h(`shuffle${i}`) * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const cw = P.innerW / P.cols, ch = P.innerH / P.rows;
  const items = cells.slice(0, count).map((cell, k) => {
    const format = h(`fmt${k}`) < 0.35 ? 'square' : 'poster_small';
    const hh = format === 'square' ? P.squareS : P.smallH, ww = hh * FORMAT_ASPECT[format];
    const rot = (h(`rot${k}`) * 2 - 1) * P.maxTilt;
    const c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
    const bw = ww * c + hh * s, bh = hh * c + ww * s; // omhullende van de gekantelde flyer
    const col = cell % P.cols, row = Math.floor(cell / P.cols);
    let x = -P.innerW / 2 + cw * (col + 0.5) + (h(`jx${k}`) * 2 - 1) * 0.07;
    let y = P.innerY + P.innerH / 2 - ch * (row + 0.5) + (h(`jy${k}`) * 2 - 1) * 0.06;
    x = Math.max(-P.innerW / 2 + bw / 2, Math.min(P.innerW / 2 - bw / 2, x));
    y = Math.max(P.innerY - P.innerH / 2 + bh / 2, Math.min(P.innerY + P.innerH / 2 - bh / 2, y));
    return { x: +x.toFixed(4), y: +y.toFixed(4), w: +ww.toFixed(4), h: +hh.toFixed(4), rot: +rot.toFixed(4), format };
  });
  items.sort((a, b) => (a.format === 'square') - (b.format === 'square')); // stabiel: vierkanten bovenop
  return items.map((f, slot) => ({ ...f, z: +(P.zBase + slot * P.zStep).toFixed(4), slot }));
}

const onPrikbord = placementFilter('prikbord');

/**
 * Asset per flyer (zelfde volgorde als `layout`): een andere prikbordcampagne per flyer (zolang er genoeg actief zijn),
 * deterministisch per bord; `date` (speldatum of 'YYYY-MM-DD') laat flyers buiten hun geldigheidsperiode verdwijnen.
 * `filter(asset)` (atlas: alleen assets die in de atlas zitten) geldt voor het uiteindelijke asset; null = geen flyer.
 * @param {{pickFor: Function, assets: Function}} registry CampaignRegistry (lib/campaigns.js)
 */
export function prikbordPicks(registry, n, layout, { date = null, filter = null } = {}) {
  const ok = (a) => !!a?.campaign && (Array.isArray(a.campaign.placements) ? onPrikbord(a) : a.campaign.category === PRIKBORD.categorie);
  const order = registry.pickFor(`prikbord:${n}`, { format: 'poster_small', count: layout.length, seed: 'prikbord', date, filter: ok });
  return layout.map((f, i) => {
    const base = order[i];
    if (!base) return null;
    const a = f.format === 'poster_small' ? base : registry.assets(f.format).find((x) => x.campaignId === base.campaignId) ?? null;
    return a && (!filter || filter(a)) ? a : null;
  });
}
