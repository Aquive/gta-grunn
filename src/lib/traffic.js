// Verkeerssimulatie (pure, geen three): auto's (waarvan ~12 % taxi) en fietsers over de wegengraaf, bussen over hun route.
// Wordt in de vaste stap van main.js aangeroepen: step(dt, player).
// Toegang (zie access.js): auto's alleen op 'all' en heel soms als bestemmingsverkeer een 'dest'-straat in en terug;
// taxi's ook op psv-busbanen (niet op bus-only) en taxi-wegen. Beide blijven binnen een sterk samenhangende component (≥ 300 m) van hun deelgraaf.
// Afslagverboden (graph.turns: OSM-restricties + VCP-knippen, zie turnRestrictions.js) gelden voor auto's en taxi's;
// de kern is daarom per klasse op de lijngraaf berekend (strongCoreTurns), zodat een verbod nooit tot vastlopen leidt.
import { pointAlong, cumulative, offsetPolyline, strongCoreTurns } from './roadGraph.js';
import { startKnock, stepKnock, knockDirection, KNOCK_TIME } from './knockdown.js';
import { turnAllowed } from './turnRestrictions.js';
import { isTaxi } from './taxi.js';
import { MODEL_DIMS, carModelFor, drivingStyle } from './carModels.js';
import { laneOffset } from './laneOffset.js';
import { bendPath, roundCorners, scanKerbs, densify, busProfile } from './carriageway.js';
import { createNearPool, boxOfPoints } from './nearPool.js';
import { rectIntersectsPolygon, distToSegment } from './polygon.js';
import { BUS_FRONT_DOOR } from './busDims.js';
import { boardingPlan } from './busBoarding.js';
import { junctionNodes, clearStop } from './busStopClear.js';
import { approachesFromRight, mustStopForSignal, turnIndicator } from './trafficSignals.js';
import { gateAhead } from './bridgeOpenings.js';
import { isVan, isCourier, VAN_DIMS, VAN_DWELL, COURIER_DWELL, SHOP_COOLDOWN, SHOP_RADIUS } from './bezorgers.js';

export const SPEC = {
  car: { speed: 8, accel: 2.5, length: 4.2, width: 1.8 },
  bus: { speed: 7, accel: 1.5, length: 12, width: 2.5 },
  bike: { speed: 4.5, accel: 1.5, length: 1.8, width: 0.6 },
};
export const BRAKE = 6;            // m/s²
export const DESPAWN = 450;        // m van de speler
export const RESPAWN = [150, 400]; // m van de speler
export const HIDDEN_ANGLE = (70 * Math.PI) / 180;
export const STUN = 2;             // s stilstand na een aanrijding
const BIKE_ROAD_SHIFT = 0.9;       // fietser op de rijbaan: extra naar rechts
const BUS_AVG_SPEED = 5; // m/s gemiddeld incl. haltes (voor de keertijd)
/**
 * Keertijd (s) aan het routeeinde, zodat een route niet vaker bussen langs stuurt dan de dienstregeling (`perHour` ritten/u
 * voor deze richting). Routes zijn tot het speelgebied geknipt (~2 km), dus zonder keertijd rijdt één bus 10x per uur heen en
 * weer en staan er in de binnenstad tientallen bussen per uur op dezelfde as. Onbekende frequentie: geen keertijd.
 */
export function busLayover(perHour, count, length) {
  if (!(perHour > 0)) return 0;
  return Math.max(0, Math.round(3600 * count / perHour - length / BUS_AVG_SPEED));
}
const BUS_SPACING = 40; // m: minimale onderlinge afstand van twee bussen op dezelfde lijn bij het plaatsen
const STOP_RADIUS = 12, GTFS_STOP_RADIUS = 20;
export const TAXI_DWELL = 5;       // s stilstand bij een standplaats
const TAXI_STAND_RADIUS = 25, TAXI_COOLDOWN = 90, KERB = 0.6;
/**
 * Wegklasse -> minimale gemiddelde afstand (m) per auto op één rijrichting bij het neerzetten. Rustige straten krijgen
 * zo een lage capaciteit; in een klein dorpsnet (Hoogkerk) blijven er dan weinig auto's over in plaats van alle 110.
 */
