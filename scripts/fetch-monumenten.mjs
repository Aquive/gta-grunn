import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { parseRegisterHtml } from '../src/lib/monumenten.js';

// Rijksmonumenten (RCE, CC0). De PDOK-laag rce:rijksmonumenten bestaat niet meer; de INSPIRE-OGC-API
// "beschermde-gebieden-cultuurhistorie" geeft alleen punt + register-nummer. Naam en omschrijving komen
// uit het Monumentenregister (monumentenregister.cultureelerfgoed.nl/monumenten/<nr>), per monument gecachet.
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const CRAWL_DELAY_MS = 1100; // robots.txt van monumentenregister.cultureelerfgoed.nl: Crawl-delay 1
const MAX_EMPTY = 0.05;
const CACHE = '.cache/rce';
const API = 'https://api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie/ogc/v1/collections/rce_inspire_points/items';
const OUT = `${CACHE}/monumenten.json`;
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** null bij 404; backoff (max 3 pogingen) alleen bij 429/5xx en netwerkfouten/timeout; 15 s timeout. */
async function get(url, accept) {
  let last = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept }, signal: AbortSignal.timeout(15_000) });
      if (res.status === 200) return res.text();
      if (res.status === 404) return null;
      last = `HTTP ${res.status}`;
      if (res.status !== 429 && res.status < 500) break;
      const retryAfter = Number(res.headers.get('retry-after'));
      await sleep(retryAfter > 0 ? Math.min(retryAfter, 60) * 1000 : 2000 * 4 ** attempt);
    } catch (e) {
      last = e.message;
      await sleep(2000 * 4 ** attempt);
    }
  }
  throw new Error(`${last}: ${url}`);
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  const bbox = [BBOX.minLon, BBOX.minLat, BBOX.maxLon, BBOX.maxLat].join(',');
  const pointsFile = `${CACHE}/points.json`;
  let features;
  if (await exists(pointsFile)) features = JSON.parse(await readFile(pointsFile, 'utf8'));
  else {
    features = [];
    let url = `${API}?f=json&limit=1000&bbox=${bbox}`;
    while (url) {
      const page = JSON.parse(await get(url, 'application/geo+json'));
      features.push(...page.features);
      url = page.features.length ? page.links.find((l) => l.rel === 'next')?.href ?? null : null;
    }
    await writeFile(`${pointsFile}.tmp`, JSON.stringify(features));
    await rename(`${pointsFile}.tmp`, pointsFile);
  }
  const pts = features.filter((f) => f.properties.namespace === 'nlps-rijksmonumenten');
  console.log(`rijksmonument-punten in bbox: ${pts.length}`);
  const out = [];
  let empty = 0;
  for (const f of pts) {
    const nr = Number(f.properties.ci_citation?.match(/monumenten\/(\d+)/)?.[1]);
    if (!nr) continue;
    const file = `${CACHE}/${nr}.json`;
    let rec;
    if (await exists(file)) {
      rec = JSON.parse(await readFile(file, 'utf8'));
      if (!rec.omschrijving) rec = null; // leeg cachebestand = ontbrekend
    }
    if (!rec) {
      const html = await get(`https://monumentenregister.cultureelerfgoed.nl/monumenten/${nr}`, 'text/html');
      rec = html && parseRegisterHtml(html);
      await sleep(CRAWL_DELAY_MS);
      if (!rec?.omschrijving) { console.warn(`monument ${nr}: ${html ? 'parse mislukt' : '404'}; niet gecachet`); empty++; continue; }
      await writeFile(file, JSON.stringify(rec));
    }
    const [lon, lat] = f.geometry.coordinates;
    out.push({ nr, naam: rec.naam, omschrijving: rec.omschrijving, lat, lon });
  }
  if (empty) console.warn(`${empty} van ${pts.length} monumenten zonder omschrijving (${(100 * empty / pts.length).toFixed(1)} %)`);
  if (empty / pts.length > MAX_EMPTY) throw new Error('meer dan 5 % zonder omschrijving; layout gewijzigd of server blokkeert?');
  await writeFile(`${OUT}.tmp`, JSON.stringify(out));
  await rename(`${OUT}.tmp`, OUT);
  console.log(`${out.length} monumenten -> ${OUT}`);
}
main().catch((e) => { console.error('fetch-monumenten mislukt:', e.message); process.exit(1); });
