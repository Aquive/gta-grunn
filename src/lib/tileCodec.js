// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/codec.ts + shared/tileCodec.ts, aangepast voor GTA Grunn
//
// Pure decodeerstap voor de stadsdata, gedeeld door de worker (src/tileWorker.js) en de terugval op de hoofdthread.
// In leuven.site decodeert `decodeTile` het binaire LBT2-formaat (byte-vlakken → zigzag-delta's) in de worker en gaan
// alleen typed arrays terug (overgedragen, niet gekopieerd). Groningen heeft dat binaire formaat al voor de gebouwen:
// buildings.bin v6 (lib/bag.js, zelfbeschrijvend) → hier gedecodeerd tot een Float32Array die zonder kopie terug kan.
// De JSON-tegels (city.json + city-<tegel>.json) blijven op de hoofdthread: gemeten (rapport fix-lv-streaming) kost
// het klonen van de objectboom via postMessage meer dan JSON.parse zelf én zijn de gekloonde objecten daarna in V8
// trager (verkeersopbouw 1,3 → 3,0 s). Wie dat wil verplaatsen moet eerst naar een binair formaat (zie docs/map.md).
import { decodeBuildings, isBuildingsV6 } from './bag.js';

const now = () => globalThis.performance?.now?.() ?? Date.now();

/**
 * buildings.bin → `{ positions }` (Float32Array in meters, v6 is zelfbeschrijvend) of, bij een oud v5-bestand dat de
 * gebouwlijst nodig heeft, `{ raw }` (ArrayBuffer; de hoofdthread decodeert dan zelf met city.buildings).
 * `ms` = {fetch, decode}.
 */
export async function decodeBuildingsFile(url, fetchImpl = globalThis.fetch) {
  const ms = { fetch: 0, decode: 0 };
  let t = now();
  const r = await fetchImpl(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = await r.arrayBuffer();
  ms.fetch = now() - t;
  if (!isBuildingsV6(buf)) return { raw: buf, ms };
  t = now();
  const positions = decodeBuildings(buf, null);
  ms.decode = now() - t;
  return { positions, ms };
}

/** ArrayBuffers in een antwoord die overgedragen (niet gekopieerd) kunnen worden. */
export function transferables(msg) {
  const out = [];
  if (msg?.positions) out.push(msg.positions.buffer);
  if (msg?.raw) out.push(msg.raw);
  return out;
}

/** Wat de hoofdthread als gebouwposities gebruikt: het al gedecodeerde Float32Array of zelf decoderen (v5). */
export function buildingPositions(res, buildings) {
  return res.positions ?? decodeBuildings(res.raw, buildings);
}

/** ?worker=0 → oude pad op de hoofdthread; standaard aan. */
export function tileWorkerEnabled(search = '') {
  return new URLSearchParams(search).get('worker') !== '0';
}

/** Aantal workers zoals leuven.site (tiles.ts): min(3, max(1, cores − 1)). */
export function workerCount(cores) {
  return Math.min(3, Math.max(1, (cores || 4) - 1));
}
