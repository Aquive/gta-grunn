// Vangnet voor de framelus: een fout in één subsysteem (voetgangers, verkeer, paard, ...) mag de requestAnimationFrame-
// lus niet stoppen (dan bevriest het hele spel, ook R/Esc). Het subsysteem wordt na de eerste fout uitgeschakeld en
// de fout één keer gelogd; de rest van het spel loopt door.

/**
 * @param {(name: string, err: unknown) => void} [report] standaard console.error
 * @returns {((name: string, fn: () => any, fallback?: any) => any) & { failed: Set<string> }}
 */
export function createGuard(report = (name, err) => console.error(`[${name}] uitgeschakeld na fout:`, err)) {
  const failed = new Set();
  const run = (name, fn, fallback) => {
    if (failed.has(name)) return fallback;
    try { return fn(); } catch (err) { failed.add(name); report(name, err); return fallback; }
  };
  run.failed = failed;
  return run;
}

/** Wikkelt een framefunctie zodat de volgende frame altijd wordt aangevraagd, ook als deze frame een fout gooit. */
export function guardedLoop(step, raf = (cb) => requestAnimationFrame(cb), report = (err) => console.error('[frame] fout:', err)) {
  let reported = false;
  const frame = (now) => {
    try { step(now); } catch (err) { if (!reported) { reported = true; report(err); } }
    raf(frame);
  };
  return frame;
}
