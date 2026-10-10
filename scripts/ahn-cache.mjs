// AHN-tegels uit .cache/ahn (fetch-ahn.mjs) als synchrone sampler in lokale meters; geen netwerk.
import { existsSync, readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { decodeTiff, rasterSampler, localToRD, tileName, tileWindow, AHN_TILE } from '../src/lib/ahn.js';

export const AHN_CACHE = '.cache/ahn';

/** (x, z) lokaal → m NAP of NaN (ontbrekende tegel of geen data). `stats.tiles` = aantal geladen tegels. */
export function cachedSampler(cov, dir = AHN_CACHE) {
  const tiles = new Map(), stats = { tiles: 0, missing: 0 };
  const sampler = (x, z) => {
    const rd = localToRD(x, z);
    const tx = Math.floor(rd.x / AHN_TILE), ty = Math.floor(rd.y / AHN_TILE), k = `${tx},${ty}`;
    let s = tiles.get(k);
    if (s === undefined) {
      const f = `${dir}/${tileName(cov, tx, ty)}`;
      if (existsSync(f)) {
        try { s = rasterSampler(decodeTiff(readFileSync(f), (b) => inflateSync(b)), tileWindow(tx, ty)); stats.tiles++; }
        catch (e) { console.warn(`AHN ${f}: ${e.message}`); s = null; }
      } else { s = null; stats.missing++; }
      tiles.set(k, s);
    }
    return s ? s(rd.x, rd.y) : NaN;
  };
  return Object.assign(sampler, { stats });
}
