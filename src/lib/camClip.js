// Camera-occlusie voor de volgcamera (te voet, auto, fiets, bus, boot): de camera gaat niet door gebouwen.
// Puur (geen three.js): analytische tests van een paar stralen (doel → camera) tegen gebouwprisma's
// (2D-footprint × [voet, top]) via een eigen celindex. Bomen, lantaarns, borden en kleine props tellen niet mee.
//  - Raakt een straal iets, dan schuift de camera direct naar binnen tot vóór het raakpunt (minus `margin`).
//  - Is het zicht weer vrij, dan gaat de afstand langzaam terug (na `holdS`, met `outRate`): geen pompen bij hoeken.
//  - Dichtbij een muur zakt het near-vlak (1 m → `nearClose`), zodat er geen gevel tussen camera en speler wegvalt.
// Binnen (Forum, torenomloop): het pand waarin het doel staat telt niet; lib/walkables.js clampCamera doet daar de rest.
// ?camclip=0 = oud gedrag.

const CELL = 32;
const nkey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);

/**
 * Index van prisma's. `entries`: [{ ring: [[x, z], …], base?, top?, height? }]. Ontbrekende `base` wordt lui
 * opgevraagd via `baseOf(ring)` (grondhoogte), `top` = base + height.
 */
export function createPrismIndex(entries, { baseOf = () => 0, cell = CELL } = {}) {
  const cells = new Map();
  const list = [];
  for (const e of entries) {
    const ring = e.ring;
    if (!ring || ring.length < 3) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of ring) {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1];
    }
    const it = { ring, minX, maxX, minZ, maxZ, base: e.base, top: e.top, height: e.height ?? 0, stamp: 0 };
    list.push(it);
    for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx++) {
      for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz++) {
        const k = nkey(cx, cz), l = cells.get(k);
        if (l) l.push(it); else cells.set(k, [it]);
      }
    }
  }
  let stamp = 0;
  const heights = (it) => {
    if (it.base === undefined) it.base = baseOf(it.ring) ?? 0;
    if (it.top === undefined) it.top = it.base + it.height;
  };
  /** Roept fn(it) één keer aan voor elk prisma waarvan de bbox het vak raakt. */
  const each = (minX, maxX, minZ, maxZ, fn) => {
    stamp++;
    for (let cx = Math.floor(minX / cell); cx <= Math.floor(maxX / cell); cx++) {
      for (let cz = Math.floor(minZ / cell); cz <= Math.floor(maxZ / cell); cz++) {
        const l = cells.get(nkey(cx, cz));
        if (!l) continue;
        for (let i = 0; i < l.length; i++) {
          const it = l[i];
          if (it.stamp === stamp) continue;
          it.stamp = stamp;
          if (it.maxX < minX || it.minX > maxX || it.maxZ < minZ || it.minZ > maxZ) continue;
          heights(it);
          fn(it);
        }
      }
    }
  };
  return { list, each, size: list.length };
}

function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Eerste raakpunt (0..1 langs de straal) van de straal o → p met een prisma, of Infinity. Prisma's waarvan
 * de xz van `o` binnen de footprint ligt en o lager dan de top staat, tellen niet (speler binnen: Forum, toren).
 */
export function prismHit(it, ox, oy, oz, px, py, pz) {
  const dx = px - ox, dy = py - oy, dz = pz - oz;
  const ring = it.ring;
  const oIn = inRing(ox, oz, ring);
  if (oIn && oy < it.top) return Infinity;
  let best = Infinity;
  // dak: alleen als de straal van boven de top naar onder de top gaat
  if (oy >= it.top && py < it.top) {
    const t = (oy - it.top) / (oy - py);
    if (inRing(ox + dx * t, oz + dz * t, ring)) best = t;
  }
  // muren
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1], ex = ring[i][0] - ax, ez = ring[i][1] - az;
    const den = dx * ez - dz * ex;
    if (den === 0) continue;
    const wx = ax - ox, wz = az - oz;
    const t = (wx * ez - wz * ex) / den;
    if (t < 0 || t >= best || t > 1) continue;
    const u = (wx * dz - wz * dx) / den;
    if (u < 0 || u > 1) continue;
    const y = oy + dy * t;
    if (y < it.top && y > it.base - 1) best = t;
  }
  return best;
}

