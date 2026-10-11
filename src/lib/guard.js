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

/** Maximaal aantal verschillende fouten dat gemeld wordt (daarna blijft de lus stil doorlopen). */
const MAX_REPORTS = 5;

/**
 * Wikkelt een framefunctie zodat de volgende frame altijd wordt aangevraagd, ook als deze frame een fout gooit.
 * Elke unieke fout (boodschap + eerste stackregel) wordt één keer gemeld, `report(err, n)` met n = aantal unieke fouten
 * tot nu toe (een herhaalde fout blijft stil, anders loopt de console vol). `recover(now)` draait na een mislukte frame
 * (bijv. alleen renderen, zodat het beeld niet bevriest); een fout daarin wordt op dezelfde manier gemeld.
 * @param {(now: number) => void} step
 * @param {(cb: FrameRequestCallback) => any} [raf]
 * @param {(err: unknown, n: number) => void} [report]
 * @param {(now: number) => void} [recover]
 */
export function guardedLoop(step, raf = (cb) => requestAnimationFrame(cb), report = (err) => console.error('[frame] fout:', err), recover = null) {
  const seen = new Set();
  const note = (err) => {
    const key = `${err?.message ?? err}|${String(err?.stack ?? '').split('\n')[1] ?? ''}`;
    if (seen.has(key) || seen.size >= MAX_REPORTS) return;
    seen.add(key);
    try { report(err, seen.size); } catch { /* melden mag de lus nooit stoppen */ }
  };
  const frame = (now) => {
    try { step(now); } catch (err) {
      note(err);
      if (recover) { try { recover(now); } catch (err2) { note(err2); } }
    }
    raf(frame);
  };
  return frame;
}
