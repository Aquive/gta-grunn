// Haalt referentiefoto's van Wikimedia Commons met licentiecheck (npm run fetch:commons).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseReferenceLinks } from '../src/lib/referenceLinks.js';
import { toPhotoRecord } from '../src/lib/commonsLicense.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DOC = ROOT + 'docs/references/gevelreferenties.md';
const CACHE = ROOT + '.cache/commons/';
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'GTA-Grunn/0.1 (hobbyproject)';
const MAX_PER_REF = 12;
const POOL = 40; // kandidaten per link, zodat de licentiefilter nog genoeg overlaat
const MIN_INTERVAL = 200;

mkdirSync(CACHE, { recursive: true });
let last = 0;
async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
  const file = CACHE + createHash('sha1').update(url).digest('hex') + '.json';
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  let res;
  for (let attempt = 0; ; attempt++) {
    const wait = last + MIN_INTERVAL - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
    if (res.status !== 429 || attempt >= 4) break;
    const ra = Number(res.headers.get('retry-after')) || 5 * (attempt + 1);
    console.warn(`429, ${ra}s wachten...`);
    await new Promise((r) => setTimeout(r, ra * 1000));
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.info || json.error.code);
  writeFileSync(file, JSON.stringify(json));
  return json;
}

async function listTitles(link) {
  if (link.type === 'file') return [link.value];
  if (link.type === 'category') {
    const j = await api({ action: 'query', list: 'categorymembers', cmtitle: link.value, cmtype: 'file', cmlimit: String(POOL) });
    return (j.query?.categorymembers || []).map((m) => m.title);
  }
  const j = await api({ action: 'query', list: 'search', srsearch: link.value, srnamespace: '6', srlimit: String(POOL) });
  return (j.query?.search || []).map((m) => m.title);
}

async function imageInfo(titles) {
  const out = [];
  for (let i = 0; i < titles.length; i += 20) {
    const j = await api({ action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1024', titles: titles.slice(i, i + 20).join('|') });
    for (const p of j.query?.pages || []) if (!p.missing) out.push({ title: p.title, ii: p.imageinfo?.[0] });
  }
  return out;
}

const imageOnly = /\.(jpe?g|png|webp|tiff?)$/i;
const links = parseReferenceLinks(readFileSync(DOC, 'utf8'));
const photos = [];
const stats = {}; // id -> {found, kept, rejected}
const seen = new Set();

const coded = new Set(links.filter((l) => !l.id.startsWith('X-')).map((l) => l.url));
for (const link of links) {
  if (link.id.startsWith('X-') && coded.has(link.url)) continue; // zelfde bron al onder B/S-code
  const st = (stats[link.id] ||= { found: 0, kept: 0, rejected: 0, failed: 0 });
  try {
    const titles = (await listTitles(link)).filter((t) => imageOnly.test(t));
    const infos = await imageInfo(titles);
    for (const { title, ii } of infos) {
      st.found++;
      const rec = toPhotoRecord(title, ii, link.id);
      if (!rec) { st.rejected++; continue; }
      const key = `${link.id}|${rec.pageUrl}`;
      if (seen.has(key) || st.kept >= MAX_PER_REF) continue;
      seen.add(key);
      photos.push(rec);
      st.kept++;
    }
    console.log(`${link.id.padEnd(22)} ${link.type.padEnd(8)} gevonden ${st.found}, behouden ${st.kept}, afgekeurd ${st.rejected}`);
  } catch (e) {
    st.failed++;
    console.warn(`WAARSCHUWING: ${link.id} (${link.url}) overgeslagen: ${e.message}`);
  }
}

mkdirSync(ROOT + 'public/references', { recursive: true });
writeFileSync(ROOT + 'public/references/commons.json', JSON.stringify({ generated: new Date().toISOString().slice(0, 10), photos }, null, 1) + '\n');

const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const ids = Object.keys(stats);
let md = '# Commons-overzicht (gegenereerd door `npm run fetch:commons`)\n\nAlleen foto\'s met licentie CC0, Public domain/PD-*, CC BY of CC BY-SA. Een fotolink is geen automatische toestemming voor textuurextractie; kies hier welke foto\'s mogen dienen.\n';
for (const id of ids) {
  const list = photos.filter((p) => p.refId === id);
  const st = stats[id];
  md += `\n## ${id}\n\nGevonden ${st.found}, behouden ${list.length}, afgekeurd door licentie ${st.rejected}${st.failed ? ', mislukte requests ' + st.failed : ''}.\n`;
  if (!list.length) continue;
  md += '\n| Thumbnail | Titel | Auteur | Licentie | Datum |\n|---|---|---|---|---|\n';
  for (const p of list) md += `| [thumb](${p.fileUrl}) | [${esc(p.title)}](${p.pageUrl}) | ${esc(p.author)} | [${esc(p.license)}](${p.licenseUrl || p.pageUrl}) | ${esc(p.date)} |\n`;
}
writeFileSync(ROOT + 'docs/references/commons-overzicht.md', md);
console.log(`\n${photos.length} foto's geschreven.`);
