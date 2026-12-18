// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/routes.ts, aangepast voor GTA Grunn
// Booglengte langs een lijn (m): wandelen, fietsen, rijden en haltes delen dit. Hier gebruikt voor de wandelroutes
// langs landmarks (lib/wandelroutes.js).

function sample(path, s, point) {
  const distances = path.distances;
  let l = 0, h = distances.length - 1;
  while (h - l > 1) {
    const m = (l + h) >> 1;
    if (distances[m] > s) h = m;
    else l = m;
  }
  const a = path.points[l], b = path.points[h];
  const t = Math.max(0, Math.min(1, (s - distances[l]) / (distances[h] - distances[l] || 1)));
  point.x = a[0] + (b[0] - a[0]) * t;
  point.z = a[1] + (b[1] - a[1]) * t;
}

/** Booglengte in meters; `points` = [[x, z], ...]. */
export class Path {
  constructor(points) {
    this.points = points;
    this.distances = [0];
    this.length = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i], [a, b] = points[i - 1];
      this.length += Math.hypot(x - a, z - b);
      this.distances.push(this.length);
    }
  }
  at(distance, side = 0, direction = 1) {
    // Elke aanroeper houdt zijn eigen resultaat; dezelfde punt dient voor de twee peilingen van de richting.
    const point = { x: 0, z: 0, heading: 0 };
    sample(this, distance - 2.6, point);
    const backX = point.x, backZ = point.z;
    sample(this, distance + 2.6, point);
    point.heading = Math.atan2(direction * (point.x - backX), direction * (point.z - backZ));
    sample(this, distance, point);
    point.x -= side * Math.cos(point.heading);
    point.z += side * Math.sin(point.heading);
    return point;
  }
  nearest(p) {
    let best = Infinity, at = 0;
    for (let i = 1; i < this.points.length; i++) {
      const [x, z] = this.points[i - 1], [x1, z1] = this.points[i];
      const dx = x1 - x, dz = z1 - z;
      const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1)));
      const d = (x + dx * t - p.x) ** 2 + (z + dz * t - p.z) ** 2;
      if (d < best) {
        best = d;
        at = this.distances[i - 1] + t * (this.distances[i] - this.distances[i - 1]);
      }
    }
    return { at, distance: Math.sqrt(best) };
  }
}

export function approach(distance, speed, dt) {
  // Rem af voor elk perron, trek op zodra de deuren dicht zijn.
  const target = Math.min(9.4, Math.sqrt(Math.max(0, 4.2 * distance)));
  const velocity = Math.min(target, speed + dt * 1.65);
  return { speed: velocity, travel: Math.min(distance, velocity * dt) };
}
