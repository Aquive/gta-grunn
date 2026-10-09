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
 * Diepenring: `count` checkpoints gelijkmatig verdeeld op hoek rond `center` (360/count graden
 * per checkpoint). Per doelhoek het dichtstbijzijnde wegpunt (hoekverschil, dan straal dichtbij
 * de mediaan) van een ringstraat; punten verder dan `maxRadius` van het midden tellen niet mee
 * (zelfde straatnaam elders in de stad). Gesorteerd rechtsom, dubbele punten vervallen.
 */
export function pickCheckpoints(roads, { names = RACE_NAMES, count = 12, center = [0, 0], maxRadius = 700 } = {}) {
  const set = new Set(names);
  const cand = [];
  for (const r of roads) {
    if (!set.has(r.name) || r.group !== 'road') continue;
    for (const p of r.points ?? []) {
      const rad = Math.hypot(p[0] - center[0], p[1] - center[1]);
      if (rad > 1 && rad <= maxRadius) cand.push({ p, a: angleAround(p, center), rad });
    }
  }
  if (!cand.length) return [];
  const radii = cand.map((c) => c.rad).sort((x, y) => x - y);
  const medR = radii[Math.floor(radii.length / 2)];
  const step = (2 * Math.PI) / count;
  // Waar de ringstraten ontbreken (zuiden: geen Zuiderdiep/Hereweg in de data): elke weg in de ringband
  const band = [];
  for (const r of roads) {
    if (r.group !== 'road') continue;
    for (const p of r.points ?? []) {
      const rad = Math.hypot(p[0] - center[0], p[1] - center[1]);
      if (rad > medR * 0.75 && rad < medR * 1.25) band.push({ p, a: angleAround(p, center), rad });
    }
  }
  const out = [], seen = new Set();
  for (let k = 0; k < count; k++) {
    const target = -Math.PI + (k + 0.5) * step;
    const nearest = (pool) => {
      let best = null, bs = Infinity;
      for (const c of pool) {
        let d = Math.abs(c.a - target); d = Math.min(d, 2 * Math.PI - d);
        const score = d * 1000 + Math.abs(c.rad - medR) * 0.01; // hoek eerst, straal als tiebreak
        if (score < bs) { bs = score; best = { ...c, d }; }
      }
      return best;
    };
    let best = nearest(cand);
    if (!best || best.d > step) best = nearest(band) ?? best;
    if (!best) continue;
    const key = best.p.join();
    if (!seen.has(key)) { seen.add(key); out.push(best.p.slice()); }
  }
  return sortClockwise(out, center);
}

/** Pure race-toestand: tijd loopt alleen via tick(dt); dt 0 (pauze) verandert niets. */
export function createRaceRun(order, hit = 7) {
  return {
    idx: 0, elapsed: 0, done: false,
    tick(car, dt) {
      if (this.done) return false;
      this.elapsed += Math.max(0, dt);
      const [px, pz] = order[this.idx];
      if (Math.hypot(car.x - px, car.z - pz) < hit) {
        this.idx++;
        if (this.idx >= order.length) this.done = true;
        return true;
      }
      return false;
    },
  };
}

export function formatTime(s) {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
}
