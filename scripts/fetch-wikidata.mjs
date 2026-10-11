import { mkdir, writeFile, readFile, rename } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { HK_PLAY_BBOX } from '../src/lib/hoogkerk.js';
import { parseBase, mergeDetails, deriveItems } from '../src/lib/wikidata.js';

// Wikidata (CC0) via de SPARQL-dienst: items met coördinaten in het speelgebied. Twee kleine stappen (zware queries
// geven 502): A = basis per bbox (label, omschrijving, P31, sitelinks), B = details per 80 QID's (bouwjaar, architect,
// P359, afbeeldingsnaam, nlwiki-titel). Ruwe data in .cache/wikidata/raw.json, afgeleid bestand public/wikidata.json.
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const OUT_DIR = '.cache/wikidata';
const BOXES = [BBOX, HK_PLAY_BBOX];
const CHUNK = 80;
// Handmatige overrides: gebouwen die niet via de bbox-query/categorie binnenkomen (verkeerde P31, geen coördinaat in de box).
const EXTRA_QIDS = ['Q2336891' /* Academiegebouw (Groningen) */, 'Q2526574' /* De Harmonie */, 'Q2187340' /* Prinsenhof */];
export const extraQuery = (qids) => `SELECT ?item ?coord ?nl ?desc ?type ?sl WHERE {
  VALUES ?item { ${qids.map((q) => `wd:${q}`).join(' ')} }
  ?item wdt:P625 ?coord. ?item rdfs:label ?nl. FILTER(LANG(?nl)="nl")
  OPTIONAL { ?item wdt:P31 ?type. }
  OPTIONAL { ?item schema:description ?desc. FILTER(LANG(?desc)="nl") }
  ?item wikibase:sitelinks ?sl.
}`;

export const baseQuery = (b) => `SELECT ?item ?coord ?nl ?desc ?type ?sl WHERE {
  SERVICE wikibase:box { ?item wdt:P625 ?coord. bd:serviceParam wikibase:cornerSouthWest "Point(${b.minLon} ${b.minLat})"^^geo:wktLiteral; wikibase:cornerNorthEast "Point(${b.maxLon} ${b.maxLat})"^^geo:wktLiteral. }
  ?item rdfs:label ?nl. FILTER(LANG(?nl)="nl")
  OPTIONAL { ?item wdt:P31 ?type. }
  OPTIONAL { ?item schema:description ?desc. FILTER(LANG(?desc)="nl") }
  ?item wikibase:sitelinks ?sl.
} LIMIT 5000`;

export const detailQuery = (qids) => `SELECT ?item (MIN(?inc) AS ?incy) (GROUP_CONCAT(DISTINCT ?al; separator="; ") AS ?archs) (GROUP_CONCAT(DISTINCT ?rk; separator="; ") AS ?rijks) (SAMPLE(?im) AS ?img) (SAMPLE(?wpu) AS ?wp) WHERE {
  VALUES ?item { ${qids.map((q) => `wd:${q}`).join(' ')} }
  OPTIONAL { ?item wdt:P571 ?inc. }
  OPTIONAL { ?item wdt:P84 ?ar. ?ar rdfs:label ?al. FILTER(LANG(?al)="nl" || LANG(?al)="en") }
  OPTIONAL { ?item wdt:P359 ?rk. }
  OPTIONAL { ?item wdt:P18 ?im. }
  OPTIONAL { ?wpu schema:about ?item; schema:isPartOf <https://nl.wikipedia.org/>. }
} GROUP BY ?item`;

async function sparql(query) {
  let last = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/sparql-results+json' },
        body: `query=${encodeURIComponent(query)}`, signal: AbortSignal.timeout(60_000),
      });
      if (res.status === 200) return (await res.json()).results.bindings;
      last = `HTTP ${res.status}`;
    } catch (e) { last = e.message; }
    await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
  }
  throw new Error(last);
}

async function main() {
  if (process.argv.includes('--derive')) return derive(JSON.parse(await readFile(`${OUT_DIR}/raw.json`, 'utf8')).items); // alleen opnieuw afleiden uit de cache
  if (process.argv.includes('--extras')) { // alleen de handmatige items bijwerken in de cache (geen volledige bbox-fetch)
    const file = `${OUT_DIR}/raw.json`, cache = JSON.parse(await readFile(file, 'utf8'));
    const items = new Map(cache.items.map((i) => [i.q, i]));
    for (const [q, it] of parseBase(await sparql(extraQuery(EXTRA_QIDS)))) items.set(q, { ...it, force: true });
    mergeDetails(items, await sparql(detailQuery(EXTRA_QIDS)));
    cache.items = [...items.values()];
    await writeFile(`${file}.tmp`, JSON.stringify(cache)); await rename(`${file}.tmp`, file);
    return derive(cache.items);
  }
  const items = new Map();
  for (const b of BOXES) for (const [q, it] of parseBase(await sparql(baseQuery(b)))) items.set(q, it);
  for (const [q, it] of parseBase(await sparql(extraQuery(EXTRA_QIDS)))) items.set(q, { ...it, force: true });
  const qids = [...items.keys()];
  console.log(`${qids.length} items met label en coördinaten`);
  for (let i = 0; i < qids.length; i += CHUNK) {
    mergeDetails(items, await sparql(detailQuery(qids.slice(i, i + CHUNK))));
    await new Promise((r) => setTimeout(r, 500));
  }
  const raw = [...items.values()];
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(`${OUT_DIR}/raw.json.tmp`, JSON.stringify({ source: 'Wikidata (CC0)', fetched: new Date().toISOString(), items: raw }));
  await rename(`${OUT_DIR}/raw.json.tmp`, `${OUT_DIR}/raw.json`);
  await derive(raw);
}

async function derive(raw) {
  const ring = JSON.parse(await readFile('public/city.json', 'utf8')).playArea ?? null;
  const derived = deriveItems(raw, ring);
  await writeFile('public/wikidata.json', JSON.stringify({ source: 'Wikidata', license: 'CC0', fetched: new Date().toISOString().slice(0, 10), items: derived }));
  console.log(`${derived.length} relevante items → public/wikidata.json`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.message); process.exit(1); });
