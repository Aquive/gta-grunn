// Pure missielogica: doelstraat kiezen, aankomst detecteren, punten berekenen.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function longestSegmentMid(roads) {
  let best = null, bestLen = -1;
  for (const r of roads) {
    for (let i = 1; i < r.points.length; i++) {
      const a = r.points[i - 1], b = r.points[i];
      const len = dist(a, b);
      if (len > bestLen) { bestLen = len; best = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    }
  }
  return best;
}

export function pickTarget(roads, car, rng = Math.random, { minDist = 150, maxDist = 700 } = {}) {
  const byName = new Map();
  for (const r of roads) {
    if (r.group !== 'road' || !r.name || !r.points || r.points.length < 2) continue;
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const candidates = [];
  for (const [name, rs] of byName) {
    const point = longestSegmentMid(rs);
    if (!point) continue;
    const d = dist(point, [car.x, car.z]);
    if (d >= minDist && d <= maxDist) candidates.push({ name, point });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => (a.name < b.name ? -1 : 1)); // deterministisch bij vaste rng
  return candidates[Math.min(candidates.length - 1, Math.floor(rng() * candidates.length))];
}

export function createMission(target, now, startPos = null) {
  return { target, startedAt: now, startPos, collisions: 0, arrivedSince: null };
}

export function isArrived(mission, currentStreetName, now) {
  if (currentStreetName !== mission.target.name) { mission.arrivedSince = null; return false; }
  if (mission.arrivedSince == null) mission.arrivedSince = now;
  return now - mission.arrivedSince >= 1000;
}

export function scoreFor(mission, now, pathLength) {
  const elapsed = Math.max((now - mission.startedAt) / 1000, 1);
  const avgSpeed = pathLength / elapsed; // m/s
  const penalty = Math.min(100, 25 * (mission.collisions || 0));
  const points = 100 + Math.round(avgSpeed * 3.6 * 8) - penalty;
  return { points: Math.max(50, points), avgKmh: Math.round(avgSpeed * 3.6) };
}

export function distanceTo(mission, car) {
  return Math.hypot(mission.target.point[0] - car.x, mission.target.point[1] - car.z);
}
