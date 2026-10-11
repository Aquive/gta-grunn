/**
 * Studentenverenigingen (puur): locaties, voorgevel, spandoeken/vlaggen op de gevel, groepjes studenten met bier
 * en rekwisieten (kratjes, fietsen, biertafel, bierfiets) voor de deur, en de dag/nacht-dichtheid.
 * Alles deterministisch via hash01(id, …); geen Math.random. Coördinaten: lokale meters, x oost, z zuid.
 */
import { hash01 } from './facadeClass.js';
import { distToSegment, pointInPolygon, signedArea2 } from './polygon.js';

/**
 * Sociëteiten binnen de kaart. Bron: OSM-cache (.cache/osm, club=student / amenity met studentennaam), punt
 * geprojecteerd met src/lib/coords.js; BAG-pand onder het punt gecontroleerd in public/city.json.
 * size = max. aantal studenten voor de deur ('s nachts). sign = bescheiden naambordje naast de deur (false als er al
 * een winkelbord met de naam hangt).
 */
export const SOCIETIES = [
  { id: 'vindicat', name: 'Vindicat atque Polit', street: 'Grote Markt', x: 124.4, z: 47.2, size: 15, sign: true, certainty: 'zeker',
    source: 'OSM node 2752218563 (club=student, Grote Markt 27); BAG-pand 0014100022188032 heet in OSM "Mutua Fides" (de sociëteit)' },
  { id: 'albertus', name: 'Albertus Magnus', street: 'Brugstraat', x: -369.9, z: 326.6, size: 14, sign: true, certainty: 'zeker',
    source: 'OSM node 2752227076 (club=student, "RKSV Albertus Magnus", Brugstraat 8, check_date 2024); BAG-pand 0014100010944470 (monument Brugstraat 8)' },
  { id: 'dizkartes', name: 'A.S.V. Dizkartes', street: 'Peperstraat', x: 290.7, z: 198.6, size: 11, sign: true, doubleDoor: true, certainty: 'zeker',
    source: 'OSM node 2752216855 (amenity=social_centre, office=association, Peperstraat 21, check_date 2026); BAG-pand 0014100010909216' },
  { id: 'cleopatra', name: 'Cleopatra', street: 'Kleine Pelsterstraat', x: 68.9, z: 403.7, size: 12, sign: false, certainty: 'zeker',
    source: 'OSM node 2752224238 (amenity=bar, office=association, Cleopatra A.S.G., Kleine Pelsterstraat 5, wikidata Q2229854); BAG-pand 0014100010955998; winkelbord bestaat al (POI)' },
  { id: 'unitas', name: 'Unitas S.G.', street: 'Schuitendiep', x: 482.3, z: 170.2, size: 12, sign: true, certainty: 'zeker',
    source: 'OSM node 2751599496 (club=student, Schuitendiep 74); BAG-pand 0014100010942497 heet in OSM "USG"' },
  { id: 'bernlef', name: 'F.F.J. Bernlef', street: 'Tuinstraat', x: 471.4, z: 32.0, size: 9, sign: true, certainty: 'zeker',
    source: 'OSM node 2751594701 (amenity=bar, club=student, Tuinstraat 22, operator F.F.J. Bernlef); BAG-pand 0014100010935378 (horeca)' },
  { id: 'mesacosa', name: 'Mesacosa', street: 'Zwanestraat', x: -193.6, z: 114.1, size: 7, sign: true, certainty: 'onzeker',
    source: 'OSM node 2752221646 (club=student, Zwanestraat 35a, alleen BAG-import 2014); punt valt in een achterpand (0014100010948864) zonder straatgevel: ingang onbekend → niet geplaatst' },
];

