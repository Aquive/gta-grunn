/**
 * Laadtijd per onderdeel: `step('naam')` meet de tijd sinds de vorige stap (performance.measure 'load:naam').
 * Uitlezen: `window.__loadTimes` (lijst {name, ms}) of het Performance-paneel. Kost niets merkbaars.
 */
export function createLoadTimer(perf = globalThis.performance) {
  const times = [];
  let last = perf?.now?.() ?? 0;
  const step = (name) => {
    const now = perf?.now?.() ?? 0;
    times.push({ name, ms: now - last, at: now });
    try { perf?.measure?.(`load:${name}`, { start: last, end: now }); } catch { /* oude browser */ }
    last = now;
  };
  return { step, times };
}
