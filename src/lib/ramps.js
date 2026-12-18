// Brugopritten: bruggen liggen hoger dan de straat en de grond loopt er geleidelijk naartoe op (pure functies).
// Het hoogteveld lift(x, z) is 0 in de vlakke stad en H op het brugdek; daartussen een S-curve (smoothstep) over
// R meter, zodat de helling nergens boven RAMP_GRADE komt. Het veld is continu (ook boven het water): wat in het
// water ligt (kademuren, landhoofden) leest dezelfde waarde en sluit zo naadloos aan op de oprit.
// Onderdoorgangen (findUnderpasses): wegen die in OSM onder een hogere weg door gaan blijven op maaiveld; het veld
// wordt langs hen uitgesneden (talud UNDER_WALL), behalve op de dekstroken van de kruisende hogere weg. Daar zijn er
// twee oppervlakken: `lift` (dek, standaard) en `liftLow` (eronder).

import { segmentsIntersect } from './polygon.js';
import { viaductProfile, viaductUnderpasses } from './railViaducts.js';

/** Maximale helling van een oprit (5 %, onder de ~6 % die nog vloeiend berijdbaar is). */
export const RAMP_GRADE = 0.05;
/** Dwarsmarge (m) van het brugdek naast de rijbaan: leuningen en de randen van de wegstrook vallen erbinnen. */
export const DECK_MARGIN = 0.6;
/** Standaard brughoogtes (m boven straat) zonder AHN. */
export const DECK_DEFAULT = Object.freeze({ movable: 1.2, fixed: 1.0, long: 1.6 });
/**
 * Bandbreedtes (m boven de kade) voor de AHN-meting: alleen tegen meetfouten, niet om bruggen plat te drukken.
 * Beweegbaar: AHN meet Herebrug 2,5 m, Emmabrug 2,2 m, Johan van Zwedenlaan 3,3 m. Vast: Laan 1940-1945 7,5–7,8 m
 * (hoge vaste brug over het Hoendiep; oprit ~230 m, zoals de dijk in AHN).
 */
export const DECK_RANGE = Object.freeze({ movable: [0.8, 3.5], fixed: [0.5, 8] });

/** Lengte (m) van de oprit voor een brug van hoogte H: smoothstep heeft max. helling 1,5·H/R. */
export function rampLength(H, grade = RAMP_GRADE) {
  return Math.max(6, (1.5 * H) / grade);
}

/** Hoogte op afstand d (m) van de rand van het brugdek: H op het dek, 0 vanaf R, S-curve daartussen. */
export function rampProfile(d, H, R) {
  if (d <= 0) return H;
  if (d >= R) return 0;
  const t = 1 - d / R;
  return H * t * t * (3 - 2 * t);
}

/** Heuristische brughoogte (m) zonder AHN: beweegbaar ~1,2 m, vast ~1,0 m, lange vaste brug 1,6 m. */
export function defaultDeckHeight(br) {
  if (isMovable(br)) return DECK_DEFAULT.movable;
  if (br.length - 4 > 26) return DECK_DEFAULT.long;
  return DECK_DEFAULT.fixed;
}

/**
 * Afstand (m) van punt (x, z) tot de dekrechthoek van brug br (0 erbinnen). `k` > 1 telt dwarsafstand zwaarder:
 * bij hoge bruggen loopt de oprit lang uit langs de weg maar zakt opzij sneller (talud), zodat kades ernaast niet
 * honderd meter mee omhoog gaan.
 */
export function deckDistance(x, z, br, k = 1) {
  const c = Math.cos(br.rot), s = Math.sin(br.rot);
  const px = x - br.x, pz = z - br.z;
  const a = Math.abs(px * c + pz * s) - br.length / 2;
  const b = Math.abs(-px * s + pz * c) - (br.width / 2 + DECK_MARGIN);
  const ox = Math.max(a, 0), oz = Math.max(b, 0);
  return Math.hypot(ox, oz * k);
}

