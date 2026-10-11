// Bussenvloot per lijn (pure): welke GTFS-lijnen een route krijgen, hoeveel bussen per route en welke GTFS-haltes erop liggen.

/** Refs van de GTFS-lijnen, de drukste (som ritten/uur over de richtingen) eerst: de volgorde waarin routes gekozen worden. */
export function gtfsBusLines(gtfs) {
  const load = (l) => l.dirs.reduce((s, d) => s + d.perHour, 0);
  return [...(gtfs?.lines ?? [])].filter((l) => load(l) > 0).sort((a, b) => load(b) - load(a)).map((l) => l.ref);
}

/** Bussen tegelijk op één route (overdag): ~ één per 2 ritten/uur, tussen 1 en 3. Onbekende frequentie = 1. */
export const busesFor = (perHour) => Math.min(3, Math.max(1, Math.round((perHour ?? 0) / 2)));

/**
 * Aantal bussen per route (zelfde volgorde als `perHours`), samen hooguit `cap` (prestaties): te veel → eerst de
 * routes met de laagste frequentie terug naar 1 bus. Elke route houdt minstens één bus.
 * @param {(number|null)[]} perHours
 */
export function planFleet(perHours, cap = 40) {
  const counts = perHours.map(busesFor);
  const order = counts.map((_, i) => i).sort((a, b) => (perHours[a] ?? 0) - (perHours[b] ?? 0));
  let total = counts.reduce((s, n) => s + n, 0);
  while (total > cap) {
    const i = order.find((k) => counts[k] > 1);
    if (i === undefined) break;
    counts[i]--; total--;
  }
  return counts;
}

/**
 * GTFS-haltes (indices in `gtfsStops`) die binnen `reach` m van de route liggen, in rijvolgorde: [{x, z, name}].
 * Bussen stoppen hier (naast de OSM-abri's die al op de route liggen).
 */
export function gtfsStopsOnRoute(points, stopIdxs, gtfsStops, reach = 22) {
  const out = [];
  for (const i of stopIdxs ?? []) {
    const g = gtfsStops[i];
    if (!g) continue;
    let best = Infinity, bestS = 0, acc = 0;
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1], b = points[k], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 1e-9) continue;
      const t = Math.max(0, Math.min(L, ((g.x - a[0]) * dx + (g.z - a[1]) * dz) / L));
      const d = Math.hypot(g.x - (a[0] + (dx / L) * t), g.z - (a[1] + (dz / L) * t));
      if (d < best) { best = d; bestS = acc + t; }
      acc += L;
    }
    if (best <= reach) out.push({ x: g.x, z: g.z, name: g.name, idx: i, s: bestS });
  }
  return out.sort((a, b) => a.s - b.s).map(({ s, ...p }) => p);
}

/** Ritten/uur per route (zelfde volgorde als `labels` van `busLabels`) op `dayType`; terugval op de werkdagfrequentie. */
export const hourlyFor = (labels, dayType) => labels.map((l) => l.perHourByDay?.[dayType] ?? l.perHour);
