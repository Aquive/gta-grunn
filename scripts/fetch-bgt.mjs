// BGT (Basisregistratie Grootschalige Topografie, Kadaster/PDOK, CC0) ophalen voor het speelgebied.
// Bron: OGC API Features https://api.pdok.nl/lv/bgt/ogc/v1 — vlakcollecties uit src/lib/bgt.js BGT_COLLECTIONS.
// - Gebied: het speelgebied uit public/city.json (playArea: binnenstad + Hoendiep-corridor + Hoogkerk), in cellen
//   van 500 m (bgtCells) met 60 m marge; per cel een RD-bbox (EPSG:28992, opslag-CRS van de BGT: geen herprojectie
//   op de server, de build rekent RD → spel met rd.js rdGridFrame om).
// - Alleen de actuele stand (datetime-filter; zonder levert de API ook historische versies).
// - Paginering via de `next`-links (max. 1000 per pagina); ruwe antwoorden in .cache/bgt/<collectie>/<cel>-<p>.json,
//   per afgeronde cel een .done-markering (opnieuw draaien gaat verder waar het bleef).
// - Beleefd: één verzoek tegelijk, 300 ms pauze, terugvallen bij 429/5xx.
import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { BGT_COLLECTIONS, bgtCells, cellRdBbox } from '../src/lib/bgt.js';

const UA = 'gta-grun/0.1 (hackathon project; BGT grondlaag)';
const API = 'https://api.pdok.nl/lv/bgt/ogc/v1';
const CACHE = '.cache/bgt';
const RD = 'http://www.opengis.net/def/crs/EPSG/0/28992';
const PAUSE = 300;

const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try { res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/geo+json, application/json' } }); }
    catch (e) { res = { status: 0, text: async () => String(e) }; }
    if (res.status === 200) return res.text();
    if (attempt < 4 && (res.status === 0 || res.status === 429 || res.status >= 500)) {
      const wait = 5000 * 2 ** attempt;
      console.warn(`HTTP ${res.status}; over ${wait / 1000} s opnieuw: ${url}`);
      await sleep(wait);
      continue;
    }
    throw new Error(`HTTP ${res.status} voor ${url}: ${(await res.text()).slice(0, 300)}`);
  }
}

async function main() {
  const city = JSON.parse(await readFile('public/city.json', 'utf8'));
  if (!city.playArea?.length) throw new Error('public/city.json heeft geen playArea; draai eerst npm run build:city');
  const cells = bgtCells(city.playArea, { size: 500, margin: 60 });
  const datetime = process.env.BGT_DATETIME ?? `${new Date().toISOString().slice(0, 10)}T00:00:00Z`;
  console.log(`BGT: ${cells.length} cellen × ${BGT_COLLECTIONS.length} collecties, stand ${datetime}`);
  let requests = 0, features = 0;
  for (const coll of BGT_COLLECTIONS) {
    await mkdir(`${CACHE}/${coll}`, { recursive: true });
    for (const [ci, cell] of cells.entries()) {
      const done = `${CACHE}/${coll}/${cell.id}.done`;
      if (await exists(done)) continue;
      const bbox = cellRdBbox(cell).join(',');
      let url = `${API}/collections/${coll}/items?f=json&limit=1000&bbox=${bbox}&bbox-crs=${encodeURIComponent(RD)}`
        + `&crs=${encodeURIComponent(RD)}&datetime=${encodeURIComponent(datetime)}`;
      let n = 0, page = 0;
      for (; url; page++) {
        const file = `${CACHE}/${coll}/${cell.id}-${page}.json`;
        const text = await download(url);
        requests++;
        await writeFile(`${file}.tmp`, text);
        await rename(`${file}.tmp`, file);
        const doc = JSON.parse(text);
        n += doc.features?.length ?? 0;
        url = doc.links?.find((l) => l.rel === 'next')?.href ?? null;
        await sleep(PAUSE);
      }
      features += n;
      await writeFile(done, JSON.stringify({ bbox, pages: page, features: n, datetime }));
      console.log(`${coll} cel ${ci + 1}/${cells.length} (${cell.id}): ${n} objecten, ${page} pagina's`);
    }
  }
  console.log(`klaar: ${requests} verzoeken, ${features} nieuwe objecten; cache in ${CACHE}`);
}

main().catch((e) => { console.error('fetch-bgt mislukt:', e.message); process.exit(1); });