/** Bekeken maar niet geplaatst (rapport): buiten de kaart, geen bron of geen studentenvereniging. */
export const NOT_PLACED = [
  { name: 'G.S.V. (Sociëteit der GSV)', reason: 'OSM node 2748267896, Hereweg 40: buiten de bbox (z ≈ 1115 > 1062)' },
  { name: 'Navigators Studentenvereniging Groningen', reason: 'niet in de OSM-cache; adres onzeker' },
  { name: 'Hippocrates', reason: 'niet in de OSM-cache; adres onzeker' },
  { name: 'Sociëteit de Harmonie', reason: 'OSM: biljartvereniging (club=sport), geen studentenvereniging' },
];

const RANK = { zeker: 2, waarschijnlijk: 1, onzeker: 0 };

/** Verenigingen binnen bounds met minstens zekerheid `min` (standaard 'waarschijnlijk'; 'onzeker' wordt nooit geplaatst). */
export function selectSocieties(list, bounds, { min = 'waarschijnlijk' } = {}) {
  const need = Math.max(1, RANK[min] ?? 1);
  return list.filter((s) => (RANK[s.certainty] ?? 0) >= need
    && s.x >= bounds.minX && s.x <= bounds.maxX && s.z >= bounds.minZ && s.z <= bounds.maxZ);
}

const PEDESTRIAN = new Set(['pedestrian', 'footway', 'living_street', 'path', 'square']);

function nearestOn(roads, p) {
  let best = Infinity, road = null;
  for (const r of roads) {
    const pts = r.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const d = distToSegment(p, pts[i], pts[i + 1]);
      if (d < best) { best = d; road = r; }
    }
  }
  return { d: best, road };
}

/**
 * Voorgevel: footprint-zijde (≥ 2 m) waarvan het punt 1 m naar buiten het dichtst bij de genoemde straat ligt (anders
 * bij de dichtstbijzijnde benoemde weg), met de weg aan de buitenkant. depth = vrije stoep-/straatdiepte voor de gevel.
 * @returns {{a, b, u:[number,number], n:[number,number], mid:[number,number], length, dist, depth, road}|null}
 */
/** Ring zonder bijna-rechte knikken (< 10°), zodat een in stukjes geknipte gevel één zijde wordt. */
function mergeStraight(footprint) {
  const closed = footprint.length > 1 && footprint[0][0] === footprint.at(-1)[0] && footprint[0][1] === footprint.at(-1)[1];
  const ring = closed ? footprint.slice(0, -1) : footprint.slice();
  const SIN = Math.sin(10 * Math.PI / 180);
  let changed = true;
  while (changed && ring.length > 3) {
    changed = false;
    for (let i = 0; i < ring.length && ring.length > 3; i++) {
      const p = ring[(i - 1 + ring.length) % ring.length], q = ring[i], r = ring[(i + 1) % ring.length];
      const ax = q[0] - p[0], az = q[1] - p[1], bx = r[0] - q[0], bz = r[1] - q[1];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
      if (la < 1e-6 || lb < 1e-6 || (ax * bx + az * bz > 0 && Math.abs(ax * bz - az * bx) / (la * lb) < SIN)) {
        ring.splice(i, 1); changed = true; i--;
      }
    }
  }
  return [...ring, ring[0]];
}

export function frontEdge(footprint, roads, street, maxDist = 30) {
  const ring = mergeStraight(footprint);
  const named = roads.filter((r) => r.name && r.name === street);
  const pool = named.length ? named : roads.filter((r) => r.name);
  const sgn = signedArea2(footprint) >= 0 ? 1 : -1;
  let best = null;
  for (let i = 0; i + 1 < ring.length; i++) {
    const a = ring[i], b = ring[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (length < 2) continue;
    const u = [dx / length, dz / length];
    let n = [u[1] * sgn, -u[0] * sgn];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pointInPolygon([mid[0] + n[0] * 0.3, mid[1] + n[1] * 0.3], footprint)) n = [-n[0], -n[1]];
    const probe = nearestOn(pool, [mid[0] + n[0], mid[1] + n[1]]);
    if (probe.d > maxDist) continue;
    const atMid = nearestOn(pool, mid);
    if (probe.d >= atMid.d) continue;
    if (!best || probe.d < best.dist) best = { a, b, u, n, mid, length, dist: atMid.d, road: probe.road };
  }
  if (!best) return null;
  const r = best.road, half = (r.width ?? 6) / 2;
  best.depth = PEDESTRIAN.has(r.kind) ? Math.min(6, Math.max(1.5, best.dist + 0.5)) : Math.min(4, Math.max(1.8, best.dist - half - 0.2)); // smalle straat: deels op straat
  return best;
}

