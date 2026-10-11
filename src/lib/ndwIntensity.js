// NDW-verkeersintensiteit (meetlussen, opendata.ndw.nu) -> relatieve autodrukte per wegkant van de verkeersgraaf.
// Pure logica (geen three, geen netwerk): parsen van de DATEX II-stukken, tijdvakken, koppelen aan wegkanten en gewichten.
// Het script scripts/fetch-ndw-intensiteit.mjs streamt de landelijke bestanden en schrijft public/ndw-intensiteit.json.

/** Tijdvakken van de speltijd (uren, 0..24). */
export const PERIODS = ['nacht', 'dag', 'spits', 'avond'];
export function periodOf(hours) {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 23 || h < 5) return 'nacht';
  if ((h >= 7 && h < 9) || (h >= 16 && h < 19)) return 'spits';
  if (h >= 19) return 'avond';
  return 'dag';
}

/**
 * Aangenomen etmaalprofiel van een Nederlandse stadsweg (uurintensiteit / daggemiddelde uurintensiteit, 24 waarden).
 * NDW geeft openbaar alleen de actuele minuutwaarde, geen historie; met dit profiel wordt een meting op een willekeurig
 * uur omgerekend naar een daggemiddelde. De verhouding tussen wegen (waar het om gaat) hangt er niet van af.
 */
export const PROFILE_WEEKDAY = [0.2, 0.12, 0.09, 0.08, 0.14, 0.4, 0.9, 1.5, 1.6, 1.25, 1.1, 1.1, 1.2, 1.2, 1.25, 1.4, 1.65, 1.75, 1.45, 1.0, 0.75, 0.6, 0.45, 0.3];
export const PROFILE_WEEKEND = [0.3, 0.2, 0.15, 0.1, 0.1, 0.18, 0.3, 0.5, 0.75, 1.0, 1.3, 1.45, 1.5, 1.5, 1.5, 1.5, 1.45, 1.4, 1.3, 1.1, 0.9, 0.75, 0.6, 0.4];
const norm = (p) => { const m = p.reduce((s, v) => s + v, 0) / p.length; return p.map((v) => v / m); };
const WD = norm(PROFILE_WEEKDAY), WE = norm(PROFILE_WEEKEND);
/** Profielfactor op een (lokaal) uur; weekend = zaterdag/zondag. */
export function profileFactor(hours, weekend = false) {
  const p = weekend ? WE : WD, h = ((hours % 24) + 24) % 24, i = Math.floor(h), f = h - i;
  return p[i] * (1 - f) + p[(i + 1) % 24] * f;
}
/** Gemiddelde profielfactor van een tijdvak (weekdag), om een daggemiddelde naar het tijdvak om te rekenen. */
export function periodFactor(period) {
  let s = 0, n = 0;
  for (let h = 0; h < 24; h += 0.25) if (periodOf(h) === period) { s += profileFactor(h); n++; }
  return s / n;
}

const attr = (s, re) => re.exec(s)?.[1];
/** Opent <measurementSiteRecord>-tekst -> {id, side, lanes, lat, lon, flow:[index], speed:[index]} of null (geen lus met intensiteit). */
export function parseSiteRecord(xml) {
  if (!xml.includes('>trafficFlow<')) return null;
  const loc = /<locationForDisplay><latitude>([\d.]+)<\/latitude><longitude>([\d.]+)<\/longitude>/.exec(xml);
  const id = attr(xml, /<measurementSiteRecord id="([^"]+)"/);
  if (!loc || !id) return null;
  const flow = [], speed = [];
  const re = /<measurementSpecificCharacteristics index="(\d+)">[\s\S]*?<specificMeasurementValueType>(\w+)</g;
  for (let m; (m = re.exec(xml));) (m[2] === 'trafficFlow' ? flow : m[2] === 'trafficSpeed' ? speed : []).push(Number(m[1]));
  if (!flow.length) return null;
  return {
    id, lat: Number(loc[1]), lon: Number(loc[2]), side: attr(xml, /<measurementSide>(\w+)</) ?? null,
    lanes: Number(attr(xml, /<measurementSiteNumberOfLanes>(\d+)</) ?? 1), flow, speed,
  };
}

/**
 * Een <siteMeasurements>-blok -> {id, q, v}: q = totale intensiteit (voertuigen/uur, alle rijstroken en lengteklassen),
 * v = gemiddelde snelheid (km/u, gewogen met het aantal waarnemingen) of null. Null als er geen geldige intensiteit is.
 */
