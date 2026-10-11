// Politie (pure, geen three): wanted-sterren, kortste pad over de wegengraaf (A* met herbruikbare heap)
// en 1–3 politieauto's die de speler achtervolgen. Zonder sirene (1 ster) volgen ze de gewone regels (eenrichting,
// afslagverboden, paaltjes/bussluizen, geen fietspaden); vanaf COP.urgentStars mogen ze door bussluizen en tegen de eenrichting in.
import { pointAlong } from './roadGraph.js';
import { rectIntersectsPolygon, segmentsIntersect } from './polygon.js';
import { policeVariant, POLICE_DIMS } from './policeLivery.js';
import { turnAllowed } from './turnRestrictions.js';

export const WANTED = { incidents: 3, window: 60, decay: 40, max: 3 };
export const COP = {
  speed: 15, accel: 6, length: 4.4, width: 1.9, spawnBehind: 150, replan: 2, direct: 20, turn: 2.6, losEvery: 0.25, directBlock: 1.5, offRoadFree: 15, // directe modus (rammen): buiten offRoadFree m van de speler alleen op de rijbaan
  urgentStars: 2, zoneSpeed: 5, // vanaf 2 sterren sirene: bussluizen en tegen de eenrichting in; in een voetgangersgebied (speler daar) stapvoets
  hitsToBust: 3, hitCooldown: 1.5, stillTime: 5, stillRadius: 6, stillSpeed: 0.5, stun: 1,
};
export const BUSTED = 1;
const PLAYER = { length: 4.2, width: 1.9 };

// ---------- wanted ----------

export function createWanted() {
  return { stars: 0, time: 0, quiet: 0, recent: [] };
}

/** n botsingen (verkeer/voetgangers) melden; 3 binnen 60 s = +1 ster (max 3). */
export function wantedIncident(w, n = 1) {
  for (let i = 0; i < n; i++) {
    w.quiet = 0;
    w.recent.push(w.time);
    while (w.recent.length && w.time - w.recent[0] > WANTED.window) w.recent.shift();
    if (w.recent.length >= WANTED.incidents) {
      w.recent.length = 0;
      if (w.stars < WANTED.max) w.stars++;
    }
  }
  return w.stars;
}

/** Tijd laten lopen; na 40 s zonder incident zakt er één ster (en begint de 40 s opnieuw). */
export function wantedStep(w, dt) {
  w.time += dt;
  if (w.stars > 0) {
    w.quiet += dt;
    if (w.quiet >= WANTED.decay) { w.stars--; w.quiet = 0; }
  } else w.quiet = 0;
  return w.stars;
}

// ---------- rijregels ----------

/** Gewone regels (patrouille, 1 ster): autowegen met toegang all/dest, met de eenrichting mee, zonder paaltjes. */
export const normalRules = (e) => e.kind === 'road' && (e.access === 'all' || e.access === 'dest' || !e.access) && !e.contra && !e.barred;
/** Met sirene en zwaailicht: ook busbanen, bussluizen/paaltjes en de tegenrichting van eenrichtingswegen; nooit fietspaden of afgesloten wegen. */
export const urgentRules = (e) => e.kind === 'road' && (e.access !== 'none' || !!e.barred);

/** Afslagverbod-test voor politie (als auto); zonder verboden altijd ja. Met sirene gelden verboden niet. */
export const copTurnOk = (graph) => (a, b, prev = -1) => turnAllowed(graph, 'car', a, b, prev);

// ---------- kortste pad ----------

/**
 * A* over knopen, kanten gefilterd met `allow`. Alles hergebruikt (typed arrays + generatiestempel).
 * findPath(start, goal, out) vult out (Int32Array of array) met kantindices en geeft de lengte, of -1.
 */