/** Goot (laagste hoek), top en uitsprong van de muur langs de zijde, uit muurvertices [x,y,z] in meters. */
export function wallInfo(walls, e) {
  let eaveA = -Infinity, eaveB = -Infinity, top = -Infinity, out = -Infinity;
  const tops = [];
  for (const [x, y, z] of walls) {
    const rx = x - e.a[0], rz = z - e.a[1];
    const along = rx * e.u[0] + rz * e.u[1], across = rx * e.n[0] + rz * e.n[1];
    if (Math.abs(across) > 0.5 || along < -0.5 || along > e.length + 0.5) continue;
    top = Math.max(top, y);
    if (y > 1) tops.push([along, y]);
    out = Math.max(out, across);
    if (Math.hypot(rx, rz) < 0.6) eaveA = Math.max(eaveA, y);
    if (Math.hypot(x - e.b[0], z - e.b[1]) < 0.6) eaveB = Math.max(eaveB, y);
  }
  const eave = Math.min(eaveA, eaveB);
  if (!Number.isFinite(eave) || !Number.isFinite(top)) return null;
  // bovenrand langs de gevel: per hoekpositie de laagste hoge vertex (bij een trede telt de lage kant: veilig)
  tops.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const profile = [];
  for (const [s, y] of tops) { const last = profile.at(-1); if (last && s - last[0] < 0.15) last[1] = Math.min(last[1], y); else profile.push([s, y]); }
  return { eave, top, out, profile };
}