/** Afstand tussen twee dekrechthoeken (benadering: minimum over de hoeken van beide). */
function rectGap(a, b) {
  const corners = (br) => {
    const c = Math.cos(br.rot), s = Math.sin(br.rot), hl = br.length / 2, hw = br.width / 2 + DECK_MARGIN;
    return [[hl, hw], [hl, -hw], [-hl, hw], [-hl, -hw], [0, 0]].map(([u, v]) => [br.x + u * c - v * s, br.z + u * s + v * c]);
  };
  let d = Infinity;
  for (const [x, z] of corners(a)) d = Math.min(d, deckDistance(x, z, b));
  for (const [x, z] of corners(b)) d = Math.min(d, deckDistance(x, z, a));
  return d;
}

/**
 * Groepeer brugstukken (OSM levert per rijbaan/stoep/segment een stuk) tot kruisingen: stukken binnen `gap` m van
 * elkaar horen bij dezelfde brug. Geeft per stuk een groepsindex terug.
 */
export function groupBridges(bridges, gap = 6) {
  const parent = bridges.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < bridges.length; i++) {
    for (let j = i + 1; j < bridges.length; j++) {
      const a = bridges[i], b = bridges[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) > (a.length + b.length) / 2 + a.width + b.width + gap) continue;
      if (rectGap(a, b) <= gap) parent[find(i)] = find(j);
    }
  }
  const ids = new Map();
  return bridges.map((_, i) => { const r = find(i); if (!ids.has(r)) ids.set(r, ids.size); return ids.get(r); });
}

/**
 * Dekhoogte per brugstuk: `br.h` (AHN, al gezet door build-city) of de heuristiek; daarna per groep het maximum,
 * zodat rijbaan, stoepen en fietspaden van één brug even hoog liggen. Muteert niet; geeft [H] terug.
 */
export function deckHeights(bridges) {
  const group = groupBridges(bridges);
  // één beweegbaar stuk (rijbaan) maakt de hele brug beweegbaar: ook de los gemapte stoepen vallen in die band
  const movable = new Set(group.filter((g, i) => isMovable(bridges[i])));
  const own = bridges.map((br, i) => clampH(Number.isFinite(br.h) ? br.h : defaultDeckHeight(br), movable.has(group[i])));
  const best = new Map();
  group.forEach((g, i) => {
    const measured = Number.isFinite(bridges[i].h);
    const cur = best.get(g);
    // gemeten waarden gaan vóór heuristische; binnen dezelfde soort het maximum
    if (!cur || (measured && !cur.measured) || (measured === cur.measured && own[i] > cur.h)) best.set(g, { h: own[i], measured });
  });
  return group.map((g) => best.get(g).h);
}

const isMovable = (br) => !!br.movable || /Herebrug|Visserbrug/.test(br.name ?? '');
const clampH = (h, movable) => { const [lo, hi] = DECK_RANGE[movable ? 'movable' : 'fixed']; return Math.min(hi, Math.max(lo, h)); };

/** Dwarsfactor: tot 1,5 m hoog een ronde oprit (ook de kade langs het water loopt ≤ 5 % op), daarboven korter opzij. */
export const lateralFactor = (H) => (H > 1.5 ? H / 1.5 : 1);

const CELL = 16;
const key = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);

/** Schouder (m) naast de verharding van een onderdoorgang die nog op maaiveld ligt. */
export const UNDER_SHOULDER = 1;
/** Helling (dy/dx) van het talud/de wand langs een onderdoorgang. */
export const UNDER_WALL = 1;
/** Minimale lift (m) waarboven een weg als 'in een oprit' telt (zoeken van onderdoorgangen). */
const UNDER_EPS = 0.05;
/**
 * Minimale doorrijhoogte (m): alleen onder een dek/oprit van minstens deze hoogte is een onderdoorgang zinvol. Lage
 * grachtbruggen (≤ ~2 m) kruisen kadestraten in OSM vaak op hun landhoofd: dat is gelijkvloers, geen onderdoorgang.
 */
export const UNDER_MIN_H = 2.5;

/** Laagste afstand tussen twee lijnstukken (0 als ze kruisen). */
function segDist(a, b, c, d) {
  if (segmentsIntersect(a, b, c, d)) return 0;
  const p = (q, u, v) => {
    const dx = v[0] - u[0], dz = v[1] - u[1], l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((q[0] - u[0]) * dx + (q[1] - u[1]) * dz) / l2)) : 0;
    return Math.hypot(q[0] - u[0] - t * dx, q[1] - u[1] - t * dz);
  };
  return Math.min(p(a, c, d), p(b, c, d), p(c, a, b), p(d, a, b));
}

