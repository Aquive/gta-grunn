import { mergeCityTiles, activeTiles } from './lib/cityTiles.js';
import { unpackCity } from './lib/cityPack.js';
import { clampToRing, ringEdgeBrake } from './lib/playArea.js';
import { edgeBrake } from './lib/edgeLine.js';

/**
 * Runtime van de Hoogkerk-uitbreiding: tegelbestanden laden, rijgrens als polygoon, en tegel-culling.
 * (Pure logica in lib/playArea.js en lib/cityTiles.js.)
 */

/** city.json + alle city-<tegel>.json (parallel) → één city; zonder `tiles` ongewijzigd. */
export async function loadCityTiles(city, base = './') {
  if (!city.tiles?.length) return unpackCity(city);
  const docs = await Promise.all(city.tiles.map(async (t) => {
    const res = await fetch(base + t.file);
    if (!res.ok) throw new Error(`${t.file}: HTTP ${res.status}`);
    return res.json();
  }));
  return mergeCityTiles(city, docs);
}

/** Zacht afremmen tegen de rijgrens (polygoon als die er is, anders city.bounds). */
export function playEdgeBrake(car, city, dt) {
  return city.playArea ? ringEdgeBrake(car, city.playArea, dt) : edgeBrake(car, city.bounds, dt);
}

/** Harde klem binnen het speelgebied (muteert actor.x/z). */
export function clampToPlay(actor, city) {
  if (city.playArea) { clampToRing(city.playArea, actor); return; }
  const b = city.bounds;
  actor.x = Math.min(b.maxX, Math.max(b.minX, actor.x));
  actor.z = Math.min(b.maxZ, Math.max(b.minZ, actor.z));
}

/**
 * Tegel-culling: per frame (goedkoop; alleen bij verandering iets doen) bepalen welke uitbreidingstegels in detail
 * getekend worden. Actief: de tegelgroep van world.js aan, en de LOD-blokken van de contextring daar weg
 * (contextGroup.userData.setActiveTiles). `context` = promise van loadContext (mag null opleveren).
 */
export function createTileCuller(city, world, context = null, { near = 490 } = {}) {
  const tiles = city.tiles ?? [];
  const groups = world?.userData?.tiles ?? new Map();
  let active = new Set(), lastX = Infinity, lastZ = Infinity, ctx = null;
  const apply = () => {
    for (const [id, g] of groups) g.visible = active.has(id);
    ctx?.userData.setActiveTiles?.(active);
  };
  Promise.resolve(context).then((g) => { ctx = g; apply(); }).catch(() => {});
  return {
    get active() { return active; },
    update(x, z) {
      if (!tiles.length || Math.hypot(x - lastX, z - lastZ) < 5) return;
      lastX = x; lastZ = z;
      const next = activeTiles(tiles, x, z, active, near);
      if (next.size === active.size && [...next].every((id) => active.has(id))) return;
      active = next;
      apply();
    },
  };
}