/** Laagste bovenrand van de muur over [s0, s1] (lineair tussen profielpunten); zonder profiel de goot. */
export function wallTopOver(wall, s0, s1) {
  const p = wall?.profile;
  if (!p || p.length < 2) return wall?.eave ?? 6;
  const at = (s) => {
    if (s <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) if (s <= p[i][0]) { const t = (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; }
    return p.at(-1)[1];
  };
  let m = Math.min(at(s0), at(s1));
  for (const [s, y] of p) if (s > s0 && s < s1) m = Math.min(m, y);
  return m;
}

/** Winkelborden (uitkomst van placeSign) op deze gevel als s-interval; uithangborden kunnen ±2,5 m verschuiven. */
export function signSpansOnEdge(e, signs) {
  const spans = [];
  for (const s of signs) {
    if (s.nx * e.n[0] + s.nz * e.n[1] < 0.9) continue;
    const rx = s.cx - e.a[0], rz = s.cz - e.a[1];
    if (Math.abs(rx * e.n[0] + rz * e.n[1]) > 0.5) continue;
    const at = rx * e.u[0] + rz * e.u[1];
    const hw = s.blade ? Math.max(s.width / 2, 3.1) : s.width / 2;
    if (at + hw < 0 || at - hw > e.length) continue;
    spans.push({ s0: at - hw, s1: at + hw });
  }
  return spans;
}

/** Generieke studententeksten (geen echte logo's of verenigingsleuzen, niets kwetsends). */
export const BANNER_TEXTS = [
  'Lustrum!', 'Eerstejaars welkom', 'Bier is ook water', 'KEI-week 2026', 'Proost!', 'Open avond do 22:00',
  'Leden gezocht', 'Welkom thuis', 'Tentamen? Morgen.', 'Gezellig hè', 'Groningen studentenstad', 'Lustrum 2026',
  'Kandidaatsfeest', 'Sinds jaar en dag', 'Wij zoeken een penningmeester', 'Stad en Ommeland', 'Borrel vanaf 17:00',
  'Feest!', 'Lid worden?', 'Borrel!', 'Welkom!', 'Gaudeamus', 'Lustrum XV',
];
/** Doekkleuren [achtergrond, tekst]. */
export const BANNER_COLORS = [
  ['#f4f1e8', '#b3261e'], ['#f4f1e8', '#1d3557'], ['#1d3557', '#f4f1e8'], ['#b3261e', '#ffffff'],
  ['#ffd23f', '#1b1b1b'], ['#2a7f62', '#ffffff'], ['#5b2a86', '#ffd23f'], ['#e8e2d0', '#2b2b2b'],
];

const FLOORS = [3.9, 6.9, 9.9, 12.9, 15.9];
const SIGN_BAND = [3.3, 4.6];
const overlaps = (a0, a1, b0, b1) => Math.min(a1, b1) > Math.max(a0, b0);

/**
 * Spandoeken (1–3) en soms een vlag op de voorgevel. Banen: net boven elke verdiepingsvloer (tussen de raamrijen);
 * bij een laag pand net onder de goot. Niet in de winkelbordenband boven een winkelbord.
 * @param {{length:number}} edge
 * @param {{eave:number}|null} wall
 * @param {{s0:number,s1:number}[]} spans  winkelborden op deze gevel
 * @returns {{banners:{s,yTop,w,h,sag,text,color}[], flags:{s,y,color}[]}}  s = midden langs de gevel vanaf edge.a
 */
export function bannerLayout(id, edge, wall, spans = []) {
  const len = edge.length;
  const eave = wall?.profile?.length >= 2 ? Math.max(...wall.profile.map((q) => q[1])) : wall?.eave ?? 6;
  const out = { banners: [], flags: [] };
  if (len < 2.4) return out;
  const want = Math.max(len >= 15 ? 2 : 1, 1 + Math.floor(hash01(id, 'spandoeken') * 3));
  const bands = [];
  for (const f of FLOORS) if (f + 0.75 <= eave - 0.4) bands.push({ yTop: f + 0.75, hMax: 1.0 });
  // ruimte tussen de hoogste vloerbaan en de gevelrand: extra baan net onder de rand (bv. pand met winkelbord)
  if (bands.length && bands.length < 3 && eave - 0.4 - bands.at(-1).yTop >= 1.3) bands.push({ yTop: eave - 0.4, hMax: 1.0 });
  if (!bands.length) {
    const yTop = eave - 0.25, hMax = Math.min(0.9, yTop - 2.6 - 0.12);
    if (hMax >= 0.45) bands.push({ yTop, hMax });
  }
  if (!bands.length) return out;
  // eerste baan: de laagste of de tweede (afwisseling), daarna de rest van onder naar boven
  const first = bands.length > 1 && hash01(id, 'baan') < 0.5 ? 1 : 0;
  const order = [bands[first], ...bands.filter((_, i) => i !== first)].slice(0, 3);
  const w = Math.min(len - 0.4, Math.max(2.2, Math.min(5.5, len / want - 0.6)));
  const k = Math.max(1, Math.floor(len / (w + 0.4)));
  const slotsFor = () => {
    const c = Array.from({ length: k }, (_, i) => (i + 0.5) * len / k);
    return c.sort((p, q) => Math.abs(p - len / 2) - Math.abs(q - len / 2) || p - q); // midden eerst
  };
  const used = new Set();
  const pickText = (i, bw) => {
    const maxChars = Math.max(9, bw * 4.5);
    let t = Math.floor(hash01(id, `tekst${i}`) * BANNER_TEXTS.length);
    const word = (j) => BANNER_TEXTS[j].split(/[ !?-]/)[0].toLowerCase(); // geen 'Lustrum!' naast 'Lustrum XV'
    for (let k = 0; k < BANNER_TEXTS.length && (used.has(word(t)) || BANNER_TEXTS[t].length > maxChars); k++) t = (t + 1) % BANNER_TEXTS.length;
    used.add(word(t));
    return BANNER_TEXTS[t];
  };
  const add = (s, band, bw) => {
    const i = out.banners.length;
    const h = Math.min(band.hMax, Math.max(0.55, bw / 5));
    const sag = 0.06 + 0.08 * hash01(id, `zak${i}`);
    const yTop = Math.min(band.yTop, wallTopOver(wall, s - bw / 2, s + bw / 2) - 0.4); // onder de lokale goot/gevelrand
    const y0 = yTop - h - sag;
    if (y0 < 2.6) return false; // boven de deur
    if (overlaps(y0, band.yTop, SIGN_BAND[0], SIGN_BAND[1])
      && spans.some((sp) => overlaps(s - bw / 2, s + bw / 2, sp.s0 - 0.3, sp.s1 + 0.3))) return false;
    if (out.banners.some((b) => overlaps(b.s - b.w / 2, b.s + b.w / 2, s - bw / 2, s + bw / 2)
      && overlaps(b.yTop - b.h - b.sag, b.yTop, y0, yTop))) return false;
    out.banners.push({ s, yTop, w: bw, h, sag, text: pickText(i, bw), color: Math.floor(hash01(id, `kleur${i}`) * BANNER_COLORS.length) });
    return true;
  };
  for (let round = 0; round < k && out.banners.length < want; round++) {
    for (const band of order) {
      if (out.banners.length >= want) break;
      add(slotsFor()[round], band, w);
    }
  }
  // niets gepast (winkelbord in de enige baan): kleiner doek in het grootste vrije stuk naast de borden
  if (!out.banners.length) {
    const cuts = spans.map((sp) => [sp.s0 - 0.3, sp.s1 + 0.3]).sort((p, q) => p[0] - q[0]);
    let at = 0.2, gap = null;
    for (const [c0, c1] of [...cuts, [len - 0.2, Infinity]]) {
      if (c0 - at > (gap ? gap[1] - gap[0] : 0)) gap = [at, c0];
      at = Math.max(at, c1);
    }
    if (gap && gap[1] - gap[0] >= 1.3) {
      const bw = Math.min(3, gap[1] - gap[0]);
      add((gap[0] + gap[1]) / 2, order[0], bw);
    }
  }
  // vlag aan een schuine stok: voet op y, hangt tot ~0,5 m eronder en steekt ~1,4 m erboven uit
  if (eave >= 6.8 && hash01(id, 'vlag') < 0.7) {
    const cands = [0.7, len - 0.7, len / 2];
    for (const s of cands) {
      if (s <= 0 || s >= len) continue;
      const lt = wallTopOver(wall, s - 0.3, s + 0.3);
      if (lt < 6.8) continue;
      const y = Math.min(lt - 1.6, 5.6);
      const hit = out.banners.some((b) => overlaps(b.s - b.w / 2, b.s + b.w / 2, s - 0.3, s + 0.3)
        && overlaps(b.yTop - b.h - b.sag, b.yTop, y - 1.0, y + 1.6));
      if (!hit) { out.flags.push({ s, y, color: Math.floor(hash01(id, 'vlagkleur') * 1e6) }); break; }
    }
  }
  return out;
}

const MIN_GAP = 0.5;

/**
 * Studenten en rekwisieten voor de deur. Lokaal (s langs de gevel vanaf edge.a, d naar buiten), daarna wereld.
 * heading: voorwaarts = (sin h, −cos h) (zelfde conventie als auto/voetgangers).
 * rank: volgorde van verschijnen (0 = altijd, ook overdag; hoog = alleen 's nachts).
 * @param {{a,u,n,length,depth}} edge
 * @param {{size?:number, blocked?:(x:number,z:number)=>boolean}} opts
 */
export function groupLayout(id, edge, { size = 10, blocked = () => false, doubleDoor = false } = {}) {
  const len = edge.length, depth = edge.depth;
  const toWorld = (s, d) => [edge.a[0] + edge.u[0] * s + edge.n[0] * d, edge.a[1] + edge.u[1] * s + edge.n[1] * d];
  const headingOf = (fs, fd) => {
    const fx = edge.u[0] * fs + edge.n[0] * fd, fz = edge.u[1] * fs + edge.n[1] * fd;
    return Math.atan2(fx, -fz);
  };
  const doorS = len < 3 ? len / 2 : len * (0.3 + 0.4 * hash01(id, 'deur'));
  const side = hash01(id, 'kant') < 0.5 ? -1 : 1;
  const props = [], obstacles = [];
  const propFree = (s, d, [hs, hd]) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => { const [x, z] = toWorld(s + i * hs, d + j * hd); return !blocked(x, z); }));
  const addProp = (kind, s, d, alongSign, extra = {}, box = null) => {
    if (!propFree(s, d, box ?? [0, 0])) return false;
    const [x, z] = toWorld(s, d);
    props.push({ kind, s, d, x, z, heading: headingOf(alongSign, 0), ...extra });
    if (box) obstacles.push({ s0: s - box[0], s1: s + box[0], d0: d - box[1], d1: d + box[1] });
    return true;
  };

  // kratjes: 1–2 stapels naast de deur, tegen de gevel
  const nStacks = 1 + (hash01(id, 'kratten') < 0.5 ? 1 : 0);
  const crateS = [];
  for (let i = 0; i < nStacks; i++) {
    const s = doorS + (i === 0 ? side : -side) * (1.25 + 0.25 * hash01(id, `krat${i}`));
    if (s < -1.2 || s > len + 1.2) continue;
    if (addProp('crate', s, 0.3, 1, { count: 1 + Math.floor(hash01(id, `stapel${i}`) * 4), color: Math.floor(hash01(id, `kratkleur${i}`) * 4) }, [0.35, 0.3])) crateS.push(s);
  }
  // fietsen tegen de gevel, weg van deur en kratjes
  const nBikes = 2 + Math.floor(hash01(id, 'fietsen') * 4);
  let bikes = 0;
  for (let i = 0; bikes < nBikes && i < 16; i++) {
    const dir = i % 2 === 0 ? -side : side;
    const s = doorS + dir * (2.1 + 0.72 * Math.floor(i / 2));
    if (s < 0.5 || s > len - 0.5) continue;
    if (crateS.some((c) => Math.abs(c - s) < 0.75)) continue;
    if (addProp('bike', s, 0.35, hash01(id, `fiets${i}`) < 0.5 ? 1 : -1, { color: Math.floor(hash01(id, `fietskleur${i}`) * 6) }, [0.9, 0.3])) bikes++;
  }
  // biertafel(set) en bierfiets als er ruimte is
  if (depth >= 3.4 && len >= 6) {
    for (const sg of [-side, side]) {
      const s = Math.min(len - 1.4, Math.max(1.4, doorS + sg * 3.4));
      if (addProp('table', s, Math.min(depth - 1.0, 3.0), 1, {}, [1.35, 1.0])) break;
    }
  }
  if (depth >= 5.5 && len >= 10) {
    for (const sg of [side, -side]) {
      const s = Math.min(len - 2.3, Math.max(2.3, doorS + sg * 4.2));
      if (addProp('beerbike', s, depth - 1.1, sg, {}, [2.3, 1.1])) break;
    }
  }

  // groepjes: rond de deur eerst, dan links/rechts; plus 1–2 'leuners' tegen de gevel
  const nLean = size >= 8 ? 2 : 1;
  const rest = size - nLean;
  const nC = rest <= 5 ? 1 : rest <= 10 ? 2 : 3;
  const sizes = Array.from({ length: nC }, (_, i) => Math.floor(rest / nC) + (i < rest % nC ? 1 : 0));
  const people = [];
  const free = (s, d) => {
    if (d < 0.35 || d > depth + 1e-9) return false;
    if (obstacles.some((o) => s > o.s0 - 0.3 && s < o.s1 + 0.3 && d > o.d0 - 0.3 && d < o.d1 + 0.3)) return false;
    const [x, z] = toWorld(s, d);
    if (blocked(x, z) || blocked(x + 0.3, z) || blocked(x - 0.3, z) || blocked(x, z + 0.3) || blocked(x, z - 0.3)) return false;
    return people.every((p) => Math.hypot(p.x - x, p.z - z) >= MIN_GAP);
  };
  const fallback = (s0, d0) => {
    let best = null, bestD = Infinity;
    for (let s = -1.5; s <= len + 1.5; s += 0.55) {
      for (let d = 0.45; d <= depth + 1e-9; d += 0.5) {
        if (!free(s, d)) continue;
        const dd = Math.hypot(s - s0, d - d0);
        if (dd < bestD) { bestD = dd; best = [s, d]; }
      }
    }
    return best;
  };
  const place = (s, d, face, role, cluster) => {
    const pos = free(s, d) ? [s, d] : fallback(s, d);
    if (!pos) return;
    const [x, z] = toWorld(pos[0], pos[1]);
    const i = people.length;
    const fs = face ? face[0] - pos[0] : 0, fd = face ? face[1] - pos[1] : 1;
    const jitter = (hash01(id, `kijk${i}`) - 0.5) * 0.5;
    const r = hash01(id, `rol${i}`);
    const actual = role ?? (r < 0.55 ? 'drink' : r < 0.88 ? 'talk' : 'cheer');
    people.push({
      x, z, s: pos[0], d: pos[1], heading: headingOf(fs, fd) + jitter, role: actual, cluster,
      beer: hash01(id, `bier${i}`) < (actual === 'lean' ? 0.7 : 0.9),
      bottle: hash01(id, `fles${i}`) < 0.35,
      phase: hash01(id, `fase${i}`) * 100, color: Math.floor(hash01(id, `jas${i}`) * 1e6), skin: Math.floor(hash01(id, `huid${i}`) * 1e6),
      height: 0.94 + 0.12 * hash01(id, `lengte${i}`),
    });
  };
  const dC = Math.max(0.9, Math.min(depth * 0.55, 1.9));
  for (let c = 0; c < nC; c++) {
    const m = sizes[c];
    const offs = c === 0 ? (hash01(id, 'c0') - 0.5) * 1.2 : (c === 1 ? side : -side) * (3.0 + 0.8 * hash01(id, `c${c}`));
    const cs = doorS + offs;
    const cd = c === 0 ? dC : Math.max(0.9, Math.min(depth * 0.6, 2.2));
    const rad = m <= 1 ? 0 : 0.45 + 0.09 * m;
    const a0 = hash01(id, `hoek${c}`) * Math.PI * 2;
    for (let j = 0; j < m; j++) {
      const ang = a0 + (j / m) * Math.PI * 2;
      place(cs + Math.cos(ang) * rad, cd + Math.sin(ang) * rad * 0.8, m > 1 ? [cs, cd] : null, null, c);
    }
    if (c === 0) for (let j = 0; j < nLean; j++) place(doorS + (j === 0 ? -1 : 1) * (doubleDoor ? 1.3 : 0.85) * side, 0.45, null, 'lean', -1);
  }
  people.forEach((p, i) => { p.rank = i; });
  return { doorS, people, props, obstacles };
}

