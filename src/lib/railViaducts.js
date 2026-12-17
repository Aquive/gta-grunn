// Spoorviaducten (pure logica): plekken waar weg en spoor elkaar ongelijkvloers kruisen. Het spel is vlak (maaiveld
// = spoorhoogte), dus het hoger gelegen deel wordt een dijk/viaduct met opritten in het oprit-veld (lib/ramps.js):
// - Emmaviaduct en Hereweg: de weg gaat over het spoor (OSM bridge=yes layer=1 op de weg), het spoor blijft op
//   maaiveld in een uitsparing (corridor) onder het dek;
// - Paterswoldseweg: het spoor gaat over de weg (OSM railway bridge=yes layer=1, de weg ligt verdiept), dus het
//   spoor ligt op een spoordijk en de Paterswoldseweg blijft op maaiveld eronder.
// Hoogtes: AHN4 (DSM brugdek − DTM spoor/weg; zie RAIL_VIADUCTS) met als ondergrens de doorrijhoogte voor trein of
// auto onder een dekplaat van 0,8 m. Elk viaduct is een hartlijn met per punt [x, z, h, hw]: h = dekhoogte (m boven
// maaiveld), hw = halve breedte van het vlakke deel. Langs de hartlijn een monotone kubische spline in h (Fritsch-
// Carlson: geen overshoot, vlak in toppen en aan de uiteinden), opzij valt de dijk over `side` m (smoothstep) naar 0. Corridors (uitsparingen tot maaiveld), dekken (twee niveaus), pijlers en
// borstweringen staan per viaduct in de tabel; lib/ramps.js createLiftField voegt ze toe aan de onderdoorgangen.

/** Dikte (m) van de dekplaat boven een onderdoorgang (gelijk aan terrain.js DECK_SLAB). */
export const VIADUCT_SLAB = 0.8;
/** Minimale vrije hoogte (m) onder het dek: trein (dak 3,75 m + stroomafnemer) en vrachtauto (4,2 m). */
export const CLEARANCE = Object.freeze({ train: 4.5, road: 4.2 });
/** Standaard helling (dy/dx) van de wand langs een corridor: bijna verticaal (landhoofd/keermuur). */
export const CORRIDOR_WALL = 4;

/**
 * De drie spoorkruisingen. Coördinaten uit OSM (zie fix-viaduct-report.md), hoogtes:
 * - Emmaviaduct: AHN-DSM dek NAP +9,1, spoor NAP +2,4 → 6,7 m; noordkant sluit aan op de Emmabrug (dek 2,15 m),
 *   zuidkant NAP +7,4 bij z 1088 → 5,0 m. Weg over een spooremplacement van ~75 m: corridor z 970–1046 met pijlers.
 * - Hereweg: AHN dek NAP +8,15, spoor in een ingraving op NAP +2,0, straat ernaast NAP +5,3. In het (vlakke) spel
 *   ligt de straat op spoorhoogte, dus 5,3 m (vrije hoogte 4,5 m voor de trein) i.p.v. de echte 2,9 m boven straat;
 *   de opritten lopen van de kruising Parklaan/Oude Stationsweg (z 836) en naar het zuiden tot buiten het speelgebied.
 *   Ventwegen aan beide kanten (OSM) blijven op maaiveld achter een keermuur.
 * - Paterswoldseweg: AHN spoor NAP +2,6, weg in de onderdoorgang NAP −2,9 (5,5 m); in het spel blijft de weg op
 *   maaiveld en ligt het spoor (met het fietspad ernaast) 5,0 m hoog op een dijk met 4 % hellingen.
 */
