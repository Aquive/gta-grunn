// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/mallards.ts, aangepast voor GTA Grunn
// (TS → JS; het Leuvense `duckLoop`/`water` uit shared/stadspark.ts is een parameter: een gesloten lus op het Groningse water;
// de kielzogen staan in src/dieren.js, de padberekening hier).
import * as T from 'three';

const circle = 2 * Math.PI;
export const duckSize = (i) => (i < 2 ? 1 : 0.43 + 0.024 * i);

/**
 * Zes banen (twee volwassen eenden + vier kuikens) langs een gesloten lus [[x, z], …] op waterpeil `water`.
 * Fit a separate arc-length path to each bird. Offsetting a single tangent every frame makes the inner bird reverse on
 * a sufficiently tight bend.
 */
export function createMallardFamily(loop, water) {
  const centre = new T.CatmullRomCurve3(loop.map(([x, z]) => new T.Vector3(x, water, z)), true);
  const lanes = Array.from({ length: 6 }, (_, i) => {
    const offset = i < 2 ? i * 0.493 : Math.sin(i * 2.7) * 0.345;
    const path = new T.CatmullRomCurve3(
      centre.points.map((p, j) => {
        const v = centre.getTangent(j / centre.points.length);
        return new T.Vector3(p.x + offset * v.z, water, p.z - offset * v.x);
      }),
      true,
    );
    path.arcLengthDivisions = 720;
    return path;
  });
  const length = centre.getLength();
  // Origineel: één ronde in 104 s (lus van enkele tientallen meters). Onze lus is langer: zelfde tempo (m/s) aanhouden.
  const period = Math.max(104, length / 0.55);

  function along(time, i) {
    const cycle = (time * circle) / period;
    // Ducklings kick more frequently. Both power strokes contribute to
    // speed, with a much slower change of pace across the open water.
    const beat = cycle * (i < 2 ? 94 + 9 * i : 130 + i * 6) + i * 2.3 + 0.77 * Math.sin(13 * cycle + i);
    const progress = T.MathUtils.euclideanModulo(
      0.416 + time / period - i * 0.025 + Math.sin(6 * cycle + i) * 0.0019 + 0.000038 * Math.sin(2 * beat),
      1,
    );
    const lane = lanes[i];
    const p = lane.getPointAt(progress),
      v = lane.getTangentAt(progress);
    return { p, v, beat, progress };
  }
  function pose(t, i) {
    const { p, v, beat, progress } = along(t, i);
    const ahead = lanes[i].getTangentAt((progress + 0.006) % 1);
    const turn = Math.atan2(ahead.x * v.z - ahead.z * v.x, v.dot(ahead));
    const size = duckSize(i);
    p.y += size * (0.006 * Math.sin(3 * t + i * 1.72) + 0.0036 * Math.sin(beat * 2));
    const yaw = Math.atan2(v.x, v.z) + 0.037 * Math.sin(beat);
    const pitch = 0.021 * Math.cos(beat * 2) - 0.018;
    const roll = 0.042 * Math.sin(beat) - 0.21 * turn;
    const look = turn * 0.65 + 0.17 * Math.sin(1.75 * t + i);
    const stroke = 0.72 * Math.sin(beat);
    return { p, yaw, pitch, roll, look, stroke };
  }
  return { lanes, water, length, period, along, pose };
}

/** Kielzog-samples per eend: zoals het origineel (16 stappen terug langs het eigen spoor). */
export const WAKE_SAMPLES = 16;

/**
 * Gesloten lus voor één kanaalstuk: heen langs de ene en terug langs de andere kant, met afgeronde keerpunten.
 * `centre` = middellijn [[x, z], …] (≥ 2 punten), `width` = waterbreedte. Zwemlijn blijft ≥ 1,2 m van de wal.
 */
export function canalLoop(centre, width, { spacing = 8, maxLength = 70 } = {}) {
  // stuk van ≤ maxLength m uit de middellijn, daarna op ~spacing m herbemonsterd
  const pts = [centre[0]];
  let len = 0;
  for (let k = 1; k < centre.length && len < maxLength; k++) {
    const a = centre[k - 1], b = centre[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!d) continue;
    const take = Math.min(d, maxLength - len);
    const n = Math.max(1, Math.round(take / spacing));
    for (let s = 1; s <= n; s++) pts.push([a[0] + ((b[0] - a[0]) * take * s) / (n * d), a[1] + ((b[1] - a[1]) * take * s) / (n * d)]);
    len += take;
  }
  if (pts.length < 3) return null;
  const off = Math.max(0.3, Math.min(2.2, width / 2 - 1.2));
  const side = (k, sgn) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [pts[k][0] + (sgn * off * dz) / l, pts[k][1] - (sgn * off * dx) / l];
  };
  const out = [];
  for (let k = 0; k < pts.length; k++) out.push(side(k, 1));
  for (let k = pts.length - 1; k >= 0; k--) out.push(side(k, -1));
  return out;
}

/**
 * Middellijn + breedte van een waterstuk uit city.water: `line` (met `width`) of een lange smalle `polygon`
 * (hoofdas via PCA, daarna om de 4 m de dwarsdoorsnede). Geeft { centre, width, length } of null.
 */
export function waterCentreline(w) {
  if (w.line?.length >= 2) {
    let length = 0;
    for (let k = 1; k < w.line.length; k++) length += Math.hypot(w.line[k][0] - w.line[k - 1][0], w.line[k][1] - w.line[k - 1][1]);
    return { centre: w.line, width: w.width ?? 6, length };
  }
  const poly = w.polygon;
  if (!poly || poly.length < 4) return null;
  const n = poly.length;
  const mx = poly.reduce((s, p) => s + p[0], 0) / n, mz = poly.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, szz = 0, sxz = 0;
  for (const p of poly) { const dx = p[0] - mx, dz = p[1] - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
  const proj = poly.map((p) => [(p[0] - mx) * ux + (p[1] - mz) * uz, (p[0] - mx) * vx + (p[1] - mz) * vz]);
  const smin = Math.min(...proj.map((p) => p[0])), smax = Math.max(...proj.map((p) => p[0]));
  const centre = [];
  let wsum = 0, wn = 0;
  for (let s = smin + 2; s < smax - 1; s += 4) {
    const hits = [];
    for (let k = 0; k < n; k++) {
      const a = proj[k], b = proj[(k + 1) % n];
      if ((a[0] <= s && b[0] > s) || (b[0] <= s && a[0] > s)) hits.push(a[1] + ((s - a[0]) / (b[0] - a[0])) * (b[1] - a[1]));
    }
    if (hits.length < 2) continue;
    const lo = Math.min(...hits), hi = Math.max(...hits), c = (lo + hi) / 2;
    centre.push([mx + s * ux + c * vx, mz + s * uz + c * vz]);
    wsum += hi - lo; wn++;
  }
  if (centre.length < 3) return null;
  return { centre, width: wsum / wn, length: smax - smin };
}
