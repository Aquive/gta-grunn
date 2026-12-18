// Bestrating van de Groningse binnenstad (pure logica; textuur-pixels, classificatie en uv-frames).
//
// Twee procedurele verbanden, naast de bestaande kinderkopjes (Poly Haven cobblestone_floor_08):
//  - 'winkel':   gebakken klinker in warm zand-oker (~20 × 6 cm), halfsteensverband met de lange kant dwars op de
//                straatas, met in de lengterichting twee evenwijdige blauwgrijze banden (Herestraat e.o.).
//  - 'visgraat': slanke klinkers (~20 × 5 cm) in visgraat op 45°, bont roodbruin/blauwgrijs (Grote Markt).
// De textuur-pixels worden hier als Uint8Array (RGBA, sRGB) berekend; materials.js maakt er DataTextures van.
// Beide texturen zijn naadloos herhaalbaar: elke periode van het verband past een geheel aantal keer in de
// textuur en de kleur per steen hangt af van het steenmidden modulo de textuurmaat.
import { inDiepenring } from './diepenring.js';
import { pointInPolygon } from './polygon.js';

/** Shader-id per bestratingstype (aPave-attribuut in world.js). */
export const PAVE_ID = Object.freeze({ cobble: 0, winkel: 1, visgraat: 2 });

/** Breedte (m) van een winkelstraat die in OSM als smalle voetgangersstrook (3 m) is gemodelleerd, zonder gevels in de buurt. */
export const WINKEL_PED_WIDTH = 7;
/** Grenzen voor de bestratingsbreedte uit de gevelafstand (fitStreetWidth). */
export const PAVE_WIDTH_MAX = 16;

/** Pleinen/straten met visgraat (Street View 2025: Grote Markt). Vismarkt houdt kinderkopjes (Mapillary 2024). */
export const VISGRAAT_NAMES = new Set(['Grote Markt']);

const COBBLE = new Set(['sett', 'cobblestone', 'unhewn_cobblestone']);
const WINKEL_SURFACES = new Set([undefined, null, 'paving_stones', 'paved', 'bricks', 'asphalt', 'concrete:plates']);
const WINKEL_KINDS = new Set(['residential', 'unclassified', 'living_street', 'pedestrian']);

const anyInside = (pts, inRing) => pts.some(([x, z]) => inRing(x, z));

/** Alleen echte straten/pleinen verbreden, geen stegen en gangen (Tingtangstraatje, Postrijdersgang, Kleine …). */
export const widenable = (name) => !!name && /straat$/i.test(name) && !/^kleine\b|je$|gang$|poort/i.test(name);

/**
 * Raster van gebouwranden (footprints) voor straal-tests. Geeft (x, z, nx, nz, maxD) → afstand (m) tot de eerste
 * gevel langs de straal, of Infinity binnen maxD.
 */
export function createFacadeRay(buildings, cell = 16) {
  const grid = new Map();
  const key = (cx, cz) => cx * 100003 + cz;
  for (const b of buildings ?? []) {
    const f = b.footprint;
    if (!f) continue;
    for (let i = 0; i < f.length - 1; i++) {
      const a = f[i], c = f[i + 1];
      for (let cx = Math.floor(Math.min(a[0], c[0]) / cell); cx <= Math.floor(Math.max(a[0], c[0]) / cell); cx++) {
        for (let cz = Math.floor(Math.min(a[1], c[1]) / cell); cz <= Math.floor(Math.max(a[1], c[1]) / cell); cz++) {
          const k = key(cx, cz), e = [a[0], a[1], c[0], c[1]];
          const l = grid.get(k); if (l) l.push(e); else grid.set(k, [e]);
        }
      }
    }
  }
  return (x, z, nx, nz, maxD) => {
    const ex = x + nx * maxD, ez = z + nz * maxD;
    let best = Infinity;
    const seen = new Set();
    for (let cx = Math.floor(Math.min(x, ex) / cell); cx <= Math.floor(Math.max(x, ex) / cell); cx++) {
      for (let cz = Math.floor(Math.min(z, ez) / cell); cz <= Math.floor(Math.max(z, ez) / cell); cz++) {
        for (const e of grid.get(key(cx, cz)) ?? []) {
          if (seen.has(e)) continue;
          seen.add(e);
          // straal p + t·n (0 ≤ t ≤ maxD) tegen segment a + s·(c − a)
          const dx = e[2] - e[0], dz = e[3] - e[1], den = nx * dz - nz * dx;
          if (Math.abs(den) < 1e-9) continue;
          const wx = e[0] - x, wz = e[1] - z;
          const t = (wx * dz - wz * dx) / den, sg = (wx * nz - wz * nx) / den;
          if (t >= 0 && t <= maxD && sg >= 0 && sg <= 1 && t < best) best = t;
        }
      }
    }
    return best;
  };
}