export const RAIL_VIADUCTS = Object.freeze([
  {
    id: 'emmaviaduct', name: 'Emmaviaduct', over: 'road', side: 6, parapetMin: 4,
    // hartlijn tussen de rijbanen; h: Emmabrug 2,15 → AHN 2,6 (z 805) → 4,2 (z 857) → 6,7 boven het emplacement
    line: [[-312, 779, 2.15, 9], [-327, 805, 2.6, 12], [-343, 857, 4.2, 13], [-352, 965, 6.7, 15.5], [-360, 1050, 6.7, 17], [-358.5, 1088, 5.0, 14], [-338, 1179, 0, 11]],
    // spooremplacement onder het viaduct (doorgaande sporen z 976–984, kopsporen tot x −343 op z 1018–1041)
    // stroken van 9 m (hw 5, overlappend): één brede capsule zou aan de uiteinden ver voorbij het viaduct snijden
    corridors: [974, 983, 992, 1001, 1010, 1019, 1028, 1037, 1041].map((z) => ({ points: [[-395, z], [-325, z]], hw: 5, rail: true })),
    decks: [{ a: [-351.5, 962], b: [-360.2, 1050], hw: 16.5 }],
    piers: [[-356, 997.5], [-366, 997.5], [-346, 997.5], [-357.5, 1012.5], [-367.5, 1012.5], [-347.5, 1012.5], [-359, 1028], [-369, 1028], [-349, 1028]],
  },
  {
    id: 'hereweg', name: 'Hereweg (spoorviaduct)', over: 'road', side: 6, parapetMin: 3,
    line: [[281.5, 836, 0, 8], [312.8, 941.8, 5.3, 8], [323.5, 973.1, 5.3, 8], [339.9, 1021, 2.4, 7], [360, 1090, 0, 7]],
    corridors: [
      { points: [[230, 946.5], [290, 953.2], [350, 969.7], [430, 1003]], hw: 10, rail: true }, // vier sporen (knik niet onder het dek)
      // ventwegen op maaiveld naast de oprit (Hereweg-ventweg, service, Hereweg-zuid, service)
      { points: [[270.7, 843.4], [272.5, 847.3], [275.3, 852.5], [278.4, 859.6], [289.1, 893.3], [293.2, 906.1], [295.8, 920.8]], hw: 2.5, wall: 8 },
      { points: [[296.1, 858.3], [307.8, 894.1], [310, 900.7], [316.3, 920], [318.4, 926], [321, 933.2], [325.7, 939.3], [331.2, 942.6], [339.7, 946.7]], hw: 3, wall: 8 },
      { points: [[314.4, 975.6], [316.2, 979.7], [318.9, 986.1], [331.7, 1025.4], [344.7, 1066.4]], hw: 3, wall: 8 },
      { points: [[336, 985], [357.7, 1048.6], [361.9, 1061.1]], hw: 2.5, wall: 8 },
    ],
    decks: [{ a: [311.6, 938.3], b: [324.7, 976.6], hw: 8.5 }],
    piers: [],
  },
  {
    id: 'paterswoldseweg', name: 'Spoorviaduct Paterswoldseweg', over: 'rail', side: 6, parapetMin: 4.9,
    line: [[-900, 1005, 0, 13], [-688, 993.3, 5.0, 13], [-636, 990.4, 5.0, 13], [-446, 979.3, 0, 12]],
    // Paterswoldseweg: twee rijbanen + fietspaden (OSM x −668…−654 op z 990), loopt NNO
    corridors: [{ points: [[-674.8, 922], [-645.2, 1070]], hw: 8.5 }],
    // spoorbrug (twee sporen) en de fietsbrug ernaast (OSM cycleway bridge=yes layer=1): twee losse dekken
    decks: [{ a: [-686, 994.4], b: [-638, 991.7], hw: 5.5, rail: true }, { a: [-649, 980.6], b: [-676, 981.9], hw: 2.2 }],
    piers: [],
  },
]);

const smooth = (t) => t * t * (3 - 2 * t);

/**
 * Hellingen (dh/ds) per punt voor een monotone kubische Hermite-spline (Fritsch-Carlson); 0 aan de uiteinden en in
 * toppen/dalen, zodat een oprit vloeiend uit het maaiveld en over het dek loopt.
 */
export function monotoneSlopes(s, h) {
  const n = h.length, m = new Array(n).fill(0);
  for (let k = 1; k < n - 1; k++) {
    const l0 = s[k] - s[k - 1], l1 = s[k + 1] - s[k];
    const d0 = (h[k] - h[k - 1]) / l0, d1 = (h[k + 1] - h[k]) / l1;
    if (d0 * d1 <= 0) continue;
    const w1 = 2 * l1 + l0, w2 = l1 + 2 * l0;
    m[k] = (w1 + w2) / (w1 / d0 + w2 / d1);
  }
  return m;
}

/** Hermite-interpolatie op een stuk: h0, h1 aan de uiteinden, m0/m1 hellingen per meter, len lengte, t ∈ [0, 1]. */
function hermite(h0, h1, m0, m1, len, t) {
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * h0 + (t3 - 2 * t2 + t) * len * m0 + (-2 * t3 + 3 * t2) * h1 + (t3 - t2) * len * m1;
}