export function createPathFinder(graph, allow = (e) => (e.kind === 'road' && !(e.bikeContra && e.access === 'none')) || e.kind === 'cycleway', { turnOk = null } = {}) {
  const { nodes, edges, out } = graph;
  const N = nodes.length;
  const ok = new Uint8Array(edges.length);
  edges.forEach((e, i) => { ok[i] = allow(e) ? 1 : 0; });
  const g = new Float64Array(N), via = new Int32Array(N), seen = new Uint32Array(N), done = new Uint32Array(N);
  const cap = edges.length + N + 1;
  const hNode = new Int32Array(cap), hKey = new Float64Array(cap);
  let size = 0, gen = 0;
  const rev = new Int32Array(N);

  function push(n, key) {
    let i = size++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (hKey[p] <= key) break;
      hNode[i] = hNode[p]; hKey[i] = hKey[p]; i = p;
    }
    hNode[i] = n; hKey[i] = key;
  }
  function pop() {
    const top = hNode[0];
    const n = hNode[--size], key = hKey[size];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= size) break;
      if (c + 1 < size && hKey[c + 1] < hKey[c]) c++;
      if (hKey[c] >= key) break;
      hNode[i] = hNode[c]; hKey[i] = hKey[c]; i = c;
    }
    hNode[i] = n; hKey[i] = key;
    return top;
  }

  function findPath(start, goal, outPath) {
    if (start < 0 || goal < 0) return -1;
    gen++; size = 0;
    const gx = nodes[goal].x, gz = nodes[goal].z;
    g[start] = 0; via[start] = -1; seen[start] = gen;
    push(start, Math.hypot(nodes[start].x - gx, nodes[start].z - gz));
    while (size > 0) {
      const n = pop();
      if (done[n] === gen) continue;
      done[n] = gen;
      if (n === goal) break;
      const list = out[n];
      for (let i = 0; i < list.length; i++) {
        const ei = list[i];
        if (!ok[ei]) continue;
        const e = edges[ei], m = e.to;
        if (done[m] === gen) continue;
        const ng = g[n] + e.length;
        if (seen[m] !== gen || ng < g[m]) {
          seen[m] = gen; g[m] = ng; via[m] = ei;
          push(m, ng + Math.hypot(nodes[m].x - gx, nodes[m].z - gz));
        }
      }
    }
    if (done[goal] !== gen) return -1;
    let len = 0;
    for (let n = goal; n !== start; n = edges[via[n]].from) rev[len++] = via[n];
    if (len > outPath.length && !Array.isArray(outPath)) len = outPath.length;
    for (let i = 0; i < len; i++) outPath[i] = rev[len - 1 - i];
    return len;
  }

  // Afslag-bewuste variant: A* over kanten (toestand = kant), zodat turnOk(a, b) meetelt. Alleen gebruikt als turnOk is gezet.
  const E = edges.length;
  let sCap = 1;
  if (turnOk) for (let i = 0; i < E; i++) sCap += out[edges[i].to].length;
  const eg = new Float64Array(turnOk ? E : 0), eVia = new Int32Array(turnOk ? E : 0), eSeen = new Uint32Array(turnOk ? E : 0), eDone = new Uint32Array(turnOk ? E : 0);
  const sNode = new Int32Array(turnOk ? sCap + 1 : 0), sKey = new Float64Array(turnOk ? sCap + 1 : 0);
  const eRev = new Int32Array(turnOk ? E : 0);
  let eSize = 0, eGen = 0;
  function ePush(n, key) {
    let i = eSize++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (sKey[p] <= key) break;
      sNode[i] = sNode[p]; sKey[i] = sKey[p]; i = p;
    }
    sNode[i] = n; sKey[i] = key;
  }
  function ePop() {
    const top = sNode[0];
    const n = sNode[--eSize], key = sKey[eSize];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= eSize) break;
      if (c + 1 < eSize && sKey[c + 1] < sKey[c]) c++;
      if (sKey[c] >= key) break;
      sNode[i] = sNode[c]; sKey[i] = sKey[c]; i = c;
    }
    sNode[i] = n; sKey[i] = key;
    return top;
  }

  /**
   * Route vanaf kant `startEdge` (na zijn einde) tot knoop `goal`, met afslagverboden. Geeft het aantal kanten in outPath
   * (zonder startEdge), 0 als startEdge al op goal eindigt, of -1.
   */
  function findRoute(startEdge, goal, outPath) {
    if (!turnOk) return findPath(edges[startEdge].to, goal, outPath);
    if (startEdge < 0 || goal < 0) return -1;
    if (edges[startEdge].to === goal) return 0;
    eGen++; eSize = 0;
    const gx = nodes[goal].x, gz = nodes[goal].z;
    const h = (ei) => Math.hypot(nodes[edges[ei].to].x - gx, nodes[edges[ei].to].z - gz);
    eg[startEdge] = 0; eVia[startEdge] = -1; eSeen[startEdge] = eGen;
    ePush(startEdge, h(startEdge));
    let found = -1;
    while (eSize > 0) {
      const a = ePop();
      if (eDone[a] === eGen) continue;
      eDone[a] = eGen;
      if (edges[a].to === goal) { found = a; break; }
      const list = out[edges[a].to];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (!ok[b] || eDone[b] === eGen || !turnOk(a, b, eVia[a])) continue;
        const ng = eg[a] + edges[b].length;
        if (eSeen[b] !== eGen || ng < eg[b]) { eSeen[b] = eGen; eg[b] = ng; eVia[b] = a; ePush(b, ng + h(b)); }
      }
    }
    if (found < 0) return -1;
    let len = 0;
    for (let a = found; a !== startEdge; a = eVia[a]) eRev[len++] = a;
    if (len > outPath.length && !Array.isArray(outPath)) len = outPath.length;
    for (let i = 0; i < len; i++) outPath[i] = eRev[len - 1 - i];
    return len;
  }

  /** Dichtstbijzijnde toegestane kant bij (x, z); schrijft {edge, t, d} in res. */
  function nearestEdge(x, z, res = { edge: -1, t: 0, d: Infinity }) {
    res.edge = -1; res.d = Infinity; res.t = 0;
    for (let ei = 0; ei < edges.length; ei++) {
      if (!ok[ei]) continue;
      const pts = edges[ei].points, cum = edges[ei].cum;
      for (let i = 0; i + 1 < pts.length; i++) {
        const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az;
        const l2 = dx * dx + dz * dz;
        let f = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0;
        f = f < 0 ? 0 : f > 1 ? 1 : f;
        const ex = ax + dx * f - x, ez = az + dz * f - z;
        const d = ex * ex + ez * ez;
        if (d < res.d) { res.d = d; res.edge = ei; res.t = cum[i] + f * Math.sqrt(l2); }
      }
    }
    res.d = Math.sqrt(res.d);
    return res;
  }

  return { findPath, findRoute, nearestEdge, allowed: (ei) => ok[ei] === 1, turnOk };
}

