export const GULL_COUNT = 12, CIRCLES = 2, CIRCLE_R = 40, GULL_Y = 25, GULL_SPEED = 6, FLAP_HZ = 4;

const centroidOf = (pts) => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];

/**
 * Middelpunten van de twee kringen: centroïden van de waterlopen (lijn of polygoon) dichtst bij de oorsprong
 * (Diepenring); de tweede is er een op ≥ 200 m van de eerste. Geen water: twee vaste punten.
 */
export function gullCenters(water, origin = [0, 0]) {
  const cs = (water ?? []).map((w) => w.polygon ?? w.line).filter((p) => p?.length).map(centroidOf)
    .map((c) => ({ c, d: Math.hypot(c[0] - origin[0], c[1] - origin[1]) })).sort((a, b) => a.d - b.d);
  if (!cs.length) return [[-100, 0], [100, 0]];
  const first = cs[0].c;
  const second = cs.find((e) => Math.hypot(e.c[0] - first[0], e.c[1] - first[1]) >= 200)?.c ?? [first[0] + 200, first[1]];
  return [first, second];
}

/** Positie van meeuw i op tijd t (s): gelijkmatig verdeeld over de kringen, tegengesteld draaiend per kring. */
export function gullPosition(i, t, centers, { count = GULL_COUNT, radius = CIRCLE_R, y = GULL_Y, speed = GULL_SPEED } = {}) {
  const ring = i % centers.length, slot = Math.floor(i / centers.length), perRing = Math.ceil(count / centers.length);
  const dir = ring % 2 ? -1 : 1;
  const ang = (slot / perRing) * Math.PI * 2 + dir * (speed / radius) * t;
  return { x: centers[ring][0] + Math.cos(ang) * radius, y: y + Math.sin(i * 1.7) * 1.5, z: centers[ring][1] + Math.sin(ang) * radius, ang, dir };
}

/** Vleugelframe 0/1, 4 Hz, per meeuw licht in fase verschoven. */
export function gullFrame(i, t) { return (((Math.floor(t * FLAP_HZ * 2 + i * 0.37) % 2) + 2) % 2); }
