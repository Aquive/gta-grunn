// Interieur achter de etalage per soort zaak (puur, zonder three). De shader (fsShop in lib/facadeShader.js) tekent per
// type een eigen inrichting; het type komt uit OSM shop=*/amenity=*/office=* (en ketennamen) binnen de footprint,
// voorberekend in public/winkelbinnen.json (scripts/build-winkelbinnen.mjs), met als terugval het gebruik van het pand.
import { pointInPolygon, bboxOf } from './polygon.js';
import { normalizeName } from './brandStyles.js';

/** Interieurtypes; 0 = onbekend (de shader kiest per pand een mix met variatie). Max. 15 (4 bits in aMod.x). */
export const INTERIOR = { mix: 0, kleding: 1, super: 2, boek: 3, vitrine: 4, elektro: 5, horeca: 6, balie: 7, leeg: 8 };
export const INTERIOR_NAMES = Object.keys(INTERIOR);

const I = INTERIOR;
const SHOP = {
  kleding: ['clothes', 'fashion', 'boutique', 'department_store', 'sports', 'outdoor', 'fabric', 'second_hand', 'charity', 'baby_goods', 'fashion_accessories'],
  super: ['supermarket', 'convenience', 'chemist', 'health_food', 'greengrocer', 'butcher', 'bakery', 'pastry', 'deli', 'cheese', 'beverages',
    'alcohol', 'wine', 'tobacco', 'e-cigarette', 'newsagent', 'kiosk', 'variety_store', 'frozen_food', 'organic', 'pet', 'farm', 'seafood',
    'spices', 'nuts', 'dairy', 'drugstore', 'discount', 'food'],
  boek: ['books', 'gift', 'stationery', 'art', 'antiques', 'toys', 'music', 'craft', 'games', 'interior_decoration', 'houseware', 'furniture',
    'florist', 'tea', 'coffee', 'chocolate', 'confectionery', 'frame', 'hobby', 'kitchen', 'musical_instrument', 'anime', 'collector', 'candles',
    'model', 'religion', 'bed', 'lighting', 'garden_centre', 'party'],
  vitrine: ['shoes', 'jewelry', 'optician', 'watches', 'perfumery', 'cosmetics', 'bag', 'leather', 'hearing_aids', 'erotic', 'medical_supply', 'lottery'],
  elektro: ['electronics', 'mobile_phone', 'computer', 'hifi', 'camera', 'video_games', 'telecommunication', 'appliance', 'photo', 'video', 'printer_ink'],
  horeca: ['cannabis', 'smartshop'], // coffeeshops: zitplaatsen, bar
  balie: ['hairdresser', 'beauty', 'massage', 'tattoo', 'laundry', 'dry_cleaning', 'copyshop', 'tailor', 'travel_agency', 'estate_agent',
    'money_lender', 'pawnbroker', 'funeral_directors', 'ticket', 'insurance', 'nails', 'piercing'],
  leeg: ['vacant'],
};
const AMENITY = {
  horeca: ['cafe', 'restaurant', 'bar', 'pub', 'fast_food', 'ice_cream', 'biergarten', 'food_court', 'nightclub'],
  super: ['pharmacy'],
  balie: ['bank', 'bureau_de_change', 'doctors', 'dentist', 'clinic', 'post_office', 'veterinary', 'money_transfer'],
};
const BY_SHOP = new Map(Object.entries(SHOP).flatMap(([t, vs]) => vs.map((v) => [v, I[t]])));
const BY_AMENITY = new Map(Object.entries(AMENITY).flatMap(([t, vs]) => vs.map((v) => [v, I[t]])));

/** Ketens (genormaliseerde naam, lib/brandStyles normalizeName) → type; alleen als de tags het niet zeggen. */
const BRANDS = {
  kleding: ['h m', 'zara', 'primark', 'c a', 'bershka', 'pull bear', 'mango', 'only', 'we', 'zeeman', 'wibra', 'america today', 'costes',
    'bijenkorf', 'de bijenkorf', 'v d', 'mango', 'stradivarius', 'tk maxx', 'jack jones', 'vero moda', 'hunkemoller', 'new yorker', 'sissy boy'],
  super: ['albert heijn', 'ah', 'ah to go', 'jumbo', 'lidl', 'aldi', 'plus', 'spar', 'coop', 'dirk', 'ekoplaza', 'kruidvat', 'etos', 'trekpleister',
    'action', 'hema', 'holland barrett', 'gall gall', 'big bazar', 'xenos', 'flying tiger copenhagen', 'flying tiger'],
  boek: ['bruna', 'ako', 'waterstones', 'boekhandel van der velde', 'van der velde', 'riemer', 'dille kamille', 'sostrene grene', 'blokker', 'intertoys'],
  vitrine: ['pandora', 'swarovski', 'lucardi', 'hans anders', 'pearle', 'specsavers', 'eye wish', 'douglas', 'ici paris xl', 'rituals', 'omoda',
    'manfield', 'van haren', 'vanharen', 'ecco', 'kiko milano', 'lovisa', 'my jewellery'],
  elektro: ['coolblue', 'mediamarkt', 'media markt', 'vodafone', 'kpn', 't mobile', 'odido', 'ben', 'tele2', 'apple', 'samsung', 'belsimpel', 'gamemania'],
  balie: ['rabobank', 'abn amro', 'ing', 'sns', 'asn', 'regiobank', 'tui', 'postnl'],
};
const BY_BRAND = new Map(Object.entries(BRANDS).flatMap(([t, vs]) => vs.map((v) => [normalizeName(v), I[t]])));

