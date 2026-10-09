export const RACE_NAMES = ['Noorderhaven', 'Spilsluizen', 'Turfsingel', 'Schuitendiep', 'Zuiderdiep', 'Hereweg', 'Westerhaven', 'Hoge der A'];

export function polylineLength(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

/** Punt op de helft van de poly-lijn (langs de lengte). */
export function polylineMidpoint(pts) {
  const half = polylineLength(pts) / 2;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= half && seg > 0) {
      const t = (half - acc) / seg;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    acc += seg;
  }
  return pts[0].slice();
}

/** Hoek rond de oorsprong; x oost, z zuid: oplopend = rechtsom (kaartkijker). */
export const angleAround = (p, origin = [0, 0]) => Math.atan2(p[1] - origin[1], p[0] - origin[0]);

export function sortClockwise(points, origin = [0, 0]) {
  return [...points].sort((a, b) => angleAround(a, origin) - angleAround(b, origin));
}

/**
 * Kies `count` checkpoints: per naam het middelpunt van de langste weg, daarna
 * (als er minder dan `count` namen zijn) de volgende-langste wegen reeks voor reeks.
 * Gesorteerd rechtsom rond de oorsprong. Deterministisch.
 */
export function pickCheckpoints(roads, { names = RACE_NAMES, count = 12, origin = [0, 0] } = {}) {
  const byName = names.map((n) => roads
    .filter((r) => r.name === n && r.group === 'road' && r.points?.length >= 2)
    .map((r) => ({ len: polylineLength(r.points), r }))
    .sort((a, b) => b.len - a.len || String(a.r.id).localeCompare(String(b.r.id))))
    .filter((l) => l.length);
  const pts = [];
  for (let round = 0; pts.length < count && byName.some((l) => l.length > round); round++) {
    for (const l of byName) if (l[round] && pts.length < count) pts.push(polylineMidpoint(l[round].r.points));
  }
  return sortClockwise(pts, origin);
}

export function formatTime(s) {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
}
