import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { BASE_BBOX, southStrip, eastStrip } from '../src/lib/tiles.js';
import { toRD } from '../src/lib/rd.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/bag';
const API = 'https://api.3dbag.nl/collections/pand/items';

export function rdBbox(BBOX = BASE_BBOX) {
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

/** Pagina-index waar de zuid- en oostrook beginnen; 000.. is BASE_BBOX (bestaande cache blijft geldig). */
const STRIP_OFFSET = 500, EAST_OFFSET = 600;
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

async function fetchRegion(bbox, first) {
  const rd = rdBbox(bbox).join(',');
  let url = `${API}?bbox=${rd}&limit=100`;
  console.log(`3D BAG: ${url}`);
  let downloaded = 0, i = 0;
  for (; url; i++) {
    const file = pageFile(first + i);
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
    if (i === 0 && self && !self.includes(`bbox=${rd}`)) {
      console.warn(`let op: ${file} is opgehaald met een andere bbox (${self}); verwijder ${CACHE} voor een verse download`);
    }
    url = page.links?.find((l) => l.rel === 'next')?.href ?? null;
    if (i % 10 === 0) console.log(`pagina ${first + i}: ${page.features?.length ?? 0} features (${downloaded} gedownload)`);
  }
  return { downloaded, pages: i };
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  const regions = [[BASE_BBOX, 0]];
  const strip = southStrip();
  if (strip) regions.push([strip, STRIP_OFFSET]);
  const east = eastStrip();
  if (east) regions.push([east, EAST_OFFSET]);
  let downloaded = 0;
  for (const [bbox, first] of regions) {
    const r = await fetchRegion(bbox, first);
    if (r.pages >= 100 && first > 0 || r.pages >= STRIP_OFFSET) throw new Error(`te veel pagina's (${r.pages}) voor offset ${STRIP_OFFSET}`);
    downloaded += r.downloaded;
  }
  console.log(`klaar; ${downloaded} pagina's gedownload, rest uit cache`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error('fetch-bag mislukt:', e.message); process.exit(1); });
}
