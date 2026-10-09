// BAG-verblijfsobjecten (gebruiksdoel + pandidentificatie) via PDOK BAG WFS → .cache/bag-vbo/page-NNN.json.
// Per pagina alleen [pandidentificatie, gebruiksdoel]-paren; build-city.mjs aggregeert per pand tot `use`.
import { mkdir, writeFile, rename, access, readFile } from 'node:fs/promises';
import { rdBbox } from './fetch-bag.mjs';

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

async function main() {
  await mkdir(VBO_CACHE, { recursive: true });
  const bbox = rdBbox().join(',');
  let downloaded = 0, total = 0;
  for (let i = 0; ; i++) {
    const file = pageFile(i);
    let rows;
    if (await exists(file)) {
      rows = JSON.parse(await readFile(file, 'utf8')).rows;
    } else {
      const url = `${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject`
        + `&bbox=${bbox}&outputFormat=json&count=${COUNT}&startIndex=${i * COUNT}`;
      const page = await download(url);
      rows = (page.features ?? []).map((f) => [f.properties.pandidentificatie, f.properties.gebruiksdoel]);
      await writeFile(`${file}.tmp`, JSON.stringify({ bbox, startIndex: i * COUNT, rows }));
      await rename(`${file}.tmp`, file);
      downloaded++;
    }
    total += rows.length;
    if (i % 5 === 0) console.log(`pagina ${i}: ${rows.length} verblijfsobjecten (${downloaded} gedownload)`);
    if (rows.length < COUNT) break;
  }
  console.log(`klaar; ${total} verblijfsobjecten, ${downloaded} pagina's gedownload, rest uit cache`);
}

main().catch((e) => { console.error('fetch-gebruiksdoel mislukt (city.json krijgt dan geen `use` uit BAG):', e.message); process.exit(1); });
