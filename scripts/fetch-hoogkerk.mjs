// Uitbreiding Hoogkerk: OSM-tegels, 3D BAG, BAG-gebruiksdoel, rijksmonumenten en luchtfoto's voor de
// Hoendiep-corridor en de dorpskern, in een EIGEN cachemap (.cache/hk/...). Bestaande caches worden niet
// aangeraakt (andere worktrees delen .cache via een symlink); alleen het Monumentenregister-cachebestand per
// monumentnummer (.cache/rce/<nr>.json) wordt aangevuld, net als fetch-monumenten.mjs doet.
// Hervatbaar: bestaande bestanden worden overgeslagen; pauzes tussen verzoeken (OSM 1,5 s, 3D BAG 0,4 s,
// PDOK 0,3 s, Monumentenregister 1,1 s volgens robots.txt).
// Gebruik: node scripts/fetch-hoogkerk.mjs [--pw] [osm|bag|vbo|monumenten|aerial]...
//   --pw = de Paterswoldseweg-corridor (lib/paterswolde.js, cache .cache/pw) i.p.v. Hoogkerk.
//   --hw = de Hereweg-corridor (lib/hereweg.js, cache .cache/hw).
import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { hkTiles, HK_CACHE as HK_CACHE0, HK_PLAY_BBOX as HK_PLAY_BBOX0, HK_AERIAL as HK_AERIAL0, HK_ROAD, HK_KERKSTRAAT, HK_KERN } from '../src/lib/hoogkerk.js';
import { pwTiles, PW_CACHE, PW_PLAY_BBOX, PW_AERIAL, pwAerialNeeded } from '../src/lib/paterswolde.js';
import { hwTiles, HW_CACHE, HW_PLAY_BBOX, HW_AERIAL, hwAerialNeeded } from '../src/lib/hereweg.js';
import { aerialTiles, aerialTag, AERIAL_SIZE } from '../src/lib/aerial.js';
import { parseRegisterHtml } from '../src/lib/monumenten.js';
import { rdBbox } from './fetch-bag.mjs';

const UA = 'gta-grun/0.1 (hackathon project)';
const MAIN = process.argv[1]?.endsWith('fetch-hoogkerk.mjs');
const PW = process.argv.includes('--pw') && MAIN;
const HW = process.argv.includes('--hw') && MAIN;
const HK_CACHE = HW ? HW_CACHE : PW ? PW_CACHE : HK_CACHE0;
const HK_PLAY_BBOX = HW ? HW_PLAY_BBOX : PW ? PW_PLAY_BBOX : HK_PLAY_BBOX0;
const HK_AERIAL = HW ? HW_AERIAL : PW ? PW_AERIAL : HK_AERIAL0;
const tilesOf = () => (HW ? hwTiles() : PW ? pwTiles() : hkTiles());
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url, accept, { binary = false, tries = 4 } = {}) {
  let last = '';
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept }, signal: AbortSignal.timeout(120_000) });
      if (res.status === 200) return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
      if (res.status === 404) return null;
      last = `HTTP ${res.status} ${(await res.text()).slice(0, 200)}`;
      if (res.status !== 429 && res.status < 500) break;
      const ra = Number(res.headers.get('retry-after'));
      await sleep(ra > 0 ? Math.min(ra, 120) * 1000 : 10_000 * (attempt + 1));
    } catch (e) { last = e.message; await sleep(5000 * (attempt + 1)); }
  }
  throw new Error(`${last}: ${url}`);
}

async function writeAtomic(file, data) {
  await writeFile(`${file}.tmp`, data);
  await rename(`${file}.tmp`, file);
}

async function fetchOsm() {
  await mkdir(HK_CACHE.osm, { recursive: true });
  for (const t of tilesOf()) {
    const file = `${HK_CACHE.osm}/${t.name}.osm`;
    if (await exists(file)) { console.log(`OSM ${t.name}: uit cache`); continue; }
    const xml = await download(`https://api.openstreetmap.org/api/0.6/map?bbox=${t.bbox.join(',')}`, 'application/xml');
    if (!xml) throw new Error(`OSM ${t.name}: 404`);
    await writeAtomic(file, xml);
    console.log(`OSM ${t.name}: ${(xml.length / 1e6).toFixed(1)} MB`);
    await sleep(1500);
  }
}