/**
 * Hoogteveld van één viaduct: { lift(x, z), H, zone: {minX, maxX, minZ, maxZ}, at(x, z) → {s, d, h, hw} }.
 * Per lijnstuk: projectie (geklemd), h en hw langs het stuk (h als S-curve, hw lineair), opzij een S-curve over `side`
 * m. Het maximum over de lijnstukken: in een knik sluiten de stukken op elkaar aan.
 */
export function viaductProfile(v) {
  const pts = v.line, side = v.side ?? 6;
  const segs = [], sAt = [0];
  for (let i = 0; i < pts.length - 1; i++) sAt.push(sAt[i] + Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
  const m = monotoneSlopes(sAt, pts.map((p) => p[2]));
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah, aw] = pts[i], [bx, bz, bh, bw] = pts[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, len = Math.sqrt(l2);
    segs.push({ ax, az, bx, bz, ah, bh, aw, dw: bw - aw, m0: m[i], m1: m[i + 1], dx, dz, ux: dx / len, uz: dz / len, l2, len, s0: sAt[i] });
  }
  // verstekvlakken in de knikpunten (normaal = gemiddelde richting): een punt hoort bij het stuk tussen zijn twee
  // verstekvlakken; op een verstekvlak geven beide stukken dezelfde s en dwarsafstand, dus het veld is continu
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i], p = segs[i - 1], q = segs[i + 1];
    const mx0 = p ? p.ux + g.ux : g.ux, mz0 = p ? p.uz + g.uz : g.uz, l0 = Math.hypot(mx0, mz0);
    const mx1 = q ? q.ux + g.ux : g.ux, mz1 = q ? q.uz + g.uz : g.uz, l1 = Math.hypot(mx1, mz1);
    Object.assign(g, { mx0: mx0 / l0, mz0: mz0 / l0, mx1: mx1 / l1, mz1: mz1 / l1, first: !p, last: !q });
  }
  const s = sAt[sAt.length - 1];
  const hAt = (g, t) => hermite(g.ah, g.bh, g.m0, g.m1, g.len, t);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, H = 0, W = 0;
  for (const p of pts) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]);
    H = Math.max(H, p[2]); W = Math.max(W, p[3]);
  }
  const pad = W + side;
  const zone = { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
  /** (t, d) van (x, z) t.o.v. stuk g, of null als het punt niet tussen zijn verstekvlakken ligt (uiteinden: rond). */
  function local(g, x, z) {
    const a = (x - g.ax) * g.mx0 + (z - g.az) * g.mz0, b = (g.bx - x) * g.mx1 + (g.bz - z) * g.mz1;
    if (a < 0) {
      if (!g.first) return null;
      return { t: 0, d: Math.hypot(x - g.ax, z - g.az) };
    }
    if (b < 0) {
      if (!g.last) return null;
      return { t: 1, d: Math.hypot(x - g.bx, z - g.bz) };
    }
    return { t: a / (a + b), d: Math.abs((x - g.ax) * g.uz - (z - g.az) * g.ux) };
  }
  const value = (h, hw, d) => (d <= hw ? h : d >= hw + side ? 0 : h * smooth(1 - (d - hw) / side));
  /** Punt (x, z) → beste lijnstuk: { s (langs de hartlijn), d (dwars), h, hw, v (veldwaarde) } of null. */
  function at(x, z) {
    let best = null;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i], l = local(g, x, z);
      if (!l) continue;
      const h = hAt(g, l.t), hw = g.aw + g.dw * l.t, v = value(h, hw, l.d);
      if (!best || v > best.v || (v === best.v && l.d < best.d)) best = { s: g.s0 + g.len * l.t, d: l.d, h, hw, v };
    }
    return best;
  }
  function lift(x, z) {
    if (x < zone.minX || x > zone.maxX || z < zone.minZ || z > zone.maxZ) return 0;
    let best = 0;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i], l = local(g, x, z);
      if (!l) continue;
      const hw = g.aw + g.dw * l.t;
      if (l.d >= hw + side) continue;
      const h = hAt(g, l.t);
      if (h <= best) continue;
      const v = value(h, hw, l.d);
      if (v > best) best = v;
    }
    return best;
  }
  return { lift, at, H, zone, length: s, segs, hAt };
}

/** Lijnstukken van een polyline als corridor-/dekitems { a, b, hw, u, ... }. */
function segItems(points, extra) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push({ a, b, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], ...extra });
  }
  return out;
}

