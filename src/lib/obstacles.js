// Obstakels voor voetgangers en verkeer (puur): rechthoeken (paard, bierfiets, terrasmeubilair) als rijtjes cirkels,
// een ruimtelijk raster voor statische cirkels en "eruit duwen" voor looppaden. Coördinaten: x oost, z zuid;
// heading: voorwaarts = (sin h, −cos h) (zelfde conventie als auto/voetganger).

/** Cirkels (x, z, r) langs de lengte-as van een rechthoek len × wid; r = halve breedte, stap ≤ ~r. */
export function rectCircles(x, z, heading, len, wid, out = []) {
  const r = wid / 2, n = Math.max(1, Math.ceil(len / (r * 1.6)));
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  for (let i = 0; i < n; i++) {
    const s = n === 1 ? 0 : -len / 2 + r + ((len - 2 * r) * i) / (n - 1);
    out.push({ x: x + fx * s, z: z + fz * s, r });
  }
  return out;
}

/** Cirkels voor het terrasmeubilair uit lib/terrace.js ({sets, bistros, screens, planters, heaters}); r is de vrije ruimte. */
export function terraceCircles({ sets = [], bistros = [], screens = [], planters = [], heaters = [] } = {}) {
  const out = [];
  const along = (o, len, wid) => rectCircles(o.x, o.z, Math.atan2(Math.cos(o.rot ?? 0), Math.sin(o.rot ?? 0)), len, wid, out); // lokale x = (cos rot, −sin rot) → heading
  for (const s of sets) out.push({ x: s.x, z: s.z, r: 1.1 });
  for (const b of bistros) along(b, 1.9, 0.7);
  for (const b of screens) along(b, b.len ?? 1.7, 0.32);
  for (const b of planters) along(b, 1.6, 0.5);
  for (const h of heaters) out.push({ x: h.x, z: h.z, r: 0.3 });
  return out;
}

/** Raster van statische cirkels. */
export function createBlockerIndex(circles = [], cell = 8) {
  const cells = new Map();
  const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  circles.forEach((c) => {
    for (let cx = Math.floor((c.x - c.r) / cell); cx <= Math.floor((c.x + c.r) / cell); cx++) {
      for (let cz = Math.floor((c.z - c.r) / cell); cz <= Math.floor((c.z + c.r) / cell); cz++) {
        const k = key(cx, cz);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(c);
      }
    }
  });
  return {
    size: circles.length,
    /** Eerste cirkel waarvan de rand binnen `margin` van (x, z) ligt, of null. */
    hit(x, z, margin = 0) {
      const list = cells.get(key(Math.floor(x / cell), Math.floor(z / cell)));
      if (!list) return null;
      for (let i = 0; i < list.length; i++) {
        const c = list[i], dx = x - c.x, dz = z - c.z, rr = c.r + margin;
        if (dx * dx + dz * dz < rr * rr) return c;
      }
      return null;
    },
  };
}

/**
 * Duwt (x, z) uit de eerste cirkel (statisch of dynamisch) waar de straal `radius` in valt, naar de rand toe.
 * `toward` = [tx, tz] (doel): schuift links of rechts langs de cirkel (de kant het dichtst bij het doel) i.p.v. recht eruit.
 * Resultaat in `out` ({x, z, hit}); geen allocaties.
 */
