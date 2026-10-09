import { mkdir, writeFile, rename, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { BBOX } from '../src/lib/coords.js';
import { aerialTiles, AERIAL_SIZE } from '../src/lib/aerial.js';

// PDOK Luchtfoto RGB (Actueel_ortho25), licentie CC BY 4.0. Tegels in EPSG:4326 (lineair met project()).
const WMS = 'https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0';
export const AERIAL_CACHE = '.cache/aerial';
export const tileFile = (t) => `${AERIAL_CACHE}/tile-${t.row}-${t.col}.png`;
export const jpgFile = (t) => `${AERIAL_CACHE}/tile-${t.row}-${t.col}.jpg`;
const exists = (f) => access(f).then(() => true, () => false);

export function tileUrl(t) {
  const q = new URLSearchParams({
    service: 'WMS', version: '1.1.1', request: 'GetMap', layers: 'Actueel_ortho25', styles: '',
    srs: 'EPSG:4326', bbox: t.bbox.join(','), width: AERIAL_SIZE, height: AERIAL_SIZE, format: 'image/jpeg', // de PDOK-laag levert alleen JPEG; hieronder naar PNG omgezet (macOS sips)
  });
  return `${WMS}?${q}`;
}

async function main() {
  await mkdir(AERIAL_CACHE, { recursive: true });
  let failed = 0;
  for (const t of aerialTiles(BBOX)) {
    const file = tileFile(t);
    if (await exists(file)) { console.log(`cache: ${file}`); continue; }
    try {
      const jpg = jpgFile(t);
      if (!(await exists(jpg))) {
      const res = await fetch(tileUrl(t), { headers: { 'User-Agent': 'gta-grun/0.1 (hackathon project)' } });
      const type = res.headers.get('content-type') ?? '';
      if (!res.ok || !type.includes('jpeg')) throw new Error(`HTTP ${res.status} ${type}`);
      await writeFile(`${jpg}.tmp`, Buffer.from(await res.arrayBuffer()));
      await rename(`${jpg}.tmp`, jpg);
      }
      execFileSync('sips', ['-s', 'format', 'png', jpg, '--out', `${file}.tmp.png`], { stdio: 'ignore' });
      await rename(`${file}.tmp.png`, file);
      console.log(`opgehaald: ${file}`);
    } catch (e) { failed++; console.warn(`waarschuwing: tegel ${t.row}-${t.col} mislukt: ${e.message}`); }
  }
  if (failed) console.warn(`${failed} tegel(s) ontbreken; dakkleuren vallen terug op bestaande kleuren`);
}

if (process.argv[1]?.endsWith('fetch-aerial.mjs')) main().catch((e) => { console.warn('fetch-aerial mislukt:', e.message); });
