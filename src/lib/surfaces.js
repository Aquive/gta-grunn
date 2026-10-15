// Reclamevlakken (puur): een Surface beschrijft één vlak in de wereld waarop een uiting staat (id, type, formaat,
// verhouding, fit, verlicht, maten, positie) en welke asset er nu op staat. Zie docs/gta-grunn-reclame-en-uitingen-systeem.md §5, §7.
import { FORMATS, FITS } from './adAtlas.js';
import { POSTER_W_M, POSTER_H_M } from './abriPosters.js';

/**
 * Normaliseer en controleer een surface-beschrijving. `aspectRatio` volgt uit width/height, anders uit het formaat.
 * `fit` standaard 'contain' (§7; 'cover' en 'stretch' alleen expliciet).
 */
export function defineSurface(s) {
  if (!s || typeof s.id !== 'string' || !s.id) throw new Error('surface: id ontbreekt');
  if (!FORMATS[s.format]) throw new Error(`surface ${s.id}: onbekend formaat ${s.format}`);
  const fit = s.fit ?? 'contain';
  if (!FITS.includes(fit)) throw new Error(`surface ${s.id}: ongeldige fit ${fit}`);
  const width = s.width ?? null, height = s.height ?? null;
  const aspectRatio = s.aspectRatio ?? (width && height ? width / height : FORMATS[s.format].aspect);
  return {
    id: s.id, type: s.type ?? 'poster', format: s.format, aspectRatio, fit, lit: !!s.lit,
    width, height, position: s.position ?? null, normal: s.normal ?? null, asset: s.asset ?? null,
  };
}

/** Postervlakken van één abri (lokale slotnamen gelijk aan `abriPosterQuads` in src/abri.js). */
export const ABRI_SURFACES = Object.freeze([
  { slot: 'front', type: 'abri_poster', format: 'poster_abri', fit: 'cover', lit: true, width: POSTER_W_M, height: POSTER_H_M },
  { slot: 'back', type: 'abri_poster', format: 'poster_abri', fit: 'cover', lit: true, width: POSTER_W_M, height: POSTER_H_M },
  // dienstregeling: vaste inhoud (getekend), zelfde verhouding als de poster (maten als in abriPosterQuads); fit 'cover' zodat
  // het formaat één fit houdt (surfaceRegistry.fitFor)
  { slot: 'info', type: 'abri_info', format: 'poster_abri', fit: 'cover', lit: true, width: 1.0 * POSTER_W_M / POSTER_H_M, height: 1.0 },
]);

export const abriSurfaceId = (stopId, slot) => `abri:${stopId}:${slot}`;

const assetLabel = (a) => (a ? `${a.campaignId ?? '?'}: ${a.path ?? (a.placeholder ? `placeholder ${a.placeholder.title}` : '?')}` : null);

/** Register van alle surfaces in de wereld (voor keuze, atlas en `window.__ads`). */
export function createSurfaceRegistry() {
  const map = new Map();
  return {
    get size() { return map.size; },
    register(desc) {
      const s = defineSurface(desc);
      if (map.has(s.id)) throw new Error(`surface ${s.id}: dubbel geregistreerd`);
      map.set(s.id, s);
      return s;
    },
    get: (id) => map.get(id) ?? null,
    list: () => [...map.values()],
    byFormat: (format) => [...map.values()].filter((s) => s.format === format),
    /** Zet de huidige asset (uit CampaignRegistry.pickFor) op een surface. */
    assign(id, asset) { const s = map.get(id); if (s) s.asset = asset ?? null; return s ?? null; },
    /** Eén fit per formaat voor de atlas; verschillen de surfaces, dan 'contain' (nooit onbedoeld bijsnijden). */
    fitFor(format) {
      const fits = new Set([...map.values()].filter((s) => s.format === format).map((s) => s.fit));
      return fits.size === 1 ? [...fits][0] : 'contain';
    },
    /** Surfaces binnen r meter (xz) van (x, z), dichtstbijzijnde eerst. */
    near(x, z, r = 30) {
      const d = (s) => Math.hypot(s.position[0] - x, s.position[2] - z);
      return [...map.values()].filter((s) => s.position && d(s) <= r).sort((a, b) => d(a) - d(b));
    },
    debugList() {
      return [...map.values()].map((s) => ({ id: s.id, type: s.type, format: s.format, width: s.width, height: s.height, fit: s.fit, position: s.position, asset: assetLabel(s.asset) }));
    },
  };
}