// ---------- politieauto's ----------

const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const headingOf = (dx, dz) => Math.atan2(dx, -dz);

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

/**
 * @param {{nodes, edges, out}} graph  uit buildRoadGraph
 * @param {{stars?: number, spawnBehind?: number, grid?: {cells: Map, cellSize: number}|null, zone?: ((x:number,z:number)=>boolean)|null}} opts
 *   stars: begin-wanted (bijv. ?wanted=3); spawnBehind: afstand achter de speler;
 *   grid: botsingsgrid (createGrid) voor zichtlijn en gebouwbotsing in de directe modus (null = vrij veld)
 *   zone: (x, z) → ligt het punt in een voetgangersgebied/woonerf? Politie rijdt er niet in, tenzij de speler er is (dan stapvoets)
 * De graaf moet met buildRoadGraph(roads, { turns, reverseOneway: true }) gebouwd zijn voor de tegenrichting met sirene.
 */
export function createPolice(graph, { stars = 0, spawnBehind = COP.spawnBehind, grid = null, zone = null } = {}) {
  const { edges, nodes } = graph;
  const turnOk = graph.turns ? copTurnOk(graph) : null;
  const pfNormal = createPathFinder(graph, normalRules, { turnOk });
  const pfUrgent = createPathFinder(graph, urgentRules); // sirene: afslagverboden gelden niet
  let pf = pfNormal;
  const useSiren = () => { pf = wanted.stars >= COP.urgentStars ? pfUrgent : pfNormal; return pf; };
  const wanted = createWanted();
  const zoneState = { player: false };
  wanted.stars = Math.max(0, Math.min(WANTED.max, stars | 0));
  const cops = [];
  for (let i = 0; i < WANTED.max; i++) {
    const dim = POLICE_DIMS[policeVariant(i).kind];
    cops.push({ id: i, kind: 'police', len: dim.length, wid: dim.width, active: false, x: 0, z: 0, heading: 0, prevX: 0, prevZ: 0, prevHeading: 0, speed: 0,
      edge: -1, t: 0, ox: 0, oz: 0, path: new Int32Array(4096), pathLen: 0, pathIdx: 0, replan: 0, direct: false, stun: 0,
      los: false, losT: 0, block: 0, retry: 0 });
  }
  const state = { hits: 0, hitCd: 0, still: 0, siren: 0, nearest: Infinity };
  const res = { edge: -1, t: 0, d: Infinity };
  const P = { x: 0, z: 0, dx: 0, dz: 0 };
  const playerRing = newRing(4), rings = cops.map(() => newRing(5)), nearby = [];
  const segA = [0, 0], segB = [0, 0], bodyRing = newRing(4);

  /** Roept fn(poly) aan voor elke gridpolygoon in de bbox; stopt bij true. Geen Set: dubbele polygonen zijn onschuldig. */
  function anyPoly(minX, minZ, maxX, maxZ, fn) {
    if (!grid) return false;
    const cs = grid.cellSize;
    for (let cx = Math.floor(minX / cs); cx <= Math.floor(maxX / cs); cx++) {
      for (let cz = Math.floor(minZ / cs); cz <= Math.floor(maxZ / cs); cz++) {
        const list = grid.cells.get(`${cx},${cz}`);
        if (!list) continue;
        for (let i = 0; i < list.length; i++) if (fn(list[i])) return true;
      }
    }
    return false;
  }
  const segHits = (poly) => {
    const n = poly.length;
    for (let j = 0; j < n; j++) if (segmentsIntersect(segA, segB, poly[j], poly[(j + 1) % n])) return true;
    return false;
  };
  /** Vrije zichtlijn tussen (ax, az) en (bx, bz): geen gebouw-/objectrand ertussen. */
  function losClear(ax, az, bx, bz) {
    segA[0] = ax; segA[1] = az; segB[0] = bx; segB[1] = bz;
    return !anyPoly(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), segHits);
  }
  const rectHits = (poly) => rectIntersectsPolygon(bodyRing, poly);
  function hitsBuilding(c) {
    cornersInto(bodyRing, c.x, c.z, c.heading, c.len, c.wid);
    const r = c.len / 2 + 0.5;
    return anyPoly(c.x - r, c.z - r, c.x + r, c.z + r, rectHits);
  }

  function placeOnEdge(c) {
    const e = edges[c.edge];
    pointAlong(e.points, e.cum, c.t, P);
    c.x = P.x + c.ox; c.z = P.z + c.oz;
    return P;
  }

  function spawn(c, player) {
    const fx = Math.sin(player.heading), fz = -Math.cos(player.heading);
    const side = (c.id - 1) * 25; // naast elkaar: −25, 0, +25 m
    const bx = player.x - fx * spawnBehind + fz * -side, bz = player.z - fz * spawnBehind + fx * side;
    pf.nearestEdge(bx, bz, res);
    if (res.edge < 0) return false;
    // rijstrook die naar de speler toe rijdt
    let ei = res.edge, t = res.t;
    const e = edges[ei];
    pointAlong(e.points, e.cum, t, P);
    if (P.dx * (player.x - P.x) + P.dz * (player.z - P.z) < 0) {
      const outs = graph.out[e.to];
      for (let i = 0; i < outs.length; i++) {
        const o = edges[outs[i]];
        if (o.seg === e.seg && o.to === e.from) { ei = outs[i]; t = Math.max(0, o.length - t); break; }
      }
    }
    c.active = true; c.edge = ei; c.t = t; c.ox = c.oz = 0;
    c.speed = COP.speed * 0.5; c.pathLen = c.pathIdx = 0; c.replan = c.id * 0.4; c.direct = false; c.stun = 0;
    c.los = false; c.losT = 0; c.block = 0;
    const p = placeOnEdge(c);
    c.heading = headingOf(p.dx, p.dz);
    c.prevX = c.x; c.prevZ = c.z; c.prevHeading = c.heading;
    return true;
  }

  function plan(c, player) {
    pf.nearestEdge(player.x, player.z, res);
    c.pathLen = 0; c.pathIdx = 0;
    if (res.edge < 0 || c.edge < 0) return;
    if (res.edge === c.edge && res.t >= c.t) return; // al op de kant van de speler
    const goalNode = edges[res.edge].from;
    const n = pf.findRoute(c.edge, goalNode, c.path);
    if (n < 0 || n >= c.path.length) return;
    c.path[n] = res.edge;
    c.pathLen = n + 1;
  }

  /** Terug op de graaf na het directe achtervolgen. */
  function snap(c) {
    pf.nearestEdge(c.x, c.z, res);
    if (res.edge < 0) return;
    c.edge = res.edge; c.t = res.t;
    const e = edges[c.edge];
    pointAlong(e.points, e.cum, c.t, P);
    c.ox = c.x - P.x; c.oz = c.z - P.z;
    c.direct = false; c.replan = 0;
  }

  function moveCop(c, player, dt) {
    const dx = player.x - c.x, dz = player.z - c.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (c.stun > 0) { c.stun -= dt; c.speed = Math.max(-2, c.speed - COP.accel * 2 * dt); }
    if (c.block > 0) c.block -= dt;
    // zichtlijn (elke 0,25 s) bepaalt of hij direct op de speler af mag; anders volgt hij de graaf
    if (dist < COP.direct * 1.5) {
      c.losT -= dt;
      if (c.losT <= 0) { c.losT = COP.losEvery; c.los = losClear(c.x, c.z, player.x, player.z); }
    } else { c.los = false; c.losT = 0; }
    // rammen mag vrij, maar niet over trottoir/fietspad: ver van de speler terug naar de graaf zodra hij van de rijbaan raakt
    if (c.direct && dist > COP.offRoadFree && c.los && c.losT === COP.losEvery) {
      pf.nearestEdge(c.x, c.z, res);
      if (res.edge >= 0 && res.d > (edges[res.edge].width ?? 8) / 2 + 1.5) { snap(c); return dist; }
    }
    if (!c.direct && dist < COP.direct && c.los && c.block <= 0) c.direct = true;
    else if (c.direct && (dist > COP.direct * 1.5 || !c.los)) snap(c);

    if (c.direct) {
      // vrij sturen naar de speler (rammen)
      const want = headingOf(dx, dz);
      const dh = wrap(want - c.heading), max = COP.turn * dt;
      c.heading = wrap(c.heading + (dh > max ? max : dh < -max ? -max : dh));
      if (c.stun <= 0) {
        const vmax = (Math.abs(dh) > 1.2 ? COP.speed * 0.4 : COP.speed);
        c.speed = Math.min(zone && zoneState.player && (zone(c.x, c.z) || zone(c.x + Math.sin(c.heading) * 4, c.z - Math.cos(c.heading) * 4)) ? COP.zoneSpeed : vmax, c.speed + COP.accel * dt);
      }
      c.x += Math.sin(c.heading) * c.speed * dt;
      c.z += -Math.cos(c.heading) * c.speed * dt;
      // voetgangersgebied: alleen binnen als de speler er zelf is (en dan stapvoets)
      const inZone = !!zone && !zoneState.player && zone(c.x, c.z);
      if (inZone || hitsBuilding(c)) {
        // tegen een gevel/object: stoppen en via de graaf verder
        c.x = c.prevX; c.z = c.prevZ; c.heading = c.prevHeading; c.speed = 0;
        c.block = COP.directBlock;
        snap(c);
      }
      return dist;
    }

    // over de graaf langs het pad
    if (c.stun <= 0) c.speed = Math.min(COP.speed, c.speed + COP.accel * dt);
    c.t += Math.max(0, c.speed) * dt;
    let guard = 0;
    while (c.t > edges[c.edge].length && guard++ < 8) {
      let next = -1;
      while (c.pathIdx < c.pathLen) {
        const cand = c.path[c.pathIdx++];
        if (edges[cand].from === edges[c.edge].to) { next = cand; break; }
      }
      if (next < 0) {
        // geen pad: willekeurig-maar-deterministisch verder (eerste uitgaande wegkant, niet terug)
        const outs = graph.out[edges[c.edge].to];
        const tOk = (o) => !pf.turnOk || pf.turnOk(c.edge, o);
        for (let i = 0; i < outs.length && next < 0; i++) if (pf.allowed(outs[i]) && tOk(outs[i]) && edges[outs[i]].seg !== edges[c.edge].seg) next = outs[i];
        if (next < 0) for (let i = 0; i < outs.length && next < 0; i++) if (pf.allowed(outs[i]) && tOk(outs[i])) next = outs[i];
        if (next < 0) for (let i = 0; i < outs.length && next < 0; i++) if (pf.allowed(outs[i])) next = outs[i];
      }
      if (next < 0) { c.t = edges[c.edge].length; c.speed = 0; break; }
      const pe = edges[c.edge].points.at(-1), ps = edges[next].points[0];
      c.ox += pe[0] - ps[0]; c.oz += pe[1] - ps[1];
      c.t -= edges[c.edge].length;
      c.edge = next;
    }
    const k = 1 - Math.exp(-dt * 4);
    c.ox -= c.ox * k; c.oz -= c.oz * k;
    const p = placeOnEdge(c);
    const h = headingOf(p.dx, p.dz);
    c.heading = wrap(c.heading + wrap(h - c.heading) * Math.min(1, dt * 8));
    return dist;
  }

  /** Eén vaste stap. Geeft BUSTED (1) als de speler gepakt is, anders 0. */
  function step(dt, player) {
    wantedStep(wanted, dt);
    useSiren();
    // aantal auto's = aantal sterren (mislukte spawn: 1 s wachten)
    for (let i = 0; i < cops.length; i++) {
      const c = cops[i];
      if (i < wanted.stars && !c.active && player) { if (c.retry > 0) c.retry -= dt; else if (!spawn(c, player)) c.retry = 1; }
      else if (i >= wanted.stars && c.active) c.active = false;
    }
    if (wanted.stars === 0) { state.hits = 0; state.still = 0; state.siren = 0; state.nearest = Infinity; return 0; }
    if (!player) return 0;
    zoneState.player = !!zone && zone(player.x, player.z);

    if (state.hitCd > 0) state.hitCd -= dt;
    const pc = cornersInto(playerRing, player.x, player.z, player.heading, PLAYER.length, PLAYER.width);
    let nearest = Infinity, holding = false;
    for (let i = 0; i < cops.length; i++) {
      const c = cops[i];
      if (!c.active) continue;
      c.prevX = c.x; c.prevZ = c.z; c.prevHeading = c.heading;
      c.replan -= dt;
      if (c.replan <= 0 && !c.direct) { c.replan = COP.replan; plan(c, player); }
      const d = moveCop(c, player, dt);
      if (d < nearest) nearest = d;
      // vasthouden telt alleen met vrije zichtlijn (niet door een gebouw heen)
      if (!holding && Math.hypot(c.x - player.x, c.z - player.z) <= COP.stillRadius && losClear(c.x, c.z, player.x, player.z)) holding = true;
      if (Math.abs(c.x - player.x) < 8 && Math.abs(c.z - player.z) < 8 &&
          rectIntersectsPolygon(pc, cornersInto(rings[i], c.x, c.z, c.heading, c.len, c.wid))) {
        if (state.hitCd <= 0) { state.hits++; state.hitCd = COP.hitCooldown; }
        // terugzetten en even afremmen, zodat hij niet door de speler heen rijdt
        c.x = c.prevX; c.z = c.prevZ; c.speed = -1; c.stun = COP.stun;
      }
    }
    state.nearest = nearest;
    state.siren = Math.max(0.15, Math.min(1, 1 - nearest / 300));
    if (holding && Math.abs(player.speed ?? 0) < COP.stillSpeed) state.still += dt;
    else state.still = 0;
    if (state.hits >= COP.hitsToBust || state.still >= COP.stillTime) {
      reset();
      return BUSTED;
    }
    return 0;
  }

  function reset() {
    wanted.stars = 0; wanted.quiet = 0; wanted.recent.length = 0;
    for (const c of cops) c.active = false;
    state.hits = 0; state.still = 0; state.siren = 0; state.hitCd = 0;
  }

  /** Rechthoeken van actieve politieauto's binnen r m, voor findDynamicCollision. */
  function nearbyRects(car, r = 20) {
    nearby.length = 0;
    for (let i = 0; i < cops.length; i++) {
      const c = cops[i];
      if (!c.active || Math.abs(c.x - car.x) > r || Math.abs(c.z - car.z) > r) continue;
      const ring = cornersInto(rings[i], c.x, c.z, c.heading, c.len, c.wid);
      ring.agent = c;
      nearby.push(ring);
    }
    return nearby;
  }

  return {
    cops, wanted, state, step, nearbyRects, reset,
    incident(n) { if (n > 0) wantedIncident(wanted, n); },
    get stars() { return wanted.stars; },
    get pathFinder() { return pf; }, pathFinders: { normal: pfNormal, urgent: pfUrgent }, nodes,
    get urgent() { return wanted.stars >= COP.urgentStars; },
  };
}