/**
 * Uitsparingen en dekken van alle viaducten in de vorm van lib/ramps.js findUnderpasses: corridors
 * [{ a, b, hw, u, layer: 0, seed, wall, rail, viaduct }] (op maaiveld; `wall` = taludhelling), dekken
 * [{ a, b, hw, rail, viaduct }] (twee oppervlakken: dek en wat eronder ligt; `rail`: het spoor ligt op het dek).
 */
export function viaductUnderpasses(viaducts = RAIL_VIADUCTS) {
  const corridors = [], decks = [];
  for (const v of viaducts) {
    for (const c of v.corridors ?? []) {
      corridors.push(...segItems(c.points, { hw: c.hw, layer: 0, seed: true, wall: c.wall ?? CORRIDOR_WALL, rail: !!c.rail, ground: !c.rail && c.wall != null, road: null, viaduct: v.id }));
    }
    for (const d of v.decks ?? []) decks.push(...segItems([d.a, d.b], { hw: d.hw, rail: !!d.rail, road: null, viaduct: v.id }));
  }
  return { corridors, decks };
}

/** Afstand van (x, z) tot het lijnstuk van item `it` ({ a, b }). */
function segDist(it, x, z) {
  const dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1], l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((x - it.a[0]) * dx + (z - it.a[1]) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(x - it.a[0] - dx * t, z - it.a[1] - dz * t);
}

/** Snijpunt van de lijnen p + t·u en q + s·w (t, s), of null bij (bijna) evenwijdig. */
function lineCross(p, u, q, w) {
  const den = u[0] * w[1] - u[1] * w[0];
  if (Math.abs(den) < 1e-6) return null;
  const dx = q[0] - p[0], dz = q[1] - p[1];
  return { t: (dx * w[1] - dz * w[0]) / den, s: (dx * u[1] - dz * u[0]) / den };
}

/**
 * Landhoofden: waar een dek een (spoor- of weg)corridor kruist, aan beide randen van de corridor een muur onder het
 * dek, evenwijdig aan de corridor, over de volle dekbreedte. Geeft [{ x, z, rot, length, thick, top }] (rot = hoek
 * van de lengteas, atan2(dz, dx); top = onderkant dekplaat). `liftAt(x, z)` = dekhoogte (oprit-veld).
 */
export function viaductAbutments(viaducts, liftAt, { thick = 1.6, inset = 0.3 } = {}) {
  const out = [];
  for (const v of viaducts) {
    const { corridors, decks } = viaductUnderpasses([v]);
    const hard = corridors.filter((c) => !c.ground);
    for (const d of decks) {
      const dl = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]);
      for (const c of corridors) {
        if (c.ground) continue;
        const cl = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]);
        const x = lineCross(d.a, d.u, c.a, c.u);
        if (!x || x.t < 0 || x.t > dl || x.s < -1 || x.s > cl + 1) continue;
        const sin = Math.abs(d.u[0] * c.u[1] - d.u[1] * c.u[0]);
        if (sin < 0.2) continue;
        const px = d.a[0] + d.u[0] * x.t, pz = d.a[1] + d.u[1] * x.t;
        const n = [-c.u[1], c.u[0]], length = (2 * d.hw) / sin + 1;
        for (const sgn of [-1, 1]) {
          const off = sgn * (c.hw - inset + thick / 2);
          const ax = px + n[0] * off, az = pz + n[1] * off;
          if (hard.some((o) => o !== c && segDist(o, ax, az) < o.hw)) continue; // binnen een andere strook: geen rand
          const top = liftAt(ax, az) - VIADUCT_SLAB + 0.02;
          if (top < 1 || out.some((o) => o.viaduct === v.id && Math.hypot(o.x - ax, o.z - az) < 3)) continue;
          out.push({ x: ax, z: az, rot: Math.atan2(c.u[1], c.u[0]), length, thick, top, viaduct: v.id });
        }
      }
    }
  }
  return out;
}

/**
 * Borstweringen langs de randen van het hoge deel (h ≥ parapetMin): stukken van ~`step` m aan beide kanten op de
 * halve breedte hw. [{ a: [x, z, y], b: [x, z, y], side, h }] met y = dekhoogte aan de uiteinden.
 */