/** Type uit OSM-tags (null = zegt niets). Leegstand: shop=vacant, disused:shop=*, vacant=yes. */
export function interiorOfTags(tags = {}) {
  if (!tags) return null;
  if (tags.shop === 'vacant' || tags['disused:shop'] || tags.vacant === 'yes') return I.leeg;
  if (tags.amenity && BY_AMENITY.has(tags.amenity)) return BY_AMENITY.get(tags.amenity);
  if (tags.shop && BY_SHOP.has(tags.shop)) return BY_SHOP.get(tags.shop);
  const named = interiorOfName(tags.brand ?? tags.name);
  if (named != null) return named;
  if (tags.office) return I.balie;
  return null;
}

/** Type uit een (keten)naam, of null. */
export function interiorOfName(name) {
  if (!name) return null;
  return BY_BRAND.get(normalizeName(name)) ?? null;
}

/** Eén type per pand uit de types van zijn poi's: het vaakst voorkomende; gelijk → de eerste. Leeg telt alleen zonder andere. */
export function pickInterior(types) {
  const list = types.filter((t) => t != null);
  const live = list.filter((t) => t !== I.leeg);
  const pool = live.length ? live : list;
  if (!pool.length) return null;
  const n = new Map();
  for (const t of pool) n.set(t, (n.get(t) ?? 0) + 1);
  let best = pool[0];
  for (const t of pool) if (n.get(t) > n.get(best)) best = t;
  return best;
}

/**
 * Type per pand: poi's ([x, z, type]) binnen de footprint (of < `margin` m erbuiten, bv. een node op de stoep).
 * Alleen panden met winkel/horeca/kantoor-gebruik (of een poi erin). Geeft Map id → type.
 */
export function assignInteriors(buildings, pois, { margin = 1.5 } = {}) {
  const out = new Map();
  for (const b of buildings) {
    if (!b.footprint || b.footprint.length < 3 || b.landmark) continue;
    const box = bboxOf(b.footprint);
    const hits = [];
    for (const [x, z, t] of pois) {
      if (x < box.minX - margin || x > box.maxX + margin || z < box.minZ - margin || z > box.maxZ + margin) continue;
      if (pointInPolygon([x, z], b.footprint) || (margin > 0 && distToRing([x, z], b.footprint) < margin)) hits.push(t);
    }
    const t = pickInterior(hits);
    if (t != null) out.set(String(b.id), t);
  }
  return out;
}

function distToRing([px, pz], ring) {
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
    d = Math.min(d, Math.hypot(px - ax - t * dx, pz - az - t * dz));
  }
  return d;
}

/** Compact bestand: { v: 1, types: [...namen], t: { "<type>": [ids...] } } ↔ Map id → type. */
export function encodeInteriors(map) {
  const t = {};
  for (const [id, type] of [...map].sort((a, b) => (a[0] < b[0] ? -1 : 1))) (t[type] ??= []).push(id);
  return { v: 1, types: INTERIOR_NAMES, t };
}
export function decodeInteriors(doc) {
  const m = new Map();
  if (!doc || doc.v !== 1 || !doc.t) return m;
  for (const [type, ids] of Object.entries(doc.t)) for (const id of ids) m.set(String(id), Number(type));
  return m;
}

/**
 * Type voor een pand in het spel: voorberekend (OSM) gaat voor, dan het gebruik (horeca → horeca, kantoor → balie),
 * anders 0 = mix. `gType` 3 (G04, horecapui) zonder gegevens → horeca.
 */
export function interiorFor(bld, lookup, gType = -1) {
  const t = lookup?.get(String(bld?.id));
  if (t != null) return t;
  if (bld?.use === 'horeca' || gType === 3) return I.horeca;
  if (bld?.use === 'kantoor') return I.balie;
  return I.mix;
}

/** aMod.x = gType (0–7) + 8 × interieurtype (0–15); de shader haalt ze met mod/floor weer uit elkaar. */
export const packGround = (gType, interior) => (gType & 7) + 8 * (interior & 15);
export const unpackGround = (v) => ({ gType: v & 7, interior: v >> 3 });

/** aWin.y van gebakken panden (src/panden.js): soort ruit (PANE_KIND 0–2) + 4 × interieurtype + 64 × zaad (0–255). */
export const packPane = (kind, interior, seed = 0) => kind + 4 * (interior & 15) + 64 * (seed & 255);

/** Vast zaad 0–255 per pand-id (FNV-1a), voor de variatie binnen een interieurtype. */
export function seedOf(id) {
  let h = 0x811c9dc5;
  for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h & 255;
}