export const CAR_SPACING = { motorway: 20, trunk: 20, primary: 25, secondary: 50, tertiary: 110, unclassified: 130, residential: 150, living_street: 300, service: 220 };
export const CAR_SPACING_DEFAULT = 30; // onbekende klasse (o.a. testnetten)
/** Hoeveel auto's er op een wegkant mogen worden neergezet (minstens 1). `weight`: NDW-ijking van de drukte (lib/ndwIntensity.js), 1 = norm van de wegklasse. */
export function edgeCapacity(edge, weight = 1) {
  return Math.max(1, Math.floor(edge.length * weight / (CAR_SPACING[edge.hw] ?? CAR_SPACING_DEFAULT)));
}
export const CAP_FILL = 0.4;   // aandeel van de wegcapaciteit rond de speler dat met auto's gevuld mag zijn
export const MIN_BUDGET = 8;   // altijd minstens zoveel auto's actief (kleine dorpjes zijn niet uitgestorven)
/** Aantal actieve auto's dat een net met totale capaciteit `cap` (auto's) aankan. */
export const carBudget = (cap, max = Infinity) => Math.min(max, Math.max(MIN_BUDGET, Math.round(cap * CAP_FILL)));
export const DEST_CHANCE = 0.05;   // kans dat een auto een bestemmingsverkeer-straat in (en weer uit) rijdt
const PLAYER = { length: 4.2, width: 1.9 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const headingOf = (dx, dz) => Math.atan2(dx, -dz);

/** Schrijft de hoeken van een rechthoek in `ring` (bestaande [x, z]-paren), zelfde volgorde als carCorners. */
function cornersInto(ring, x, z, heading, length, width) {
  const hl = length / 2, hw = width / 2;
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const rx = Math.cos(heading), rz = Math.sin(heading);
  const set = (p, f, r) => { p[0] = x + fx * f + rx * r; p[1] = z + fz * f + rz * r; };
  set(ring[0], hl, -hw); set(ring[1], hl, hw); set(ring[2], -hl, hw); set(ring[3], -hl, -hw);
  if (ring.length > 4) { ring[4][0] = ring[0][0]; ring[4][1] = ring[0][1]; }
  return ring;
}
const newRing = (n) => Array.from({ length: n }, () => [0, 0]);

/** Lengte/breedte van een agent: per carrosserie (a.len/a.wid) of de soortmaat uit SPEC. */
const lenOf = (a) => a.len ?? SPEC[a.kind].length;
const widOf = (a) => a.wid ?? SPEC[a.kind].width;
/** Vaste rijstijl voor bussen (dienstregeling) en fietsers (geen variatie). */
const FIXED_STYLE = { name: 'normaal', speed: 1, accel: 1, headway: 1.2, minGap: 2 };

/** Rechthoek (4 hoeken + sluitpunt) van een agent, zelfde volgorde als carCorners. */
export function agentRing(a, ring = newRing(5)) {
  cornersInto(ring, a.x, a.z, a.heading, lenOf(a), widOf(a));
  ring.agent = a;
  return ring;
}

/**
 * @param {{nodes, edges, out}} graph  uit buildRoadGraph
 * classDensity: auto's per wegklasse/netlengte begrenzen (capaciteit + autobudget); false = oude, vlakke verdeling.
 * flowWeights: Float32Array per wegkant (lib/ndwIntensity.js edgeWeights) met de relatieve drukte uit NDW-intensiteiten:
 *   schaalt de capaciteit van de kant, de kans om er auto's neer te zetten en de kans dat een auto die kant kiest. Het
 *   totaal aantal auto's (cars/autobudget) verandert niet, alleen de verdeling. Zonder: gelijk aan weight 1 overal.
 * @param {{cars?, bikes?, buses?: {points, stops?}[], stops?: ([x,z]|{x,z})[], rng?, center?: {x,z,heading?}|null}} opts
 */
export function createTraffic(graph, { cars = 110, bikes = 80, buses = [], stops = [], signals = [], rng = mulberry32(40), center = { x: 0, z: 0 }, taxiStands = [], shops = [], bezorgers = false, pinTaxi = null, classDensity = true, flowWeights = null } = {}) {
  const { edges, out } = graph;
  const roadAt = graph.roadAt ?? null; // BGT-rijbaantest (roadGraph.js): bochtpaden en buslijnen blijven binnen de rijbaan
  const wOf = flowWeights ? (e) => flowWeights[e] : () => 1;
  const wMax = flowWeights ? Math.max(1, ...flowWeights) : 1;
  const capOf = (e) => edgeCapacity(edges[e], wOf(e));
  const acc = (e) => e.access ?? 'all';
  const allowed = {
    car: (e) => e.kind === 'road' && acc(e) === 'all',
    taxi: (e) => e.kind === 'road' && (acc(e) === 'all' || acc(e) === 'psv' || acc(e) === 'taxi'), // niet op bus-only
    // fietsers volgen de eenrichting, behalve waar oneway:bicycle=no (e.bikeContra)
    bike: (e) => e.kind === 'cycleway' || (e.kind === 'road' && e.hw !== 'service' && e.hw !== 'busway' && (!e.contra || !!e.bikeContra)),
  };
  // Kern per soort: sterk samenhangende componenten (≥ 300 m), zodat niemand een fuik of afgesloten stukje in rijdt.
  // Afslag a → b mag als hij niet verboden is én b geen fuik is: na een via-weg-verbod (a → b → c) moet er vanaf b nog
  // een toegestaan vervolg zijn. Twee rondes: eerst vervolgen op de hele deelgraaf, daarna alleen binnen de kern.
  const turnPair = (cls, pool) => (a, b) => {
    if (!turnAllowed(graph, cls, a, b)) return false;
    if (!graph.turns?.triple.has(b)) return true;
    return out[edges[b].to].some((c) => pool(c) && turnAllowed(graph, cls, b, c, a));
  };
  const coreFor = (cls) => {
    const first = strongCoreTurns(graph, allowed[cls], turnPair(cls, (c) => allowed[cls](edges[c])));
    if (!graph.turns?.triple.size) return { core: first, turn: turnPair(cls, (c) => first[c]) };
    const second = strongCoreTurns(graph, allowed[cls], turnPair(cls, (c) => first[c]));
    return { core: second, turn: turnPair(cls, (c) => second[c]) };
  };
  const carCore = coreFor('car'), taxiCore = coreFor('taxi');
  const core = { car: carCore.core, taxi: taxiCore.core };
  /** Afslag a → b toegestaan voor klasse cls (verboden + via-weg-fuiken; fietsers volgen geen afslagverboden). */
  const turnFn = { car: carCore.turn, taxi: taxiCore.turn, bike: () => true };
  const spawnable = {
    car: edges.map((e, i) => i).filter((i) => core.car[i] && edges[i].hw !== 'service' && edges[i].length > 8),
    taxi: edges.map((e, i) => i).filter((i) => core.taxi[i] && edges[i].hw !== 'service' && edges[i].length > 8),
    bike: edges.map((e, i) => i).filter((i) => allowed.bike(edges[i]) && edges[i].length > 4),
  };
  // Spawnpool per soort rond de speler: wegkanten binnen RESPAWN[1] + 150 m (cityTiles/nearPool.js)
  const nearPool = Object.fromEntries(Object.entries(spawnable).map(([k, pool]) =>
    [k, createNearPool(pool, (i) => boxOfPoints(edges[i].points), { radius: RESPAWN[1] + 150 })]));
  // Tegenrichting per kant (zelfde wegstuk, omgekeerde knopen), voor het keren na bestemmingsverkeer.
  const rev = new Int32Array(edges.length).fill(-1);
  { const bySeg = new Map(); edges.forEach((e, i) => { const l = bySeg.get(e.seg); if (l) l.push(i); else bySeg.set(e.seg, [i]); });
    for (const l of bySeg.values()) for (const i of l) for (const j of l) if (i !== j && edges[i].from === edges[j].to && edges[i].to === edges[j].from) rev[i] = j; }
  // Standplaatsen: per taxikant de positie t van de dichtstbijzijnde standplaats binnen 25 m.
  const standAt = new Float64Array(edges.length).fill(-1);
  if (taxiStands.length) {
    edges.forEach((e, i) => {
      if (!core.taxi[i] || e.length < 8) return;
      let bd = TAXI_STAND_RADIUS;
      const box = polylineBox(e.points);
      for (const st of taxiStands) {
        if (!nearBox(box, st.x, st.z, bd)) continue; // verder dan bd langs x of z: pr.d < bd kan niet (exact gelijk, alleen sneller)
        const pr = projectOnto(e.points, e.cum, [st.x, st.z]);
        if (pr.d < bd && pr.t > 3 && pr.t < e.length - 3) { bd = pr.d; standAt[i] = pr.t; }
      }
    });
  }

  // Winkels (BAG-panden met winkelfunctie): per kant de positie t van de dichtstbijzijnde winkel binnen SHOP_RADIUS m, voor
  // bezorgbusjes (auto-kanten) en fietskoeriers (fietskanten); zelfde methode als de taxistandplaatsen.
  const shopAtCar = new Float64Array(edges.length).fill(-1), shopAtBike = new Float64Array(edges.length).fill(-1);
  if (shops.length) {
    edges.forEach((e, i) => {
      if (e.length < 8) return;
      const car = core.car[i], bike = allowed.bike(e);
      if (!car && !bike) return;
      let bd = SHOP_RADIUS;
      const box = polylineBox(e.points);
      for (const st of shops) {
        if (!nearBox(box, st.x, st.z, bd)) continue; // zie de standplaatsen: alle panden × alle kanten kostte ~1 s bij het laden
        const pr = projectOnto(e.points, e.cum, [st.x, st.z]);
        if (pr.d < bd && pr.t > 3 && pr.t < e.length - 3) { bd = pr.d; if (car) shopAtCar[i] = pr.t; if (bike) shopAtBike[i] = pr.t; }
      }
    });
  }

  // Een signaal geldt voor kanten die binnen 14 m vóór het OSM-verkeerslicht eindigen.
  const signalAt = new Uint8Array(edges.length);
  if (signals.length) {
    edges.forEach((edge, i) => {
      if (edge.kind !== 'road') return;
      const end = edge.points.at(-1);
      signalAt[i] = signals.some((s) => Math.hypot(end[0] - s.x, end[1] - s.z) <= 14) ? 1 : 0;
    });
  }

  // buslijn: dezelfde rijstrookregel als de dichtstbijzijnde weg (eenmalig bij het opzetten)
  const roadBoxes = edges.filter((e) => e.kind === 'road').map((e) => ({ e }));
  // `dir`: rijrichting van de route; alleen kanten in dezelfde richting tellen (de ligging links/rechts verschilt per richting)
  // Alleen de uitkomst binnen BUS_LANE_REACH telt; daarom volstaan de segmenten uit een rooster rond p, in de
  // oorspronkelijke volgorde bekeken (gelijke afstanden op knopen: de eerste wint, net als zonder rooster).
  const BUS_LANE_REACH = 12, CELL = 32;
  const segList = [], segGrid = new Map();
  for (const { e } of roadBoxes) {
    for (let i = 0; i + 1 < e.points.length; i++) {
      const a = e.points[i], b = e.points[i + 1], idx = segList.length;
      segList.push({ e, i, a, b });
      for (let cx = Math.floor(Math.min(a[0], b[0]) / CELL); cx <= Math.floor(Math.max(a[0], b[0]) / CELL); cx++)
        for (let cz = Math.floor(Math.min(a[1], b[1]) / CELL); cz <= Math.floor(Math.max(a[1], b[1]) / CELL); cz++) {
          const k = (cx + 32768) * 65536 + (cz + 32768); let l = segGrid.get(k); if (!l) segGrid.set(k, (l = [])); l.push(idx);
        }
    }
  }
  const busLane = (p, dir) => {
    let best = null, bi = 0, bd = Infinity;
    const r = BUS_LANE_REACH + 1, cand = [];
    for (let cx = Math.floor((p[0] - r) / CELL); cx <= Math.floor((p[0] + r) / CELL); cx++)
      for (let cz = Math.floor((p[1] - r) / CELL); cz <= Math.floor((p[1] + r) / CELL); cz++) {
        const l = segGrid.get((cx + 32768) * 65536 + (cz + 32768));
        if (l) for (let q = 0; q < l.length; q++) cand.push(l[q]);
      }
    cand.sort((x, y) => x - y); // oplopend, dubbelen (segment in meer cellen) hieronder overgeslagen
    for (let c = 0; c < cand.length; c++) {
      const idx = cand[c];
      if (c > 0 && idx === cand[c - 1]) continue;
      const { e, i, a, b } = segList[idx];
      if (dir && (b[0] - a[0]) * dir[0] + (b[1] - a[1]) * dir[1] <= 0) continue;
      const d = distToSegment(p, a, b);
      if (d < bd) { bd = d; best = e; bi = i; }
    }
    if (!best || bd >= BUS_LANE_REACH) return laneOffset(6, false);
    return best.off ? best.off[bi] : laneOffset(best.width, best.oneway); // off: rijstrook binnen de BGT-rijbaan (roadGraph.js)
  };
  const junctions = buses.length ? junctionNodes(graph) : [];
  const routes = buses.filter((r) => r.points.length >= 2).map((r) => {
    // Bus (2,55 m, 12 m lang): eigen ligging; de autoligging per routepunt, daarna minstens BUS_CLEARANCE van de rijbaanrand
    // en de hoeken afgerond met bochtbogen binnen de rijbaan (alleen met graph.roadAt).
    const base = roadAt ? densify(r.points) : r.points;
    let offs = base.map((p, i) => {
      const q = base[Math.min(i + 1, base.length - 1)], o = base[Math.max(i - 1, 0)];
      const l = Math.hypot(q[0] - o[0], q[1] - o[1]);
      return busLane(p, l > 0 ? [(q[0] - o[0]) / l, (q[1] - o[1]) / l] : null);
    });
    if (roadAt) offs = busProfile(scanKerbs(base, roadAt), offs);
    let points = offsetPolyline(base, offs);
    if (roadAt) points = roundCorners(points, roadAt);
    const cum = cumulative(points);
    // near = buiten de bbox van de route + radius kan een halte nooit binnen radius liggen: overslaan geeft exact dezelfde haltes,
    // maar scheelt ~1 s bij het laden (alle haltes van de stad × alle routes × alle punten, gemeten in fix-lv-streaming)
    const box = polylineBox(points);
    const near = (p, radius) => nearBox(box, Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z, radius);
    const proj = (list, radius) => list.filter((p) => near(p, radius)).map((p) => projectOnto(points, cum, Array.isArray(p) ? p : [p.x, p.z])).filter((s) => s.d <= radius).map((s) => s.t);
    // OSM-/abri-haltes langs de route en de GTFS-haltes van de lijn (eigen richting, dus de goede straatkant); haltes < 15 m na elkaar tellen als één
    const stopAt = [...proj([...(r.stops ?? []), ...stops].filter((p) => near(p, STOP_RADIUS) && (!p.shelter || onRightOf(points, p))), STOP_RADIUS), ...proj(r.gtfsStops ?? [], GTFS_STOP_RADIUS)]
      .sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] >= 15)
      .map((t) => clearStop(points, cum, Math.max(0, t - BUS_FRONT_DOOR), junctions)).sort((a, b) => a - b); // niet op een kruispuntvlak (lib/busStopClear.js); bus-t = midden van de bus: de voordeur (BUS_FRONT_DOOR m voor het midden) komt bij het hokje/de paal te staan
    const count = Math.max(1, r.count ?? 1), length = cum.at(-1);
    return { ref: r.ref ?? null, label: r.label ?? null, points, cum, length, stops: stopAt, count, perHour: r.perHour, layover: busLayover(r.perHour, count, length) };
  });

  const agents = [];
  // center: null → plaatsen bij de eerste step(), rond de speler
  let player0 = center ? { x: center.x, z: center.z, heading: center.heading ?? 0 } : null;
  let id = 0;
  const make = (kind) => { const myId = id++; return { id: myId, kind, taxi: kind === 'car' && isTaxi(myId), van: bezorgers && kind === 'car' && !isTaxi(myId) && isVan(myId), courier: bezorgers && kind === 'bike' && isCourier(myId), x: 0, z: 0, heading: 0, speed: 0, edge: -1, t: 0, target: -1, route: -1,
    prevX: 0, prevZ: 0, prevHeading: 0, stun: 0, lat: 0, ox: 0, oz: 0, wait: 0, ghost: 0, dwell: 0, dwellTotal: 0, board: 0, alight: 0, nextStop: 0, retry: 0, pendingShift: 0,
    cntEdge: -1, pe: -1, layover: 0, excursion: 0, standT: -1, standCool: 0, standVisits: 0, pinned: false, indicator: 0, braking: false, removed: false, ...look(kind, myId) }; };
  /** Carrosserie (maten) en rijstijl per agent, deterministisch op id (lib/carModels.js). */
  function look(kind, myId) {
    if (kind !== 'car') return { style: FIXED_STYLE };
    if (bezorgers && !isTaxi(myId) && isVan(myId)) return { model: 'transporter', len: VAN_DIMS.length, wid: VAN_DIMS.width, style: drivingStyle(myId, 'mpv') }; // bezorgbusje (lib/bezorgers.js)
    const model = carModelFor(myId, isTaxi(myId));
    return { model, len: MODEL_DIMS[model].length, wid: MODEL_DIMS[model].width, style: drivingStyle(myId, model) };
  }
  for (let i = 0; i < cars; i++) agents.push(make('car'));
  for (let i = 0; i < bikes; i++) agents.push(make('bike'));
  // bussen per route (count uit de GTFS-frequentie), om en om per ronde: bij lage dichtheid (nacht) houdt elke lijn zijn eerste bus
  for (let k = 0, any = true; any; k++) { any = false; routes.forEach((r, i) => { if (k < r.count) { const a = make('bus'); a.route = i; agents.push(a); any = true; } }); }

  /** Voertuigklasse voor toegang: 'car' | 'taxi' | 'bike' (bussen rijden hun route). */
  const clsOf = (a) => (a.taxi ? 'taxi' : a.kind);

  const nextCache = { car: new Map(), taxi: new Map(), bike: new Map() };
  const destCache = new Map();
  /** Volgende kant na e; `prev` = de kant vóór e (voor afslagverboden via een tussenstuk), -1 als onbekend. */
  function chooseNext(a, e, prev = -1) {
    const cls = clsOf(a);
    if (a.excursion) { a.excursion = 0; return rev[e]; } // bestemming bereikt: keren en terug naar de kern
    let cands = nextCache[cls].get(e);
    if (!cands) { cands = candidates(cls, e); nextCache[cls].set(e, cands); }
    if (cls !== 'bike') {
      // bestemmingsverkeer: lage kans, en alleen een tweerichtingsstraat in die vanaf hier terug kan (met toegestane
      // afslag erin, keren aan het eind en een vervolg in de kern bij terugkomst): nooit erdoorheen
      const key = cls === 'taxi' ? -1 - e : e;
      let dest = destCache.get(key);
      if (!dest) {
        dest = out[edges[e].to].filter((n) => edges[n].kind === 'road' && acc(edges[n]) === 'dest' && rev[n] >= 0 && edges[n].seg !== edges[e].seg
          && turnFn[cls](e, n) && turnAllowed(graph, cls, n, rev[n], e) && out[edges[n].from].some((m) => core[cls][m] && turnAllowed(graph, cls, rev[n], m, n)));
        destCache.set(key, dest);
      }
      if (dest.length && rng() < DEST_CHANCE) { a.excursion = 1; return dest[Math.floor(rng() * dest.length)]; }
    }
    if (!cands.length) return -1;
    if (prev >= 0 && cls !== 'bike' && graph.turns?.triple.has(e)) { // verbod over een tussenstuk (via-weg)
      const okc = cands.filter((n) => turnAllowed(graph, cls, e, n, prev));
      if (okc.length) cands = okc;
    }
    if (flowWeights && cls !== 'bike' && cands.length > 1) { // drukkere wegen trekken meer verkeer (NDW-ijking)
      let total = 0;
      for (const n of cands) total += wOf(n);
      let r = rng() * total;
      for (const n of cands) { r -= wOf(n); if (r < 0) return n; }
      return cands.at(-1);
    }
    return cands[Math.floor(rng() * cands.length)];
  }

  function candidates(cls, e) {
    const cur = edges[e];
    const turn = (n) => turnFn[cls](e, n);
    let opts = cls === 'bike' ? [] : out[cur.to].filter((n) => core[cls][n] && turn(n));
    if (!opts.length) opts = out[cur.to].filter((n) => allowed[cls](edges[n]) && turn(n)); // buiten de kern (bv. fietsers): gewone regels
    let cands = opts.filter((n) => edges[n].seg !== cur.seg);
    if (cls !== 'bike' && cands.some((n) => edges[n].hw !== 'service')) cands = cands.filter((n) => edges[n].hw !== 'service');
    if (!cands.length) cands = opts; // doodlopend: keren
    return cands;
  }

  /** Taxi op een nieuwe kant: af en toe (om de andere keer) stoppen bij een standplaats op deze kant; bezorgbusje/koerier: bij een winkel. */
  function enterStand(a) {
    a.standT = -1;
    const at = a.taxi ? standAt : a.van ? shopAtCar : a.courier ? shopAtBike : null;
    if (!at || a.standCool > 0 || at[a.edge] < 0) return;
    if ((a.id + a.standVisits++) % 2 === 0) a.standT = at[a.edge];
  }

  const P = { x: 0, z: 0, dx: 0, dz: 0 }; // scratch: pointAlong-resultaat
  // Bochtpad op een kruispunt: Bezier-boog tussen de rijstrook op d m voor het eind van de oude kant en d m na het begin
  // van de volgende (binnen de BGT-rijbaan als graph.roadAt er is). null = recht door / keer / past niet: oude naadmethode.
  const CONN_D = [6, 3.5, 2];
  const connCache = new Map();
  const tangentAt = (e, s, out) => { pointAlong(e.points, e.cum, s, out); return [out.dx, out.dz]; };
  function connector(from, to) {
    const key = from * edges.length + to;
    let c = connCache.get(key);
    if (c !== undefined) return c;
    c = null;
    const eo = edges[from], en = edges[to];
    const q = { x: 0, z: 0, dx: 0, dz: 0 };
    const endO = eo.points.at(-1), startN = en.points[0];
    const t0e = tangentAt(eo, eo.length, q), t2s = tangentAt(en, 0, q);
    const straight = t0e[0] * t2s[0] + t0e[1] * t2s[1] > 0.996 && Math.hypot(endO[0] - startN[0], endO[1] - startN[1]) < 0.2;
    if (!straight && eo.kind === 'road' && en.kind === 'road') {
      for (const dm of CONN_D) {
        const d = Math.min(dm, eo.length * 0.45, en.length * 0.45);
        if (d < 1) continue;
        const pa = pointAlong(eo.points, eo.cum, eo.length - d, { x: 0, z: 0, dx: 0, dz: 0 }), pb = pointAlong(en.points, en.cum, d, { x: 0, z: 0, dx: 0, dz: 0 });
        const path = bendPath([pa.x, pa.z], [pa.dx, pa.dz], [pb.x, pb.z], [pb.dx, pb.dz], roadAt);
        if (!path) break;
        if (!c || path.bad < c.bad) c = { ...path, d };
        if (!path.bad) break;
      }
    }
    connCache.set(key, c);
    return c;
  }
  const CQ = { x: 0, z: 0, dx: 0, dz: 0 };
  function rawPos(a) {
    if (a.kind === 'bus') {
      const r = routes[a.route];
      return pointAlong(r.points, r.cum, a.t, P);
    }
    const e = edges[a.edge];
    if (a.kind === 'car' || a.kind === 'bike') {
      let q = null;
      if (a.target >= 0 && a.t > e.length - 6.001) {
        const c = connector(a.edge, a.target);
        if (c && a.t > e.length - c.d) q = pointAlong(c.pts, c.cum, c.length * (a.t - (e.length - c.d)) / (2 * c.d), CQ);
      } else if (a.pe >= 0 && a.t < 6.001) {
        const c = connector(a.pe, a.edge);
        if (c && a.t < c.d) q = pointAlong(c.pts, c.cum, c.length * (0.5 + a.t / (2 * c.d)), CQ);
      }
      if (q) {
        if (a.kind === 'bike') { q.x += -q.dz * BIKE_ROAD_SHIFT; q.z += q.dx * BIKE_ROAD_SHIFT; }
        return q;
      }
    }
    const p = pointAlong(e.points, e.cum, a.t, P);
    if (a.kind === 'bike' && e.kind === 'road') { p.x += -p.dz * BIKE_ROAD_SHIFT; p.z += p.dx * BIKE_ROAD_SHIFT; }
    return p;
  }

  function place(a) {
    const p = rawPos(a);
    a.x = p.x - p.dz * a.lat + a.ox;
    a.z = p.z + p.dx * a.lat + a.oz;
    return p;
  }

  const outOfView = (px, pz, player) => {
    const dx = px - player.x, dz = pz - player.z;
    const ang = Math.abs(wrap(headingOf(dx, dz) - player.heading));
    return ang > HIDDEN_ANGLE;
  };

  /** Zit wegkant e al vol met auto's (capaciteit per wegklasse)? */
  function capped(a, e) {
    if (!classDensity) return false;
    return edgeCount[e] - (a.cntEdge === e ? 1 : 0) >= capOf(e);
  }

  // Aantal auto's per wegkant (geen fiets/bus, niet verwijderd), incrementeel bijgehouden: capped() is O(1) i.p.v. O(agents).
  const edgeCount = new Int32Array(edges.length);
  /** Brengt de telling van agent a in lijn met zijn huidige edge/removed-status. */
  function syncCount(a) {
    const want = a.kind !== 'bike' && a.kind !== 'bus' && !a.removed && a.edge >= 0 ? a.edge : -1;
    if (a.cntEdge === want) return;
    if (a.cntEdge >= 0) edgeCount[a.cntEdge]--;
    if (want >= 0) edgeCount[want]++;
    a.cntEdge = want;
  }

  // Ruimtelijk raster (cellen van SPAWN_GAP m) van de wegagenten voor de spreidingscontrole in relocate: O(1) i.p.v. O(agents) per poging.
  // Per stap eenmaal opnieuw opgebouwd bij de eerste verplaatsing; tijdens de stap komen verplaatste agenten erbij.
  const SPAWN_GAP = 10;
  const spawnGrid = new Map();
  let gridStep = -1, stepNo = 0;
  const cellKey = (x, z) => Math.floor(x / SPAWN_GAP) * 100003 + Math.floor(z / SPAWN_GAP);
  const gridAdd = (b) => { const k = cellKey(b.x, b.z); const l = spawnGrid.get(k); if (l) l.push(b); else spawnGrid.set(k, [b]); };
  /** Staat er binnen SPAWN_GAP m van (x, z) al een andere weg-agent (auto, fietser)? */
  function crowded(a, x, z) {
    if (gridStep !== stepNo) {
      spawnGrid.clear(); gridStep = stepNo;
      for (const b of agents) if (b.kind !== 'bus' && !b.removed && b.edge >= 0) gridAdd(b);
    }
    const cx = Math.floor(x / SPAWN_GAP), cz = Math.floor(z / SPAWN_GAP);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = spawnGrid.get((cx + i) * 100003 + cz + j);
      if (l) for (let n = 0; n < l.length; n++) { const b = l[n]; if (b !== a && !b.removed && b.edge >= 0 && Math.hypot(b.x - x, b.z - z) < SPAWN_GAP) return true; }
    }
    return false;
  }

  /** Zet een agent op een willekeurige plek op 150–400 m (initieel: 15–400 m, mag in beeld). */
  function relocate(a, player, initial = false) {
    const r = relocateRaw(a, player, initial);
    syncCount(a);
    return r;
  }
  function relocateRaw(a, player, initial) {
    const [lo, hi] = initial ? [15, RESPAWN[1]] : RESPAWN;
    const ok = (x, z) => {
      const d = Math.hypot(x - player.x, z - player.z);
      return d >= lo && d <= hi && (initial || outOfView(x, z, player));
    };
    let found = false;
    if (a.kind === 'bus') {
      const r = routes[a.route];
      for (let i = 0; i < 40 && !found; i++) {
        const t = rng() * r.length;
        const p = pointAlong(r.points, r.cum, t, P);
        if (ok(p.x, p.z) && !busList.some((b) => b !== a && b.route === a.route && !b.removed && Math.abs(b.t - t) < BUS_SPACING)) { a.t = t; found = true; }
      }
      if (!found && initial) { a.t = rng() * r.length; found = true; }
      if (found) a.nextStop = r.stops.findIndex((s) => s >= a.t);
    } else {
      const cls = clsOf(a), all = spawnable[cls];
      if (!all.length) return false;
      // alleen wegkanten rond de speler (Hoogkerk-uitbreiding); bij een klein net (bijna alles binnen bereik) de hele pool
      const near = nearPool[cls](player.x, player.z).idx;
      const pool = near.length && near.length < all.length / 2 ? near : all;
      for (let i = 0; i < 100 && !found; i++) {
        const e = pool[Math.floor(rng() * pool.length)];
        const t = edges[e].length * (0.1 + 0.8 * rng());
        const p = pointAlong(edges[e].points, edges[e].cum, t, P);
        if (!ok(p.x, p.z)) continue;
        if (crowded(a, p.x, p.z)) continue;
        if (flowWeights && cls !== 'bike' && rng() * wMax > wOf(e)) continue; // NDW-ijking: drukke wegen krijgen vaker een auto
        if (cls !== 'bike' && capped(a, e)) continue;
        a.edge = e; a.t = t; found = true;
      }
      if (!found && initial) {
        for (let i = 0; i < 40 && !found; i++) { // noodgreep: toch liefst een kant met ruimte
          const e = pool[Math.floor(rng() * pool.length)];
          if (cls === 'bike' || !capped(a, e)) { a.edge = e; a.t = edges[e].length / 2; found = true; }
        }
        if (!found && cls === 'bike') return false;
        if (!found) { a.removed = true; a.noRoom = true; a.noRoomT = 1 + rng() * 2; a.edge = -1; a.target = -1; return false; } // geen ruimte: wacht (uit de simulatie) tot er een plek is
      }
      if (found) { a.excursion = 0; a.target = chooseNext(a, a.edge); a.pe = -1; }
    }
    if (!found) return false;
    a.speed = SPEC[a.kind].speed * a.style.speed * 0.6;
    a.stun = a.lat = a.ox = a.oz = a.wait = a.ghost = a.dwell = 0; a.pe = -1; a.knock = null; a.tip = 0;
    if (a.kind !== 'bus') { a.standT = -1; enterStand(a); }
    const p = place(a);
    a.heading = headingOf(p.dx, p.dz);
    a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
    if (a.kind !== 'bus' && gridStep === stepNo) gridAdd(a);
    return true;
  }

  // Extra obstakels (cirkels {x, z, r}) die auto's en fietsers in hun volgafstand meenemen; setObstacles(fn) ververst ze per stap.
  let obstacles = [], obstacleFn = null;
  // Wachtlijnen (open brug, lib/bridgeOpenings.js gateAhead): remmen tot 2 m ervoor, zonder 'spook'-uitweg; setHolds(fn).
  let holds = [], holdFn = null;
  function holdAhead(a) {
    let d = Infinity;
    const fx = Math.sin(a.heading), fz = -Math.cos(a.heading);
    for (let i = 0; i < holds.length; i++) { const g = gateAhead(holds[i], a.x, a.z, fx, fz, 90); if (g < d) d = g; }
    return d - lenOf(a) / 2;
  }
  // Scratch voor gapAhead: geen objecten of closures per stap.
  let gap = Infinity, byAgent = false, byBus = false;
  function lookAt(a, fx, fz, ox, oz, len, wid, isAgent) {
    const dx = ox - a.x, dz = oz - a.z;
    const f = dx * fx + dz * fz;
    if (f <= 0 || f > 40) return;
    const l = Math.abs(dx * -fz + dz * fx);
    if (l > (widOf(a) + wid) / 2 + 0.4) return;
    const g = f - (lenOf(a) + len) / 2;
    if (g < gap) { gap = g; byAgent = isAgent; byBus = false; }
  }
  /**
   * Een bus (12 m) als vier ronde stukken van 3 m langs zijn as: één middelpunt mist een bus die schuin voor de auto staat
   * (afslaand, kruispunt) en laat de auto door zijn achterkant rijden.
   */
  const BUS_SLICES = [-4.5, -1.5, 1.5, 4.5];
  function lookAtBus(a, fx, fz, o) {
    const hx = Math.sin(o.heading), hz = -Math.cos(o.heading), w = widOf(o);
    const before = gap;
    for (let k = 0; k < BUS_SLICES.length; k++) lookAt(a, fx, fz, o.x + hx * BUS_SLICES[k], o.z + hz * BUS_SLICES[k], 3, w, true);
    // een bus die op zijn route rijdt of bij een halte staat laat auto's wachten (geen spookdoorgang); aan het routeeinde niet
    if (gap < before) byBus = a.kind !== 'bus' && o.t < routes[o.route].length - 1;
  }

  /** Vrije afstand vóór a (bumper tot bumper) tot een agent of de speler; resultaat in `gap` / `byAgent`. */
  function gapAhead(a, player) {
    const la = lenOf(a);
    gap = Infinity; byAgent = false; byBus = false;
    const ghost = a.ghost > 0;
    if (a.kind !== 'bus' && !ghost) {
      const here = buckets[a.edge];
      for (let i = 0; i < here.length; i++) {
        const o = here[i];
        if (o === a || o.t <= a.t) continue;
        const g = o.t - a.t - (la + lenOf(o)) / 2;
        if (g < gap) { gap = g; byAgent = true; }
      }
      if (a.target >= 0) {
        const rest = edges[a.edge].length - a.t;
        const next = buckets[a.target];
        for (let i = 0; i < next.length; i++) {
          const o = next[i];
          if (o === a) continue;
          const g = rest + o.t - (la + lenOf(o)) / 2;
          if (g < gap) { gap = g; byAgent = true; }
        }
      }
    }
    const fx = Math.sin(a.heading), fz = -Math.cos(a.heading);
    if (player) lookAt(a, fx, fz, player.x, player.z, player.tuning?.length ?? PLAYER.length, player.tuning?.width ?? PLAYER.width, false);
    if (!ghost) {
      const others = a.kind === 'bus' ? agents : busList;
      for (let i = 0; i < others.length; i++) {
        const o = others[i];
        if (o === a || o.removed || Math.abs(o.x - a.x) >= 46 || Math.abs(o.z - a.z) >= 46) continue;
        if (o.kind === 'bus') lookAtBus(a, fx, fz, o); else lookAt(a, fx, fz, o.x, o.z, lenOf(o), widOf(o), true);
      }
      // overige obstakels (paard, bierfiets): cirkels uit setObstacles, in de volgafstand zoals een bus (lang wachten)
      if (a.kind !== 'bus') {
        for (let i = 0; i < obstacles.length; i++) {
          const o = obstacles[i];
          if (Math.abs(o.x - a.x) >= 46 || Math.abs(o.z - a.z) >= 46) continue;
          const before = gap;
          lookAt(a, fx, fz, o.x, o.z, 2 * o.r, 2 * o.r, true);
          if (gap < before) byBus = true;
        }
      }
    }
  }

  // Persistente buckets per kant (in place geleegd), buslijst, botsrechthoeken.
  const buckets = edges.map(() => []);
  const used = [];
  const busList = agents.filter((a) => a.kind === 'bus');
  const playerRing = newRing(4);
  const rings = agents.map(() => newRing(5));
  const nearby = [];

  function mustYieldAtJunction(a, remaining) {
    if (!signals.length || signalAt[a.edge] || remaining > 12) return false;
    const nodeIndex = edges[a.edge].to;
    const node = graph.nodes[nodeIndex];
    for (const other of agents) {
      if (other === a || other.kind === 'bus' || other.edge < 0 || other.removed || edges[other.edge].to !== nodeIndex) continue;
      const otherRemaining = edges[other.edge].length - other.t;
      if (otherRemaining < -1 || otherRemaining > 12 || other.speed < 0.1) continue;
      if (approachesFromRight(a.heading, node.x, node.z, other.x, other.z)) return true;
    }
    return false;
  }

  let simulationTime = 0, lastRef = null, budgetT = 0, budget = Infinity, lifeAcc = 0, lifeWait = 0;
  function step(dt, player = null) {
    obstacles = obstacleFn ? obstacleFn() : obstacles;
    holds = holdFn ? holdFn() : holds;
    simulationTime += dt; stepNo++;
    if (!player0) {
      player0 = { x: player?.x ?? 0, z: player?.z ?? 0, heading: player?.heading ?? 0 };
      for (const a of agents) relocate(a, player0, true);
      pin();
    }
    const ref = player ?? player0;
    lastRef = ref;
    if (lifeDirty) {
      lifeAcc += dt; lifeWait -= dt;
      if (lifeWait <= 0) { applyLife(lifeAcc, ref); lifeAcc = 0; }
    }
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
      if (a.pendingShift) { a.lat += a.pendingShift; a.pendingShift = 0; place(a); }
    }

    // Aanrijding met de speler: stilstand 2 s en 0,3 m opzij (pas in de volgende stap, zodat de botsing nu nog raak is).
    if (player && !player.passenger) { // passagier (src/ov.js): zit in een bus, geen aanrijding met zijn eigen voertuig
      const pc = cornersInto(playerRing, player.x, player.z, player.heading, PLAYER.length, PLAYER.width);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (a.removed || Math.abs(a.x - player.x) > 12 || Math.abs(a.z - player.z) > 12) continue;
        if (!rectIntersectsPolygon(pc, agentRing(a, rings[i]))) continue;
        if (a.kind === 'bike' && (player.tuning?.length ?? PLAYER.length) >= 2 && Math.abs(player.speed ?? 0) > 1.5) { // fietser omver (lib/knockdown.js)
          const kd = knockDirection(player, a.x, a.z);
          if (startKnock(a, kd.x, kd.z, player.speed)) { a.stun = KNOCK_TIME; a.speed = 0; }
          continue;
        }
        if (a.knock) continue;
        if (a.stun <= 0) {
          const rx = Math.cos(a.heading), rz = Math.sin(a.heading);
          a.pendingShift = (a.x - player.x) * rx + (a.z - player.z) * rz >= 0 ? 0.3 : -0.3;
        }
        a.stun = STUN; a.speed = 0;
      }
    }

    for (let i = 0; i < used.length; i++) buckets[used[i]].length = 0;
    used.length = 0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.kind === 'bus' || a.edge < 0 || a.removed) continue;
      const b = buckets[a.edge];
      if (!b.length) used.push(a.edge);
      b.push(a);
    }
    const k = 1 - Math.exp(-dt * 3);

    // Autobudget naar de wegcapaciteit rond de speler: in een klein/rustig net gaan overtollige auto's (de verste) slapen.
    budgetT -= dt;
    if (classDensity && budgetT <= 0) {
      budgetT = 1;
      let cap = 0;
      for (const i of nearPool.car(ref.x, ref.z).idx) cap += capOf(i);
      let active = 0;
      for (const a of agents) if (a.kind === 'car' && !a.removed && !a.pinned) active++;
      const nb = carBudget(cap, agents.filter((a) => a.kind === 'car').length);
      // overtollige auto's gaan geleidelijk slapen via applyLife (max 2 per stap, buiten beeld)
      if (nb !== budget || active > nb) { budget = nb; lifeDirty = true; lifeWait = 0; }
    }
    let waitActive = -1;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.removed && a.noRoom) { // wachtend op een vrije plek / budget rond de speler (rustig net)
        a.noRoomT -= dt;
        if (a.noRoomT <= 0) {
          a.noRoomT = 2;
          if (waitActive < 0) { waitActive = 0; for (const o of agents) if (o.kind === 'car' && !o.removed && !o.pinned) waitActive++; } // één keer per stap, niet per wachtende auto
          if (waitActive >= Math.min(budget, Math.ceil(agents.reduce((n, o) => n + (o.kind === 'car' ? 1 : 0), 0) * lifeTarget.car))) continue;
          a.removed = false;
          if (relocate(a, ref)) { a.noRoom = false; if (!a.pinned) waitActive++; } else { a.removed = true; syncCount(a); }
        }
        continue;
      }
      if (a.removed) continue; // overgenomen door de speler: uit de simulatie
      // te ver weg: verplaatsen buiten beeld
      if (a.pinned) { a.speed = 0; place(a); continue; }
      if (a.retry > 0) a.retry -= dt;
      else if (Math.hypot(a.x - ref.x, a.z - ref.z) > DESPAWN) { if (relocate(a, ref)) continue; a.retry = 0.5; }
      const s = SPEC[a.kind];
      if (a.stun > 0) { a.stun -= dt; a.speed = 0; if (a.knock) { const o = stepKnock(a, dt); a.ox += o.mx; a.oz += o.mz; } place(a); continue; }
      if ((a.taxi || a.van || a.courier) && a.dwell > 0) a.lat += (KERB - a.lat) * k; // aan de stoeprand
      else a.lat -= a.lat * k * 0.3;
      if (a.ghost > 0) a.ghost -= dt;

      let vmax = s.speed * a.style.speed;
      a.braking = false;
      a.indicator = 0;
      if (a.taxi || a.van || a.courier) {
        if (a.standCool > 0) a.standCool -= dt;
        if (a.dwell > 0) { a.dwell -= dt; vmax = 0; }
        else if (a.standT >= 0) {
          const d = a.standT - a.t;
          if (d < -2) a.standT = -1;
          else if (d < 0.5) { vmax = 0; if (a.speed < 0.5) { a.dwell = a.taxi ? TAXI_DWELL : a.van ? VAN_DWELL : COURIER_DWELL; a.standT = -1; a.standCool = a.taxi ? TAXI_COOLDOWN : SHOP_COOLDOWN; } }
          else vmax = Math.min(vmax, Math.sqrt(2 * 2 * d));
        }
      }
      if (a.kind === 'bus') {
        const r = routes[a.route];
        if (a.layover > 0) { a.layover -= dt; vmax = 0; }
        else if (a.dwell > 0) { a.dwell -= dt; vmax = 0; if (a.dwell <= 0) a.nextStop = a.nextStop + 1 < r.stops.length ? a.nextStop + 1 : -1; }
        else if (a.nextStop >= 0) {
          const d = r.stops[a.nextStop] - a.t;
          if (d < -2) a.nextStop = a.nextStop + 1 < r.stops.length ? a.nextStop + 1 : -1;
          else if (d < 0.5) { vmax = 0; if (a.speed < 0.5) { const pl = boardingPlan(a.id, a.nextStop); a.dwell = a.dwellTotal = pl.dwell; a.board = pl.board; a.alight = pl.alight; } }
          else vmax = Math.min(vmax, Math.sqrt(2 * 2 * d));
        }
      }
      if (a.kind !== 'bus' && a.target >= 0) {
        const remaining = edges[a.edge].length - a.t;
        const next = pointAlong(edges[a.target].points, edges[a.target].cum, 0, P);
        a.indicator = turnIndicator(a.heading, headingOf(next.dx, next.dz), remaining);
        if (signalAt[a.edge] && remaining < 24 && mustStopForSignal(simulationTime, a.heading)) {
          const signalSpeed = Math.sqrt(Math.max(0, 4 * (remaining - 2)));
          if (signalSpeed < vmax) { vmax = signalSpeed; a.braking = true; }
        }
        if (mustYieldAtJunction(a, remaining)) {
          const yieldSpeed = Math.sqrt(Math.max(0, 4 * (remaining - 2)));
          if (yieldSpeed < vmax) { vmax = yieldSpeed; a.braking = true; }
        }
      }
      // open brug: vóór de slagboom wachten; de hele rij erachter wacht mee (geen spookdoorgang na 8 s)
      let held = false;
      if (holds.length) {
        const h = holdAhead(a);
        if (h < 90) {
          held = true;
          const v = Math.sqrt(Math.max(0, 4 * (h - 2)));
          if (v < vmax) { vmax = v; a.braking = true; }
        }
      }
      gapAhead(a, player);
      if (gap < a.style.minGap + a.speed * a.style.headway) {
        a.braking = true;
        a.speed = Math.max(0, a.speed - BRAKE * dt);
        if (gap < 0.3) a.speed = 0;
      } else if (a.speed > vmax) { a.braking = true; a.speed = Math.max(vmax, a.speed - BRAKE * dt); }
      else a.speed = Math.min(vmax, a.speed + s.accel * a.style.accel * dt);
      // vastgelopen op een andere agent (kruispunt): even 'spook' worden
      if (a.speed < 0.05 && byAgent && a.dwell <= 0 && !held) { a.wait += dt; if (a.wait > (byBus ? 40 : 8)) { // achter een bus langer wachten (halte, kruispunt) dan achter een auto
         a.wait = 0; a.ghost = 3; } } else a.wait = 0;

      a.t += a.speed * dt;
      if (a.kind === 'bus') {
        const r = routes[a.route];
        if (a.t >= r.length) {
          a.t = r.length;
          const st = pointAlong(r.points, r.cum, 0, P);
          if (outOfView(st.x, st.z, ref) || Math.hypot(st.x - ref.x, st.z - ref.z) > RESPAWN[1]) {
            a.t = 0; a.nextStop = r.stops.length ? 0 : -1; a.layover = r.layover;
            const p = place(a); a.heading = headingOf(p.dx, p.dz);
            a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
            continue;
          }
          a.speed = 0;
        }
      } else {
        let guard = 0;
        while (a.t > edges[a.edge].length && guard++ < 8) {
          if (a.target < 0) { a.t = edges[a.edge].length; a.speed = 0; break; }
          const old = edges[a.edge], next = edges[a.target];
          // naad tussen de verschoven kanten: positie loopt via een uitdempende offset door
          const pe = old.points.at(-1), ps = next.points[0];
          const arc = (a.kind === 'car' || a.kind === 'bike') && connector(a.edge, a.target); // bochtpad draagt de naad al
          if (!arc) { a.ox += pe[0] - ps[0]; a.oz += pe[1] - ps[1]; }
          a.t -= old.length;
          const prevEdge = a.edge;
          a.pe = arc ? prevEdge : -1;
          a.edge = a.target; syncCount(a);
          a.target = chooseNext(a, a.edge, prevEdge);
          if (a.taxi || a.van || a.courier) enterStand(a);
        }
      }
      a.ox -= a.ox * k * 1.5; a.oz -= a.oz * k * 1.5;
      const p = place(a);
      const h = headingOf(p.dx, p.dz);
      a.heading = wrap(a.heading + wrap(h - a.heading) * Math.min(1, dt * 8));
    }
  }

  /** Rechthoeken van agenten binnen r m van de auto, voor findDynamicCollision. De array en ringen worden hergebruikt. */
  function nearbyRects(car, r = 30) {
    nearby.length = 0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.removed || a.kind === 'bike' || Math.abs(a.x - car.x) > r || Math.abs(a.z - car.z) > r) continue; // fietsers blokkeren niet (omver: step)
      if (Math.hypot(a.x - car.x, a.z - car.z) <= r) nearby.push(agentRing(a, rings[i]));
    }
    return nearby;
  }

  /** Debug (?taxi=x,z): eerste taxi stil op de dichtstbijzijnde taxikant bij pinTaxi. */
  function pin() {
    const a = pinTaxi && agents.find((b) => b.taxi);
    if (!a) return;
    let best = null;
    for (let i = 0; i < edges.length; i++) {
      if (!core.taxi[i] || edges[i].length < 6) continue;
      const pr = projectOnto(edges[i].points, edges[i].cum, [pinTaxi.x, pinTaxi.z]);
      if (!best || pr.d < best.d) best = { e: i, t: Math.min(Math.max(pr.t, 3), edges[i].length - 3), d: pr.d };
    }
    if (!best) return;
    a.edge = best.e; syncCount(a); a.t = best.t; a.pinned = true; a.speed = 0; a.lat = a.ox = a.oz = 0; a.pe = -1;
    const p = place(a);
    a.heading = headingOf(p.dx, p.dz);
    a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
  }

  if (player0) { for (const a of agents) relocate(a, player0, true); pin(); }
  /** Haalt een agent uit de simulatie (de speler neemt de auto over); hij wordt niet meer verplaatst of getekend. */
  function removeAgent(a) {
    if (!a || a.removed) return false;
    a.removed = true; a.speed = 0; a.braking = false; a.indicator = 0; a.pinned = false;
    a.edge = -1; a.target = -1; syncCount(a);
    return true;
  }

  // Auto's, fietsers en bussen volgen de klok: per stap hooguit LIFE_PER_STEP wissels, slapen alleen buiten beeld
  // (geen pop-in/-out), wakker worden via relocate buiten beeld. Auto's blijven daarbij binnen het klasse-budget.
  const LIFE_PER_STEP = 2, LIFE_SLEEP_MIN = 45, LIFE_SLEEP_FAR = 200, LIFE_RETRY = 1, LIFE_RECHECK = 0.5;
  const LIFE_KINDS = ['car', 'bike', 'bus'];
  let lifeDirty = false;
  const lifeTarget = { car: 1, bike: 1, bus: 1 };
  /** Dichtheid 0..1 per soort ({car, bike, bus}); wordt geleidelijk toegepast in step(). */
  function setLifeDensity(d) {
    for (const k of LIFE_KINDS) {
      if (d[k] == null) continue;
      const v = Math.min(1, Math.max(0, d[k]));
      if (Math.abs(v - lifeTarget[k]) > 1e-3) { lifeTarget[k] = v; lifeDirty = true; lifeWait = 0; }
    }
  }
  /**
   * Nieuwe dienstregeling (ritten/uur per route, zelfde volgorde als `buses`), bv. na middernacht op een ander dagtype.
   * Het aantal bussen blijft; elke bus maakt zijn rit af en neemt bij het routeeinde de nieuwe keertijd (`busLayover`).
   */
  function setBusFrequencies(perHours) {
    routes.forEach((r, i) => { if (perHours[i] === undefined) return; r.perHour = perHours[i]; r.layover = busLayover(perHours[i], r.count, r.length); });
  }
  /** Verkeersdichtheid 0..1 (bv. 's nachts lager) voor auto's; geleidelijk, zie setLifeDensity. Overgenomen auto's blijven weg. */
  function setDensity(f) { setLifeDensity({ car: f }); }
  function applyLife(dt, ref) {
    let changes = 0, pending = false;
    let active = 0;
    for (const a of agents) if (a.kind === 'car' && !a.removed && !a.pinned) active++;
    for (const kind of LIFE_KINDS) {
      // auto's die op een vrije plek/budget wachten (noRoom) beheert step() zelf; vastgepinde taxi's slapen niet
      // gesorteerd op afstand tot de speler: de dichtstbijzijnde blijven (slapers komen na de wakkeren), de verste slapen eerst
      const list = agents.filter((a) => a.kind === kind && !a.noRoom && !a.pinned)
        .map((a) => [a.dormant ? Infinity : Math.hypot(a.x - ref.x, a.z - ref.z), a]).sort((p, q) => p[0] - q[0]).map((e) => e[1]); // slapers achteraan: geen wissel-heen-en-weer
      let keep = Math.round(list.length * lifeTarget[kind]);
      if (kind === 'car' && classDensity) keep = Math.min(keep, budget);
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (i >= keep) {
          if (a.removed) continue;
          pending = true;
          if (changes >= LIFE_PER_STEP) continue;
          const d = Math.hypot(a.x - ref.x, a.z - ref.z);
          if (d < LIFE_SLEEP_MIN || (d < LIFE_SLEEP_FAR && !outOfView(a.x, a.z, ref))) continue;
          if (kind === 'car') { removeAgent(a); active--; } else { a.removed = true; a.speed = 0; }
          a.dormant = true; changes++;
        } else if (a.dormant) {
          pending = true;
          if (a.wakeT > 0) { a.wakeT -= dt; continue; }
          if (changes >= LIFE_PER_STEP) continue;
          if (kind === 'car' && classDensity && active >= budget) continue; // eerst ruimte in het klasse-budget
          changes++;
          a.removed = false;
          if (relocate(a, ref)) { a.dormant = false; a.wakeT = 0; if (kind === 'car') active++; } else { a.removed = true; a.wakeT = LIFE_RETRY; syncCount(a); }
        }
      }
    }
    lifeDirty = pending;
    // geblokkeerd (niets gewijzigd): pas na LIFE_RECHECK opnieuw de lijsten filteren; budget/dichtheid-wijziging reset dit
    lifeWait = changes > 0 ? 0 : LIFE_RECHECK;
  }

  /**
   * Zet alles waar inside(x, z) voor geldt netjes weg (open brug: wie nog op het val staat): opnieuw geplaatst buiten
   * beeld, lukt dat niet dan slaapt de agent tot het leven hem weer wakker maakt. → aantal verplaatst.
   */
  function evict(inside) {
    let n = 0;
    const ref = player0 ?? { x: 0, z: 0 };
    for (const a of agents) {
      if (a.removed || a.pinned || !inside(a.x, a.z)) continue;
      n++;
      if (relocate(a, ref)) continue;
      a.removed = true; a.dormant = true; a.speed = 0; a.wakeT = 0; syncCount(a); lifeDirty = true;
    }
    return n;
  }

  /** Auto-agents (geen bus/fiets) binnen r m van (x, z), niet verwijderd. */
  function carsNear(x, z, r = 6) {
    return agents.filter((a) => a.kind === 'car' && !a.removed && Math.abs(a.x - x) <= r && Math.abs(a.z - z) <= r && Math.hypot(a.x - x, a.z - z) <= r);
  }

  return { agents, routes, step, nearbyRects, setObstacles(fn) { obstacleFn = fn; }, setHolds(fn) { holdFn = fn; }, removeAgent, evict, setDensity, setLifeDensity, setBusFrequencies, carsNear, edgeCount, get placed() { return player0 !== null; }, get time() { return simulationTime; } };
}