/** Eerste raakpunt (0..1) van de straal o → p met de index, of 1 als het zicht vrij is. */
export function rayClear(index, ox, oy, oz, px, py, pz) {
  let best = 1;
  index.each(Math.min(ox, px), Math.max(ox, px), Math.min(oz, pz), Math.max(oz, pz), (it) => {
    const t = prismHit(it, ox, oy, oz, px, py, pz);
    if (t < best) best = t;
  });
  return best;
}

/**
 * Toegestane afstand (m) van het doel o naar de gewenste camera p: drie stralen (midden, links, rechts op `radius`
 * dwars naast de camera), het kortste raakpunt telt, minus `margin`. Vrij zicht → de volle lengte.
 */
export function clipDistance(index, o, p, { radius = 0.35, margin = 0.4, min = 0.25 } = {}) {
  const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) return { dist: len, len, hit: false };
  const h = Math.hypot(dx, dz);
  const sx = h > 1e-6 ? -dz / h * radius : radius, sz = h > 1e-6 ? dx / h * radius : 0;
  let t = rayClear(index, o.x, o.y, o.z, p.x, p.y, p.z);
  t = Math.min(t, rayClear(index, o.x, o.y, o.z, p.x + sx, p.y, p.z + sz));
  t = Math.min(t, rayClear(index, o.x, o.y, o.z, p.x - sx, p.y, p.z - sz));
  if (t >= 1) return { dist: len, len, hit: false };
  return { dist: Math.max(min, Math.min(len, t * len - margin)), len, hit: true };
}

/** Kortste horizontale afstand van (x, z) tot een muur van een prisma dat hoger reikt dan y (binnen `range`). */
export function wallClearance(index, x, y, z, range = 1.5) {
  let best = range;
  index.each(x - range, x + range, z - range, z + range, (it) => {
    if (y > it.top + 0.3 || y < it.base - 1) return;
    const ring = it.ring;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const ax = ring[j][0], az = ring[j][1], ex = ring[i][0] - ax, ez = ring[i][1] - az;
      const l2 = ex * ex + ez * ez;
      let u = l2 > 0 ? ((x - ax) * ex + (z - az) * ez) / l2 : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const d = Math.hypot(x - ax - ex * u, z - az - ez * u);
      if (d < best) best = d;
    }
  });
  return best;
}

/**
 * Afstandsfilter: direct inkorten, langzaam terug. `state` = { cur, hold }; geeft de nieuwe toegestane afstand.
 * `allowed` = clipDistance().dist, `len` = gewenste afstand.
 */
export function smoothDistance(state, allowed, len, dt, { outRate = 1.6, holdS = 0.35 } = {}) {
  if (!(state.cur >= 0) || allowed <= state.cur) { // inzoomen: meteen, geen doorkijkframe
    if (allowed < len) state.hold = holdS;
    state.cur = allowed;
  } else if (state.hold > 0) state.hold -= dt; // even blijven staan voor het uitzoomen
  else state.cur += (allowed - state.cur) * (1 - Math.exp(-outRate * dt));
  if (state.cur > len) state.cur = len;
  return state.cur;
}

/**
 * Volgcamera-occlusie. `getIndex()` levert de (eventueel na tegelladen vernieuwde) prisma-index.
 * Per frame: `restore(camera)` vóór de volgcamera (zet de ongeklemde positie terug, zodat zijn eigen demping
 * doorloopt), `apply(camera, origin, look, dt)` erna. `origin` = draaipunt op de speler (schouder, dak van de auto),
 * `look` = kijkpunt van de volgcamera (wordt na verplaatsen opnieuw aangekeken).
 */
