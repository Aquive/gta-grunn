// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/tiles.ts (workerpool `decode`), aangepast voor GTA Grunn
//
// Hoofdthread-kant van src/tileWorker.js: een kleine pool workers (zoals leuven.site: min(3, cores − 1)) die stadsdata
// ophalen en decoderen (nu: buildings.bin; city.json blijft op de hoofdthread, zie lib/tileCodec.js). Faalt de worker (geen Worker, fout, CSP), dan doet lib/tileCodec.js hetzelfde op de
// hoofdthread: het resultaat is altijd gelijk. Tijden per stap: window.__streamTimes en performance.measure('stream:…').
import { decodeBuildingsFile, workerCount } from './lib/tileCodec.js';

let workers = [], jid = 0, idleTimer = 0, broken = false;
const jobs = new Map();
export const streamTimes = (globalThis.__streamTimes ??= []);
/** Na zoveel ms zonder werk gaan de workers weg (geheugen); de volgende opdracht maakt ze opnieuw. */
export const IDLE_MS = 10000;

function spawn() {
  const w = new Worker(new URL('./tileWorker.js', import.meta.url), { type: 'module' });
  w.onmessage = (e) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (e.data.error) j?.no(e.data.error); else j?.ok(e.data); idleCheck(); };
  w.onerror = (ev) => { ev.preventDefault?.(); broken = true; for (const [id, j] of jobs) if (j.w === w) { jobs.delete(id); j.no('worker-fout'); } };
  workers.push(w);
  return w;
}

function idleCheck() {
  clearTimeout(idleTimer);
  if (!jobs.size) idleTimer = setTimeout(() => { if (jobs.size) return; for (const w of workers) w.terminate(); workers = []; }, IDLE_MS);
}

/** Pool zoals leuven.site (min(3, cores − 1) workers), maar lui: een nieuwe worker pas als de bestaande bezig zijn. */
function pick() {
  if (broken || typeof Worker === 'undefined') return null;
  const busy = new Set([...jobs.values()].map((j) => j.w));
  const idle = workers.find((w) => !busy.has(w));
  if (idle) return idle;
  try { if (workers.length < workerCount(globalThis.navigator?.hardwareConcurrency)) return spawn(); } catch { broken = true; return null; }
  return workers[jid % workers.length];
}

function decode(url, kind = 'buildings') {
  const w = pick();
  if (!w) return Promise.reject(new Error('geen worker'));
  clearTimeout(idleTimer);
  return new Promise((ok, no) => { const id = ++jid; jobs.set(id, { ok, no, w }); w.postMessage({ id, url: new URL(url, location.href).href, kind }); });
}

function record(kind, where, ms, t0) {
  const total = performance.now() - t0;
  streamTimes.push({ kind, where, total: Math.round(total), ...Object.fromEntries(Object.entries(ms ?? {}).map(([k, v]) => [k, Math.round(v)])) });
  try { performance.measure(`stream:${kind}`, { start: t0, duration: total }); } catch { /* oude browser */ }
}

/** Promise<{positions}|{raw}> uit buildings.bin, via de worker; terugval op de hoofdthread. */
export async function loadBuildingsInWorker(url = './buildings.bin') {
  const t0 = performance.now();
  try {
    const r = await decode(url, 'buildings');
    record('buildings', 'worker', r.ms, t0);
    return r;
  } catch (e) {
    if (String(e?.message ?? e).includes('HTTP')) throw e instanceof Error ? e : new Error(String(e));
    const r = await decodeBuildingsFile(new URL(url, location.href).href);
    record('buildings', 'main', r.ms, t0);
    return r;
  }
}