/** Grootste waarde van f langs a→b, bemonsterd per ~2 m. */
function maxAlong(f, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
  let m = 0;
  for (let i = 0; i <= n; i++) m = Math.max(m, f(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n));
  return m;
}

const unit = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

/**
 * Onderdoorgangen in de opritten (pure functie). Een weg gaat onder door als hij in OSM een negatieve laag heeft
 * (tunnel) of een brugweg (`bridge`) met een hogere laag kruist, én in een oprit-zone ligt (rawLift > 0). Vanaf zo'n
 * stuk loopt de onderdoorgang door langs de rechtste aansluiting (≤ 40°, niet hoger in laag) zolang de oprit er
 * nog boven ligt: het fietspad langs het water zakt niet pas onder het dek, maar loopt het hele talud door op maaiveld.
 * Dekstroken: stukken van wegen met een hogere laag dan de onderdoorgang die de corridor raken (rijbaan, fietspaden
 * en stoepen op het dek).
 * Geeft { corridors: [{ a, b, hw, u, layer, road }], decks: [{ a, b, hw, road }], roads: Set(road.id) }.
 */
export function findUnderpasses(roads = [], rawLift = () => 0) {
  const segs = [];
  const ends = new Map(); // afgerond eindpunt → [seg]
  const ek = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  for (const r of roads) {
    if (r.group !== 'road' && r.group !== 'pedestrian' && r.group !== 'cycleway') continue;
    const pts = r.points ?? [];
    let prev = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const s = { r, a: pts[i], b: pts[i + 1], layer: r.layer ?? 0, prev, next: null, chain: false };
      if (prev) prev.next = s;
      prev = s;
      segs.push(s);
    }
  }
  for (const s of segs) {
    if (!s.prev) (ends.get(ek(s.a)) ?? ends.set(ek(s.a), []).get(ek(s.a))).push(s);
    if (!s.next) (ends.get(ek(s.b)) ?? ends.set(ek(s.b), []).get(ek(s.b))).push(s);
  }
  const lifted = (s) => (s.lifted ??= maxAlong(rawLift, s.a, s.b) > UNDER_EPS);
  const high = (s) => maxAlong(rawLift, s.a, s.b) >= UNDER_MIN_H;
  // grof raster voor kruisingen
  const CELLG = 32, grid = new Map(), gk = (cx, cz) => cx * 100003 + cz;
  for (const s of segs) {
    for (let cx = Math.floor(Math.min(s.a[0], s.b[0]) / CELLG); cx <= Math.floor(Math.max(s.a[0], s.b[0]) / CELLG); cx++) {
      for (let cz = Math.floor(Math.min(s.a[1], s.b[1]) / CELLG); cz <= Math.floor(Math.max(s.a[1], s.b[1]) / CELLG); cz++) {
        const k = gk(cx, cz), l = grid.get(k);
        if (l) l.push(s); else grid.set(k, [s]);
      }
    }
  }
  const near = (s, pad) => {
    const out = new Set();
    for (let cx = Math.floor((Math.min(s.a[0], s.b[0]) - pad) / CELLG); cx <= Math.floor((Math.max(s.a[0], s.b[0]) + pad) / CELLG); cx++) {
      for (let cz = Math.floor((Math.min(s.a[1], s.b[1]) - pad) / CELLG); cz <= Math.floor((Math.max(s.a[1], s.b[1]) + pad) / CELLG); cz++) {
        for (const o of grid.get(gk(cx, cz)) ?? []) if (o !== s) out.add(o);
      }
    }
    return out;
  };
  const same = (p, q) => Math.abs(p[0] - q[0]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5;
  const touching = (s, o) => same(s.a, o.a) || same(s.a, o.b) || same(s.b, o.a) || same(s.b, o.b);
  // zaden: tunnelstukken en stukken onder een hogere brugweg, binnen een oprit
  const queue = [];
  for (const s of segs) {
    if (!lifted(s) || !high(s)) continue;
    let seed = s.layer < 0;
    if (!seed) for (const o of near(s, 0)) if (o.r.bridge && o.layer > s.layer && !touching(s, o) && segmentsIntersect(s.a, s.b, o.a, o.b)) { seed = true; break; }
    if (seed) { s.chain = true; s.seed = true; s.base = s.layer; queue.push(s); }
  }
  // dekstroken: stukken met een hogere laag die een zaadstuk raken (daar legt OSM de kruising)
  const decks = [];
  for (const s of queue.slice()) {
    const hwc = (s.r.width ?? 2) / 2 + UNDER_SHOULDER;
    for (const o of near(s, hwc + 10)) {
      if (o.chain || o.layer <= s.base || o.r === s.r || touching(s, o)) continue; // aansluitend pad is geen dek
      const hw = (o.r.width ?? 2) / 2 + DECK_MARGIN;
      if (segDist(s.a, s.b, o.a, o.b) > hwc + hw) continue;
      s.hasDeck = true;
      if (o.deck) continue;
      o.deck = true;
      decks.push({ a: o.a, b: o.b, hw, road: o.r });
    }
  }
  // een tunnelstuk waar in de data geen dek boven ligt wordt niet uitgesneden (Suikerzijdepad, tweede stuk)
  for (let i = queue.length - 1; i >= 0; i--) if (!queue[i].hasDeck) { queue[i].chain = false; queue[i].seed = false; queue.splice(i, 1); }
  // doorlopen langs dezelfde weg en de rechtste aansluiting, zolang de oprit erboven ligt
  // (een tunnelstuk −1 gaat over in het pad op maaiveld 0; zelfde soort weg, nooit door naar een dek of brugweg)
  const continues = (from, to) => to && !to.chain && !to.deck && !to.r.bridge && to.r.group === from.r.group && to.layer <= Math.max(from.layer, 0) && lifted(to);
  while (queue.length) {
    const s = queue.pop();
    const step = (t) => { if (continues(s, t)) { t.chain = true; t.base = s.base; queue.push(t); } };
    step(s.prev); step(s.next);
    for (const [p, dir] of [[s.a, unit(s.b, s.a)], [s.b, unit(s.a, s.b)]]) {
      if ((p === s.a && s.prev) || (p === s.b && s.next)) continue;
      let best = null, bc = Math.cos(40 * Math.PI / 180);
      for (const o of ends.get(ek(p)) ?? []) {
        if (o.r === s.r) continue;
        const od = Math.hypot(o.a[0] - p[0], o.a[1] - p[1]) < Math.hypot(o.b[0] - p[0], o.b[1] - p[1]) ? unit(o.a, o.b) : unit(o.b, o.a);
        const c = od[0] * dir[0] + od[1] * dir[1];
        if (c > bc) { bc = c; best = o; }
      }
      step(best);
    }
  }
  const corridors = [], ids = new Set();
  for (const s of segs) {
    if (!s.chain) continue;
    const hw = (s.r.width ?? 2) / 2 + UNDER_SHOULDER;
    corridors.push({ a: s.a, b: s.b, hw, u: unit(s.a, s.b), layer: s.base, seed: !!s.seed, road: s.r });
    ids.add(s.r.id);
  }
  return { corridors, decks, roads: ids };
}

