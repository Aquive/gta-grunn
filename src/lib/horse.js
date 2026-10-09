// Haflinger met amazone (pure logica): padkeuze (Kerkstraat in Hoogkerk), heen-en-weer stappen aan de straatkant met
// keren, af en toe stilstaan, schrikken (draf → stilstaan) bij een duw of een rakelings passerende auto; gangen
// (stap = viertakt, draf = diagonale paren), pose per bot, hoefslagen en botsrechthoek. Rendering: src/horse.js.
import { project } from './coords.js';
import { wrapAngle } from './pose.js';

export const HORSE = {
  walkSpeed: 1.5, trotSpeed: 3.2, turnSpeed: 1.0,
  walkStride: 1.45, trotStride: 2.3, // m per gangcyclus (hoeven glijden niet)
  edgeMargin: 1.1, // afstand van de wegrand tot de hartlijn van het paard
  length: 2.4, width: 0.8, rectForward: 0.25, // botsrect: hoofd steekt voor de schoft uit
  pushMax: 2.5, pushReturn: 0.5, // duw door de speler: max verschuiving en terugstapsnelheid (m/s)
  spookDist: 3.5, spookSpeed: 5, trotTime: 1.6, afterSpook: 2.5,
};

/** Kerkstraat in Hoogkerk (dorpskern), ~4,4 km west van de Grote Markt. */
export const HOOGKERK_TARGET = project(53.213, 6.50);

const frac = (v) => v - Math.floor(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** Deterministisch 0..1 uit twee getallen (geen Math.random). */
export function hash01(a, b = 0) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// ---------- pad

export function makePath(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, cum, length: cum[cum.length - 1] };
}

/** Punt + eenheidstangent op booglengte s (geklemd). */
export function pointAt(path, s) {
  const { points, cum } = path;
  s = clamp(s, 0, path.length);
  let i = 1;
  while (i < points.length - 1 && cum[i] < s) i++;
  const a = points[i - 1], b = points[i], len = cum[i] - cum[i - 1] || 1;
  const t = (s - cum[i - 1]) / len, fx = (b[0] - a[0]) / len, fz = (b[1] - a[1]) / len;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, fx, fz };
}

function segProject(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2, 0, 1) : 0;
  return { t, d: Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]) };
}
function polyDist(points, p) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) best = Math.min(best, segProject(p, points[i], points[i + 1]).d);
  return best;
}

/** Booglengte van het dichtstbijzijnde punt op het pad. */
export function projectOnPath(path, x, z) {
  let best = Infinity, s = 0;
  for (let i = 0; i < path.points.length - 1; i++) {
    const r = segProject([x, z], path.points[i], path.points[i + 1]);
    if (r.d < best) { best = r.d; s = path.cum[i] + r.t * (path.cum[i + 1] - path.cum[i]); }
  }
  return s;
}

const near = (a, b, tol = 1.5) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;

/**
 * Weg met naam `name` het dichtst bij `target` (binnen maxDist), met aansluitende stukken van dezelfde naam aan beide
 * kanten aangeplakt. {points, width} of null (bijv. als Hoogkerk nog niet in city.json staat).
 */
export function pickKerkstraat(roads, target, { name = 'Kerkstraat', maxDist = 1500 } = {}) {
  const cands = (roads ?? []).filter((r) => r.name === name && r.points?.length >= 2);
  let best = null, bestD = maxDist;
  for (const r of cands) { const d = polyDist(r.points, [target.x, target.z]); if (d < bestD) { bestD = d; best = r; } }
  if (!best) return null;
  let pts = best.points.map((p) => [p[0], p[1]]);
  const used = new Set([best]);
  for (let grew = true; grew;) {
    grew = false;
    for (const r of cands) {
      if (used.has(r)) continue;
      const rp = r.points.map((p) => [p[0], p[1]]), head = pts[0], tail = pts[pts.length - 1];
      if (near(tail, rp[0])) pts = pts.concat(rp.slice(1));
      else if (near(tail, rp[rp.length - 1])) pts = pts.concat(rp.reverse().slice(1));
      else if (near(head, rp[rp.length - 1])) pts = rp.slice(0, -1).concat(pts);
      else if (near(head, rp[0])) pts = rp.reverse().slice(0, -1).concat(pts);
      else continue;
      used.add(r); grew = true;
    }
  }
  return { points: pts, width: best.width ?? 6 };
}

