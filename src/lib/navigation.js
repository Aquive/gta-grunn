// Navigatie naar een doel (pure logica; leuven.site: guide.ts + walkingRoute.ts, MIT, Copyright (c) 2026 Living Boston
// contributors, hier opnieuw geschreven voor GTA Grunn): Nederlandse aanwijzingen, afstanden en aankomst.

/** "340 m" onder 1 km, daarboven "1,2 km". */
export function formatDistance(m) {
  if (!Number.isFinite(m)) return '';
  if (m < 1000) return `${m < 20 ? Math.round(m) : Math.round(m / 5) * 5} m`;
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/** Wandeltijd in minuten bij ~1,4 m/s (rennen niet meegerekend). */
export function walkMinutes(m) { return Math.max(1, Math.round(m / 1.4 / 60)); }

/** Aanwijzing: 'Rechtsaf over 40 m' / 'Linksaf over 25 m' / 'Keer om over 10 m' / 'Rechtdoor'. */
export function bendText(bend) {
  if (!bend) return 'Rechtdoor';
  const dir = bend.direction === 'Rechts' ? 'Rechtsaf' : bend.direction === 'Links' ? 'Linksaf' : 'Keer om';
  return `${dir} over ${bend.metres} m`;
}

/** Regel onder in beeld. d = Directions | undefined; straight = vogelvluchtafstand (m). */
export function routeLine({ name, d, bend, straight, onFoot, stopIndex, stopCount }) {
  const stop = stopCount > 1 ? ` · ${stopIndex + 1}/${stopCount}` : '';
  if (onFoot && d) return `Naar ${name}${stop} · nog ${formatDistance(d.metres)} (± ${walkMinutes(d.metres)} min) · ${bendText(bend)}`;
  if (onFoot) return `Naar ${name}${stop} · route zoeken… · ${formatDistance(straight)} in vogelvlucht`;
  return `Naar ${name}${stop} · ${formatDistance(straight)} in vogelvlucht`;
}

/** Aangekomen? Binnen `radius` m van het doel (standaard 15 m). */
export function hasArrived(p, target, radius = 15) {
  return Math.hypot(p.x - target.x, p.z - target.z) < (target.radius ?? radius);
}

/**
 * Stand van een wandelroute: stops [{name, x, z}], index = huidige stop. advance() geeft de nieuwe stop of null (klaar).
 */
export function createTourRun(stops) {
  let index = 0;
  return {
    get index() { return index; },
    get count() { return stops.length; },
    get stop() { return stops[index] ?? null; },
    advance() { index++; return stops[index] ?? null; },
  };
}
