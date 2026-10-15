// Reclamezuil (puur): vrijstaande driekantige zuil met drie postervlakken `poster_vertical` (Fase B van het
// reclamesysteem, docs/gta-grunn-reclame-en-uitingen-systeem.md §2, §13). Hier: vaste locaties, maten, surface-ids
// en de deterministische keuze van posters per zuil. De three.js-bouw staat in src/reclamezuil.js.
import { createCampaignRegistry, placeholderCampaigns } from './campaigns.js';
import { PLACEHOLDERS, hash01 } from './abriPosters.js';

export const ZUIL_FORMAT = 'poster_vertical';
export const ZUIL_FACES = 3;
/** Poster 2:3 (zelfde verhouding als `poster_vertical`). */
export const ZUIL_POSTER_W = 0.9, ZUIL_POSTER_H = 1.35;
/** Straal (middelpunt → hoek) van de driekantige kern en onderkant van de poster boven de grond (m). */
export const ZUIL_R = 0.6, ZUIL_POSTER_Y0 = 0.95;
export const ZUIL_HEIGHT = 3.0;

/**
 * Vaste plekken (x, z in spelmeters), handmatig gekozen op open voetgangersgebied (BGT `voetgangers`/`trottoir`),
 * ≥ 4 m vrij van gevels, water en rijbaan (zie tests/reclamezuil.test.js, controle tegen city.json + ground.bin).
 * `rot` = draaiing om de y-as (rad).
 */
export const ZUIL_SITES = Object.freeze([
  { name: 'Grote Markt noord', x: 50, z: 60, rot: 0.3 },
  { name: 'Grote Markt zuid', x: 60, z: 120, rot: 1.9 },
  { name: 'Waagplein', x: 3, z: 103, rot: 0.9 },
  { name: 'Vismarkt oost', x: -60, z: 215, rot: 2.6 },
  { name: 'Vismarkt west', x: -120, z: 255, rot: 0.1 },
  { name: 'Kwinkenplein', x: 35, z: -16, rot: 1.4 },
  { name: 'Nieuwe Markt', x: 212, z: 60, rot: 2.2 },
  { name: 'Poeleplein', x: 292, z: 115, rot: 0.6 },
  { name: 'Gedempte Zuiderdiep', x: -178, z: 526, rot: 1.1 },
  { name: 'Westerhaven', x: -620, z: 496, rot: 2.9 },
  { name: 'Hoofdstation voorplein', x: -164, z: 920, rot: 0.5 },
]);

export const zuilSurfaceId = (n, face) => `zuil:${n}:${face}`;

/** Beschrijving van het postervlak (voor `defineSurface`); `fit` 'cover' (zelfde verhouding als het formaat). */
export function zuilSurfaceDesc(n, face, position = null) {
  return { id: zuilSurfaceId(n, face), type: 'zuil_poster', format: ZUIL_FORMAT, fit: 'cover', lit: true, width: ZUIL_POSTER_W, height: ZUIL_POSTER_H, position };
}

/**
 * Hoekpunten (lokaal, xz) van de driekantige kern met straal r; vlak k ligt tussen hoek k en k+1.
 * Elk vlak: midden, uitwaartse normaal (xz) en hoek `angle` waarmee een +z-vlak (PlaneGeometry) erheen draait (rotateY).
 */
export function zuilFaces(r = ZUIL_R) {
  const c = [0, 1, 2].map((k) => [r * Math.sin((2 * Math.PI * k) / 3), r * Math.cos((2 * Math.PI * k) / 3)]);
  return [0, 1, 2].map((k) => {
    const a = c[k], b = c[(k + 1) % 3];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, len = Math.hypot(mx, mz);
    const nx = mx / len, nz = mz / len;
    return { face: k, mid: [mx, mz], normal: [nx, nz], angle: Math.atan2(nx, nz), edge: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
}

/** Botsingsring (wereldcoördinaten) rond een zuil: 8-hoek met straal ~0,7 m. */
export function zuilRing(site, radius = 0.7) {
  return Array.from({ length: 8 }, (_, k) => [site.x + Math.cos((k / 8) * Math.PI * 2) * radius, site.z + Math.sin((k / 8) * Math.PI * 2) * radius]);
}

/**
 * Campagnes voor de zuil: die uit `campaigns.json` plus, zolang er minder dan `min` verschillende `poster_vertical`-assets
 * zijn, de procedurele placeholders (zodat de drie vlakken en de zuilen onderling variëren).
 */
export function zuilRegistry(json, min = 4) {
  const all = Array.isArray(json) ? json : Array.isArray(json?.campaigns) ? json.campaigns : [];
  const list = all.filter((c) => c?.category !== 'fictional_horeca'); // horeca-posters zijn voor het stoepbord (lib/stoepbord.js)
  const base = createCampaignRegistry(list);
  if (base.assets(ZUIL_FORMAT).length >= min) return base;
  return createCampaignRegistry([...base.campaigns.map((c) => list.find((x) => x?.id === c.id) ?? c), ...placeholderCampaigns(PLACEHOLDERS, ZUIL_FORMAT)]);
}

/** Posters voor de drie vlakken van zuil n: deterministisch (geen herhaling zolang er genoeg assets zijn). */
export function pickZuilPosters(registry, n, { date = null, filter = null } = {}) {
  return registry.pickFor(`zuil:${n}`, { format: ZUIL_FORMAT, count: ZUIL_FACES, seed: 'zuil', date, filter });
}

/** Draaiing van zuil n als de site geen `rot` heeft. */
export const zuilRotation = (site, n) => site.rot ?? hash01(`zuil-rot|${n}`) * Math.PI * 2;
