/**
 * Rijgrens: stippellijn langs de bounds-rechthoek en zacht afremmen ertegen. Pure functies.
 * bounds = city.bounds {minX, maxX, minZ, maxZ} in lokale meters (x oost, z zuid).
 */

/** Hoeken van de rechthoek met de klok mee (gezien van boven, noord = −z), beginnend in het noordwesten. */
export function boundsCorners(b) {
  return [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]];
}

/**
 * Streepjes langs de omtrek: `dash` m lijn, `gap` m open, doorlopend over de hoeken.
 * Elk streepje is een polyline van 2 punten, of 3 als het om een hoek knikt.
 * @returns {number[][][]}
 */
export function dashSegments(b, dash = 3, gap = 3) {
  return dashSegmentsRing(boundsCorners(b), dash, gap);
}

/** Als dashSegments, maar langs een willekeurige gesloten ring (zonder sluitpunt), bv. city.playArea. */
export function dashSegmentsRing(corners, dash = 3, gap = 3) {
  const N = corners.length;
  const edges = corners.map((p, i) => [p, corners[(i + 1) % N]]);
  const lens = edges.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]));
  const total = lens.reduce((a, c) => a + c, 0);
  const at = (s) => { // punt op afstand s langs de omtrek, plus randindex
    let e = 0;
    while (e < N - 1 && s > lens[e]) { s -= lens[e]; e++; }
    const [p, q] = edges[e], t = lens[e] ? Math.min(1, s / lens[e]) : 0;
    return { pt: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e };
  };
  const out = [];
  const period = dash + gap;
  const n = Math.floor(total / period);
  for (let k = 0; k < n; k++) {
    const s0 = k * period, s1 = s0 + dash;
    const a = at(s0), z = at(s1);
    const line = [a.pt];
    const add = (p) => { const l = line[line.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-9) line.push(p); };
    for (let e = a.e; e < z.e; e++) add([...edges[e][1]]); // hoekpunt(en) ertussen
    add(z.pt);
    out.push(line);
  }
  return out;
}

/** Lengte van een polyline. */
export function polylineLength(line) {
  let L = 0;
  for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return L;
}

const inBox = (p, bb) => p[0] >= bb[0] && p[0] <= bb[2] && p[1] >= bb[1] && p[1] <= bb[3];
function pip([x, z], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Middelpunt langs een polyline. */
function midpoint(d) {
  let s = polylineLength(d) / 2;
  for (let i = 1; i < d.length; i++) {
    const l = Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]);
    if (s <= l) { const t = l ? s / l : 0; return [d[i - 1][0] + (d[i][0] - d[i - 1][0]) * t, d[i - 1][1] + (d[i][1] - d[i - 1][1]) * t]; }
    s -= l;
  }
  return d[d.length - 1];
}

function distSeg([px, pz], [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
}

/**
 * Laat streepjes weg boven water (city.water: {polygon} of {line, width}); de grachten liggen verdiept,
 * een lijn op straathoogte zou erboven zweven. Midden én beide uiteinden moeten droog liggen (marge 0,5 m).
 */
export function dropOverWater(dashes, water) {
  const items = water.map((w) => {
    const pts = w.polygon ?? w.line ?? [];
    const m = w.polygon ? 0 : (w.width ?? 0) / 2 + 0.5;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    return { w, box: [x0 - m, z0 - m, x1 + m, z1 + m] };
  });
  const wet = (p) => items.some(({ w, box }) => inBox(p, box) && (w.polygon ? pip(p, w.polygon)
    : w.line.some((q, i) => i > 0 && distSeg(p, w.line[i - 1], q) < (w.width ?? 0) / 2 + 0.5)));
  return dashes.filter((d) => !wet(midpoint(d)) && !wet(d[0]) && !wet(d[d.length - 1]));
}

/** Laat streepjes weg waarvan het midden in een gebouw-footprint ligt (lijn loopt niet door panden). */
export function dropInsideFootprints(dashes, footprints) {
  const boxes = footprints.map((f) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of f) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    return [x0, z0, x1, z1];
  });
  // raster van 50 m op de bbox'en: de polygoonrand van 13 km × 7700 panden blijft zo ~10 ms i.p.v. ~400 ms
  const C = 50, grid = new Map();
  boxes.forEach((b, i) => {
    for (let gx = Math.floor(b[0] / C); gx <= Math.floor(b[2] / C); gx++) for (let gz = Math.floor(b[1] / C); gz <= Math.floor(b[3] / C); gz++) {
      const k = `${gx},${gz}`; const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]);
    }
  });
  return dashes.filter((d) => {
    const mid = midpoint(d);
    const cand = grid.get(`${Math.floor(mid[0] / C)},${Math.floor(mid[1] / C)}`) ?? [];
    return !cand.some((i) => inBox(mid, boxes[i]) && pip(mid, footprints[i]));
  });
}