async function fetchBag() {
  for (const t of tilesOf()) {
    const dir = `${HK_CACHE.bag}/${t.name}`;
    await mkdir(dir, { recursive: true });
    if (await exists(`${dir}/done.json`)) { console.log(`3D BAG ${t.name}: compleet`); continue; }
    const [w, s, e, n] = t.bbox;
    const rd = rdBbox({ minLon: w, minLat: s, maxLon: e, maxLat: n }).join(',');
    let url = `https://api.3dbag.nl/collections/pand/items?bbox=${rd}&limit=100`;
    let i = 0, downloaded = 0, features = 0;
    for (; url; i++) {
      if (i >= 400) throw new Error(`3D BAG ${t.name}: meer dan 400 pagina's`);
      const file = `${dir}/page-${String(i).padStart(3, '0')}.json`;
      let text;
      if (await exists(file)) text = await readFile(file, 'utf8');
      else {
        text = await download(url, 'application/city+json, application/json');
        if (!text) throw new Error(`3D BAG ${t.name}: 404 op ${url}`);
        await writeAtomic(file, text);
        downloaded++;
        await sleep(400);
      }
      const page = JSON.parse(text);
      features += page.features?.length ?? 0;
      url = page.features?.length ? page.links?.find((l) => l.rel === 'next')?.href ?? null : null;
    }
    await writeFile(`${dir}/done.json`, JSON.stringify({ bbox: rd, pages: i, features }));
    console.log(`3D BAG ${t.name}: ${i} pagina's (${downloaded} nieuw), ${features} features`);
  }
}

async function fetchVbo() {
  await mkdir(HK_CACHE.vbo, { recursive: true });
  const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0';
  const bbox = rdBbox(HK_PLAY_BBOX).join(',');
  const doneFile = `${HK_CACHE.vbo}/done.json`;
  if (await exists(doneFile) && JSON.parse(await readFile(doneFile, 'utf8')).bbox === bbox) { console.log('BAG-gebruiksdoel: compleet'); return; }
  const hitsXml = await download(`${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject&bbox=${bbox}&resultType=hits`, 'application/xml');
  const total = Number(/numberMatched="(\d+)"/.exec(hitsXml)?.[1]);
  if (!total) throw new Error('geen numberMatched');
  console.log(`PDOK: ${total} verblijfsobjecten`);
  let got = 0;
  for (let i = 0; got < total; i++) {
    const file = `${HK_CACHE.vbo}/page-${String(i).padStart(3, '0')}.json`;
    let rows;
    if (await exists(file)) {
      const page = JSON.parse(await readFile(file, 'utf8'));
      if (page.bbox !== bbox) throw new Error(`${file} hoort bij een andere bbox`);
      rows = page.rows;
    } else {
      const url = `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject&bbox=${bbox}`
        + `&outputFormat=json&sortBy=identificatie&count=1000&startIndex=${got}`;
      const page = JSON.parse(await download(url, 'application/json'));
      rows = (page.features ?? []).map((f) => [f.properties.pandidentificatie, f.properties.gebruiksdoel]);
      await writeAtomic(file, JSON.stringify({ bbox, startIndex: got, rows }));
      await sleep(300);
    }
    if (!rows.length) throw new Error(`lege pagina bij ${got}/${total}`);
    got += rows.length;
  }
  await writeFile(doneFile, JSON.stringify({ total: got, bbox }));
  console.log(`BAG-gebruiksdoel: ${got} verblijfsobjecten`);
}

