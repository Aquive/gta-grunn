// Gedeelde registry van bekijkbare dingen (abri-posters, gevels/monumenten, ...). Puur (geen three): props en landmarks
// melden zich aan met `add(item)`; de speler zoekt via één ruimtelijk raster (`pick`) wat er voor zijn neus staat.
//
// item = { id, x, y, z, nx, nz, label, kind, verb?, range?, framing: {dist, height, lookY, fov}, info: () => Info|null }
//   (x, y, z) = punt op het object (y = grondhoogte, lookY/height zijn relatief daaraan); (nx, nz) = horizontale normaal naar de
//   kant waar je het bekijkt (0,0 = alle kanten); range = bereik (m) vanaf de speler, standaard DEFAULT_RANGE.
// Info = { titel, omschrijving, bouwjaar, architect, rijksmonument, bron, licentie, ... } (zie landmarkInfo.js)

import { t } from '../strings.js';

export const DEFAULT_RANGE = 3;
export const FOV_HALF_ANGLE = (65 * Math.PI) / 180; // binnen deze hoek om de kijkrichting telt een object mee
const CELL = 8;

const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;

export function createInteractables({ cell = CELL } = {}) {
  const items = new Map();
  const grid = new Map(); // key → item[]
  const cellOf = (v) => Math.floor(v / cell);
  function remove(id) {
    const it = items.get(id);
    if (!it) return false;
    items.delete(id);
    const bucket = grid.get(key(cellOf(it.x), cellOf(it.z)));
    if (bucket) { const i = bucket.indexOf(it); if (i >= 0) bucket.splice(i, 1); }
    return true;
  }
  const api = {
    get size() { return items.size; },
    get(id) { return items.get(id) ?? null; },
    add(item) {
      if (!item || item.id == null || !Number.isFinite(item.x) || !Number.isFinite(item.z)) return false;
      remove(item.id);
      const it = { y: 0, nx: 0, nz: 0, kind: 'object', verb: undefined, framing: {}, info: () => null, ...item };
      items.set(it.id, it);
      const k = key(cellOf(it.x), cellOf(it.z));
      (grid.get(k) ?? grid.set(k, []).get(k)).push(it);
      return true;
    },
    addMany(list) { let n = 0; for (const it of list) if (api.add(it)) n++; return n; },
    remove,
    clear() { items.clear(); grid.clear(); },
    /** Alle items binnen `r` m van (x, z); alleen de cellen rond dat punt worden bekeken. */
    near(x, z, r) {
      const out = [];
      for (let cx = cellOf(x - r); cx <= cellOf(x + r); cx++) {
        for (let cz = cellOf(z - r); cz <= cellOf(z + r); cz++) {
          const bucket = grid.get(key(cx, cz));
          if (!bucket) continue;
          for (const it of bucket) if (Math.hypot(it.x - x, it.z - z) <= r) out.push(it);
        }
      }
      return out;
    },
    /** Het beste bekijkbare item voor een speler op (x, z) die naar `heading` kijkt (0 = noord), of null. */
    pick(x, z, heading, opts = {}) { return pickTarget(api, x, z, heading, opts); },
  };
  return api;
}

/** Hoek (rad, 0..π) tussen de kijkrichting en de richting naar (tx, tz). */
export function angleTo(x, z, heading, tx, tz) {
  const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
  if (d < 1e-6) return 0;
  const dot = (dx / d) * Math.sin(heading) + (dz / d) * -Math.cos(heading);
  return Math.acos(Math.max(-1, Math.min(1, dot)));
}

/**
 * Kiest het item met de laagste score = afstand + 1,2 × hoek (rad). Voorwaarden: binnen bereik van het item, binnen de
 * kijkhoek (tenzij vlak ernaast), en aan de voorkant van het object (als het een normaal heeft).
 */
export function pickTarget(reg, x, z, heading, { range = DEFAULT_RANGE, halfAngle = FOV_HALF_ANGLE, maxRange = 6 } = {}) {
  let best = null, bestScore = Infinity;
  for (const it of reg.near(x, z, maxRange)) {
    const d = Math.hypot(it.x - x, it.z - z);
    if (d > (it.range ?? range)) continue;
    const ang = d < 0.6 ? 0 : angleTo(x, z, heading, it.x, it.z);
    if (ang > halfAngle) continue;
    if ((it.nx || it.nz) && (x - it.x) * it.nx + (z - it.z) * it.nz < -0.2) continue;
    const score = d + 1.2 * ang;
    if (score < bestScore) { best = it; bestScore = score; }
  }
  return best;
}

/**
 * Wat doet E? Alleen te voet. Een auto binnen bereik wint altijd (bestaand gedrag: instappen); anders een bekijkbaar item.
 * `prompt`: alleen tonen als er iets te kiezen valt (item + auto), of bij alleen een item; een auto alleen geeft geen prompt.
 * @returns {{action: 'enter'|'view'|'none', target: object|null, prompt: string|null}}
 */
export function chooseContext({ onFoot, carInRange, target, busy = false }) {
  if (!onFoot || busy) return { action: 'none', target: null, prompt: null };
  if (carInRange) return { action: 'enter', target: null, prompt: target ? t('view.enter') : null };
  if (target) return { action: 'view', target, prompt: `${target.verb ?? t('view.look')} — ${target.label}` };
  return { action: 'none', target: null, prompt: null };
}
