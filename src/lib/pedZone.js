// Voetgangersgebieden en woonerven (pure): waar auto's eigenlijk niet horen te rijden.
// Telt: pedestrian-wegen (wandelstraten, pleinen; geen gewone trottoirs = footway), living_street (woonerf) en autowegen
// zonder toegang (access 'none') die geen servicewegen zijn. Rijdt de speler daar sneller dan stapvoets, dan ziet de politie het:
// na `sustain` s een incident, daarna elke `cooldown` s opnieuw (3 incidenten = een ster, dus binnen ~10 s).

export const PED_ZONE = { minSpeed: 3, sustain: 2, cooldown: 3, margin: 0.5 };

const CELL = 40;
export const isPedZoneRoad = (r) =>
  (r.group === 'pedestrian' && r.kind === 'pedestrian') ||
  (r.group === 'road' && (r.kind === 'living_street' || (r.access === 'none' && r.kind !== 'service' && r.kind !== 'busway')));

/** Rasterindex van alle segmenten van voetgangersgebied-wegen: {a, b, half}. */
export function createPedZoneIndex(roads) {
  const cells = new Map();
  for (const r of roads) {
    if (!isPedZoneRoad(r) || !(r.points?.length >= 2)) continue;
    const half = (r.width ?? 6) / 2 + PED_ZONE.margin;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i], b = r.points[i + 1], seg = { a, b, half };
      for (let cx = Math.floor((Math.min(a[0], b[0]) - half) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + half) / CELL); cx++) {
        for (let cz = Math.floor((Math.min(a[1], b[1]) - half) / CELL); cz <= Math.floor((Math.max(a[1], b[1]) + half) / CELL); cz++) {
          const k = cx + ',' + cz;
          (cells.get(k) ?? cells.set(k, []).get(k)).push(seg);
        }
      }
    }
  }
  return cells;
}

/** Ligt (x, z) op een voetgangersgebied/woonerf? */
export function inPedZone(cells, x, z) {
  for (const s of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? []) {
    const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l2)) : 0;
    if (Math.hypot(x - (s.a[0] + t * dx), z - (s.a[1] + t * dz)) < s.half) return true;
  }
  return false;
}

/** Toestand over tijd: step(dt, car) → true op het moment dat de politie het ziet (na `sustain` s, dan elke `cooldown` s). */
export function createPedZoneWatch(roads) {
  const cells = createPedZoneIndex(roads);
  const st = { t: 0, cool: 0, inside: false };
  return {
    state: st,
    inZone: (x, z) => inPedZone(cells, x, z),
    step(dt, car) {
      st.cool = Math.max(0, st.cool - dt);
      st.inside = !!car && Math.abs(car.speed ?? 0) >= PED_ZONE.minSpeed && inPedZone(cells, car.x, car.z);
      st.t = st.inside ? st.t + dt : 0;
      if (st.inside && st.t >= PED_ZONE.sustain && st.cool <= 0) { st.cool = PED_ZONE.cooldown; return true; }
      return false;
    },
  };
}
