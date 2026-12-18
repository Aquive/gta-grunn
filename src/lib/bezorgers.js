// Bezorgers (pure, geen three): bezorgbusjes en fietskoeriers in het verkeer die kort stoppen bij winkels.
// Idee en parameters (rondes met stops, korte stop aan de stoeprand) naar leuven.site (MIT), game/deliveries.ts; de rest is eigen werk.
// Geen echte merknamen of logo's: neutrale bedrijfskleuren.
import { hashFrac } from './carModels.js';

/** Aandeel bezorgbusjes onder de niet-taxi-auto's en fietskoeriers onder de fietsers (deterministisch op agent-id). */
export const VAN_PERCENT = 7;
export const COURIER_PERCENT = 12;
export const VAN_DWELL = 14;       // s stil aan de stoeprand bij een winkel
export const COURIER_DWELL = 8;    // s
export const SHOP_COOLDOWN = 45;   // s voordat dezelfde agent weer stopt
export const SHOP_RADIUS = 18;     // m: winkel moet zo dicht bij de weg liggen
/** Afmetingen van het bezorgbusje (carrosserie 'transporter', zie car-mesh.js). */
export const VAN_DIMS = { length: 5.0, width: 1.96 };

export const isVan = (id) => hashFrac(id, 41) * 100 < VAN_PERCENT;
export const isCourier = (id) => hashFrac(id, 43) * 100 < COURIER_PERCENT;

/** Neutrale bedrijfskleuren [kans, hex]. */
export const VAN_PAINTS = [[0.4, '#eceeed'], [0.15, '#e8b923'], [0.15, '#e0701f'], [0.15, '#233f6b'], [0.1, '#b3282d'], [0.05, '#2f6b4a']];
export function vanPaint(id) {
  const r = hashFrac(id, 42);
  let acc = 0;
  for (const [p, hex] of VAN_PAINTS) { acc += p; if (r < acc) return hex; }
  return VAN_PAINTS.at(-1)[1];
}

/** Koerier-jas en -tas (sRGB-hex): één opvallend bezorgkleurtje, geen merkkleur. */
export const COURIER_COLORS = ['#13a6a0', '#e8731d', '#1f7ae0'];
export const courierColor = (id) => COURIER_COLORS[Math.floor(hashFrac(id, 44) * COURIER_COLORS.length)];

const hexLin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
export const TRAFFIC_RIDER_BASE = 100000; // idBase van de verkeersfietsers in src/traffic.js (addSource)
let enabled = true;
/** Variant van een figuur-id (idBase + agent-id): koerier alleen voor verkeersfietsers en als `?bezorgers=0` niet staat. */
export function courierRiderLook(r, id) {
  if (!enabled || id < TRAFFIC_RIDER_BASE || !isCourier(id - TRAFFIC_RIDER_BASE)) return r;
  return courierLook(r, id - TRAFFIC_RIDER_BASE);
}

/** Variant van een fietser (riderLook) als koerier: grote tas achterop, jas in bezorgkleur. */
export function courierLook(r, id) {
  const c = hexLin(courierColor(id));
  return { ...r, pannier: true, rain: true, bike: 0, bagRGB: c, coatRGB: c, courier: true };
}

/** Winkelstops {x,z} uit de panden met winkelfunctie (middelpunt van de voetafdruk). */
export function shopStops(city) {
  const out = [];
  for (const b of city.buildings ?? []) {
    if (b.use !== 'winkel' || !(b.footprint?.length > 2)) continue;
    let x = 0, z = 0;
    for (const p of b.footprint) { x += p[0]; z += p[1]; }
    out.push({ x: x / b.footprint.length, z: z / b.footprint.length });
  }
  return out;
}

/** Opties voor createTraffic; `?bezorgers=0` = uit (geen winkelstops; busjes en koeriers rijden dan als gewoon verkeer). */
export function bezorgerOptions(city, search = '') {
  enabled = new URLSearchParams(search).get('bezorgers') !== '0';
  if (!enabled) return { shops: [], bezorgers: false };
  return { shops: shopStops(city), bezorgers: true };
}
