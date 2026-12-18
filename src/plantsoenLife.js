/**
 * Leven in het Noorderplantsoen (ronde 2): festivalpubliek (rijen bij de kramen, groepjes bij tafels en tenten,
 * publiek voor het podium, slenteraars rond de vijver) en parkbezoekers (groepjes op de gazons, joggers rond de
 * vijver, wandelaars op de paden). Alles via het gedeelde VAT-systeem (src/people.js, 0 extra draw calls).
 * Hoeveel er zichtbaar zijn hangt af van het uur (lib/plantsoenDecor.js festivalCrowd/parkCrowd): 's avonds druk.
 * Het VAT-systeem heeft geen zit- of lighouding: iedereen staat (stil = 'idle', drinken = 'drink') of loopt.
 */
import { getPeople } from './people.js';
import { hash2 } from './lib/plantsoen.js';
import { festivalCrowd, parkCrowd } from './lib/plantsoenDecor.js';
import { STALL_SIZE } from './lib/festival.js';

const ID_BASE = 600000;
const headingTo = (dx, dz) => Math.atan2(dx, -dz);

function agent(id, x, z, h, extra = {}) {
  return { id, x, z, prevX: x, prevZ: z, heading: h, prevHeading: h, speed: 0, hidden: true, rank: hash2(x, z, id % 97), ...extra };
}

/** Groepje van n rond (cx, cz), iedereen kijkt naar het midden. */
function group(list, cx, cz, n, { drink = 0.4, base = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash2(cx, cz, i) * 0.8, r = 0.55 + 0.25 * hash2(cx, cz, i + 9);
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const d = hash2(x, z, 5) < drink;
    list.push(agent(base + list.length, x, z, headingTo(cx - x, cz - z), d ? { clip: 'drink', clipPhase: hash2(x, z, 6), drinkRate: 0.08 + 0.1 * hash2(x, z, 7) } : {}));
  }
}

/** Lus (gesloten polyline) met cumulatieve lengte. */
function loopOf(pts) {
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, cum, len: cum.at(-1) };
}
function along(loop, s) {
  s = ((s % loop.len) + loop.len) % loop.len;
  let i = 1;
  while (loop.cum[i] < s) i++;
  const a = loop.pts[i - 1], b = loop.pts[i % loop.pts.length], t = (s - loop.cum[i - 1]) / Math.max(1e-6, loop.cum[i] - loop.cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]];
}

/**
 * @param {{plan?: object|null, loop?: number[][], spots?: object[], paths?: number[][][], bridgeY?: number}} o
 * @returns {{update(dt, hours, camera), stats}}
 */
