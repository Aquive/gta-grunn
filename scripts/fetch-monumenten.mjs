import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { parseRegisterHtml } from '../src/lib/monumenten.js';

// Rijksmonumenten (RCE, CC0). De PDOK-laag rce:rijksmonumenten bestaat niet meer; de INSPIRE-OGC-API
// "beschermde-gebieden-cultuurhistorie" geeft alleen punt + register-nummer. Naam en omschrijving komen
// uit het Monumentenregister (monumentenregister.cultureelerfgoed.nl/monumenten/<nr>), per monument gecachet.
const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/rce';
const API = 'https://api.pdok.nl/rce/beschermde-gebieden-cultuurhistorie/ogc/v1/collections/rce_inspire_points/items';
const OUT = `${CACHE}/monumenten.json`;
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, accept) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept } });
    if (res.status === 200) return res.text();
    if (res.status === 404) return null;
    await sleep(5000);
  }
  throw new Error(`mislukt: ${url}`);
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
  for (const f of pts) {
    const nr = Number(f.properties.ci_citation?.match(/monumenten\/(\d+)/)?.[1]);
    if (!nr) continue;
    const file = `${CACHE}/${nr}.json`;
    let rec;
    if (await exists(file)) rec = JSON.parse(await readFile(file, 'utf8'));
    else {
      const html = await get(`https://monumentenregister.cultureelerfgoed.nl/monumenten/${nr}`, 'text/html');
      rec = (html && parseRegisterHtml(html)) ?? { naam: null, omschrijving: '' };
      await writeFile(file, JSON.stringify(rec));
      await sleep(150);
    }
    const [lon, lat] = f.geometry.coordinates;
    out.push({ nr, naam: rec.naam, omschrijving: rec.omschrijving, lat, lon });
  }
  await writeFile(`${OUT}.tmp`, JSON.stringify(out));
  await rename(`${OUT}.tmp`, OUT);
  console.log(`${out.length} monumenten -> ${OUT}`);
}
main().catch((e) => { console.error('fetch-monumenten mislukt:', e.message); process.exit(1); });
