// Contextring (≈500 m rond de speelwereld): 3D BAG-panden naar .cache/bag-context/page-700.. en
// OSM-tegels naar .cache/osm/tile-20... Bestaande cachebestanden worden nooit overschreven.
// Aparte map voor BAG zodat build-city.mjs (leest alle .cache/bag/page-*.json) de ring niet in buildings.bin stopt.
import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { ringStrips, ringOsmTiles, OSM_RING_FIRST_TILE, PAGES_PER_STRIP } from '../src/lib/contextRing.js';
import { rdBbox } from './fetch-bag.mjs';

const UA = 'gta-grun/0.1 (hackathon project)';
const BAG_CACHE = '.cache/bag-context';
const OSM_CACHE = '.cache/osm';
const API = 'https://api.3dbag.nl/collections/pand/items';
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url, accept) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept } });
    if (res.status === 200) return res.text();
    if (attempt < 2 && (res.status === 429 || res.status >= 500)) {
      console.warn(`HTTP ${res.status} voor ${url}; over ${10 * (attempt + 1)} s opnieuw`);
      await sleep(10_000 * (attempt + 1));
      continue;
    }
    throw new Error(`HTTP ${res.status} voor ${url}: ${(await res.text()).slice(0, 300)}`);
  }
}

async function writeNew(file, text) {
  if (await exists(file)) throw new Error(`${file} bestaat al; niet overschrijven`);
  await writeFile(`${file}.tmp`, text);
  await rename(`${file}.tmp`, file);
}

async function fetchBagStrip(strip) {
  const rd = rdBbox(strip).join(',');
  let url = `${API}?bbox=${rd}&limit=100`;
  let i = 0, downloaded = 0, features = 0;
  for (; url; i++) {
    if (i >= PAGES_PER_STRIP) throw new Error(`strook ${strip.name}: meer dan ${PAGES_PER_STRIP} pagina's`);
    const file = `${BAG_CACHE}/page-${String(strip.page + i).padStart(3, '0')}.json`;
    let text;
    if (await exists(file)) text = await readFile(file, 'utf8');
    else {
      text = await download(url, 'application/city+json, application/json');
      await writeNew(file, text);
      downloaded++;
      await sleep(400);
    }
    const page = JSON.parse(text);
    features += page.features?.length ?? 0;
    url = page.links?.find((l) => l.rel === 'next')?.href ?? null;
  }
  console.log(`3D BAG ${strip.name}: ${i} pagina's (${downloaded} nieuw), ${features} features`);
}

async function fetchOsmTile(bbox, n) {
  const file = `${OSM_CACHE}/tile-${n}.osm`;
  if (await exists(file)) { console.log(`OSM tegel ${n}: uit cache`); return; }
  const xml = await download(`https://api.openstreetmap.org/api/0.6/map?bbox=${bbox.join(',')}`, 'application/xml');
  await writeNew(file, xml);
  console.log(`OSM tegel ${n}: ${(xml.length / 1e6).toFixed(1)} MB`);
  await sleep(1500);
}

async function main() {
  await mkdir(BAG_CACHE, { recursive: true });
  await mkdir(OSM_CACHE, { recursive: true });
  const only = process.argv[2];
  if (only !== 'bag') for (const [i, t] of ringOsmTiles().entries()) await fetchOsmTile(t, OSM_RING_FIRST_TILE + i);
  if (only !== 'osm') for (const s of ringStrips()) await fetchBagStrip(s);
  console.log('klaar');
}

main().catch((e) => { console.error('fetch-context mislukt:', e.message); process.exit(1); });