/**
 * Wegen (OSM, niet zelf een brug/hogere laag) die onder een viaductdek door een uitsparing van de spoorviaducten lopen
 * (lib/railViaducts.js): hun id's, zodat world.js ze op maaiveld tekent (liftLow) i.p.v. op het dek.
 */
export function viaductUnderRoads(roads, { corridors, decks }) {
  const ids = new Set(), hard = corridors.filter((c) => !c.ground);
  const inSeg = (it, x, z, pad = 0) => {
    const dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1], l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - it.a[0]) * dx + (z - it.a[1]) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(x - it.a[0] - dx * t, z - it.a[1] - dz * t) <= it.hw + pad;
  };
  for (const r of roads) {
    if (r.group !== 'road' && r.group !== 'pedestrian' && r.group !== 'cycleway') continue;
    if (r.bridge || (r.layer ?? 0) > 0) continue;
    const pts = r.points ?? [];
    let hit = false;
    for (let i = 0; i < pts.length - 1 && !hit; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let k = 0; k <= n && !hit; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
        hit = hard.some((c) => inSeg(c, x, z)) && decks.some((d) => inSeg(d, x, z));
      }
    }
    if (hit) ids.add(r.id);
  }
  return ids;
}

/** Lijnstuk-index: (x, z) → items binnen `reach(it)` m van hun lijnstuk (vaste cellen). */
function segIndex(items, reach) {
  const cells = new Map();
  for (const it of items) {
    const p = reach(it), dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1];
    Object.assign(it, { ax: it.a[0], az: it.a[1], dx, dz, l2: dx * dx + dz * dz });
    for (let cx = Math.floor((Math.min(it.a[0], it.b[0]) - p) / CELL); cx <= Math.floor((Math.max(it.a[0], it.b[0]) + p) / CELL); cx++) {
      for (let cz = Math.floor((Math.min(it.a[1], it.b[1]) - p) / CELL); cz <= Math.floor((Math.max(it.a[1], it.b[1]) + p) / CELL); cz++) {
        const k = key(cx, cz), l = cells.get(k);
        if (l) l.push(it); else cells.set(k, [it]);
      }
    }
  }
  return (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
}