/**
 * Streepjes → driehoeken (xz-vlak, y apart). Per segment een quad van `width` breed, gecentreerd op de lijn;
 * uv.x 0..1 dwars (voor de zachte zijranden), uv.y 0..1 over de hele streep (zachte kopse kanten).
 * @returns {{positions: Float32Array, uvs: Float32Array}}  positions xyz, 6 vertices per segment
 */
export function dashQuads(dashes, width = 0.8, y = 0) {
  const pos = [], uv = [];
  const h = width / 2;
  for (const d of dashes) {
    const L = polylineLength(d) || 1;
    let s = 0;
    for (let i = 1; i < d.length; i++) {
      const [ax, az] = d[i - 1], [bx, bz] = d[i];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 1e-6) continue;
      const nx = -(bz - az) / l * h, nz = (bx - ax) / l * h;
      const v0 = s / L, v1 = (s + l) / L;
      const A = [ax + nx, az + nz, 0, v0], B = [ax - nx, az - nz, 1, v0], C = [bx - nx, bz - nz, 1, v1], D = [bx + nx, bz + nz, 0, v1];
      for (const p of [A, C, B, A, D, C]) { pos.push(p[0], y, p[1]); uv.push(p[2], p[3]); }
      s += l;
    }
  }
  return { positions: new Float32Array(pos), uvs: new Float32Array(uv) };
}

/** Afstand tot de dichtstbijzijnde rand (positief binnen, negatief buiten). */
export function edgeDistance(x, z, b) {
  return Math.min(x - b.minX, b.maxX - x, z - b.minZ, b.maxZ - z);
}

/**
 * Zacht afremmen tegen de grens: alleen de snelheidscomponent loodrecht naar buiten wordt gedempt, evenredig met
 * de nabijheid (0 aan de binnenkant van de `zone`, `k`/s op de rand, kwadratisch). Evenwijdig langs de rand
 * rijden of driften blijft ongemoeid. Muteert `car.speed` en `car.lateral`; de harde klem in main.js blijft.
 * @returns {number} gedempte snelheid in m/s (0 = niets gedaan), voor tests
 */
export function edgeBrake(car, b, dt, zone = 14, k = 5) {
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const lat = car.lateral ?? 0;
  let vx = fx * car.speed + rx * lat, vz = fz * car.speed + rz * lat;
  let removed = 0;
  const damp = (d, nx, nz) => {
    if (d >= zone) return;
    const vn = vx * nx + vz * nz; // naar buiten > 0
    if (vn <= 0) return;
    const t = 1 - Math.max(0, d) / zone;
    const cut = vn * (1 - Math.exp(-k * t * t * dt));
    vx -= nx * cut; vz -= nz * cut; removed += cut;
  };
  damp(car.x - b.minX, -1, 0); damp(b.maxX - car.x, 1, 0); damp(car.z - b.minZ, 0, -1); damp(b.maxZ - car.z, 0, 1);
  if (!removed) return 0;
  car.speed = vx * fx + vz * fz;
  if (car.lateral !== undefined) car.lateral = vx * rx + vz * rz;
  return removed;
}

/** Oplichten bij nadering: 0 verder dan `range` m van de rand, 1 op de rand. */
export function edgeGlow(x, z, b, range = 25) {
  const d = edgeDistance(x, z, b);
  return d >= range ? 0 : Math.min(1, 1 - Math.max(0, d) / range);
}
