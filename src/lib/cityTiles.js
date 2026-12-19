/**
 * Tegels van de uitbreiding (Hoendiep-corridor, Hoogkerk). De binnenstad (`city.core` + een strook van
 * CORE_MARGIN m ten westen ervan) is één kerntegel en blijft altijd actief; ten westen daarvan stroken van
 * TILE_WIDTH m: w0 (Westerhaven/Aweg) … w4 (dorpskern Hoogkerk, x ≈ −4130..−4650); ten zuiden ervan stroken s0 … s4
 * (Paterswoldseweg → Hoornseplas, z ≈ 1210..5210) en, oostelijk daarvan, h0 … (Hereweg → Van Mesdagkliniek).
 *
 * Bestanden: public/city.json = kern + index `tiles: [{id, file, bounds}]`; public/city-<id>.json = de items van
 * die tegel per sleutel (TILED_KEYS). Zo blijft elk bestand ruim onder het budget van 4 MB; mergeCityTiles
 * zet ze bij het laden weer aaneen (elk item krijgt `tile = id`). Pure functies.
 */
import { invalidateCityCaches } from './cityVersion.js';
import { unpackCity } from './cityPack.js';

export const TILE_WIDTH = 800;
export const CORE_MARGIN = 150;
export const TILED_KEYS = ['roads', 'buildings', 'water', 'green', 'plazas', 'props', 'pois', 'bridges', 'markings', 'rural'];

/** Bitnummer van de eerste zuidtegel (s0) in masker/activiteitsbits (context.js); w<k> = bit k. */
export const SOUTH_FIRST_BIT = 12;
/**
 * Zuidtegels s<k> alleen ten westen van core.minX + SOUTH_MAX_DX (de Paterswoldseweg-corridor ligt bij x < −380);
 * oostelijker (Hereweg-corridor, x ≈ 350..790) zijn het de Herewegtegels h<k> (zelfde stroken in z).
 */
export const SOUTH_MAX_DX = 400;
/** Bitnummer van de eerste Herewegtegel (h0); context.js decodeert tot bit 23 exact (float-uniform). */
export const HEREWEG_FIRST_BIT = 20;

/**
 * Tegel-id voor een punt: null in de kern; ten zuiden van de kern (stroken van TILE_WIDTH m vanaf core.maxZ +
 * CORE_MARGIN) 's<k>' (Paterswoldseweg, x < core.minX + SOUTH_MAX_DX) of 'h<k>' (Hereweg, oostelijker); anders 'w<k>'
 * ten westen ervan. Zonder z (oude aanroep) alleen de westtegels.
 */
export function tileOf(x, core, z = -Infinity) {
  const z0 = core.maxZ + CORE_MARGIN;
  if (z > z0) return `${x < core.minX + SOUTH_MAX_DX ? 's' : 'h'}${Math.floor((z - z0) / TILE_WIDTH)}`;
  const x0 = core.minX - CORE_MARGIN;
  if (x >= x0) return null;
  return `w${Math.floor((x0 - x) / TILE_WIDTH)}`;
}

/** Bitnummer van tegel `id` (w<k> → k, s<k> → SOUTH_FIRST_BIT + k, h<k> → HEREWEG_FIRST_BIT + k). */
export function tileBit(id) {
  const k = Number(id.slice(1));
  return id[0] === 's' ? SOUTH_FIRST_BIT + k : id[0] === 'h' ? HEREWEG_FIRST_BIT + k : k;
}

/** x-bereik van westtegel `id` (z onbegrensd). */
export function tileXRange(id, core) {
  const k = Number(id.slice(1)), x0 = core.minX - CORE_MARGIN;
  return { minX: x0 - (k + 1) * TILE_WIDTH, maxX: x0 - k * TILE_WIDTH };
}

/** Representatief punt van een city-item (props/pois/bruggen: x,z; lijnen: middelste punt; vlakken: gemiddelde). */
export function itemPoint(it) {
  if (typeof it.x === 'number') return [it.x, it.z];
  const pts = it.footprint ?? it.polygon ?? it.points ?? it.line;
  if (!pts?.length) return [0, 0];
  if (it.points || it.line) return pts[Math.floor(pts.length / 2)];
  let sx = 0, sz = 0;
  for (const [x, z] of pts) { sx += x; sz += z; }
  return [sx / pts.length, sz / pts.length];
}

/**
 * Splits `city` in kern + tegels. Muteert niets; geeft { core, tiles: Map(id → {key: items}) }.
 * `core.tiles` = [{id, file, bounds}] (bounds = bbox van de items in die tegel).
 */
export function splitCity(city, prefix = 'city-') {
  const core = { ...city };
  const tiles = new Map();
  const bb = new Map();
  for (const key of TILED_KEYS) {
    if (!Array.isArray(city[key])) continue;
    core[key] = [];
    for (const it of city[key]) {
      const [x, z] = itemPoint(it);
      const id = tileOf(x, city.core, z);
      if (!id) { core[key].push(it); continue; }
      if (!tiles.has(id)) { tiles.set(id, {}); bb.set(id, { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity }); }
      (tiles.get(id)[key] ??= []).push(it);
      const b = bb.get(id);
      b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x); b.minZ = Math.min(b.minZ, z); b.maxZ = Math.max(b.maxZ, z);
    }
  }
  const ids = [...tiles.keys()].sort((a, b) => tileBit(a) - tileBit(b));
  const r = (v) => Math.round(v);
  core.tiles = ids.map((id) => { const b = bb.get(id); return { id, file: `${prefix}${id}.json`, bounds: { minX: r(b.minX), minZ: r(b.minZ), maxX: r(b.maxX), maxZ: r(b.maxZ) } }; });
  return { core, tiles: new Map(ids.map((id) => [id, tiles.get(id)])) };
}

/**
 * Voeg tegeldocumenten ({id, ...arrays}) toe aan de kern-city; elk item krijgt `tile = id`. Muteert `city` (push op
 * de bestaande lijsten) en verhoogt de stadsversie (lib/cityVersion.js), zodat load-caches opnieuw rekenen.
 */
export function mergeCityTiles(city, docs) {
  unpackCity(city);
  if (docs.length) invalidateCityCaches();
  for (const doc of docs) {
    unpackCity(doc);
    for (const key of TILED_KEYS) {
      if (!doc[key]) continue;
      for (const it of doc[key]) it.tile = doc.id;
      (city[key] ??= []).push(...doc[key]);
    }
  }
  return city;
}

/** Afstand (m) van (x, z) tot een rechthoek {minX, maxX, minZ, maxZ}; 0 erbinnen. */
export function rectDistance(b, x, z) {
  const dx = Math.max(b.minX - x, 0, x - b.maxX), dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * Welke tegels moeten volledig (in detail) getekend worden voor een camera/speler op (x, z)? Tegels binnen
 * `near` m van hun bbox; de rest valt terug op de LOD-blokken van de contextring (zelfde echte BAG-data).
 * Hysterese: een actieve tegel blijft actief tot `near + hysteresis` m.
 */
export function activeTiles(tiles, x, z, prev = new Set(), near = 450, hysteresis = 60) {
  const out = new Set();
  for (const t of tiles) {
    const d = rectDistance(t.bounds, x, z);
    if (d <= near || (prev.has(t.id) && d <= near + hysteresis)) out.add(t.id);
  }
  return out;
}