/** Afstand van (x, z) tot het lijnstuk van een geïndexeerd item. */
function itemDist(it, x, z) {
  let t = it.l2 > 0 ? ((x - it.ax) * it.dx + (z - it.az) * it.dz) / it.l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(x - it.ax - it.dx * t, z - it.az - it.dz * t);
}

/**
 * Hoogteveld van alle opritten: { lift(x, z), liftLow(x, z), twoLevel(x, z), underAlong(x, z, heading), zones,
 * ramps, underpasses, touches }. zones = asrechte omhullenden waarbinnen lift > 0 kan zijn (voor onderverdelen/
 * grondlap); ramps = [{ br, H, R }]. Overlappende opritten: het maximum.
 * Met `roads` (city.roads, met OSM `layer`/`bridge`) worden onderdoorgangen uitgesneden (findUnderpasses):
 * - lift: het veld met de onderdoorgangen op maaiveld, behalve op de dekstroken (daar het dek);
 * - liftLow: ook op de dekstroken de onderdoorgang (wat onder het dek ligt);
 * - twoLevel: ligt (x, z) zowel op een dek als in een onderdoorgang (twee oppervlakken)?
 * - underAlong: rijdt/loopt iets met koers `heading` (0 = −z, rechtsom) langs een onderdoorgang op (x, z)?
 */