/** Breedte (m) van de voordeur: dubbele deur 1,9 m, anders 1,0 m. */
export const doorWidth = (soc) => (soc?.doubleDoor ? 1.9 : 1.0);

// ---------- drinken: arm omhoog (VAT-clip 'drink', scripts/bake-people.mjs) met het glas in de hand
/** Duur (s) van één slokje: arm omhoog, even kantelen, arm omlaag. */
export const DRINK_SECONDS = 2.6;
/** Rustpositie van de rechterhand (idle, schaal 1, model kijkt naar −z). */
export const HAND = { x: 0.31, y: 0.56, z: -0.08 };
/** Mond/kin: hier komt het glas bij het slokje (schaal 1). */
export const MOUTH_HAND = { x: 0.05, y: 1.5, z: -0.2 }; // model 1,76 m: kin/mond op ~1,5 m (1,3 was borsthoogte: arm kwam halverwege)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 = arm langs het lijf, 1 = glas bij de mond, bij clipfase phi 0..1 (omhoog 0–0,3, vast tot 0,7, omlaag tot 1). */
export const drinkLift = (phi) => smooth(0, 0.3, phi) * (1 - smooth(0.7, 1, phi));
/** Handpositie (schaal 1) bij clipfase phi; dezelfde functie bakt de clip en plaatst het glas. */
export function drinkHand(phi, out = { x: 0, y: 0, z: 0 }) {
  const k = drinkLift(phi);
  out.x = HAND.x + (MOUTH_HAND.x - HAND.x) * k; out.y = HAND.y + (MOUTH_HAND.y - HAND.y) * k; out.z = HAND.z + (MOUTH_HAND.z - HAND.z) * k;
  return out;
}
/** Kanteling van het glas (rad) bij fase phi: naar de mond toe in de hoogste stand. */
export const drinkTilt = (phi) => 1.05 * smooth(0.22, 0.45, phi) * (1 - smooth(0.55, 0.78, phi));
/** Slokje-periode per rol (s); 0 = drinkt niet met de arm (proosten blijft glas-omhoog). */
export const drinkPeriod = (role) => (role === 'drink' ? 6.5 : role === 'lean' ? 11 : role === 'talk' ? 9 : 0);
/** Clipfase van het slokje op tijd t voor deze student, of null als hij op dat moment niet drinkt. */
export function drinkPhase(p, t) {
  const period = drinkPeriod(p.role);
  if (!p.beer || !period) return null;
  const u = (t + p.phase * 3.7) % period;
  return u < DRINK_SECONDS ? u / DRINK_SECONDS : null;
}

