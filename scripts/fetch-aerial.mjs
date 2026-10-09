import { mkdir, writeFile, rename, access } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { aerialTiles, aerialTag, AERIAL_SIZE } from '../src/lib/aerial.js';

// PDOK Luchtfoto RGB (Actueel_ortho25), licentie CC BY 4.0. De laag levert alleen JPEG; tegels in EPSG:4326 (lineair met project()).
const WMS = 'https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0';
export const AERIAL_CACHE = '.cache/aerial';
export const tileFile = (t) => `${AERIAL_CACHE}/${aerialTag(BBOX)}-r${t.row}c${t.col}.jpg`;
const exists = (f) => access(f).then(() => true, () => false);

export function tileUrl(t) {
  const q = new URLSearchParams({
    service: 'WMS', version: '1.1.1', request: 'GetMap', layers: 'Actueel_ortho25', styles: '',
    srs: 'EPSG:4326', bbox: t.bbox.join(','), width: AERIAL_SIZE, height: AERIAL_SIZE, format: 'image/jpeg',
  });
  return `${WMS}?${q}`;
}

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'gta-grun/0.1 (hackathon project)' }, signal: AbortSignal.timeout(30000) });
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || !type.includes('jpeg')) throw new Error(`HTTP ${res.status} ${type}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 1) throw e;
    }
  }
}

async function main() {
  await mkdir(AERIAL_CACHE, { recursive: true });
  let failed = 0;
  for (const t of aerialTiles(BBOX)) {
    const file = tileFile(t);
    if (await exists(file)) { console.log(`cache: ${file}`); continue; }
    try {
      await writeFile(`${file}.tmp`, await download(tileUrl(t)));
      await rename(`${file}.tmp`, file);
      console.log(`opgehaald: ${file}`);
    } catch (e) { failed++; console.warn(`waarschuwing: tegel ${t.row}-${t.col} mislukt: ${e.message}`); }
  }
  if (failed) { console.error(`${failed} tegel(s) ontbreken`); process.exitCode = 1; }
}

if (process.argv[1]?.endsWith('fetch-aerial.mjs')) main().catch((e) => { console.error('fetch-aerial mislukt:', e.message); process.exit(1); });