const percentile = (arr, q) => { const a = [...arr].sort((m, n) => m - n); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };

/**
 * Bestratingsbreedte (m) van een straat uit de gevelafstand: per ~3 m langs de as een straal links en rechts; per
 * kant het 60e percentiel van de treffers, breedte = 2 × de grootste kant + 0,4 m (de strook ligt gecentreerd op de
 * as; wat onder een gevel valt is onzichtbaar, een gat langs de gevel niet). Zonder treffers: `fallback`.
 */
export function fitStreetWidth(points, ray, { fallback = WINKEL_PED_WIDTH, min = 3, max = PAVE_WIDTH_MAX, step = 3 } = {}) {
  const L = [], R = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) continue;
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let d = Math.min(step / 2, len / 2); d < len; d += step) {
      const x = ax + ux * d, z = az + uz * d;
      const l = ray(x, z, uz, -ux, max / 2), r = ray(x, z, -uz, ux, max / 2);
      if (Number.isFinite(l)) L.push(l);
      if (Number.isFinite(r)) R.push(r);
    }
  }
  if (!L.length && !R.length) return fallback;
  const half = Math.max(L.length ? percentile(L, 0.6) : 0, R.length ? percentile(R, 0.6) : 0);
  return Math.min(max, Math.max(min, 2 * half + 0.4));
}

/**
 * Bestratingstype van een weg: 'winkel' | 'visgraat' | null (null = bestaand gedrag: kinderkopjes of effen).
 * Alleen binnen de diepenring. Visgraat op naam (Grote Markt); kinderkopjes (sett/cobblestone) blijven;
 * winkelklinker voor voetgangersstraten (highway=pedestrian/living_street) en autovrije woonstraten
 * (access 'none': voetgangersgebied met venstertijden). Asfalt in OSM telt daar mee: Oosterstraat en
 * Gelkingestraat zijn in het echt klinkers (OSM loopt achter na de herinrichting).
 */
export function pavingForRoad(road, inRing = inDiepenring) {
  if (!road?.points?.length || (road.group !== 'road' && road.group !== 'pedestrian')) return null;
  if (!anyInside(road.points, inRing)) return null;
  if (road.name && VISGRAAT_NAMES.has(road.name)) return 'visgraat';
  if (COBBLE.has(road.surface)) return null;
  if (!WINKEL_SURFACES.has(road.surface)) return null;
  if (road.group === 'pedestrian') return road.kind === 'pedestrian' || road.kind === 'living_street' ? 'winkel' : null;
  if (road.kind === 'living_street') return 'winkel';
  return road.access === 'none' && WINKEL_KINDS.has(road.kind) ? 'winkel' : null;
}

/** Bestratingstype van een plein: 'visgraat' of null (kinderkopjes). */
export function pavingForPlaza(plaza, inRing = inDiepenring) {
  if (!plaza?.polygon || plaza.polygon.length < 3) return null;
  return plaza.name && VISGRAAT_NAMES.has(plaza.name) && anyInside(plaza.polygon, inRing) ? 'visgraat' : null;
}

/**
 * Hoofdrichting (rad, in [0, π/2)) van een polygoon: lengtegewogen gemiddelde van de randrichtingen modulo 90°
 * (verdubbelde-hoektruc op 4θ), zodat het visgraatverband evenwijdig aan de pleinwanden loopt.
 */
export function polygonAxis(ring) {
  let sx = 0, sy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const dx = ring[i + 1][0] - ring[i][0], dz = ring[i + 1][1] - ring[i][1];
    const len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const a = 4 * Math.atan2(dz, dx);
    sx += len * Math.cos(a); sy += len * Math.sin(a);
  }
  let t = Math.atan2(sy, sx) / 4;
  if (t < 0) t += Math.PI / 2;
  return t;
}

/**
 * Annoteert city in place: road.paving / plaza.paving ('winkel' | 'visgraat'), road.pavingAngle / plaza.pavingAngle
 * (visgraat-as) en road.paveWidth: de bestrating van smalle winkel-voetgangersstroken (OSM 3 m) loopt door tot de
 * gevels (fitStreetWidth). r.width zelf blijft ongemoeid (voetgangers, props, parkeren); world.js en surface.js lezen
 * paveWidth. Vóór initSurface aanroepen. Geeft tellingen terug.
 */
export function applyPaving(city, inRing = inDiepenring) {
  const stats = { winkel: 0, visgraat: 0, widened: 0, plazas: 0 };
  let ray = null;
  let angle = 0;
  for (const p of city.plazas ?? []) {
    const t = pavingForPlaza(p, inRing);
    if (!t) continue;
    p.paving = t;
    p.pavingAngle = angle = polygonAxis(p.polygon);
    stats.plazas++;
  }
  for (const r of city.roads ?? []) {
    const t = pavingForRoad(r, inRing);
    if (!t) continue;
    r.paving = t;
    stats[t]++;
    if (t === 'visgraat') r.pavingAngle = angle;
    if (t === 'winkel' && r.group === 'pedestrian' && widenable(r.name)) {
      ray ??= createFacadeRay(city.buildings);
      const w = fitStreetWidth(r.points, ray);
      if (w > r.width) { r.paveWidth = Math.round(w * 10) / 10; stats.widened++; }
    }
  }
  return stats;
}