async function fetchMonumenten() {
  await mkdir(HK_CACHE.root, { recursive: true });
  await mkdir('.cache/rce', { recursive: true });
  const API = 'https://api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie/ogc/v1/collections/rce_inspire_points/items';
  const b = HK_PLAY_BBOX;
  let features;
  if (await exists(HK_CACHE.rcePoints)) features = JSON.parse(await readFile(HK_CACHE.rcePoints, 'utf8'));
  else {
    features = [];
    let url = `${API}?f=json&limit=1000&bbox=${[b.minLon, b.minLat, b.maxLon, b.maxLat].join(',')}`;
    while (url) {
      const page = JSON.parse(await download(url, 'application/geo+json'));
      features.push(...page.features);
      url = page.features.length ? page.links.find((l) => l.rel === 'next')?.href ?? null : null;
    }
    await writeAtomic(HK_CACHE.rcePoints, JSON.stringify(features));
  }
  const pts = features.filter((f) => f.properties.namespace === 'nlps-rijksmonumenten');
  const out = [];
  for (const f of pts) {
    const nr = Number(f.properties.ci_citation?.match(/monumenten\/(\d+)/)?.[1]);
    if (!nr) continue;
    const file = `.cache/rce/${nr}.json`;
    let rec = (await exists(file)) ? JSON.parse(await readFile(file, 'utf8')) : null;
    if (!rec?.omschrijving) {
      const html = await download(`https://monumentenregister.cultureelerfgoed.nl/monumenten/${nr}`, 'text/html');
      rec = html && parseRegisterHtml(html);
      await sleep(1100);
      if (!rec?.omschrijving) { console.warn(`monument ${nr}: geen omschrijving; niet gecachet`); continue; }
      await writeFile(file, JSON.stringify(rec));
    }
    const [lon, lat] = f.geometry.coordinates;
    out.push({ nr, naam: rec.naam, omschrijving: rec.omschrijving, lat, lon });
  }
  await writeAtomic(HK_CACHE.monumenten, JSON.stringify(out));
  console.log(`rijksmonumenten ${HW ? 'Hereweg' : PW ? 'Paterswoldseweg' : 'Hoogkerk/corridor'}: ${out.length} van ${pts.length} punten`);
}

/** Luchtfototegel nodig? Alleen als hij de corridor (±0,002°) of de kern raakt. */
function aerialNeeded([w, s, e, n]) {
  if (HW) return hwAerialNeeded([w, s, e, n]);
  if (PW) return pwAerialNeeded([w, s, e, n]);
  const near = (lines, m) => lines.some(([lon, lat]) => lon > w - m * 1.7 && lon < e + m * 1.7 && lat > s - m && lat < n + m);
  return near(HK_ROAD, 0.0015) || near(HK_KERKSTRAAT, 0.0012)
    || (HK_KERN.minLon < e && HK_KERN.maxLon > w && HK_KERN.minLat < n && HK_KERN.maxLat > s);
}
export const hkAerialFile = (t) => `${HK_CACHE0.aerial}/${aerialTag(HK_PLAY_BBOX0, HK_AERIAL0.cols, HK_AERIAL0.rows)}-r${t.row}c${t.col}.jpg`;
export const pwAerialFile = (t) => `${PW_CACHE.aerial}/${aerialTag(PW_PLAY_BBOX, PW_AERIAL.cols, PW_AERIAL.rows)}-r${t.row}c${t.col}.jpg`;
export const hwAerialFile = (t) => `${HW_CACHE.aerial}/${aerialTag(HW_PLAY_BBOX, HW_AERIAL.cols, HW_AERIAL.rows)}-r${t.row}c${t.col}.jpg`;

async function fetchAerial() {
  await mkdir(HK_CACHE.aerial, { recursive: true });
  const WMS = 'https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0';
  for (const t of aerialTiles(HK_PLAY_BBOX, HK_AERIAL.cols, HK_AERIAL.rows)) {
    if (!aerialNeeded(t.bbox)) continue;
    const file = HW ? hwAerialFile(t) : PW ? pwAerialFile(t) : hkAerialFile(t);
    if (await exists(file)) continue;
    const q = new URLSearchParams({
      service: 'WMS', version: '1.1.1', request: 'GetMap', layers: 'Actueel_ortho25', styles: '',
      srs: 'EPSG:4326', bbox: t.bbox.join(','), width: AERIAL_SIZE, height: AERIAL_SIZE, format: 'image/jpeg',
    });
    const buf = await download(`${WMS}?${q}`, 'image/jpeg', { binary: true });
    if (!buf || buf[0] !== 0xff) throw new Error(`luchtfoto r${t.row}c${t.col}: geen JPEG`);
    await writeAtomic(file, buf);
    console.log(`luchtfoto ${file}`);
    await sleep(300);
  }
}
export { aerialNeeded };

async function main() {
  const want = process.argv.slice(2);
  const all = { osm: fetchOsm, bag: fetchBag, vbo: fetchVbo, monumenten: fetchMonumenten, aerial: fetchAerial };
  const want2 = want.filter((w) => !w.startsWith('--'));
  for (const [k, fn] of Object.entries(all)) if (!want2.length || want2.includes(k)) await fn();
  console.log('klaar');
}

if (process.argv[1]?.endsWith('fetch-hoogkerk.mjs')) main().catch((e) => { console.error('fetch-hoogkerk mislukt:', e.message); process.exit(1); });