export function createLiftField(bridges = [], { roads = null, viaducts = [], terrain = null } = {}) {
  const H = deckHeights(bridges);
  // c/s/hl/hw: cos/sin en halve maten van het dek vooraf (zelfde rekensom als deckDistance, maar niet per aanroep)
  const ramps = bridges.map((br, i) => ({ br, H: H[i], R: rampLength(H[i]), k: lateralFactor(H[i]), c: Math.cos(br.rot), s: Math.sin(br.rot), hl: br.length / 2, hw: br.width / 2 + DECK_MARGIN }));
  const cells = new Map();
  const zones = [];
  for (const r of ramps) {
    const { br, R } = r;
    const c = Math.abs(Math.cos(br.rot)), s = Math.abs(Math.sin(br.rot));
    const hl = br.length / 2 + R, hw = br.width / 2 + DECK_MARGIN + R / r.k;
    const ex = c * hl + s * hw, ez = s * hl + c * hw;
    const z = { minX: br.x - ex, maxX: br.x + ex, minZ: br.z - ez, maxZ: br.z + ez };
    zones.push(z);
    r.zone = z;
    for (let cx = Math.floor(z.minX / CELL); cx <= Math.floor(z.maxX / CELL); cx++) {
      for (let cz = Math.floor(z.minZ / CELL); cz <= Math.floor(z.maxZ / CELL); cz++) {
        const k = key(cx, cz), list = cells.get(k);
        if (list) list.push(r); else cells.set(k, [r]);
      }
    }
  }
  // spoorviaducten (lib/railViaducts.js): hartlijn met hoogteprofiel, zelfde cellen; `prof` i.p.v. een dekrechthoek
  for (const v of viaducts) {
    const prof = viaductProfile(v), z = prof.zone;
    const r = { prof, H: prof.H, zone: z, viaduct: v };
    zones.push(z);
    for (let cx = Math.floor(z.minX / CELL); cx <= Math.floor(z.maxX / CELL); cx++) {
      for (let cz = Math.floor(z.minZ / CELL); cz <= Math.floor(z.maxZ / CELL); cz++) {
        const k = key(cx, cz), list = cells.get(k);
        if (list) list.push(r); else cells.set(k, [r]);
      }
    }
  }
  // glooiend maaiveld (lib/plantsoenTerrain.js terrainProfile: Noorderplantsoen): per cel van CELL m waar het raster
  // > 0 is één item met de cel als zone (geen omhullende van het hele park: anders wordt alles daarbinnen onderverdeeld)
  if (terrain) {
    const { x0, z0, cell: tc, nx, nz, h } = terrain.grid;
    const hit = new Set();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (h[j * nx + i] <= 0) continue;
      const x = x0 + i * tc, z = z0 + j * tc;
      for (let cx = Math.floor((x - tc) / CELL); cx <= Math.floor((x + tc) / CELL); cx++) {
        for (let cz = Math.floor((z - tc) / CELL); cz <= Math.floor((z + tc) / CELL); cz++) hit.add(key(cx, cz));
      }
    }
    for (const k of hit) {
      const cx = Math.floor(k / 65536) - 32768, cz = k - (cx + 32768) * 65536 - 32768;
      const z = { minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL, terrain: true };
      zones.push(z);
      const r = { prof: terrain, H: terrain.H, zone: z, terrain: true }, list = cells.get(k);
      if (list) list.push(r); else cells.set(k, [r]);
    }
  }
  function rawLift(x, z, bridgesOnly = false) {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return 0;
    let best = 0;
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (r.H <= best) continue;
      if (r.prof) { if (bridgesOnly) continue; const v = r.prof.lift(x, z); if (v > best) best = v; continue; }
      const px = x - r.br.x, pz = z - r.br.z;
      const a = Math.abs(px * r.c + pz * r.s) - r.hl, b = Math.abs(-px * r.s + pz * r.c) - r.hw;
      const v = rampProfile(Math.hypot(Math.max(a, 0), Math.max(b, 0) * r.k), r.H, r.R); // = deckDistance(x, z, r.br, r.k)
      if (v > best) best = v;
    }
    return best;
  }
  // OSM-onderdoorgangen alleen onder de brugopritten: de spoorviaducten hebben hun eigen uitsparingen (tabel), anders
  // snijden de parkeerstraatjes (layer −1) onder het Emmaviaduct de oprit kapot
  const under = roads && zones.length ? findUnderpasses(roads, (x, z) => rawLift(x, z, true)) : { corridors: [], decks: [], roads: new Set() };
  if (viaducts.length) { // vaste uitsparingen en dekken van de spoorviaducten (eigen wandhelling `wall`)
    const vu = viaductUnderpasses(viaducts);
    under.corridors.push(...vu.corridors);
    under.decks.push(...vu.decks);
    // wegen in een uitsparing onder een viaductdek (Paterswoldseweg) worden op maaiveld getekend (world.js liftLow)
    for (const id of viaductUnderRoads(roads ?? [], vu)) under.roads.add(id);
  }
  const maxH = Math.max(0, ...H, ...viaducts.map((v) => Math.max(...v.line.map((p) => p[2]))));
  const corrAt = segIndex(under.corridors, (c) => c.hw + maxH / (c.wall ?? UNDER_WALL));
  // spoordekken (lib/railViaducts.js, Paterswoldseweg) dragen alleen het spoor: voor de grond, de wegen en wie loopt of
  // rijdt zijn ze 'doorzichtig' (lift = de uitsparing eronder); railLift legt het spoor erop
  const deckAt = segIndex(under.decks.filter((d) => !d.rail), (d) => d.hw);
  const railDecks = under.decks.filter((d) => d.rail);
  const railDeckAt = railDecks.length ? segIndex(railDecks, (d) => d.hw) : () => null;
  /** Uitsnede: hoogte van het talud langs de dichtstbijzijnde onderdoorgang (Infinity buiten bereik). */
  function cut(x, z) {
    const list = corrAt(x, z);
    if (!list) return Infinity;
    let m = Infinity;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], v = (itemDist(c, x, z) - c.hw) * (c.wall ?? UNDER_WALL);
      if (v < m) m = v;
    }
    return m < 0 ? 0 : m;
  }
  function onDeck(x, z) {
    const list = deckAt(x, z);
    if (!list) return false;
    for (let i = 0; i < list.length; i++) if (itemDist(list[i], x, z) <= list[i].hw) return true;
    return false;
  }
  function onRailDeck(x, z) {
    const list = railDeckAt(x, z);
    if (!list) return false;
    for (let i = 0; i < list.length; i++) if (itemDist(list[i], x, z) <= list[i].hw) return true;
    return false;
  }
  const hasUnder = under.corridors.length > 0;
  function lift(x, z) {
    const b = rawLift(x, z);
    if (!hasUnder || b <= 0) return b;
    const c = cut(x, z);
    return c >= b || onDeck(x, z) ? b : c;
  }
  function liftLow(x, z) {
    const b = rawLift(x, z);
    if (!hasUnder || b <= 0) return b;
    return Math.min(b, cut(x, z));
  }
  /**
   * Hoogte van het spoor: op een spoordek (Paterswoldseweg) het dek (het opritveld zonder uitsparing), anders het lage
   * oppervlak (onder een wegviaduct blijft het spoor op maaiveld). Buiten de onderdoorgangen gelijk aan lift.
   */
  function railLift(x, z) {
    return onRailDeck(x, z) ? rawLift(x, z) : liftLow(x, z);
  }
  function twoLevel(x, z) {
    if (!hasUnder) return false;
    const b = rawLift(x, z);
    return b > 0 && cut(x, z) < b - 0.05 && onDeck(x, z);
  }
  /** In de sleuf: de uitsnede ligt meer dan 0,5 m onder het opritveld (ook onder het dek). */
  function inSleuf(x, z) {
    if (!hasUnder) return false;
    const b = rawLift(x, z);
    return b > 0.5 && cut(x, z) < b - 0.5;
  }
  /** Langs (≤ 45°) een onderdoorgang, binnen zijn verharding + schouder? */
  function underAlong(x, z, heading) {
    if (!hasUnder) return false;
    const list = corrAt(x, z);
    if (!list) return false;
    const fx = Math.sin(heading), fz = -Math.cos(heading);
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (itemDist(c, x, z) <= c.hw && Math.abs(fx * c.u[0] + fz * c.u[1]) >= Math.SQRT1_2) return true;
    }
    return false;
  }
  /**
   * Ligt de dekrand (waar lift van het dek naar de uitsnede springt) binnen deze rechthoek? Voor extra fijne
   * onderverdeling (liftGeometry `fine`): anders hangen er 2 m brede verticale driehoeken ('vinnen') aan het portaal.
   */
  function deckEdge(minX, maxX, minZ, maxZ) {
    if (!hasUnder || !under.decks.length) return false;
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2, r = Math.hypot(maxX - minX, maxZ - minZ) / 2 + 0.05;
    for (const d of under.decks) {
      if (d.rail) continue; // spoordek: de grond loopt eronder door
      if (Math.abs(itemDist(d, cx, cz) - d.hw) > r) continue;
      if (r > 3 || cut(cx, cz) - r < rawLift(cx, cz)) return true;
    }
    return false;
  }
  /** Overlapt de rechthoek [minX, maxX] × [minZ, maxZ] een zone? */
  function touches(minX, maxX, minZ, maxZ) {
    for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
        const list = cells.get(key(cx, cz));
        if (!list) continue;
        for (const r of list) {
          const zz = r.zone;
          if (maxX >= zz.minX && minX <= zz.maxX && maxZ >= zz.minZ && minZ <= zz.maxZ) return true;
        }
      }
    }
    return false;
  }
  return { lift, liftLow, railLift, twoLevel, inSleuf, underAlong, deckEdge, rawLift, zones, ramps, touches, underpasses: under, viaducts };
}

/** Grootste helling (dy/ds) langs een rechte lijn a→b, bemonsterd per `step` m. */
export function maxGrade(lift, a, b, step = 0.5) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / step));
  let prev = lift(a[0], a[1]), worst = 0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, y = lift(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    worst = Math.max(worst, Math.abs(y - prev) / (len / n));
    prev = y;
  }
  return worst;
}