/** 0 = dag, 1 = nacht, uit scene.userData.dayMode.windows (dag 0, avond 0,35, nacht 0,8). */
export function nightFactor(mode) {
  const w = mode?.windows;
  if (!Number.isFinite(w)) return 0;
  return Math.min(1, Math.max(0, w / 0.8));
}

/** Aantal zichtbare studenten: overdag ~ een derde (min. 3), 's nachts allemaal. */
export function visibleCount(size, night) {
  const n = Math.round(size * (0.3 + 0.7 * Math.min(1, Math.max(0, night))));
  return Math.min(size, Math.max(Math.min(3, size), n));
}

/** Afmeting van het bierfiets-rekwisiet (dek 3,6 × 1,5 m, dak 3,8 × 1,7 m): botsrechthoek langs de gevel. */
export const BEERBIKE = { len: 3.8, wid: 1.7 };
/** Botspolygoon (4 hoeken + sluitpunt) van een bierfiets-prop {x, z}, uitgelijnd met de gevel (edge.u, edge.n). */
export function beerbikePolygon(p, edge, { len, wid } = BEERBIKE) {
  const hl = len / 2, hw = wid / 2, [ux, uz] = edge.u, [nx, nz] = edge.n;
  const c = (a, b) => [p.x + ux * a + nx * b, p.z + uz * a + nz * b];
  const ring = [c(-hl, -hw), c(hl, -hw), c(hl, hw), c(-hl, hw)];
  ring.push([...ring[0]]);
  return ring;
}
