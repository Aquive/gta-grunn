// Verkeerssimulatie (pure, geen three): auto's en fietsers over de wegengraaf, bussen over hun route.
// Wordt in de vaste stap van main.js aangeroepen: step(dt, player).
import { pointAlong, cumulative, offsetPolyline } from './roadGraph.js';
import { laneOffset } from './laneOffset.js';
import { rectIntersectsPolygon, distToSegment } from './polygon.js';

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
const STOP_RADIUS = 12, DWELL = 4;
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

/** Rechthoek (4 hoeken + sluitpunt) van een agent, zelfde volgorde als carCorners. */
export function agentRing(a, ring = newRing(5)) {
  const s = SPEC[a.kind];
  cornersInto(ring, a.x, a.z, a.heading, s.length, s.width);
  ring.agent = a;
  return ring;
}

/**
 * @param {{nodes, edges, out}} graph  uit buildRoadGraph
 * @param {{cars?, bikes?, buses?: {points, stops?}[], stops?: ([x,z]|{x,z})[], rng?, center?: {x,z,heading?}|null}} opts
 */
export function createTraffic(graph, { cars = 110, bikes = 80, buses = [], stops = [], rng = mulberry32(40), center = { x: 0, z: 0 } } = {}) {
  const { edges, out } = graph;
  const allowed = {
    car: (e) => e.kind === 'road',
    bike: (e) => e.kind === 'cycleway' || (e.kind === 'road' && e.hw !== 'service'),
  };
  const spawnable = {
    car: edges.map((e, i) => i).filter((i) => edges[i].kind === 'road' && edges[i].hw !== 'service' && edges[i].length > 8),
    bike: edges.map((e, i) => i).filter((i) => allowed.bike(edges[i]) && edges[i].length > 4),
  };

  // buslijn: dezelfde rijstrookregel als de dichtstbijzijnde weg (eenmalig bij het opzetten)
  const busLane = (p) => {
    let best = null, bd = Infinity;
    for (const e of edges) {
      if (e.kind !== 'road') continue;
      for (let i = 0; i + 1 < e.points.length; i++) {
        const d = distToSegment(p, e.points[i], e.points[i + 1]);
        if (d < bd) { bd = d; best = e; }
      }
    }
    return best && bd < 12 ? laneOffset(best.width, best.oneway) : laneOffset(6, false);
  };
  const routes = buses.filter((r) => r.points.length >= 2).map((r) => {
    const points = offsetPolyline(r.points, r.points.map((p) => busLane(p)));
    const cum = cumulative(points);
    const stopAt = [...(r.stops ?? []), ...stops].map((p) => projectOnto(points, cum, Array.isArray(p) ? p : [p.x, p.z])).filter((s) => s.d <= STOP_RADIUS).map((s) => s.t).sort((a, b) => a - b);
    return { ref: r.ref ?? null, points, cum, length: cum.at(-1), stops: stopAt };
  });

  const agents = [];
  // center: null → plaatsen bij de eerste step(), rond de speler
  let player0 = center ? { x: center.x, z: center.z, heading: center.heading ?? 0 } : null;
  let id = 0;
  const make = (kind) => ({ id: id++, kind, x: 0, z: 0, heading: 0, speed: 0, edge: -1, t: 0, target: -1, route: -1,
    prevX: 0, prevZ: 0, prevHeading: 0, stun: 0, lat: 0, ox: 0, oz: 0, wait: 0, ghost: 0, dwell: 0, nextStop: 0, retry: 0, pendingShift: 0 });
  for (let i = 0; i < cars; i++) agents.push(make('car'));
  for (let i = 0; i < bikes; i++) agents.push(make('bike'));
  routes.forEach((r, i) => { const a = make('bus'); a.route = i; agents.push(a); });

  function edgeOk(kind, e) { return allowed[kind](edges[e]); }

  const nextCache = { car: new Map(), bike: new Map() };
  function chooseNext(a, e) {
    let cands = nextCache[a.kind].get(e);
    if (!cands) { cands = candidates(a, e); nextCache[a.kind].set(e, cands); }
    if (!cands.length) return -1;
    return cands[Math.floor(rng() * cands.length)];
  }

  function candidates(a, e) {
    const cur = edges[e];
    const opts = out[cur.to].filter((n) => edgeOk(a.kind, n));
    let cands = opts.filter((n) => edges[n].seg !== cur.seg);
    if (a.kind === 'car' && cands.some((n) => edges[n].hw !== 'service')) cands = cands.filter((n) => edges[n].hw !== 'service');
    if (!cands.length) cands = opts; // doodlopend: keren
    return cands;
  }

  const P = { x: 0, z: 0, dx: 0, dz: 0 }; // scratch: pointAlong-resultaat
  function rawPos(a) {
    if (a.kind === 'bus') {
      const r = routes[a.route];
      return pointAlong(r.points, r.cum, a.t, P);
    }
    const e = edges[a.edge];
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

  /** Zet een agent op een willekeurige plek op 150–400 m (initieel: 15–400 m, mag in beeld). */
  function relocate(a, player, initial = false) {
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
        if (ok(p.x, p.z)) { a.t = t; found = true; }
      }
      if (!found && initial) { a.t = rng() * r.length; found = true; }
      if (found) a.nextStop = r.stops.findIndex((s) => s >= a.t);
    } else {
      const pool = spawnable[a.kind];
      if (!pool.length) return false;
      for (let i = 0; i < 100 && !found; i++) {
        const e = pool[Math.floor(rng() * pool.length)];
        const t = edges[e].length * (0.1 + 0.8 * rng());
        const p = pointAlong(edges[e].points, edges[e].cum, t, P);
        if (!ok(p.x, p.z)) continue;
        if (agents.some((b) => b !== a && b.edge === e && Math.abs(b.t - t) < 10)) continue;
        a.edge = e; a.t = t; found = true;
      }
      if (!found && initial) { a.edge = pool[Math.floor(rng() * pool.length)]; a.t = edges[a.edge].length / 2; found = true; }
      if (found) a.target = chooseNext(a, a.edge);
    }
    if (!found) return false;
    a.speed = SPEC[a.kind].speed * 0.6;
    a.stun = a.lat = a.ox = a.oz = a.wait = a.ghost = a.dwell = 0;
    const p = place(a);
    a.heading = headingOf(p.dx, p.dz);
    a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
    return true;
  }

  // Scratch voor gapAhead: geen objecten of closures per stap.
  let gap = Infinity, byAgent = false;
  function look(a, s, fx, fz, ox, oz, len, wid, isAgent) {
    const dx = ox - a.x, dz = oz - a.z;
    const f = dx * fx + dz * fz;
    if (f <= 0 || f > 40) return;
    const l = Math.abs(dx * -fz + dz * fx);
    if (l > (s.width + wid) / 2 + 0.4) return;
    const g = f - (s.length + len) / 2;
    if (g < gap) { gap = g; byAgent = isAgent; }
  }

  /** Vrije afstand vóór a (bumper tot bumper) tot een agent of de speler; resultaat in `gap` / `byAgent`. */
  function gapAhead(a, player) {
    const s = SPEC[a.kind];
    gap = Infinity; byAgent = false;
    const ghost = a.ghost > 0;
    if (a.kind !== 'bus' && !ghost) {
      const here = buckets[a.edge];
      for (let i = 0; i < here.length; i++) {
        const o = here[i];
        if (o === a || o.t <= a.t) continue;
        const g = o.t - a.t - (s.length + SPEC[o.kind].length) / 2;
        if (g < gap) { gap = g; byAgent = true; }
      }
      if (a.target >= 0) {
        const rest = edges[a.edge].length - a.t;
        const next = buckets[a.target];
        for (let i = 0; i < next.length; i++) {
          const o = next[i];
          if (o === a) continue;
          const g = rest + o.t - (s.length + SPEC[o.kind].length) / 2;
          if (g < gap) { gap = g; byAgent = true; }
        }
      }
    }
    const fx = Math.sin(a.heading), fz = -Math.cos(a.heading);
    if (player) look(a, s, fx, fz, player.x, player.z, PLAYER.length, PLAYER.width, false);
    if (!ghost) {
      const others = a.kind === 'bus' ? agents : busList;
      for (let i = 0; i < others.length; i++) {
        const o = others[i];
        if (o !== a && Math.abs(o.x - a.x) < 40 && Math.abs(o.z - a.z) < 40) look(a, s, fx, fz, o.x, o.z, SPEC[o.kind].length, SPEC[o.kind].width, true);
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

  function step(dt, player = null) {
    if (!player0) {
      player0 = { x: player?.x ?? 0, z: player?.z ?? 0, heading: player?.heading ?? 0 };
      for (const a of agents) relocate(a, player0, true);
    }
    const ref = player ?? player0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
      if (a.pendingShift) { a.lat += a.pendingShift; a.pendingShift = 0; place(a); }
    }

    // Aanrijding met de speler: stilstand 2 s en 0,3 m opzij (pas in de volgende stap, zodat de botsing nu nog raak is).
    if (player) {
      const pc = cornersInto(playerRing, player.x, player.z, player.heading, PLAYER.length, PLAYER.width);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (Math.abs(a.x - player.x) > 12 || Math.abs(a.z - player.z) > 12) continue;
        if (!rectIntersectsPolygon(pc, agentRing(a, rings[i]))) continue;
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
      if (a.kind === 'bus' || a.edge < 0) continue;
      const b = buckets[a.edge];
      if (!b.length) used.push(a.edge);
      b.push(a);
    }
    const k = 1 - Math.exp(-dt * 3);

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      // te ver weg: verplaatsen buiten beeld
      if (a.retry > 0) a.retry -= dt;
      else if (Math.hypot(a.x - ref.x, a.z - ref.z) > DESPAWN) { if (relocate(a, ref)) continue; a.retry = 0.5; }
      const s = SPEC[a.kind];
      if (a.stun > 0) { a.stun -= dt; a.speed = 0; place(a); continue; }
      a.lat -= a.lat * k * 0.3;
      if (a.ghost > 0) a.ghost -= dt;

      let vmax = s.speed;
      if (a.kind === 'bus') {
        const r = routes[a.route];
        if (a.dwell > 0) { a.dwell -= dt; vmax = 0; if (a.dwell <= 0) a.nextStop = a.nextStop + 1 < r.stops.length ? a.nextStop + 1 : -1; }
        else if (a.nextStop >= 0) {
          const d = r.stops[a.nextStop] - a.t;
          if (d < -2) a.nextStop = a.nextStop + 1 < r.stops.length ? a.nextStop + 1 : -1;
          else if (d < 0.5) { vmax = 0; if (a.speed < 0.5) a.dwell = DWELL; }
          else vmax = Math.min(vmax, Math.sqrt(2 * 2 * d));
        }
      }
      gapAhead(a, player);
      if (gap < 2 + a.speed * 1.2) {
        a.speed = Math.max(0, a.speed - BRAKE * dt);
        if (gap < 0.3) a.speed = 0;
      } else if (a.speed > vmax) a.speed = Math.max(vmax, a.speed - BRAKE * dt);
      else a.speed = Math.min(vmax, a.speed + s.accel * dt);
      // vastgelopen op een andere agent (kruispunt): even 'spook' worden
      if (a.speed < 0.05 && byAgent && a.dwell <= 0) { a.wait += dt; if (a.wait > 8) { a.wait = 0; a.ghost = 3; } } else a.wait = 0;

      a.t += a.speed * dt;
      if (a.kind === 'bus') {
        const r = routes[a.route];
        if (a.t >= r.length) {
          a.t = r.length;
          const st = pointAlong(r.points, r.cum, 0, P);
          if (outOfView(st.x, st.z, ref) || Math.hypot(st.x - ref.x, st.z - ref.z) > RESPAWN[1]) {
            a.t = 0; a.nextStop = r.stops.length ? 0 : -1;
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
          a.ox += pe[0] - ps[0]; a.oz += pe[1] - ps[1];
          a.t -= old.length;
          a.edge = a.target;
          a.target = chooseNext(a, a.edge);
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
      if (Math.abs(a.x - car.x) > r || Math.abs(a.z - car.z) > r) continue;
      if (Math.hypot(a.x - car.x, a.z - car.z) <= r) nearby.push(agentRing(a, rings[i]));
    }
    return nearby;
  }

  if (player0) for (const a of agents) relocate(a, player0, true);
  return { agents, routes, step, nearbyRects, get placed() { return player0 !== null; } };
}

function projectOnto(points, cum, [px, pz]) {
  let best = { d: Infinity, t: 0 };
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
    const d = Math.hypot(ax + dx * f - px, az + dz * f - pz);
    if (d < best.d) best = { d, t: cum[i] + f * Math.sqrt(l2) };
  }
  return best;
}