/** Ligt (x, z) op een visgraatplein? (handig voor tests/debug) */
export function onVisgraatPlaza(city, x, z) {
  return (city.plazas ?? []).some((p) => p.paving === 'visgraat' && pointInPolygon([x, z], p.polygon));
}

// --- uv-frames ------------------------------------------------------------------------------------------------

/** Cumulatieve afstand (m) langs een polyline per punt. */
export function cumulativeLengths(points) {
  const out = [0];
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return out;
}

/**
 * Straat-uv voor punt (x, z) in het frame van segment a→b (s0 = afstand langs de polyline bij a):
 * u = afstand langs de straatas, v = zijdelingse afstand (+ = links van de rijrichting). Meters.
 */
export function segmentUv(x, z, a, b, s0) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  const px = x - a[0], pz = z - a[1];
  return [s0 + px * ux + pz * uz, px * uz - pz * ux];
}

/** Wereld-uv gedraaid over hoek t (visgraat langs de pleinas). Meters. */
export function rotatedUv(x, z, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [x * c + z * s, -x * s + z * c];
}

// --- kleur en hash ---------------------------------------------------------------------------------------------

/** Deterministische 32-bit hash van gehele getallen → [0, 1). */
export function hash01(...ns) {
  let h = 0x9e3779b9;
  for (const n of ns) {
    h ^= Math.imul((n | 0) ^ 0x85ebca6b, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
}

/** Snelle variant van hash01 voor precies drie gehele getallen (pixelkorrel in de tekenlussen). */
export function hash3(a, b, c) {
  let h = 0x9e3779b9;
  h ^= Math.imul(a ^ 0x85ebca6b, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  h ^= Math.imul(b ^ 0x85ebca6b, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  h ^= Math.imul(c ^ 0x85ebca6b, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

// --- reliëf (alfakanaal = hoogte) ------------------------------------------------------------------------------------
// Elke steentextuur draagt in alfa de hoogte: 0 = diepste voeg, 255 = bovenkant van de hoogste steen. groundPaving.js
// maakt daar (bestrating=1) normalen, holtes (AO), parallax en waterplasjes van; de hoogte in meters per textuur staat
// in PAVE_RELIEF (lib/pavingRelief.js). De korreltextuur houdt in alfa haar scheurmasker (hoogte = grijswaarde).

/**
 * Afstand (px, Manhattan per as) tot de dichtstbijzijnde voeg/andere steen: 0 = voeg, 1 = randpixel, …, r + 1 = binnenin.
 * `idAt(x, y)` = steen-id (≥ 0) of −1 voor een voeg.
 */
export function edgeDistance(idAt, x, y, r = 2) {
  const c = idAt(x, y);
  if (c < 0) return 0;
  for (let k = 1; k <= r; k++) if (idAt(x + k, y) !== c || idAt(x - k, y) !== c || idAt(x, y + k) !== c || idAt(x, y - k) !== c) return k;
  return r + 1;
}

/**
 * Hoogte (0–1) van een steenpixel op afstand d (px) van de voeg: voeg = `joint` (zandvoeg iets onder de steen), afgeronde
 * rand over `bevel` px (kwart sinus), bovenkant `top` (0–1, per steen iets anders: ongelijk liggende stenen).
 */
export function stoneHeight(d, { joint = 0.3, bevel = 2, top = 1 } = {}) {
  if (d <= 0) return joint;
  const t = Math.min(1, d / bevel);
  return joint + (top - joint) * Math.sin(t * Math.PI / 2);
}
/** Bovenkant per steen (hash 0–1): 0,86–1 (klinkers liggen nooit precies vlak). */
const topOf = (h) => 0.86 + 0.14 * h;

/**
 * Kleur van één steen uit een palet [{hex, w}] met lichtheidsvariatie ±jitter en een kleine warm/koel-verschuiving.
 * `r` is een hash in [0,1) per steen. Geeft [r, g, b] (0–255, sRGB).
 */
export function stoneColor(palette, r, jitter = 0.07) {
  const total = palette.reduce((s, p) => s + p.w, 0);
  let pick = hash01(Math.floor(r * 1e9), 1) * total, base = palette[0].hex;
  for (const p of palette) { if ((pick -= p.w) < 0) { base = p.hex; break; } }
  const [R, G, B] = hexToRgb(base);
  const f = 1 + jitter * (2 * hash01(Math.floor(r * 1e9), 2) - 1);
  const w = 0.025 * (2 * hash01(Math.floor(r * 1e9), 3) - 1);
  return [clamp255(R * f * (1 + w)), clamp255(G * f), clamp255(B * f * (1 - w))];
}

// --- winkelklinker: halfsteensverband dwars + blauwgrijze banden -------------------------------------------------

/** Maten in pixels; 1 px = 8 mm. x = langs de straat (u), y = dwars (v). */
export const WINKEL = Object.freeze({
  px: 0.008,
  row: 8,          // rijsteek langs de straat: 7 px steen (5,6 cm) + 1 px voeg
  brick: 26,       // steeksteek dwars: 25 px steen (20 cm) + 1 px voeg; oneven rijen schuiven een halve steen op
  width: 512,      // 64 rijen = 4,10 m (even: het halfsteensverband sluit naadloos)
  height: 2080,    // 80 stenen = 16,64 m (breder dan elke straat: de banden herhalen pas buiten de bestrating); as op height / 2
  bands: [238, 269], // afstand (px) van de as tot het hart van de twee blauwgrijze banden (1,90 en 2,15 m: 25 cm uit elkaar;
                     // smalle stegen van 3 m blijven zonder banden)
  bandWidth: 8,    // 7 px steen + 1 px voeg
  bandStone: 32,   // bandsteen langs de straat: 31 px (25 cm) + 1 px voeg
  palette: [
    { hex: '#ac8c67', w: 0.64 }, // werkelijke klinkerkleur ~#a88d6c (Street View-mediaan #918072 is flets), iets warmer
    { hex: '#9e8774', w: 0.12 }, // lichte, grijzere stenen (~#9c8776)
    { hex: '#957656', w: 0.17 },
    { hex: '#b8996f', w: 0.07 },
  ],
  band: [{ hex: '#8189a0', w: 0.6 }, { hex: '#757d90', w: 0.4 }], // grijzer dan voorheen (#7887a3): de banden op de foto's (Folkingestraat, Zwanestraat, Guldenstraat) zijn grijs met een zweem blauw; hemellicht kleurt al blauw
  joint: '#5d503d',
  speck: '#3e3428',
});
export const WINKEL_METERS = Object.freeze([WINKEL.width * WINKEL.px, WINKEL.height * WINKEL.px]);

/**
 * Cel van pixel (x, y) in het winkelverband: { kind: 'brick'|'band'|'joint', key: [i, j] } met een periodieke sleutel
 * (afhankelijk van de textuurmaat), zodat de kleur per steen naadloos herhaalt.
 */
export function winkelCell(x, y, W = WINKEL) {
  const half = W.height / 2;
  const dv = Math.abs(y + 0.5 - half);
  for (const c of W.bands) {
    const o = dv - (c - W.bandWidth / 2);
    if (o >= 0 && o < W.bandWidth) {
      const side = y + 0.5 < half ? 0 : 1;
      if (o < 1) return { kind: 'joint' };
      const xs = ((x % W.width) + W.width) % W.width;
      if (xs % W.bandStone === 0) return { kind: 'joint' };
      return { kind: 'band', key: [Math.floor(xs / W.bandStone), c * 2 + side] };
    }
  }
  const xs = ((x % W.width) + W.width) % W.width;
  const row = Math.floor(xs / W.row);
  if (xs % W.row === W.row - 1) return { kind: 'joint' };
  const off = row % 2 ? W.brick / 2 : 0;
  const yy = (((y - off) % W.height) + W.height) % W.height;
  if (yy % W.brick === W.brick - 1) return { kind: 'joint' };
  return { kind: 'brick', key: [row, Math.floor(yy / W.brick)] };
}

/** RGBA-pixels (sRGB) van de winkelklinker-textuur. Kleur per steen gecachet; per pixel korrel en spikkels. */
export function paintWinkel(W = WINKEL) {
  const { width, height } = W;
  const data = new Uint8Array(width * height * 4);
  const joint = hexToRgb(W.joint), speck = hexToRgb(W.speck);
  const cache = new Map();
  const idAt = (x, y) => { const c = winkelCell(x, y, W); return c.kind === 'joint' ? -1 : (c.kind === 'band' ? 1e6 : 0) + c.key[0] * 1000 + c.key[1]; };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = winkelCell(x, y, W);
      let r, g, b, a = 0.3;
      if (c.kind !== 'joint') a = stoneHeight(edgeDistance(idAt, x, y), { top: topOf(hash01(c.key[0], c.key[1], 91)) });
      if (c.kind === 'joint') {
        const n = 1 + 0.08 * (hash3(x, y, 7) - 0.5);
        r = joint[0] * n; g = joint[1] * n; b = joint[2] * n;
      } else {
        const band = c.kind === 'band', id = (band ? 1e6 : 0) + c.key[0] * 1000 + c.key[1];
        let col = cache.get(id);
        if (!col) { col = stoneColor(band ? W.band : W.palette, hash01(c.key[0], c.key[1], band ? 11 : 5), band ? 0.06 : 0.07); cache.set(id, col); }
        const n = 1 + 0.06 * (hash3(x, y, 3) - 0.5); // korrel in de steen
        r = col[0] * n; g = col[1] * n; b = col[2] * n;
        if (!band && hash3(x, y, 9) < 0.022) { r = r * 0.35 + speck[0] * 0.65; g = g * 0.35 + speck[1] * 0.65; b = b * 0.35 + speck[2] * 0.65; } // donkere spikkels
      }
      const i = (y * width + x) * 4;
      data[i] = clamp255(r); data[i + 1] = clamp255(g); data[i + 2] = clamp255(b); data[i + 3] = clamp255(a * 255);
    }
  }
  return { data, width, height, meters: WINKEL_METERS };
}

// --- visgraat (Grote Markt) -------------------------------------------------------------------------------------

/**
 * Visgraat met stenen n × 1 (eenheid W = steenbreedte incl. voeg) in het "rechte" frame (x, y):
 * horizontale stenen H en verticale stenen V, rooster voortgebracht door (1, 1) en (n, −n).
 * Punt (x, y) ligt in H als mod(x − ⌊y⌋, 2n) < n, anders in V (dan is mod(y − ⌊x⌋ − 1, 2n) < n).
 * Geeft { h, along ∈ [0, n), across ∈ [0, 1), cx, cy } met het steenmidden (cx, cy).
 */
export function herringboneCell(x, y, n) {
  const mod = (a, m) => ((a % m) + m) % m;
  const fy = Math.floor(y), ah = mod(x - fy, 2 * n);
  if (ah < n) return { h: true, along: ah, across: y - fy, cx: x - ah + n / 2, cy: fy + 0.5 };
  const fx = Math.floor(x), av = mod(y - fx - 1, 2 * n);
  return { h: false, along: av, across: x - fx, cx: fx + 0.5, cy: y - av + n / 2 };
}

/** Maten: 16 px per √2·W (W = 5,5 cm incl. voeg), stenen 4 × 1 → 1 px ≈ 4,9 mm; 1024 px ≈ 4,98 m. */
export const VISGRAAT = Object.freeze({
  W: 0.055,
  n: 4,
  pxPerDiag: 16,   // √2·W in px: de roosterperiode langs x; langs y is die n·16 = 64 px
  size: 1024,
  joint: 0.09,     // voegbreedte als fractie van W (5 mm)
  ss: 3,           // supersampling per as (schuine randen zonder trapjes)
  palette: [
    // bruinrood en grijsrood gebakken klinkers (geen paars/mauve: dat las vanuit de lucht als lila plein)
    { hex: '#7a5646', w: 0.44 }, // bruinrood
    { hex: '#6c5851', w: 0.36 }, // grijsrood
    { hex: '#845d49', w: 0.12 },
    { hex: '#5e4b44', w: 0.08 },
  ],
  jointColor: '#4f4540',
});
export const VISGRAAT_METERS = Object.freeze([
  VISGRAAT.size * (Math.SQRT2 * VISGRAAT.W) / VISGRAAT.pxPerDiag,
  VISGRAAT.size * (Math.SQRT2 * VISGRAAT.W) / VISGRAAT.pxPerDiag,
]);

/** Steen-/voegsample op textuurpixelpositie (sx, sy) (mag fractioneel): { joint, key } met periodieke sleutel. */
export function visgraatSample(sx, sy, V = VISGRAAT) {
  const k = V.pxPerDiag / 2; // px per (x+y)-eenheid: s_px = k·(x+y), t_px = k·(y−x)
  // terug naar het rechte frame (eenheden W): x = (s − t)/(2k), y = (s + t)/(2k)
  const x = (sx - sy) / (2 * k), y = (sx + sy) / (2 * k);
  const c = herringboneCell(x, y, V.n);
  if (c.across < V.joint || c.along < V.joint) return { joint: true };
  const S = V.size;
  const ks = Math.round(k * (c.cx + c.cy)), kt = Math.round(k * (c.cy - c.cx));
  return { joint: false, key: [((ks % S) + S) % S, ((kt % S) + S) % S] };
}

/**
 * RGBA-pixels (sRGB) van de visgraat-textuur, ss × ss supersampled. Snelle inline-versie van visgraatSample
 * (zelfde rekenregels; tests vergelijken beide): stenen-sleutels zijn veelvouden van k/2 → kleurtabel per index.
 */
export function paintVisgraat(V = VISGRAAT) {
  const S = V.size, ss = V.ss, n = V.n, n2 = 2 * n, k = V.pxPerDiag / 2, q = k / 2, J = V.joint;
  const data = new Uint8Array(S * S * 4);
  const joint = hexToRgb(V.jointColor);
  const G = Math.ceil(S / q);
  const table = new Float32Array(G * G * 3).fill(-1);
  const inv = 1 / (2 * k), nn = ss * ss;
  const out = [0, 0, 0, 0];
  const bevel = 0.22; // afgeronde rand: 0,22 W (≈ 1,2 cm visgraat, 2,2 cm keper)
  // één sample: kleur in out (out[3] = hoogte 0–1), geeft de afstand (eenheden W) tot de dichtstbijzijnde steen-/voegrand terug
  const sample = (sx, sy) => {
    const hx = (sx - sy) * inv, hy = (sx + sy) * inv;
    let along, across, cx, cy;
    const fy = Math.floor(hy);
    let ah = (hx - fy) % n2; if (ah < 0) ah += n2;
    if (ah < n) { along = ah; across = hy - fy; cx = hx - ah + n / 2; cy = fy + 0.5; } else {
      const fx = Math.floor(hx);
      let av = (hy - fx - 1) % n2; if (av < 0) av += n2;
      along = av; across = hx - fx; cx = fx + 0.5; cy = hy - av + n / 2;
    }
    if (across < J || along < J) { out[0] = joint[0]; out[1] = joint[1]; out[2] = joint[2]; out[3] = 0.3; return 0; }
    let ks = Math.round(k * (cx + cy)) % S, kt = Math.round(k * (cy - cx)) % S;
    if (ks < 0) ks += S; if (kt < 0) kt += S;
    const t = (Math.round(ks / q) * G + Math.round(kt / q)) * 3;
    if (table[t] < 0) { const c = stoneColor(V.palette, hash01(ks, kt, 21), 0.06); table[t] = c[0]; table[t + 1] = c[1]; table[t + 2] = c[2]; }
    out[0] = table[t]; out[1] = table[t + 1]; out[2] = table[t + 2];
    const d = Math.min(across - J, 1 - across, along - J, n - along);
    out[3] = stoneHeight(d, { bevel, top: topOf(hash01(ks, kt, 99)) });
    return d;
  };
  const safe = 0.75 * Math.SQRT2 * inv; // > halve pixeldiagonaal in eenheden W: pixel ligt helemaal in één steen
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let r, g, b, a;
      if (sample(x + 0.5, y + 0.5) > safe) { r = out[0]; g = out[1]; b = out[2]; a = out[3]; } else {
        r = 0; g = 0; b = 0; a = 0;
        for (let j = 0; j < ss; j++) {
          for (let i = 0; i < ss; i++) { sample(x + (i + 0.5) / ss, y + (j + 0.5) / ss); r += out[0]; g += out[1]; b += out[2]; a += out[3]; }
        }
        r /= nn; g /= nn; b /= nn; a /= nn;
      }
      const grain = 1 + 0.06 * (hash3(x, y, 13) - 0.5);
      const o = (y * S + x) * 4;
      data[o] = clamp255(r * grain); data[o + 1] = clamp255(g * grain); data[o + 2] = clamp255(b * grain); data[o + 3] = clamp255(a * 255);
    }
  }
  const m = V.size * (Math.SQRT2 * V.W) / V.pxPerDiag;
  return { data, width: S, height: S, meters: V === VISGRAAT ? VISGRAAT_METERS : [m, m] };
}

/**
 * Keperverband (rijbaanklinkers): dikformaat 20 × 10 cm (n = 2) in visgraat op 45° t.o.v. de straatas, bruinrood met
 * wat grijsrood en donkerder gebrande stenen. Zelfde schilder als de visgraat van de Grote Markt (paintVisgraat(KEPER));
 * 512 px ≈ 4,5 m. De tint zit in het palet (geen vertextint).
 */
export const KEPER = Object.freeze({
  W: 0.1,
  n: 2,
  pxPerDiag: 16,
  size: 512,
  joint: 0.09,
  ss: 3,
  palette: [
    { hex: '#7a5a49', w: 0.46 },
    { hex: '#6f5547', w: 0.26 },
    { hex: '#86624e', w: 0.16 },
    { hex: '#5f4a40', w: 0.12 },
  ],
  jointColor: '#4d433c',
});
export const KEPER_METERS = Object.freeze([KEPER.size * (Math.SQRT2 * KEPER.W) / KEPER.pxPerDiag, KEPER.size * (Math.SQRT2 * KEPER.W) / KEPER.pxPerDiag]);
export const paintKeper = () => paintVisgraat(KEPER);

// --- baksteen (stoep) en tegels (BGT-grondlaag, src/lib/groundSurface.js) -----------------------------------------

/**
 * Gebakken klinker in halfsteensverband met de lange kant langs de straat (u): stoepen in de binnenstad
 * (Street View Oosterstraat: geel-bruin, ~21 × 7 cm). Ook de rijbaanklinkers, betonstenen en fietsklinkers gebruiken
 * deze textuur, getint per vertex (tint = doelkleur / BAKSTEEN_MEAN). 1 px = 8 mm.
 */
export const BAKSTEEN = Object.freeze({
  px: 0.008,
  brick: 26,     // steen langs de straat: 25 px (20 cm) + 1 px voeg
  row: 9,        // rij dwars: 8 px (6,4 cm) + 1 px voeg
  width: 520,    // 20 stenen = 4,16 m
  height: 504,   // 56 rijen = 4,03 m (even: het verband sluit naadloos)
  palette: [
    { hex: '#a68e6e', w: 0.54 },
    { hex: '#98805f', w: 0.18 },
    { hex: '#b39c78', w: 0.14 },
    { hex: '#86705a', w: 0.14 },
  ],
  jitter: 0.075, // lichtheidsvariatie per steen: het verband blijft op afstand zichtbaar (geen effen vlak)
  joint: '#62584a',
});
export const BAKSTEEN_METERS = Object.freeze([BAKSTEEN.width * BAKSTEEN.px, BAKSTEEN.height * BAKSTEEN.px]);
/** Hoofdkleur van het baksteenpalet: de tint van een materiaal is doelkleur / deze kleur. */
export const BAKSTEEN_MEAN = BAKSTEEN.palette[0].hex;

/** Cel van pixel (x, y) in het baksteenverband: { kind: 'brick'|'joint', key } (periodiek, naadloos). */
export function baksteenCell(x, y, B = BAKSTEEN) {
  const yy = ((y % B.height) + B.height) % B.height;
  const row = Math.floor(yy / B.row);
  if (yy % B.row === B.row - 1) return { kind: 'joint' };
  const off = row % 2 ? B.brick / 2 : 0;
  const xx = (((x - off) % B.width) + B.width) % B.width;
  if (xx % B.brick === B.brick - 1) return { kind: 'joint' };
  return { kind: 'brick', key: [row, Math.floor(xx / B.brick)] };
}

/** RGBA-pixels (sRGB) van de baksteentextuur. */
export function paintBaksteen(B = BAKSTEEN) {
  const { width, height } = B;
  const data = new Uint8Array(width * height * 4);
  const joint = hexToRgb(B.joint);
  const cache = new Map();
  const idAt = (x, y) => { const c = baksteenCell(x, y, B); return c.kind === 'joint' ? -1 : c.key[0] * 1000 + c.key[1]; };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = baksteenCell(x, y, B);
      let r, g, b, a = 0.3;
      if (c.kind !== 'joint') a = stoneHeight(edgeDistance(idAt, x, y), { top: topOf(hash01(c.key[0], c.key[1], 93)) });
      if (c.kind === 'joint') {
        const n = 1 + 0.08 * (hash3(x, y, 17) - 0.5);
        r = joint[0] * n; g = joint[1] * n; b = joint[2] * n;
      } else {
        const id = c.key[0] * 1000 + c.key[1];
        let col = cache.get(id);
        if (!col) { col = stoneColor(B.palette, hash01(c.key[0], c.key[1], 31), B.jitter); cache.set(id, col); }
        const n = 1 + 0.07 * (hash3(x, y, 19) - 0.5);
        r = col[0] * n; g = col[1] * n; b = col[2] * n;
      }
      const i = (y * width + x) * 4;
      data[i] = clamp255(r); data[i + 1] = clamp255(g); data[i + 2] = clamp255(b); data[i + 3] = clamp255(a * 255);
    }
  }
  return { data, width, height, meters: BAKSTEEN_METERS };
}