/** Debug (?horse=x,z): de dichtstbijzijnde weg, ongeacht naam. */
export function nearestRoadPath(roads, x, z, maxDist = 80) {
  let best = null, bestD = maxDist;
  for (const r of roads ?? []) {
    if (!(r.points?.length >= 2)) continue;
    const d = polyDist(r.points, [x, z]);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best ? { points: best.points.map((p) => [p[0], p[1]]), width: best.width ?? 6 } : null;
}

/**
 * ?horse=1 (op de spawn) of ?horse=x,z; &horsestill=<fase 0..1> zet het paard stil in die stapfase (screenshots),
 * &horseh=<heading>. null = geen debugpaard.
 */
export function parseHorseParam(search, spawn) {
  const q = new URLSearchParams(search);
  if (!q.has('horse')) return null;
  const v = q.get('horse');
  let x, z;
  if (v === '1' || v === '') { x = spawn.x; z = spawn.z; } else {
    const m = v.split(',').map((t) => (t.trim() === '' ? NaN : Number(t)));
    if (m.length !== 2 || !m.every(Number.isFinite)) return null;
    [x, z] = m;
  }
  const still = q.has('horsestill') && Number.isFinite(Number(q.get('horsestill'))) ? frac(Number(q.get('horsestill'))) : null;
  const h = Number(q.get('horseh'));
  return { x, z, still, heading: q.has('horseh') && Number.isFinite(h) ? h : null };
}

// ---------- gedrag

/**
 * @param {{points, width}|null} route  null = vast op `start` (debug)
 * @param {{start?: {x,z}, seed?, still?: number|null, heading?: number|null}} opts
 */
export function createHorseSim(route, { start = null, seed = 1, still = null, heading = null } = {}) {
  const path = route && route.points.length >= 2 ? makePath(route.points) : null;
  const o = route ? clamp((route.width ?? 6) / 2 - HORSE.edgeMargin, 0.9, 3.5) : 0;
  const fixed = !path || still !== null || path.length < 2 * o + 3;
  const st = {
    x: start?.x ?? 0, z: start?.z ?? 0, heading: heading ?? 0, prevX: 0, prevZ: 0, prevHeading: 0,
    s: 0, dir: 1, lat: o, mode: fixed ? 'stand' : 'walk', timer: 0, theta: 0, s0: 0, turnDir: 1,
    sinceStop: 0, stopAfter: 0, stops: 0, phase: still ?? 0, gait: 'walk', speed: 0, move: still !== null ? 1 : 0,
    ox: 0, oz: 0, lastOx: 0, lastOz: 0, spookCool: 0, t: 0, trotting: false,
  };
  const nextStop = () => 25 + 35 * hash01(seed, st.stops * 2 + 1);
  st.stopAfter = nextStop();
  if (path) {
    const lo = Math.min(o + 0.5, path.length / 2), hi = Math.max(path.length - o - 0.5, path.length / 2);
    st.s = clamp(start ? projectOnPath(path, start.x, start.z) : path.length * hash01(seed, 99), lo, hi);
    st.dir = hash01(seed, 7) < 0.5 && !start ? -1 : 1;
    st.lat = st.dir * o;
    const p = pointAt(path, st.s);
    if (heading === null) st.heading = Math.atan2(p.fx * st.dir, -p.fz * st.dir);
    if (still === null) { st.x = p.x - p.fz * st.lat; st.z = p.z + p.fx * st.lat; }
  }
  const baseX = st.x, baseZ = st.z;
  st.prevX = st.x; st.prevZ = st.z; st.prevHeading = st.heading;

  function spook() {
    st.spookCool = 5;
    if (fixed || st.mode === 'turn') return;
    st.mode = 'trot'; st.timer = HORSE.trotTime;
  }

  function step(dt, actor = null) {
    st.t += dt;
    st.prevX = st.x; st.prevZ = st.z; st.prevHeading = st.heading;
    st.spookCool = Math.max(0, st.spookCool - dt);
    // duw door de botsing (resolveCollisions: a.x += dx, a.ox += dx) → schrikken
    if (Math.hypot(st.ox - st.lastOx, st.oz - st.lastOz) > 1e-3) spook();
    else if (actor && st.spookCool <= 0 && Math.abs(actor.speed ?? 0) > HORSE.spookSpeed
      && Math.hypot(actor.x - st.x, actor.z - st.z) < HORSE.spookDist) spook();
    // zachtjes terug naar de eigen lijn
    const om = Math.hypot(st.ox, st.oz);
    if (om > 0) {
      const k = Math.max(0, Math.min(om, HORSE.pushMax) - HORSE.pushReturn * dt) / om;
      st.ox *= k; st.oz *= k;
      if (Math.hypot(st.ox, st.oz) < 1e-4) st.ox = st.oz = 0;
    }
    st.lastOx = st.ox; st.lastOz = st.oz;

    let dist = 0;
    if (fixed) {
      st.x = baseX + st.ox; st.z = baseZ + st.oz;
      if (still === null) st.move = Math.max(0, st.move - 3 * dt);
      st.gait = 'walk'; st.speed = 0;
      return st;
    }
    const L = path.length;
    let px, pz;
    if (st.mode === 'walk' || st.mode === 'trot') {
      const v = st.mode === 'trot' ? HORSE.trotSpeed : HORSE.walkSpeed, ds = v * dt;
      const end = st.dir > 0 ? st.s + ds >= L - o - 0.3 : st.s - ds <= o + 0.3;
      if (end) {
        st.trotting = st.mode === 'trot';
        st.mode = 'turn'; st.theta = 0; st.s0 = st.s; st.turnDir = st.dir;
      } else {
        st.s += st.dir * ds; dist = ds;
        st.lat += clamp(st.dir * o - st.lat, -0.5 * dt, 0.5 * dt);
        if (st.mode === 'walk') {
          st.sinceStop += ds;
          if (st.sinceStop >= st.stopAfter) {
            st.mode = 'stand'; st.timer = 3 + 5 * hash01(seed, st.stops * 2); st.stops++;
            st.sinceStop = 0; st.stopAfter = nextStop();
          }
        } else if ((st.timer -= dt) <= 0) { st.mode = 'stand'; st.timer = HORSE.afterSpook; }
      }
    }
    if (st.mode === 'turn') {
      // U-bocht als halve cirkel in (s, lat): van rechts in de oude richting naar rechts in de nieuwe richting
      const v = st.trotting ? HORSE.trotSpeed * 0.6 : HORSE.turnSpeed;
      const th0 = st.theta;
      st.theta = Math.min(Math.PI, st.theta + (v * dt) / o);
      dist = (st.theta - th0) * o;
      st.s = st.s0 + st.turnDir * o * Math.sin(st.theta);
      st.lat = st.turnDir * o * Math.cos(st.theta);
      if (st.theta >= Math.PI) {
        st.dir = -st.turnDir;
        st.mode = st.trotting ? 'stand' : 'walk';
        st.timer = HORSE.afterSpook; st.trotting = false;
      }
    } else if (st.mode === 'stand') {
      if ((st.timer -= dt) <= 0) st.mode = 'walk';
    }
    const p = pointAt(path, st.s);
    px = p.x - p.fz * st.lat; pz = p.z + p.fx * st.lat;
    const mx = px - (st.x - st.ox), mz = pz - (st.z - st.oz); // padbeweging zonder duw
    st.x = px + st.ox; st.z = pz + st.oz;
    if (dist > 1e-5 && Math.hypot(mx, mz) > 1e-6) {
      const target = Math.atan2(mx, -mz);
      st.heading = wrapAngle(st.heading + clamp(wrapAngle(target - st.heading), -3 * dt, 3 * dt));
    }
    st.gait = st.mode === 'trot' || (st.mode === 'turn' && st.trotting) ? 'trot' : 'walk';
    st.speed = dist / dt;
    st.phase = frac(st.phase + dist / (st.gait === 'trot' ? HORSE.trotStride : HORSE.walkStride));
    st.move = clamp(st.move + (dist > 0 ? 3 : -3) * dt, 0, 1);
    return st;
  }

  const out = [];
  let ring = null;
  /** Andere dynamische rects + het paard (als het binnen r van de speler is), voor resolveCollisions. */
  function nearbyRects(base, actor, r = 20) {
    if (Math.abs(st.x - actor.x) > r || Math.abs(st.z - actor.z) > r) return base ?? out.slice(0, 0);
    out.length = 0;
    if (base) for (let i = 0; i < base.length; i++) out.push(base[i]);
    ring = horseRing(st, ring ?? undefined);
    out.push(ring);
    return out;
  }

  return { state: st, path, offset: o, step, nearbyRects };
}

/** Rechthoek (4 hoeken + sluitpunt, zelfde volgorde als traffic.agentRing) met `.agent` = de paardstaat. */
export function horseRing(st, ring = Array.from({ length: 5 }, () => [0, 0])) {
  const hl = HORSE.length / 2, hw = HORSE.width / 2;
  const fx = Math.sin(st.heading), fz = -Math.cos(st.heading), rx = Math.cos(st.heading), rz = Math.sin(st.heading);
  const cx = st.x + fx * HORSE.rectForward, cz = st.z + fz * HORSE.rectForward;
  const set = (p, f, r) => { p[0] = cx + fx * f + rx * r; p[1] = cz + fz * f + rz * r; };
  set(ring[0], hl, -hw); set(ring[1], hl, hw); set(ring[2], -hl, hw); set(ring[3], -hl, -hw);
  ring[4][0] = ring[0][0]; ring[4][1] = ring[0][1];
  ring.agent = st;
  return ring;
}

// ---------- animatie

// Benen: [linksvoor, rechtsvoor, linksachter, rechtsachter]. Fase 0 van een been = hoef neer.
export const GAITS = {
  // stap: viertakt LA → LV → RA → RV
  walk: { offsets: [0.75, 0.25, 0, 0.5], duty: 0.62, upper: 0.3, lift: 0.95, nod: 0.085, bob: 0.02, tail: 0.1 },
  // draf: diagonale paren (LV+RA, RV+LA)
  trot: { offsets: [0, 0.5, 0.5, 0], duty: 0.45, upper: 0.38, lift: 1.25, nod: 0.03, bob: 0.05, tail: 0.18 },
};

const smooth = (u) => u * u * (3 - 2 * u);
/** Hoek bovenbeen (+ = hoef naar voren) en onderbeen t.o.v. bovenbeen. Achter buigt de hak andersom dan de knie. */
export function legAngles(p, g, hind) {
  if (p < g.duty) return { upper: g.upper * (1 - 2 * (p / g.duty)), lower: 0 };
  const u = (p - g.duty) / (1 - g.duty);
  const bend = g.lift * Math.sin(Math.PI * u) * (hind ? 0.75 : 1);
  return { upper: g.upper * (-1 + 2 * smooth(u)), lower: hind ? bend : -bend };
}

/** Rust-animatie: af en toe staartzwiep en hoofdschudden, langzaam hoofd op en neer (deterministisch in t). */
export function idlePose(t) {
  const env = (period, len, off) => { const u = frac((t + off) / period) * period; return u < len ? Math.sin((Math.PI * u) / len) : 0; };
  return {
    tailYaw: 0.5 * Math.sin(t * 7.5) * env(5.3, 1.4, 0),
    headYaw: 0.28 * Math.sin(t * 12) * env(8.7, 0.9, 3.1),
    head: -0.05 + 0.07 * Math.sin(t * 0.45) + 0.08 * env(11.3, 2.5, 6),
    neck: 0.04 * Math.sin(t * 0.3 + 1),
  };
}

/** Pose per bot. move 0..1 mengt van stilstaan (idle) naar de gang. */
export function horsePose({ phase = 0, gait = 'walk', move = 1, t = 0 }) {
  const g = GAITS[gait] ?? GAITS.walk;
  const legs = g.offsets.map((off, i) => {
    const a = legAngles(frac(phase + off), g, i >= 2);
    return { upper: (a.upper * move) || 0, lower: (a.lower * move) || 0 };
  });
  const idle = idlePose(t), still = 1 - move, w = 4 * Math.PI * phase;
  return {
    legs,
    head: g.nod * Math.sin(w) * move + idle.head * still,
    neck: 0.5 * g.nod * Math.sin(w - 0.6) * move + idle.neck * still,
    headYaw: idle.headYaw * still,
    tailYaw: g.tail * Math.sin(2 * Math.PI * phase) * move + idle.tailYaw * still,
    tailPitch: gait === 'trot' ? 0.25 * move : 0,
    bob: -g.bob * Math.abs(Math.cos(w / 2)) * move,
    roll: 0.02 * Math.sin(2 * Math.PI * phase) * move,
    // amazone: in draf lichtrijden (1× omhoog per diagonaal paar), in stap licht meebewegen
    riderUp: (gait === 'trot' ? 0.07 * Math.max(0, Math.sin(w)) : 0.012 * Math.sin(w)) * move,
    riderPitch: (gait === 'trot' ? 0.12 : 0.03 * Math.sin(w)) * move,
  };
}

/** Aantal hoeven dat neerkomt tussen fase a en b (b ≥ a, mag > 1 verder). */
export function footfalls(a, b, gait = 'walk') {
  let n = 0;
  for (const off of (GAITS[gait] ?? GAITS.walk).offsets) n += Math.floor(b + off) - Math.floor(a + off);
  return n;
}

/** Volume van één hoefslag op afstand d (m). */
export function hoofGain(d) {
  return d >= 45 ? 0 : 0.16 * (1 - d / 45) ** 2;
}