export function parseSiteMeasurements(xml, site) {
  const id = attr(xml, /<measurementSiteReference id="([^"]+)"/);
  if (!id) return null;
  const flowSet = new Set(site.flow), speedSet = new Set(site.speed);
  let q = 0, nq = 0, vs = 0, vw = 0;
  const re = /<measuredValue index="(\d+)"><measuredValue>([\s\S]*?)<\/measuredValue><\/measuredValue>/g;
  for (let m; (m = re.exec(xml));) {
    const i = Number(m[1]);
    if (flowSet.has(i)) {
      const r = attr(m[2], /<vehicleFlowRate>(-?\d+)</);
      if (r != null && Number(r) >= 0) { q += Number(r); nq++; }
    } else if (speedSet.has(i)) {
      const sp = Number(attr(m[2], /<speed>(-?[\d.]+)</)), n = Number(attr(m[2], /numberOfInputValuesUsed="(\d+)"/) ?? 1);
      if (sp > 0 && n > 0) { vs += sp * n; vw += n; }
    }
  }
  return nq ? { id, q, v: vw ? Math.round(vs / vw) : null } : null;
}

/**
 * Meetpunt-aggregatie uit meerdere momentopnamen: samples = [{hour, weekend, v: {id: [q, v]}}].
 * Per punt: q = daggemiddelde uurintensiteit (elke meting gedeeld door de profielfactor van haar uur), qp = idem per tijdvak
 * (q x periodFactor), v = gemiddelde snelheid, n = aantal metingen. Gemeten tijdvakken (`measured`) staan apart.
 */
export function aggregateSamples(samples) {
  const acc = new Map();
  for (const s of samples) {
    const f = profileFactor(s.hour, s.weekend);
    for (const [id, [q, v]] of Object.entries(s.v)) {
      const a = acc.get(id) ?? { q: 0, n: 0, vs: 0, vn: 0, per: {} };
      a.q += q / f; a.n++;
      if (v) { a.vs += v; a.vn++; }
      if (!s.weekend) { const p = periodOf(s.hour), x = a.per[p] ?? { q: 0, n: 0 }; x.q += q; x.n++; a.per[p] = x; }
      acc.set(id, a);
    }
  }
  const out = {};
  for (const [id, a] of acc) {
    const q = a.q / a.n;
    out[id] = {
      q: Math.round(q), v: a.vn ? Math.round(a.vs / a.vn) : null, n: a.n,
      qp: Object.fromEntries(PERIODS.map((p) => [p, Math.round(q * periodFactor(p))])),
      measured: Object.fromEntries(Object.entries(a.per).map(([p, x]) => [p, Math.round(x.q / x.n)])),
    };
  }
  return out;
}

/** Kijkrichting (eenheidsvector in x = oost, z = zuid) uit NDW-measurementSide; null bij onbekend/rondgaand. */
const COMPASS = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
export function sideVector(side) {
  if (!side) return null;
  const parts = side.toLowerCase().match(/north|south|east|west/g);
  if (!parts) return null;
  const v = [0, 0];
  for (const p of parts) { v[0] += COMPASS[p][0]; v[1] += COMPASS[p][1]; }
  const l = Math.hypot(v[0], v[1]);
  return l ? [v[0] / l, v[1] / l] : null;
}

const MAX_MATCH = 25;      // m: verder dan dit van een weg = geen koppeling (snelweg buiten het speelgebied e.d.)
const MIN_ALIGN = 0.5;     // cos van de maximale hoek tussen kijkrichting en wegrichting
const ROAD_HW = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential']);

/** Dichtstbijzijnde punt van segment a-b bij p: {d, dx, dz} (d afstand, (dx, dz) eenheidsrichting van het segment). */
function nearestOnSegment(p, a, b) {
  const sx = b[0] - a[0], sz = b[1] - a[1], l2 = sx * sx + sz * sz;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sz) / l2)) : 0;
  const l = Math.sqrt(l2) || 1;
  return { d: Math.hypot(p[0] - (a[0] + t * sx), p[1] - (a[1] + t * sz)), dx: sx / l, dz: sz / l };
}

/**
 * Koppelt meetpunten ({x, z, side, ...}) aan de dichtstbijzijnde wegkant (autoweg) van de graaf waarvan de rijrichting bij
 * de kijkrichting past. Geeft [{site, edge, dist}] (alleen gekoppelde). Zonder bekende kijkrichting: niet koppelen.
 */