/** Grijze betontegels 30 × 30 cm met smalle voeg (stoepen buiten de binnenstad). 1 px = 5 mm. */
export const TEGEL = Object.freeze({
  px: 0.005,
  tile: 60,      // 59 px tegel + 1 px voeg = 30 cm
  size: 240,     // 4 × 4 tegels = 1,2 m
  // warmgrijs beton, even licht als de baksteen (geen lichtsprong op de overgang); voeg donker genoeg om te blijven lezen
  palette: [{ hex: '#a39f96', w: 0.6 }, { hex: '#999589', w: 0.25 }, { hex: '#aca89f', w: 0.15 }],
  jitter: 0.05,
  joint: '#6c6961',
});
export const TEGEL_METERS = Object.freeze([TEGEL.size * TEGEL.px, TEGEL.size * TEGEL.px]);

/** RGBA-pixels (sRGB) van de tegeltextuur. */
export function paintTegel(T = TEGEL) {
  const S = T.size, data = new Uint8Array(S * S * 4), joint = hexToRgb(T.joint);
  const cache = new Map();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let r, g, b, a = 0.35;
      if (x % T.tile === T.tile - 1 || y % T.tile === T.tile - 1) {
        r = joint[0]; g = joint[1]; b = joint[2];
      } else {
        // afgeschuinde rand (2 px = 1 cm) en een licht scheve tegel (verzakt aan één kant)
        const lx = x % T.tile, ly = y % T.tile, ti = Math.floor(x / T.tile), tj = Math.floor(y / T.tile);
        const d = Math.min(lx + 1, ly + 1, T.tile - 1 - lx, T.tile - 1 - ly);
        const tx = hash01(ti, tj, 95) - 0.5, ty = hash01(ti, tj, 96) - 0.5, u = lx / (T.tile - 2) - 0.5, v = ly / (T.tile - 2) - 0.5;
        a = stoneHeight(d, { joint: 0.35, bevel: 2, top: 0.9 + 0.08 * hash01(ti, tj, 97) + 0.1 * (tx * u + ty * v) });
        const id = Math.floor(x / T.tile) * 100 + Math.floor(y / T.tile);
        let col = cache.get(id);
        if (!col) { col = stoneColor(T.palette, hash01(Math.floor(x / T.tile), Math.floor(y / T.tile), 41), T.jitter); cache.set(id, col); }
        const n = 1 + 0.08 * (hash3(x, y, 23) - 0.5);
        r = col[0] * n; g = col[1] * n; b = col[2] * n;
      }
      const i = (y * S + x) * 4;
      data[i] = clamp255(r); data[i + 1] = clamp255(g); data[i + 2] = clamp255(b); data[i + 3] = clamp255(a * 255);
    }
  }
  return { data, width: S, height: S, meters: TEGEL_METERS };
}

