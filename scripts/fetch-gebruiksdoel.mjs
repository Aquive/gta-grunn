// BAG-verblijfsobjecten (gebruiksdoel + pandidentificatie) via PDOK BAG WFS → .cache/bag-vbo/page-NNN.json.
// Per pagina alleen [pandidentificatie, gebruiksdoel]-paren; build-city.mjs aggregeert per pand tot `use`.
// Paging op sortBy=identificatie (stabiele volgorde); na een volledige run done.json {total, bbox}: zonder dat
// bestand (of bij een andere bbox) gebruikt build-city de cache niet.
import { mkdir, writeFile, rename, access, readFile, rm } from 'node:fs/promises';
import { rdBbox } from './fetch-bag.mjs';
import { BBOX } from '../src/lib/coords.js';

const UA = 'gta-grun/0.1 (hackathon project)';
export const VBO_CACHE = '.cache/bag-vbo';
const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0';
const COUNT = 1000;

const pageFile = (i) => `${VBO_CACHE}/page-${String(i).padStart(3, '0')}.json`;
const exists = (f) => access(f).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(60_000) });
    if (res.status === 200) return res.json();
    if (attempt < 2) { console.warn(`HTTP ${res.status} voor ${url}; over 5 s opnieuw`); await sleep(5000); continue; }
    throw new Error(`HTTP ${res.status} voor ${url}: ${(await res.text()).slice(0, 300)}`);
  }
}

/** Totaal aantal verblijfsobjecten in de bbox (resultType=hits → numberMatched). */
async function hits(bbox) {
  const url = `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject&bbox=${bbox}&resultType=hits`;
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60_000) });
  const m = /numberMatched="(\d+)"/.exec(await res.text());
  if (!res.ok || !m) throw new Error(`geen numberMatched voor ${url} (HTTP ${res.status})`);
  return Number(m[1]);
}

async function main() {
  const bbox = rdBbox(BBOX).join(','); // volledige kaart (BASE_BBOX + zuid/oost-stroken)
  const doneFile = `${VBO_CACHE}/done.json`;
  if (await exists(doneFile)) {
    const done = JSON.parse(await readFile(doneFile, 'utf8'));
    if (done.bbox === bbox) { console.log(`cache compleet: ${done.total} verblijfsobjecten`); return; }
    console.warn(`cache hoort bij bbox ${done.bbox}, kaart is nu ${bbox}: cache wordt opnieuw opgehaald`);
    await rm(VBO_CACHE, { recursive: true, force: true });
  }
  await mkdir(VBO_CACHE, { recursive: true });
  const total = await hits(bbox);
  console.log(`PDOK: ${total} verblijfsobjecten in bbox ${bbox}`);
  let downloaded = 0, got = 0;
  for (let i = 0; got < total; i++) {
    const file = pageFile(i);
    let rows;
    if (await exists(file)) {
      const page = JSON.parse(await readFile(file, 'utf8'));
      if (page.bbox !== bbox) throw new Error(`${file} hoort bij bbox ${page.bbox} (onvoltooide oude run); verwijder ${VBO_CACHE}`);
      rows = page.rows;
    } else {
      const url = `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject`
        + `&bbox=${bbox}&outputFormat=json&sortBy=identificatie&count=${COUNT}&startIndex=${got}`;
      const page = await download(url);
      rows = (page.features ?? []).map((f) => [f.properties.pandidentificatie, f.properties.gebruiksdoel]);
      await writeFile(`${file}.tmp`, JSON.stringify({ bbox, startIndex: got, rows }));
      await rename(`${file}.tmp`, file);
      downloaded++;
    }
    if (!rows.length) throw new Error(`lege pagina bij startIndex ${got} van ${total}`);
    got += rows.length;
    if (i % 5 === 0) console.log(`pagina ${i}: ${rows.length} verblijfsobjecten (${downloaded} gedownload)`);
  }
  if (got !== total) throw new Error(`${got} opgehaald, ${total} verwacht`);
  await writeFile(doneFile, JSON.stringify({ total, bbox }));
  console.log(`klaar; ${total} verblijfsobjecten, ${downloaded} pagina's gedownload, rest uit cache`);
}

main().catch((e) => { console.error('fetch-gebruiksdoel mislukt (city.json krijgt dan geen `use` uit BAG):', e.message); process.exit(1); });
