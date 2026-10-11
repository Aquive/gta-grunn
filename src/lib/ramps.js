// Brugopritten: bruggen liggen hoger dan de straat en de grond loopt er geleidelijk naartoe op (pure functies).
// Het hoogteveld lift(x, z) is 0 in de vlakke stad en H op het brugdek; daartussen een S-curve (smoothstep) over
// R meter, zodat de helling nergens boven RAMP_GRADE komt. Het veld is continu (ook boven het water): wat in het
// water ligt (kademuren, landhoofden) leest dezelfde waarde en sluit zo naadloos aan op de oprit.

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

/**
 * Hoogteveld van alle opritten: { lift(x, z), zones, ramps }. zones = asrechte omhullenden waarbinnen lift > 0
 * kan zijn (voor onderverdelen/grondlap); ramps = [{ br, H, R }]. Overlappende opritten: het maximum.
 */
export function createLiftField(bridges = []) {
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
  function lift(x, z) {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return 0;
    let best = 0;
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (r.H <= best) continue;
      const px = x - r.br.x, pz = z - r.br.z;
      const a = Math.abs(px * r.c + pz * r.s) - r.hl, b = Math.abs(-px * r.s + pz * r.c) - r.hw;
      const v = rampProfile(Math.hypot(Math.max(a, 0), Math.max(b, 0) * r.k), r.H, r.R); // = deckDistance(x, z, r.br, r.k)
      if (v > best) best = v;
    }
    return best;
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
  return { lift, zones, ramps, touches };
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