// --- korrel: asfalt, rood fietspadasfalt en grind (halfverharding) ---------------------------------------------------

/**
 * Neutrale grijze korreltextuur (gemiddeld KORREL_MEAN), getint per vertex: fijne steenslag, lichte en donkere
 * korrels en zachte vlekken (periodieke waardenruis), zodat asfalt en grind nooit een effen vlak zijn. 1 px = 8 mm.
 * Alfa = scheurmasker (255 = geen scheur): een paar haarscheuren (random walk, naadloos), die groundPaving.js alleen
 * op asfalt en alleen op een deel van de vlekken toont (geen herhaling zichtbaar).
 */
export const KORREL = Object.freeze({ px: 0.008, size: 512, mean: '#808080', cell: 32, cracks: 7, crackAlpha: 70 });
export const KORREL_METERS = Object.freeze([KORREL.size * KORREL.px, KORREL.size * KORREL.px]);

/** RGBA-pixels (sRGB) van de korreltextuur (naadloos herhaalbaar); alfa = scheurmasker. */
export function paintKorrel(K = KORREL) {
  const S = K.size, data = new Uint8Array(S * S * 4), [m] = hexToRgb(K.mean);
  const n = S / K.cell; // roostercellen per periode
  const lattice = (i, j) => hash3(((i % n) + n) % n, ((j % n) + n) % n, 53);
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const fx = x / K.cell, fy = y / K.cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = smooth(fx - ix), ty = smooth(fy - iy);
      const a = lattice(ix, iy), b = lattice(ix + 1, iy), c = lattice(ix, iy + 1), d = lattice(ix + 1, iy + 1);
      const top = a + (b - a) * tx, blob = top + ((c + (d - c) * tx) - top) * ty; // [0, 1)
      const h = hash3(x, y, 59);
      let v = 1 + 0.12 * (blob - 0.5) + 0.22 * (hash3(x, y, 61) - 0.5);
      if (h < 0.05) v *= 1.3; else if (h > 0.95) v *= 0.7; // losse lichte en donkere korrels
      const w = 0.03 * (hash3(x >> 1, y >> 1, 67) - 0.5); // klein warm/koel-verschil per korrel
      const i = (y * S + x) * 4;
      data[i] = clamp255(m * v * (1 + w)); data[i + 1] = clamp255(m * v); data[i + 2] = clamp255(m * v * (1 - w)); data[i + 3] = 255;
    }
  }
  // haarscheuren: random walks met een langzaam draaiende richting, 1 px breed, naadloos (modulo S)
  for (let c = 0; c < K.cracks; c++) {
    let x = hash01(c, 1, 71) * S, y = hash01(c, 2, 71) * S, ang = hash01(c, 3, 71) * Math.PI * 2;
    const len = 90 + hash01(c, 4, 71) * 220;
    for (let t = 0; t < len; t++) {
      ang += (hash01(c, t, 73) - 0.5) * 0.5;
      x += Math.cos(ang); y += Math.sin(ang);
      const px = ((Math.round(x) % S) + S) % S, py = ((Math.round(y) % S) + S) % S;
      data[(py * S + px) * 4 + 3] = K.crackAlpha;
      if (hash01(c, t, 79) < 0.3) data[(py * S + ((px + 1) % S)) * 4 + 3] = Math.min(data[(py * S + ((px + 1) % S)) * 4 + 3], 150);
    }
  }
  return { data, width: S, height: S, meters: KORREL_METERS };
}