export function pushOut(x, z, radius, index, dynamic, toward, out = { x: 0, z: 0, hit: false, stuck: false }) {
  out.x = x; out.z = z; out.hit = false; out.stuck = false;
  for (let pass = 0; pass < 5; pass++) {
    let c = index?.hit(out.x, out.z, radius) ?? null;
    if (!c && dynamic) for (let i = 0; i < dynamic.length; i++) { const d = dynamic[i], dx = out.x - d.x, dz = out.z - d.z, rr = d.r + radius; if (dx * dx + dz * dz < rr * rr) { c = d; break; } }
    if (!c) return out;
    let rx = out.x - c.x, rz = out.z - c.z;
    const l = Math.hypot(rx, rz);
    if (l < 1e-4) { rx = 1; rz = 0; } else { rx /= l; rz /= l; }
    let dx = rx, dz = rz;
    if (toward) { // schuif langs de rand naar de kant van het doel
      const sgn = rx * (toward[1] - c.z) - rz * (toward[0] - c.x) >= 0 ? 1 : -1;
      dx += -rz * sgn * 0.5; dz += rx * sgn * 0.5;
      const m = Math.hypot(dx, dz); dx /= m; dz /= m;
    }
    const rr = c.r + radius + 0.02;
    out.x = c.x + dx * rr; out.z = c.z + dz * rr;
    out.hit = true;
  }
  out.stuck = true; // na alle pogingen nog in een obstakel (dicht cirkelmuurtje): aanroeper zet de stap terug
  return out;
}

/**
 * Cirkels voor een botsingspolygoon (gesloten ring): een rechthoek (4 hoeken) als rijtje cirkels langs de lange as,
 * elke andere vorm als één cirkel om het zwaartepunt (r ≤ 6 m, grotere vormen vallen af: dat zijn vlakken zoals een ijsbaan).
 */
export function polygonCircles(ring, out = []) {
  const n = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.length - 1 : ring.length;
  if (n < 3) return out;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += ring[i][0]; cz += ring[i][1]; }
  cx /= n; cz /= n;
  if (n === 4) {
    const e0x = ring[1][0] - ring[0][0], e0z = ring[1][1] - ring[0][1], e1x = ring[2][0] - ring[1][0], e1z = ring[2][1] - ring[1][1];
    const l0 = Math.hypot(e0x, e0z), l1 = Math.hypot(e1x, e1z);
    const [len, wid, dx, dz] = l0 >= l1 ? [l0, l1, e0x / l0, e0z / l0] : [l1, l0, e1x / l1, e1z / l1];
    if (wid > 4) { // brede vlakken (ijsbaan): raster van cirkels, net over de rand
      const ex = e0x / l0, ez = e0z / l0, fx = e1x / l1, fz = e1z / l1, r = 1.5, inset = 1;
      const nu = Math.max(1, Math.ceil((l0 - 2 * inset) / 2.1) + 1), nv = Math.max(1, Math.ceil((l1 - 2 * inset) / 2.1) + 1);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const u = nu === 1 ? l0 / 2 : inset + ((l0 - 2 * inset) * i) / (nu - 1), v = nv === 1 ? l1 / 2 : inset + ((l1 - 2 * inset) * j) / (nv - 1);
        out.push({ x: ring[0][0] + ex * u + fx * v, z: ring[0][1] + ez * u + fz * v, r });
      }
      return out;
    }
    if (wid > 1e-3) return rectCircles(cx, cz, Math.atan2(dx, -dz), len, Math.max(wid, 0.3), out);
  }
  let r = 0;
  for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(ring[i][0] - cx, ring[i][1] - cz));
  if (r > 0 && r <= 6) out.push({ x: cx, z: cz, r });
  return out;
}

/**
 * Tijdelijke hindernissen: polygonen met `broken` (true = niet aanwezig, zoals marktkramen buiten markttijd).
 * `circles()` geeft de cirkels van de nu aanwezige polygonen; `signature()` is een goedkoop kenmerk (aantal aanwezig)
 * om te zien of het raster opnieuw moet.
 */
export function createTemporaryObstacles(polys = []) {
  const cached = []; // lazy: de lijst mag groeien (kerstmarkt maakt zijn plan pas bij de eerste activering)
  return {
    size: polys.length,
    signature() { let n = 0, h = 0; for (let i = 0; i < polys.length; i++) if (!polys[i].broken) { n++; h = (h * 31 + i) | 0; } return n * 1e6 + (h >>> 0) % 1e6; },
    circles() { const out = []; for (let i = 0; i < polys.length; i++) if (!polys[i].broken) for (const c of (cached[i] ??= polygonCircles(polys[i]))) out.push(c); return out; },
  };
}