export function createCamClip(getIndex, { nearClose = 0.2, nearRange = 1.4, ...opts } = {}) {
  const state = { cur: -1, hold: 0 };
  const raw = { x: 0, y: 0, z: 0 };
  let applied = false, lastOx = NaN, lastOz = NaN, nearPrev = null, nearSet = null;
  const releaseNear = (camera) => {
    if (nearPrev !== null && camera.near === nearSet) { camera.near = nearPrev; camera.updateProjectionMatrix?.(); }
    nearPrev = null; nearSet = null;
  };
  return {
    state,
    get index() { return getIndex(); },
    restore(camera) {
      if (applied) camera.position.set(raw.x, raw.y, raw.z);
      applied = false;
    },
    apply(camera, origin, look, dt) {
      const index = getIndex();
      const p = camera.position;
      raw.x = p.x; raw.y = p.y; raw.z = p.z; applied = true;
      if (!index) return false;
      if (!(Math.hypot(origin.x - lastOx, origin.z - lastOz) < 8)) state.cur = -1; // teleport/snap: geen oude afstand
      lastOx = origin.x; lastOz = origin.z;
      const r = clipDistance(index, origin, p, opts);
      const d = smoothDistance(state, r.dist, r.len, dt, opts);
      let moved = false;
      if (d < r.len - 1e-3) {
        const k = d / r.len;
        p.set(origin.x + (p.x - origin.x) * k, origin.y + (p.y - origin.y) * k, origin.z + (p.z - origin.z) * k);
        if (look) camera.lookAt(look.x, look.y, look.z);
        moved = true;
      }
      // near-vlak (1 m, ~1 m breed aan elke kant) niet door een zijmuur: dichtbij een gevel tijdelijk kleiner
      const close = moved || wallClearance(index, p.x, p.y, p.z, nearRange) < nearRange;
      if (close && nearPrev === null && camera.near > nearClose) {
        nearPrev = camera.near; camera.near = nearSet = nearClose; camera.updateProjectionMatrix?.();
      } else if (!close && nearPrev !== null) releaseNear(camera);
      return moved;
    },
    /** Volgcamera niet actief (freecam, zweefvliegen, passagier): niets terugzetten, near terug. */
    idle(camera) { applied = false; state.cur = -1; releaseNear(camera); },
  };
}

/** Gebouwen + botsvlakken van gebakken panden → entries voor createPrismIndex. */
export function cameraEntries(buildings, extraRings = [], { roofPad = 0.6, extraHeight = 1.5 } = {}) {
  const out = [];
  for (const b of buildings ?? []) {
    if (b.footprint && b.footprint.length >= 3 && b.height > 0) out.push({ ring: b.footprint, height: b.height + roofPad });
  }
  for (const r of extraRings ?? []) if (r && r.length >= 3 && r.open === undefined && r.minY === undefined && r.maxY === undefined) out.push({ ring: r, height: extraHeight });
  return out;
}

/** ?camclip=0 = oud gedrag (camera mag door gebouwen). */
export const camClipEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('camclip') !== '0';

/**
 * Index over `city.buildings` (+ botsvlakken van gebakken panden), opnieuw opgebouwd zodra `epoch()` verandert
 * (tegels erbij, lib/cityVersion.js). `baseOf(ring)` = grondhoogte onder het pand.
 */
export function cityPrismSource(city, { baseOf, epoch = () => 0, extraRings = [] } = {}) {
  let idx = null, at = -1;
  return () => {
    const e = epoch();
    if (!idx || e !== at) { at = e; idx = createPrismIndex(cameraEntries(city.buildings, extraRings), { baseOf }); }
    return idx;
  };
}

/** Grondhoogte onder een footprint: de hoogste van een paar hoekpunten (pand op een oprit staat mee omhoog). */
export function ringBase(ring, ground) {
  let y = -Infinity;
  const step = Math.max(1, Math.floor(ring.length / 4));
  for (let i = 0; i < ring.length; i += step) { const g = ground(ring[i][0], ring[i][1]); if (g > y) y = g; }
  return Number.isFinite(y) ? y : 0;
}
