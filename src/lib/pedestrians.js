// Voetgangers (pure, geen three): lopen over voetpaden/voetgangersstraten (langs de lijn) en over pleinen
// (willekeurig punt in de polygoon → ander punt). Stoppen als de speler binnen 3 m is; geraakt = geen
// botsschade, maar step() telt de nieuwe aanrijdingen (voor −50 punten, missie- en wanted-telling).
import { cumulative, pointAlong } from './roadGraph.js';
import { startKnock, stepKnock, knockDirection, dodgeStep } from './knockdown.js';
import { bboxOf, pointInPolygon } from './polygon.js';
import { mulberry32 } from './traffic.js';
import { createNearPool, boxOfPoints } from './nearPool.js';
import { createBlockerIndex, pushOut } from './obstacles.js';
import { crossesGate } from './bridgeOpenings.js';

// p.pace: snelheidsfactor per voetganger (standaard 1; src/crowd.js zet die per persona, ouderen ~0,75)
export const PED = { count: 120, speed: 1.3, radius: 0.22, stopDist: 3, hotWeight: 3, cooldown: 3, hitSpeed: 1.5 };
export const PED_DESPAWN = 180;       // m van de speler (per as)
export const PED_RESPAWN = [40, 150]; // m van de speler
// Dichtheid: hooguit één voetganger per PED_PER_WEIGHT gewicht (≈ m looproute, Herestraat/Grote Markt ×3) in de buurt;
// anders klonterden alle voetgangers samen op de paar paden in een rustige wijk of de corridor.
export const PED_PER_WEIGHT = 35;
/**
 * Herplaatsen is duur als er rond de speler weinig plek is (Hoendiep/Hoogkerk: elke poging mislukt na 80 × tot 30
 * punt-in-polygoontests). Hooguit zoveel pogingen per stap, en een gespreide retry, zodat niet alle voetgangers
 * tegelijk (elke seconde) zoeken: dat gaf ritmische haperingen van 50–280 ms.
 */
export const PED_RELOCATE_PER_STEP = 2;
export const PED_MIN_ACTIVE = 10; // dorpskern/corridor niet uitgestorven
const HOT_ROAD = /Herestraat/;
const HOT_PLAZA = /^Grote Markt$/;
const PLAYER = { length: 4.2, width: 1.9 };

/**
 * Laat voetpaden/voetgangersstraten weg waarvan een punt (elke ≤ 2 m langs de lijn) in een gesloten blok ligt
 * (bv. de OSM-binnenpaden door gang en entree van het Groninger Museum): voetgangers liepen er door de muren.
 */
