// Waterpeil onder de straat als glad veld (pure functies).
// build-city meet met AHN per kadepunt hoe hoog de kade boven het boezempeil ligt (`city.quayDrop` = [[x, z, drop]]);
// hier wordt dat een glad veld (IDW op een rooster van 25 m), zodat verbonden grachten nergens een trede in het
// water krijgen maar de binnenstad (hoge kades) en het landelijke Hoendiep (lage oevers) toch verschillen.
// Zonder metingen: overal DEFAULT_DROP (= −WATER uit layers.js).

export const DEFAULT_DROP = 2.0;
// Ondergrens 1,0 m: in de Diepenring (Eemsboezem NAP +0,55, zie lib/ahn.js) ligt een kwart van de kades < 1,3 m
// boven het water; nog lager zijn vrijwel altijd taluds/steigers die AHN als 'kade' meet.
export const DROP_MIN = 1.0, DROP_MAX = 3.0;
const GRID = 25, RADIUS = 220;

export const clampDrop = (d, min = DROP_MIN) => Math.min(DROP_MAX, Math.max(min, d));
/**
 * Vijverpeil: een meting met een 4e element 1 ([x, z, drop, 1]) hoort bij een parkvijver/-gracht (Noorderplantsoen,
 * build-city): daar mag het water hoger staan dan DROP_MIN (lage betonrand, grasoever). De ondergrens schuift naar
 * VIJVER_MIN naar rato van het gewicht van zulke metingen.
 */
export const VIJVER_MIN = 0.3;

/**
 * Veld (x, z) → waterpeil (m, negatief) uit metingen [[x, z, drop]]. Inverse-afstandsweging (macht 2) binnen
 * RADIUS m; zonder metingen in de buurt de standaardval `def`.
 */
// Bij het laden vragen surface.js, world.js en canals.js elk het veld voor dezelfde city.quayDrop: één keer rekenen.
const memo = new WeakMap();
export function createWaterLevel(samples = [], def = DEFAULT_DROP) {
  if (!Array.isArray(samples)) return computeWaterLevel(samples, def);
  const hit = memo.get(samples);
  if (hit && hit.def === def && hit.n === samples.length) return hit.level;
  const level = computeWaterLevel(samples, def);
  memo.set(samples, { def, n: samples.length, level });
  return level;
}

function computeWaterLevel(samples, def) {
  const pts = (samples ?? []).filter((s) => Array.isArray(s) && s.length >= 3 && s.every(Number.isFinite));
  if (!pts.length) return Object.assign(() => -def, { constant: true });
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
  minX -= RADIUS; minZ -= RADIUS; maxX += RADIUS; maxZ += RADIUS;
  const nx = Math.ceil((maxX - minX) / GRID) + 1, nz = Math.ceil((maxZ - minZ) / GRID) + 1;
  // emmers van RADIUS m voor snelle buursamples
  const B = RADIUS, buckets = new Map(), bk = (i, j) => i * 100003 + j;
  for (const p of pts) {
    const k = bk(Math.floor(p[0] / B), Math.floor(p[1] / B));
    (buckets.get(k) ?? buckets.set(k, []).get(k)).push(p);
  }
  const grid = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = minX + i * GRID, z = minZ + j * GRID;
      let sw = 0, sv = 0, sl = 0;
      const bi = Math.floor(x / B), bj = Math.floor(z / B);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        for (const p of buckets.get(bk(bi + di, bj + dj)) ?? []) {
          const r2 = (p[0] - x) ** 2 + (p[1] - z) ** 2;
          if (r2 > RADIUS * RADIUS) continue;
          const w = 1 / (r2 + 100); // +100: geen piek op een meetpunt
          sw += w; sv += w * p[2];
          if (p[3] === 1) sl += w;
        }
      }
      // naar de standaard toe waar weinig metingen zijn (zachte overgang aan de rand)
      const conf = Math.min(1, sw * 4000); // één meting binnen ~60 m is genoeg
      const min = sw > 0 ? DROP_MIN + (VIJVER_MIN - DROP_MIN) * (sl / sw) : DROP_MIN;
      grid[j * nx + i] = -clampDrop(sw > 0 ? (sv / sw) * conf + def * (1 - conf) : def, min);
    }
  }
  const at = (i, j) => grid[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
  const level = (x, z) => {
    const fx = (x - minX) / GRID, fz = (z - minZ) / GRID;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  return Object.assign(level, { constant: false });
}