export function matchSites(sites, edges, maxDist = MAX_MATCH) {
  const out = [];
  // geschikte kanten met hun omhullende, één keer vooraf (zelfde volgorde; ligt de omhullende + bd naast het meetpunt,
  // dan valt elk segment ook af — de segmenttest hieronder blijft de beslissende)
  const cand = [];
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (e.kind !== 'road' || !ROAD_HW.has(e.hw) || (e.access ?? 'all') !== 'all') continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of e.points) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1]; }
    cand.push({ i, minX, maxX, minZ, maxZ });
  }
  for (const site of sites) {
    const dir = site.dir ?? sideVector(site.side);
    if (!dir) continue;
    let best = -1, bd = maxDist;
    for (const c of cand) {
      if (c.minX - bd > site.x || c.maxX + bd < site.x || c.minZ - bd > site.z || c.maxZ + bd < site.z) continue;
      const i = c.i, pts = edges[i].points;
      for (let j = 0; j + 1 < pts.length; j++) {
        const a = pts[j], b = pts[j + 1];
        if (Math.min(a[0], b[0]) - bd > site.x || Math.max(a[0], b[0]) + bd < site.x || Math.min(a[1], b[1]) - bd > site.z || Math.max(a[1], b[1]) + bd < site.z) continue;
        const s = nearestOnSegment([site.x, site.z], a, b);
        if (s.d < bd && s.dx * dir[0] + s.dz * dir[1] >= MIN_ALIGN) { bd = s.d; best = i; }
      }
    }
    if (best >= 0) out.push({ site, edge: best, dist: bd });
  }
  return out;
}

/** Grenzen van het gewicht ten opzichte van de klassenorm (voorkomt dat één rare meting een straat leeg of vol zet). */
export const WEIGHT_RANGE = [0.6, 3];
/**
 * Relatief gewicht (autodichtheid) per wegkant uit de gekoppelde meetpunten. Eerst de dichtheid k = q / v (voertuigen per km
 * per rijrichting, Little) tegenover de dichtheid die CAR_SPACING voor die wegklasse aanneemt, dan genormeerd op de mediaan
 * over alle gekoppelde punten (het totaal aantal auto's blijft ~gelijk; alleen de verdeling verschuift). Wegkanten zonder punt
 * erven het gemiddelde van de gekoppelde kanten van dezelfde weg (`nameOf`) en richting; de rest blijft 1.
 *
 * @returns {{weights: Float32Array, matched: {site, edge, dist, k, w}[], inherited: number}}
 */
export function edgeWeights(edges, matches, spacing, { nameOf = () => null, defaultSpeed = 40, range = WEIGHT_RANGE } = {}) {
  const raw = matches.map((m) => {
    const hw = edges[m.edge].hw, v = Math.max(15, m.site.v ?? defaultSpeed);
    const k = (m.site.q ?? 0) / v;                         // veh/km, één rijrichting
    const k0 = 1000 / (spacing[hw] ?? 30);
    return { ...m, k, ratio: k / k0 };
  }).filter((m) => m.ratio > 0);
  const weights = new Float32Array(edges.length).fill(1);
  if (!raw.length) return { weights, matched: [], inherited: 0 };
  const sorted = raw.map((m) => m.ratio).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const clamp = (w) => Math.min(range[1], Math.max(range[0], w));
  // meerdere punten op één kant: gemiddelde
  const byEdge = new Map();
  for (const m of raw) { m.w = clamp(m.ratio / median); const l = byEdge.get(m.edge) ?? []; l.push(m.w); byEdge.set(m.edge, l); }
  for (const [e, l] of byEdge) weights[e] = l.reduce((s, v) => s + v, 0) / l.length;
  // erven: kanten met dezelfde wegnaam nemen het afstandsgewogen gemiddelde (1/d²) van de gekoppelde kanten van die weg over,
  // zodat een weg die langs zijn lengte rustiger wordt (Hoendiep richting Hoogkerk) geleidelijk meeloopt
  const mid = (e) => e.points[Math.floor(e.points.length / 2)];
  const perName = new Map();
  for (const [e, l] of byEdge) {
    const name = nameOf(edges[e]); if (!name) continue;
    const [x, z] = mid(edges[e]), list = perName.get(name) ?? [];
    list.push({ x, z, w: l.reduce((a, v) => a + v, 0) / l.length }); perName.set(name, list);
  }
  let inherited = 0;
  edges.forEach((e, i) => {
    if (byEdge.has(i) || e.kind !== 'road') return;
    const name = nameOf(e), list = name && perName.get(name);
    if (!list) return;
    const [x, z] = mid(e);
    let sw = 0, sd = 0;
    for (const p of list) { const d2 = Math.max(400, (p.x - x) ** 2 + (p.z - z) ** 2); sw += p.w / d2; sd += 1 / d2; }
    weights[i] = sw / sd; inherited++;
  });
  return { weights, matched: raw, inherited };
}

/**
 * Gewichten per wegkant uit het afgeleide bestand (public/ndw-intensiteit.json): koppelen + ijken, met de wegnaam uit `roads`
 * (edge.ri) voor het overnemen langs dezelfde weg. Geeft null zonder bruikbare data (dan blijft de verdeling ongewijzigd).
 */
export function flowWeightsFor(graph, roads, data, spacing, opts = {}) {
  if (!data?.sites?.length) return null;
  const matches = matchSites(data.sites, graph.edges);
  if (!matches.length) return null;
  const r = edgeWeights(graph.edges, matches, spacing, { nameOf: (e) => roads[e.ri]?.name ?? null, ...opts });
  return r.matched.length ? r : null;
}