export function createParkLife({ plan = null, loop = [], spots = [], paths = [], bridgeY = null } = {}) {
  const fest = [], park = [], movers = [];
  // --- festival ---
  if (plan) {
    for (const s of plan.stalls) { // rij voor het luik
      const hd = STALL_SIZE[s.kind][1], n = 2 + Math.floor(hash2(s.x, s.z, 1) * 3);
      const fx = Math.sin(s.rot), fz = Math.cos(s.rot), rx = Math.cos(s.rot), rz = -Math.sin(s.rot);
      for (let i = 0; i < n; i++) {
        const d = hd + 0.9 + i * 0.75, lat = (hash2(s.x, s.z, i + 3) - 0.5) * 0.8 + (i % 2 ? 0.4 : -0.3);
        const x = s.x + fx * d + rx * lat, z = s.z + fz * d + rz * lat;
        fest.push(agent(ID_BASE + fest.length, x, z, headingTo(-fx, -fz)));
      }
    }
    for (const t of plan.tables) { // staan en drinken langs de tafels
      const fx = Math.sin(t.rot), fz = Math.cos(t.rot), rx = Math.cos(t.rot), rz = -Math.sin(t.rot);
      for (let k = 0; k < t.n; k++) {
        const off = (k - (t.n - 1) / 2) * 2.4;
        for (const side of [-1, 1]) for (const along2 of [-1.8, 0, 1.8]) {
          if (hash2(t.x + off, t.z + along2, side + 3) < 0.35) continue;
          const lz = off + side * 1.05, x = t.x + rx * along2 + fx * lz, z = t.z + rz * along2 + fz * lz;
          const d = hash2(x, z, 2) < 0.6;
          fest.push(agent(ID_BASE + fest.length, x, z, headingTo(-fx * side, -fz * side), d ? { clip: 'drink', clipPhase: hash2(x, z, 6), drinkRate: 0.1 } : {}));
        }
      }
    }
    for (const b of plan.big) {
      const fx = Math.sin(b.rot), fz = Math.cos(b.rot), rx = Math.cos(b.rot), rz = -Math.sin(b.rot);
      if (b.kind === 'podium') { // publiek in een waaier voor het podium
        for (let row = 0; row < 5; row++) for (let c = -4 - row; c <= 4 + row; c++) {
          if (hash2(row, c, 11) < 0.25) continue;
          const d = 5 + row * 1.1 + hash2(row, c, 12) * 0.4, lat = c * 0.95 + (hash2(row, c, 13) - 0.5) * 0.5;
          const x = b.x + fx * d + rx * lat, z = b.z + fz * d + rz * lat;
          fest.push(agent(ID_BASE + fest.length, x, z, headingTo(b.x - x, b.z - z), hash2(row, c, 14) < 0.25 ? { clip: 'drink', clipPhase: hash2(row, c, 15), drinkRate: 0.12 } : {}));
        }
      } else { // wachtenden en groepjes bij de ingang
        const d = b.r + 2.5;
        group(fest, b.x + fx * d - rx * 2.2, b.z + fz * d - rz * 2.2, 3, { base: ID_BASE });
        group(fest, b.x + fx * (d + 1.5) + rx * 2.5, b.z + fz * (d + 1.5) + rz * 2.5, 4, { base: ID_BASE });
      }
    }
    // los publiek tussen de kramen en tafels
    for (const t of plan.tables) group(fest, t.x + Math.cos(t.rot) * 4.2, t.z - Math.sin(t.rot) * 4.2, 3 + Math.floor(hash2(t.x, t.z, 4) * 2), { base: ID_BASE });
    if (plan.bridge && bridgeY !== null) { // een paar mensen op de loopbrug, uitkijkend over het water
      const [ax, az] = plan.bridge.a, [bx, bz] = plan.bridge.b;
      for (const t of [0.35, 0.42, 0.62]) {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, side = t < 0.5 ? 1 : -1, ux = (bx - ax), uz = (bz - az), L = Math.hypot(ux, uz);
        const px = x - uz / L * 0.7 * side, pz = z + ux / L * 0.7 * side;
        fest.push(agent(ID_BASE + fest.length, px, pz, headingTo(-uz * side, ux * side), { gy: bridgeY + 0.25 * Math.sin(Math.PI * t) }));
      }
    }
  }
  // slenteraars rond de vijver (festival) en joggers (park)
  const lp = loop.length > 8 ? loopOf(loop) : null;
  if (lp) {
    const n = plan ? 46 : 0;
    for (let i = 0; i < n; i++) {
      const a = agent(ID_BASE + 5000 + i, 0, 0, 0, { s: hash2(i, 1, 21) * lp.len, v: (hash2(i, 2, 21) < 0.5 ? 1 : -1) * (0.9 + 0.4 * hash2(i, 3, 21)), lat: (hash2(i, 4, 21) - 0.5) * 2.2, loop: lp, pause: 0 });
      fest.push(a); movers.push(a);
    }
    for (let i = 0; i < 7; i++) {
      const a = agent(ID_BASE + 6000 + i, 0, 0, 0, { s: hash2(i, 5, 22) * lp.len, v: (hash2(i, 6, 22) < 0.5 ? 1 : -1) * (2.6 + 0.6 * hash2(i, 7, 22)), lat: (hash2(i, 8, 22) - 0.5) * 1.2, loop: lp, pause: 0, jog: true });
      park.push(a); movers.push(a);
    }
  }
  // wandelaars op parkpaden (heen en weer)
  for (let i = 0; i < Math.min(paths.length, 18); i++) {
    const p = paths[Math.floor(hash2(i, 9, 23) * paths.length)];
    if (!p || p.length < 2) continue;
    const l = loopOf([...p, ...p.slice(1, -1).reverse()]); // heen en terug als lus
    const a = agent(ID_BASE + 7000 + i, 0, 0, 0, { s: hash2(i, 10, 23) * l.len, v: 1.0 + 0.35 * hash2(i, 11, 23), lat: (hash2(i, 12, 23) - 0.5) * 1.0, loop: l, pause: 0 });
    park.push(a); movers.push(a);
  }
  for (const s of spots) group(park, s.x, s.z, s.size, { drink: 0.15, base: ID_BASE + 8000 });

  const people = getPeople();
  if (fest.length) people.addSource({ list: fest, kind: 'ped', idBase: ID_BASE, priority: -1 });
  if (park.length) people.addSource({ list: park, kind: 'ped', idBase: ID_BASE + 20000, priority: -1 });
  const stats = { festival: fest.length, park: park.length, zichtbaar: 0 };

  for (const a of movers) step(a, 0);
  function step(a, dt) {
    a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading;
    if (a.pause > 0) { a.pause -= dt; a.speed = 0; }
    else {
      a.s += a.v * dt; a.speed = Math.abs(a.v);
      if (!a.jog && dt > 0 && hash2(Math.floor(a.s), a.id, 31) < 0.004) a.pause = 2 + 6 * hash2(a.s, a.id, 32); // even stilstaan
    }
    const [x, z, dx, dz] = along(a.loop, a.s), L = Math.hypot(dx, dz) || 1, sg = Math.sign(a.v);
    a.x = x - dz / L * a.lat; a.z = z + dx / L * a.lat;
    if (a.speed > 0 || dt === 0) a.heading = headingTo(dx * sg, dz * sg);
    if (dt === 0) { a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading; }
  }

  let t = 0;
  function update(dt, hours, camera, cx = -738, cz = -482) {
    t += dt;
    const near = !camera || Math.hypot(camera.position.x - cx, camera.position.z - cz) < 420;
    const f = festivalCrowd(hours), p = parkCrowd(hours);
    let vis = 0;
    for (const a of fest) { a.hidden = !near || a.rank >= f; if (!a.hidden) vis++; }
    for (const a of park) { a.hidden = !near || a.rank >= p; if (!a.hidden) vis++; }
    stats.zichtbaar = vis;
    if (!near) return;
    const d = Math.min(0.1, dt);
    for (const a of movers) if (!a.hidden) step(a, d);
    for (const a of fest) if (a.clip === 'drink' && !a.hidden) a.clipPhase = (a.clipPhase + d * a.drinkRate) % 1;
    for (const a of park) if (a.clip === 'drink' && !a.hidden) a.clipPhase = (a.clipPhase + d * a.drinkRate) % 1;
    for (const a of fest) if (!a.loop) { a.prevX = a.x; a.prevZ = a.z; a.prevHeading = a.heading; }
  }
  return { update, stats };
}