export function dropBlockedPaths(roads, rings) {
  if (!rings?.length) return roads;
  const boxes = rings.map(bboxOf);
  const hit = (x, z) => rings.some((r, i) => { const b = boxes[i]; return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && pointInPolygon([x, z], r); });
  return roads.filter((r) => {
    if ((r.kind !== 'pedestrian' && r.kind !== 'footway') || !r.points) return true;
    for (let i = 0; i < r.points.length; i++) {
      const a = r.points[i], b = r.points[Math.min(i + 1, r.points.length - 1)];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let k = 0; k < n; k++) if (hit(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false;
    }
    return true;
  });
}

/**
 * Loopgebieden met gewicht ∝ lengte (lijnen) of ∝ 2·√oppervlak (pleinen); Herestraat en Grote Markt ×3.
 * @returns {{areas: object[], cumWeight: Float64Array}}
 */
export function buildWalkAreas(roads = [], plazas = []) {
  const areas = [];
  for (const r of roads) {
    if ((r.kind !== 'pedestrian' && r.kind !== 'footway') || !r.points || r.points.length < 2) continue;
    const cum = cumulative(r.points);
    const length = cum.at(-1);
    if (length < 3) continue;
    const hot = HOT_ROAD.test(r.name ?? '');
    const half = Math.max(0, (r.width ?? 2) / 2 - 0.4);
    areas.push({ type: 'line', points: r.points, cum, length, half, hot, weight: length * (hot ? PED.hotWeight : 1) });
  }
  for (const p of plazas) {
    const poly = p.polygon;
    if (!poly || poly.length < 3) continue;
    let a2 = 0;
    for (let i = 0; i < poly.length; i++) { const q = poly[i], s = poly[(i + 1) % poly.length]; a2 += q[0] * s[1] - s[0] * q[1]; }
    const area = Math.abs(a2) / 2;
    if (area < 20) continue;
    const hot = HOT_PLAZA.test(p.name ?? '');
    areas.push({ type: 'poly', polygon: poly, bbox: bboxOf(poly), hot, weight: 2 * Math.sqrt(area) * (hot ? PED.hotWeight : 1) });
  }
  const cumWeight = new Float64Array(areas.length);
  let acc = 0;
  areas.forEach((a, i) => { acc += a.weight; cumWeight[i] = acc; });
  return { areas, cumWeight };
}

/** Afstand van punt (px, pz) tot de rechthoek van de speler (0 = erin). */
export function distToPlayer(px, pz, player) {
  const dx = px - player.x, dz = pz - player.z;
  const fx = Math.sin(player.heading), fz = -Math.cos(player.heading);
  const f = Math.abs(dx * fx + dz * fz) - PLAYER.length / 2;
  const r = Math.abs(dx * -fz + dz * fx) - PLAYER.width / 2;
  const ef = f > 0 ? f : 0, er = r > 0 ? r : 0;
  return Math.sqrt(ef * ef + er * er);
}

/**
 * @param {{areas, cumWeight}} walk  uit buildWalkAreas
 * @param {{count?, rng?, center?: {x,z}|null}} opts  center null → plaatsen bij de eerste step()
 */
export function createPedestrians(walk, { count = PED.count, rng = mulberry32(41), center = { x: 0, z: 0 } } = {}) {
  const { areas, cumWeight } = walk;
  const total = cumWeight.length ? cumWeight[cumWeight.length - 1] : 0;
  const peds = [];
  for (let i = 0; i < (areas.length ? count : 0); i++) {
    peds.push({ id: i, area: -1, x: 0, z: 0, heading: 0, prevX: 0, prevZ: 0, prevHeading: 0, speed: 0,
      t: 0, tt: 0, lat: 0, tx: 0, tz: 0, ox: 0, oz: 0, cooldown: 0, hold: 0, retry: 0, stopped: false, pace: 1 });
  }
  let ref0 = center ? { x: center.x, z: center.z } : null;
  const P = { x: 0, z: 0, dx: 0, dz: 0 };

  // Gebieden rond de speler (Hoogkerk-uitbreiding): gewogen kiezen binnen PED_RESPAWN[1] + 100 m (nearPool.js)
  const nearAreas = createNearPool(areas.map((_, i) => i), (i) => areas[i].bbox ?? boxOfPoints(areas[i].points ?? areas[i].polygon),
    { radius: PED_RESPAWN[1] + 100, weightOf: (i) => areas[i].weight });
  function pickArea(ref = null) {
    let near = ref ? nearAreas(ref.x, ref.z) : null;
    if (near && !(near.idx.length && near.idx.length < areas.length / 2)) near = null; // klein net: alles
    const cum = near ? near.cum : cumWeight, tot = near ? near.total : total;
    const r = rng() * tot;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    return near ? near.idx[lo] : lo;
  }
  /** Aantal voetgangers dat rond ref actief mag zijn (gewicht van de looproutes in de buurt). */
  let density = 1; // 0..1; 's nachts lager (daycycle)
  function budgetAt(ref) {
    const near = nearAreas(ref.x, ref.z);
    const w = near.idx.length && near.idx.length < areas.length / 2 ? near.total : total;
    return Math.min(peds.length, Math.max(PED_MIN_ACTIVE, Math.round(w / PED_PER_WEIGHT * density)));
  }
  // Obstakels: statische cirkels (terrasmeubilair, bierfiets) in een raster + dynamische (paard) uit een functie.
  let blockIndex = null, dynamicFn = null, dynamic = null;
  const PO = { x: 0, z: 0, hit: false }, toward = [0, 0];
  // Wachtlijnen (open brug): wie de lijn in de inrijrichting zou oversteken blijft staan (setGates(fn) → [gate]).
  let gateFn = null, gates = null;
  function setGates(fn) { gateFn = fn; }
  let curRef = null;
  /** Zet iedereen waar inside(x, z) voor geldt elders neer (open brug: wie nog op het val staat). → aantal. */
  function evict(inside) {
    if (!curRef) return 0;
    let n = 0;
    for (const p of peds) {
      if (p.hidden || !inside(p.x, p.z)) continue;
      n++;
      if (!relocate(p, curRef, 6, PED_RESPAWN[1]) && !relocate(p, curRef, 6, Infinity)) p.hidden = true;
    }
    return n;
  }
  function blockedByGate(x0, z0, x1, z1) {
    if (!gates || !gates.length) return false;
    for (let i = 0; i < gates.length; i++) if (crossesGate(gates[i], x0, z0, x1, z1)) return true;
    return false;
  }
  let baseCircles = [], tempSets = [], tempSig = null, tempClock = 0;
  function rebuildBlockers() {
    const all = baseCircles.slice();
    for (const t of tempSets) all.push(...t.circles());
    blockIndex = all.length ? createBlockerIndex(all) : null;
  }
  function setBlockers(circles = [], dyn = null) { baseCircles = circles; dynamicFn = dyn; dynamic = null; rebuildBlockers(); }
  /** Tijdelijke hindernissen (createTemporaryObstacles: kramen die alleen bij een markt staan); het raster wordt opnieuw gemaakt als er een bij komt of weggaat. */
  function setTemporary(sets = []) { tempSets = sets; tempSig = null; tempClock = 0; rebuildBlockers(); }
  function checkTemporary(dt) {
    if (!tempSets.length) return;
    tempClock -= dt;
    if (tempClock > 0) return;
    tempClock = 0.5;
    let sig = 0;
    for (const t of tempSets) sig = sig * 1.000003 + t.signature();
    if (sig !== tempSig) { tempSig = sig; rebuildBlockers(); if (blockIndex) evict((x, z) => !!blockIndex.hit(x, z, 0)); } // wie in een net verschenen kraam staat, elders neerzetten
  }
  const pt = [0, 0];
  function pointInArea(a) {
    const b = a.bbox;
    for (let i = 0; i < 30; i++) {
      pt[0] = b.minX + rng() * (b.maxX - b.minX); pt[1] = b.minZ + rng() * (b.maxZ - b.minZ);
      if (pointInPolygon(pt, a.polygon) && !(blockIndex && blockIndex.hit(pt[0], pt[1], PED.radius + 0.3))) return true;
    }
    return false;
  }
  function newTarget(p) {
    const a = areas[p.area];
    if (a.type === 'line') p.tt = rng() * a.length;
    else if (pointInArea(a)) { p.tx = pt[0]; p.tz = pt[1]; }
  }
  function place(p) {
    const a = areas[p.area];
    if (a.type === 'line') {
      pointAlong(a.points, a.cum, p.t, P);
      p.x = P.x - P.dz * p.lat + p.ox; p.z = P.z + P.dx * p.lat + p.oz;
    }
  }

  /** Plaatst p in een gewogen willekeurig gebied op lo–hi m van ref. */
  function relocate(p, ref, lo, hi) {
    for (let i = 0; i < 80; i++) {
      const ai = pickArea(Number.isFinite(hi) ? ref : null), a = areas[ai];
      let x, z;
      if (a.type === 'line') {
        const t = rng() * a.length;
        pointAlong(a.points, a.cum, t, P); x = P.x; z = P.z;
        const d = Math.hypot(x - ref.x, z - ref.z);
        if (d < lo || d > hi) continue;
        p.area = ai; p.t = t; p.lat = (rng() * 2 - 1) * a.half;
      } else {
        if (!pointInArea(a)) continue;
        x = pt[0]; z = pt[1];
        const d = Math.hypot(x - ref.x, z - ref.z);
        if (d < lo || d > hi) continue;
        p.area = ai; p.x = x; p.z = z;
      }
      p.ox = p.oz = 0; p.cooldown = 0; p.knock = null; p.tip = 0; p.clip = null; p.speed = PED.speed * p.pace;
      newTarget(p);
      place(p);
      p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading;
      return true;
    }
    return false;
  }

  function step(dt, player = null) {
    if (!ref0) {
      ref0 = { x: player?.x ?? 0, z: player?.z ?? 0 };
      for (const p of peds) if (!relocate(p, ref0, 6, PED_RESPAWN[1])) relocate(p, ref0, 6, Infinity);
    }
    const ref = player ?? ref0;
    curRef = ref;
    checkTemporary(dt);
    dynamic = dynamicFn ? dynamicFn() : null;
    gates = gateFn ? gateFn() : null;
    const budget = budgetAt(ref);
    let hits = 0;
    const k = 1 - Math.exp(-dt * 1.5);
    let relocs = 0;
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading;
      if (i >= budget) { p.hidden = true; p.area = -1; p.speed = 0; continue; } // boven de dichtheid: verborgen
      p.hidden = false;
      if (p.retry > 0) p.retry -= dt;
      else if ((p.area < 0 || Math.abs(p.x - ref.x) > PED_DESPAWN || Math.abs(p.z - ref.z) > PED_DESPAWN) && relocs < PED_RELOCATE_PER_STEP) {
        relocs++;
        if (relocate(p, ref, PED_RESPAWN[0], PED_RESPAWN[1])) continue;
        p.retry = 0.5 + rng(); // gespreid: niet alle mislukte voetgangers in dezelfde stap opnieuw
      }
      // nog geen plek (bv. net weer binnen het dichtheidsbudget terwijl de retry nog loopt): niet tonen, niet simuleren
      if (p.area < 0) { p.hidden = true; continue; }
      if (p.cooldown > 0) p.cooldown -= dt;
      const a = areas[p.area];

      // aangereden (lib/knockdown.js): ligt even, schuift uit, staat weer op; loopt in die tijd niet
      if (p.knock) {
        const o = stepKnock(p, dt);
        if (a.type === 'line') { p.ox += o.mx; p.oz += o.mz; place(p); } else { p.x += o.mx; p.z += o.mz; }
        if (blockIndex && pushOut(p.x, p.z, PED.radius, blockIndex, null, null, PO).hit) { if (a.type === 'line') { p.ox += PO.x - p.x; p.oz += PO.z - p.z; } p.x = PO.x; p.z = PO.z; } // niet de gevel in
        p.stopped = true; p.speed = 0; p.clip = p.knock ? 'idle' : null;
        continue;
      }
      // speler: aanrijding (binnen de straal), opzij springen (auto komt eraan) of stoppen (binnen 3 m)
      p.stopped = false;
      if (p.hold > 0) { p.hold -= dt; p.stopped = true; } // schrikt (volger aangereden): blijft even staan
      if (player && Math.abs(p.x - player.x) < 12 && Math.abs(p.z - player.z) < 12) {
        const dg = dodgeStep(p.x, p.z, player, PLAYER.width / 2, dt);
        if (dg) { if (a.type === 'line') { p.ox += dg.x; p.oz += dg.z; } else { p.x += dg.x; p.z += dg.z; } p.stopped = true; }
      }
      if (player && Math.abs(p.x - player.x) < 8 && Math.abs(p.z - player.z) < 8) {
        const d = distToPlayer(p.x, p.z, player);
        if (d < PED.radius) {
          // alleen een aanrijding als de speler echt rijdt (> 1,5 m/s): omver (lib/knockdown.js); stilstaan/kruipen duwt alleen opzij
          if (p.cooldown <= 0 && Math.abs(player.speed ?? 0) > PED.hitSpeed) {
            hits++; p.cooldown = PED.cooldown;
            const kd = knockDirection(player, p.x, p.z);
            startKnock(p, kd.x, kd.z, player.speed);
          }
          // opzij geduwd, naar de dichtstbijzijnde zijkant van de auto
          const rx = Math.cos(player.heading), rz = Math.sin(player.heading);
          const side = (p.x - player.x) * rx + (p.z - player.z) * rz >= 0 ? 1 : -1;
          const r = Math.abs((p.x - player.x) * rx + (p.z - player.z) * rz);
          const push = PLAYER.width / 2 + PED.radius + 0.3 - r;
          if (a.type === 'line') { p.ox += rx * side * push; p.oz += rz * side * push; }
          else { p.x += rx * side * push; p.z += rz * side * push; }
        }
        if (d < PED.stopDist) p.stopped = true;
      }

      if (a.type === 'line') {
        if (!p.stopped) { p.ox -= p.ox * k; p.oz -= p.oz * k; } // duw-offset veert pas terug als de speler weg is
        if (!p.stopped) {
          const rem = p.tt - p.t, t0 = p.t, x0 = p.x, z0 = p.z;
          const s = PED.speed * p.pace * dt;
          if (Math.abs(rem) <= s) { p.t = p.tt; newTarget(p); } else p.t += rem > 0 ? s : -s;
          if (gates && gates.length) { place(p); if (blockedByGate(x0, z0, p.x, p.z)) { p.t = t0; p.stopped = true; } }
        }
        const dir = p.tt >= p.t ? 1 : -1;
        place(p);
        if ((blockIndex || dynamic) && pushOut(p.x, p.z, PED.radius, blockIndex, dynamic, null, PO).hit) { p.ox += PO.x - p.x; p.oz += PO.z - p.z; p.x = PO.x; p.z = PO.z; if (PO.stuck && curRef && !relocate(p, curRef, 6, PED_RESPAWN[1])) p.hidden = true; } // om een obstakel heen (vast: elders neerzetten)
        if (!p.stopped) p.heading = Math.atan2(P.dx * dir, -P.dz * dir);
      } else if (!p.stopped) {
        const dx = p.tx - p.x, dz = p.tz - p.z;
        const d = Math.sqrt(dx * dx + dz * dz), s = PED.speed * p.pace * dt;
        if (d <= s) { p.x = p.tx; p.z = p.tz; newTarget(p); }
        else { const x0 = p.x, z0 = p.z; p.x += (dx / d) * s; p.z += (dz / d) * s; p.heading = Math.atan2(dx, -dz);
          if (blockedByGate(x0, z0, p.x, p.z)) { p.x = x0; p.z = z0; p.stopped = true; }
          if (blockIndex || dynamic) { // langs het obstakel schuiven; zit er geen doorkomen aan: stap terug en ander doel
            toward[0] = p.tx; toward[1] = p.tz;
            if (pushOut(p.x, p.z, PED.radius, blockIndex, dynamic, toward, PO).hit) {
              if (PO.stuck) { p.x = x0; p.z = z0; newTarget(p); if (curRef && blockIndex?.hit(x0, z0, 0) && !relocate(p, curRef, 6, PED_RESPAWN[1])) p.hidden = true; } // vast in een hindernis: elders neerzetten else { p.x = PO.x; p.z = PO.z; }
            }
          }
        }
      }
      p.speed = p.stopped ? 0 : PED.speed * p.pace;
    }
    return hits;
  }

  if (ref0) for (const p of peds) if (!relocate(p, ref0, 6, PED_RESPAWN[1])) relocate(p, ref0, 6, Infinity);
  return { peds, step, setBlockers, setTemporary, setGates, evict, isHot: (p) => p.area >= 0 && !!areas[p.area]?.hot, set density(f) { density = Math.min(1, Math.max(0, f)); }, get density() { return density; }, get placed() { return ref0 !== null; } };
}