/** Ligt het bushokje (`shelter`) aan de rechterkant van de rijstrook (deur kant stoep)? Hokjes aan de overkant horen bij de andere richting. */
function onRightOf(points, p) {
  let best = Infinity, side = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (!l2) continue;
    const f = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2));
    const d = Math.hypot(ax + dx * f - p.x, az + dz * f - p.z);
    if (d < best) { best = d; side = (dx * (p.z - az) - dz * (p.x - ax)) / Math.sqrt(l2); }
  }
  return side >= -0.5; // positief = rechts (offsetPolyline: rechts = (-dz, dx))
}

/** Omhullende rechthoek van een polylijn [[x, z], …]. */
export function polylineBox(points) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
    if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1];
  }
  return { minX, minZ, maxX, maxZ };
}

/** Kan (x, z) binnen `radius` van iets in `box` liggen? false = zeker niet (verder dan radius langs x of z). */
export function nearBox(box, x, z, radius) {
  return x >= box.minX - radius && x <= box.maxX + radius && z >= box.minZ - radius && z <= box.maxZ + radius;
}

export function projectOnto(points, cum, p) {
  const px = p[0], pz = p[1];
  let best = { d: Infinity, t: 0 };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const ax = a[0], az = a[1], bx = b[0], bz = b[1];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
    const d = Math.hypot(ax + dx * f - px, az + dz * f - pz);
    if (d < best.d) best = { d, t: cum[i] + f * Math.sqrt(l2) };
  }
  return best;
}