export function viaductParapets(v, { step = 4 } = {}) {
  const prof = viaductProfile(v), out = [];
  const min = v.parapetMin ?? Infinity;
  for (const g of prof.segs) {
    const n = Math.max(1, Math.ceil(g.len / step));
    const nx = -g.dz / g.len, nz = g.dx / g.len;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const h0 = prof.hAt(g, t0), h1 = prof.hAt(g, t1);
      if (Math.min(h0, h1) < min) continue;
      const w0 = g.aw + g.dw * t0, w1 = g.aw + g.dw * t1;
      for (const side of [-1, 1]) {
        out.push({
          a: [g.ax + g.dx * t0 + nx * side * w0, g.az + g.dz * t0 + nz * side * w0, h0],
          b: [g.ax + g.dx * t1 + nx * side * w1, g.az + g.dz * t1 + nz * side * w1, h1],
          side, viaduct: v.id,
        });
      }
    }
  }
  return out;
}

/**
 * Keermuren langs de ventwegen (corridors met `wall`, op maaiveld naast een oprit): stukken van ~`step` m aan beide
 * kanten op de rand van de corridor, waar de oprit erachter (op `probe` m) hoger dan `min` m ligt.
 * [{ a: [x, z], b: [x, z], n: [nx, nz] (van de weg af), top: [ya, yb] }]; `liftAt` = het oprit-veld (lift).
 */
export function viaductGroundWalls(viaducts, liftAt, { step = 3, probe = 0.9, min = 0.4 } = {}) {
  const out = [];
  for (const v of viaducts) {
    for (const c of viaductUnderpasses([v]).corridors) {
      if (!c.ground) continue;
      const len = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), n = Math.max(1, Math.ceil(len / step));
      for (const sgn of [-1, 1]) {
        const nx = -c.u[1] * sgn, nz = c.u[0] * sgn;
        const at = (t) => [c.a[0] + (c.b[0] - c.a[0]) * t + nx * c.hw, c.a[1] + (c.b[1] - c.a[1]) * t + nz * c.hw];
        for (let i = 0; i < n; i++) {
          const a = at(i / n), b = at((i + 1) / n);
          const ya = liftAt(a[0] + nx * probe, a[1] + nz * probe), yb = liftAt(b[0] + nx * probe, b[1] + nz * probe);
          if (Math.max(ya, yb) < min) continue;
          out.push({ a, b, n: [nx, nz], top: [ya, yb], viaduct: v.id });
        }
      }
    }
  }
  return out;
}

/** Rechthoek (polygoon, gesloten) rond het lijnstuk a→b met halve breedte hw. */
export function segmentRect(a, b, hw) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * hw, nz = (b[0] - a[0]) / l * hw;
  const p = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
  p.push(p[0]);
  return p;
}

/**
 * Botsvlakken (lib/collision.js, polygonen met hoogteband): borstweringen (`minY`: alleen wie op het dek rijdt/loopt),
 * landhoofden en pijlers (`maxY`: alleen wie eronder op maaiveld is). `liftAt` = dekhoogte (oprit-veld).
 */
export function viaductCollision(viaducts, liftAt) {
  const out = [];
  for (const v of viaducts) {
    for (const p of viaductParapets(v)) {
      const poly = segmentRect(p.a, p.b, 0.2);
      poly.minY = Math.min(p.a[2], p.b[2]) - 1;
      out.push(poly);
    }
    for (const [x, z] of v.piers ?? []) {
      const poly = segmentRect([x - 0.6, z], [x + 0.6, z], 0.6);
      poly.maxY = 1.5;
      out.push(poly);
    }
  }
  for (const w of viaductGroundWalls(viaducts, liftAt)) {
    const poly = segmentRect([w.a[0] + w.n[0] * 0.25, w.a[1] + w.n[1] * 0.25], [w.b[0] + w.n[0] * 0.25, w.b[1] + w.n[1] * 0.25], 0.25);
    poly.maxY = Math.max(0.5, Math.min(w.top[0], w.top[1]) - 1);
    out.push(poly);
  }
  for (const ab of viaductAbutments(viaducts, liftAt)) {
    const c = Math.cos(ab.rot), s = Math.sin(ab.rot), hl = ab.length / 2;
    const poly = segmentRect([ab.x - c * hl, ab.z - s * hl], [ab.x + c * hl, ab.z + s * hl], ab.thick / 2);
    poly.maxY = 1.5;
    out.push(poly);
  }
  return out;
}

/** Viaducten voor deze stad: alleen als er spoor in de stadsdata zit (losse teststeden zonder spoor: geen viaducten). */
export function railViaductsFor(city) {
  return (city?.railways ?? []).some((r) => r.kind === 'rail') ? RAIL_VIADUCTS : [];
}
