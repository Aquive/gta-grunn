import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { toRD } from '../src/lib/rd.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/bag';
const API = 'https://api.3dbag.nl/collections/pand/items';

export function rdBbox() {
  const corners = [
    toRD(BBOX.minLat, BBOX.minLon), toRD(BBOX.minLat, BBOX.maxLon),
    toRD(BBOX.maxLat, BBOX.minLon), toRD(BBOX.maxLat, BBOX.maxLon),
  ];
  const r = (v) => Math.round(v * 10) / 10;
  return [
    r(Math.min(...corners.map((c) => c.x))), r(Math.min(...corners.map((c) => c.y))),
    r(Math.max(...corners.map((c) => c.x))), r(Math.max(...corners.map((c) => c.y))),
  ];
}

const pageFile = (i) => `${CACHE}/page-${String(i).padStart(3, '0')}.json`;
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/city+json, application/json' } });
    if (res.status === 200) return res.text();
    if (attempt === 0) {
      console.warn(`HTTP ${res.status} voor ${url}; over 10 s opnieuw`);
      await sleep(10_000);
      continue;
    }
    throw new Error(`HTTP ${res.status} voor ${url}: ${(await res.text()).slice(0, 300)}`);
  }
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  let url = `${API}?bbox=${rdBbox().join(',')}&limit=100`;
  console.log(`3D BAG: ${url}`);
  let downloaded = 0;
  for (let i = 0; url; i++) {
    const file = pageFile(i);
    let text;
    if (await exists(file)) text = await readFile(file, 'utf8');
    else {
      text = await download(url);
      await writeFile(`${file}.tmp`, text);
      await rename(`${file}.tmp`, file);
      downloaded++;
    }
    const page = JSON.parse(text);
    const self = page.links?.find((l) => l.rel === 'self')?.href;
    if (i === 0 && self && !self.includes(`bbox=${rdBbox().join(',')}`)) {
      console.warn(`let op: cache is opgehaald met een andere bbox (${self}); verwijder ${CACHE} voor een verse download`);
    }
    url = page.links?.find((l) => l.rel === 'next')?.href ?? null;
    if (i % 10 === 0) console.log(`pagina ${i}: ${page.features?.length ?? 0} features (${downloaded} gedownload)`);
  }
  console.log(`klaar; ${downloaded} pagina's gedownload, rest uit cache`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error('fetch-bag mislukt:', e.message); process.exit(1); });
}
