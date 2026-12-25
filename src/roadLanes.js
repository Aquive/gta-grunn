// Hoofdthread-kant van src/roadLanesWorker.js: start de rijstrookberekening zodra de grond klaar is (na initSurface),
// zodat die parallel loopt aan buildWorld/props; main.js wacht er pas op bij buildRoadGraph. Geen worker of een fout →
// null, en main.js rekent zelf (zelfde uitkomst). Tijden: window.__streamTimes ('lanes').
import { roadLanesInput, roadsFingerprint, unpackLanes, roadLanesWorkerEnabled } from './lib/roadLanes.js';

/** Antwoordt de worker na zoveel ms nog niet (hangt, geblokkeerd), dan rekent de hoofdthread zelf. Normaal ~1,5 s. */
const HANG_MS = 30000;

/**
 * Worker vroeg aanmaken (begin van main(), terwijl er nog op het netwerk gewacht wordt): een worker opstarten vraagt
 * een taak op de hoofdthread, en die is tijdens de bouw (paint24 → paint58) seconden bezet. Daarna kan het bericht er
 * zonder wachten in. null = geen worker (uit, niet ondersteund of fout).
 */
export function prepareRoadLanes(search = globalThis.location?.search ?? '') {
  if (!roadLanesWorkerEnabled(search) || typeof Worker === 'undefined') return null;
  try {
    const w = new Worker(new URL('./roadLanesWorker.js', import.meta.url), { type: 'module' });
    const state = { w, failed: false, onfail: null };
    w.onerror = (ev) => { ev.preventDefault?.(); state.failed = true; console.warn('rijstroken-worker faalde', ev.message ?? ''); state.onfail?.(); };
    return state;
  } catch { return null; }
}

/** Promise<{lanes: (number[]|null)[], edges: number, fp: string}|null>: stuurt de stadsdata naar de (vooraf gestarte) worker. */
export function startRoadLanes(prep, city) {
  if (!prep || prep.failed) return Promise.resolve(null);
  const t0 = performance.now();
  const { w } = prep;
  const fp = roadsFingerprint(city.roads);
  return new Promise((resolve) => {
    let timer = 0;
    const done = (v) => { clearTimeout(timer); try { w.terminate(); } catch { /* al weg */ } resolve(v); };
    prep.onfail = () => done(null);
    timer = setTimeout(() => { console.warn('rijstroken-worker antwoordt niet, hoofdthread rekent'); done(null); }, HANG_MS);
    w.onmessage = (e) => {
      if (e.data.error) { console.warn('rijstroken-worker:', e.data.error); done(null); return; }
      const total = performance.now() - t0;
      (globalThis.__streamTimes ??= []).push({ kind: 'lanes', where: 'worker', total: Math.round(total), surface: Math.round(e.data.ms.surface), lanes: Math.round(e.data.ms.lanes), start: Math.round(e.data.ms.start - t0) });
      try { performance.measure('stream:lanes', { start: t0, duration: total }); } catch { /* oude browser */ }
      done({ lanes: unpackLanes(e.data), edges: e.data.edges, fp });
    };
    try { w.postMessage({ id: 1, origin: performance.timeOrigin, city: roadLanesInput(city) }); } catch (e) { console.warn('rijstroken-worker: invoer niet kloonbaar', e); done(null); }
  });
}

/** Resultaat van de worker alleen gebruiken als de wegen sindsdien niet veranderd zijn. */
export function lanesIfValid(res, roads) {
  if (!res) return null;
  if (roadsFingerprint(roads) !== res.fp) { console.warn('rijstroken-worker: wegen gewijzigd, hoofdthread rekent'); return null; }
  return res;
}
