// Straatreferentie (docs/straatref.md): per straat de panden en de beste Mapillary-beelden om de gevels na te maken.
//   node scripts/straatref.mjs --list                           → .cache/straatref/streets.json (alle straten binnen de Diepenring)
//   node scripts/straatref.mjs --streets "Herestraat,Grote Markt" [--download] [--per 2]
//     → .cache/straatref/<slug>/index.json (panden in straatvolgorde, gevels, beeld-id's) en, met --download,
//       ontbrekende thumbs (2048 px) in .cache/mapillary/img/. Beelden zijn alleen kijkmateriaal: nooit in het spel.
// Bron: .cache/mapillary/select-diepenring.json (node scripts/photo-facades.mjs --area diepenring --stage select).
// Token alleen uit MAPILLARY_ACCESS_TOKEN / .env.local (loadToken); nooit gelogd.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadToken } from './mapillary-fetch.mjs';
import { request, TokenError } from '../src/lib/mapillaryFetch.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';
import { inDiepenring } from '../src/lib/diepenring.js';
import { selectGroteMarktBuildings } from '../src/facades-grotemarkt.js';
import { buildStreetIndex, imagesToFetch, streetSummary, matchPointsToBuildings, parseOsmNodes, addressLabel, labelsInImage } from '../src/lib/streetRefIndex.js';
import { execFileSync } from 'node:child_process';
import { cameraFor } from '../src/lib/photoMeta.js';
import { projectToPixel } from '../src/lib/photoCamera.js';
import { createFootprintIndex, rayBlocked } from '../src/lib/photoVisibility.js';
import { project } from '../src/lib/coords.js';
import { toPhotoRecord } from '../src/lib/commonsLicense.js';
import { unpackCity } from '../src/lib/cityPack.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MCACHE = path.join(ROOT, '.cache/mapillary');
const OUT = path.join(ROOT, '.cache/straatref');

function args(argv) {
  const a = { list: false, streets: [], download: false, per: 2, commons: false, sheets: false, doc: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--list') a.list = true;
    else if (k === '--download') a.download = true;
    else if (k === '--commons') a.commons = true;
    else if (k === '--sheets') a.sheets = true;
    else if (k === '--doc') a.doc = true;
    else if (k === '--streets') a.streets = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (k === '--per') a.per = Number(argv[++i]);
    else throw new Error(`Onbekende optie ${k}`);
  }
  return a;
}

let TOKEN = null;
const scrub = (s) => (TOKEN ? String(s).replaceAll(TOKEN, '***') : String(s));
let next = 0;
const throttle = async () => { const now = Date.now(), at = Math.max(now, next); next = at + 220; if (at > now) await new Promise((r) => setTimeout(r, at - now)); };

async function download(ids) {
  const dir = path.join(MCACHE, 'img');
  fs.mkdirSync(dir, { recursive: true });
  const todo = ids.filter((id) => !fs.existsSync(path.join(dir, `${id}.jpg`)));
  if (!todo.length) return { fetched: 0, failed: 0 };
  TOKEN = loadToken();
  if (!TOKEN) { console.error('Geen Mapillary-token (MAPILLARY_ACCESS_TOKEN in .env.local): download overgeslagen.'); return { fetched: 0, failed: todo.length }; }
  let fetched = 0, failed = 0;
  for (const id of todo) {
    try {
      const body = await request(`https://graph.mapillary.com/${id}?fields=thumb_2048_url`, { token: TOKEN, throttle, retries: 4, backoffMs: 1000 });
      if (!body.thumb_2048_url) throw new Error('geen thumb');
      const r = await fetch(body.thumb_2048_url, { signal: AbortSignal.timeout(30000) }); // CDN: zonder token
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const f = path.join(dir, `${id}.jpg`);
      fs.writeFileSync(f + '.part', Buffer.from(await r.arrayBuffer()));
      fs.renameSync(f + '.part', f);
      fetched++;
    } catch (e) {
      if (e instanceof TokenError) throw new Error(scrub(e.message));
      failed++; console.error(`${id}: ${scrub(e.message)}`);
    }
    process.stdout.write(`\rdownload ${fetched + failed}/${todo.length}   `);
  }
  console.log();
  return { fetched, failed };
}

/** Adressen/namen uit OSM-knooppunten en monumentgegevens (RCE) per pand; alleen feiten, geen beeld. */
function loadFacts(city) {
  const osmDir = path.join(ROOT, '.cache/osm');
  const nodes = [];
  if (fs.existsSync(osmDir)) for (const f of fs.readdirSync(osmDir).filter((n) => n.endsWith('.osm'))) nodes.push(...parseOsmNodes(fs.readFileSync(path.join(osmDir, f), 'utf8')));
  const seen = new Set();
  const osm = nodes.filter((n) => { const k = `${n.lat},${n.lon}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .map((n) => ({ ...project(n.lat, n.lon), tags: n.tags }));
  const rceFile = path.join(ROOT, '.cache/rce/monumenten.json');
  const rce = fs.existsSync(rceFile) ? JSON.parse(fs.readFileSync(rceFile, 'utf8')).filter((m) => Number.isFinite(m.lat)).map((m) => ({ ...project(m.lat, m.lon), nr: m.nr, naam: m.naam, omschrijving: m.omschrijving })) : [];
  const gmFile = path.join(ROOT, 'public/gemeentelijke-monumenten.json');
  const gemeente = fs.existsSync(gmFile) ? new Set(JSON.parse(fs.readFileSync(gmFile, 'utf8')).ids ?? []) : new Set();
  return { osm, rce, gemeente };
}

const UA = 'GTA-Grunn-straatref/0.1 (hobbyproject)';
let lastCommons = 0;
async function commonsGet(url) {
  for (let attempt = 0; ; attempt++) {
    const wait = lastCommons + 1000 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCommons = Date.now();
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (r.ok) return r;
    if ((r.status === 429 || r.status >= 500) && attempt < 5) { await new Promise((res) => setTimeout(res, (Number(r.headers.get('retry-after')) || 5 * 2 ** attempt) * 1000)); continue; }
    throw new Error(`Commons HTTP ${r.status}`);
  }
}
const commonsApi = async (params) => (await commonsGet(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`)).json();

/**
 * Wikimedia Commons als aanvulling waar Mapillary niets heeft (bv. de voetgangers-Herestraat): geozoeken langs de
 * straat (elke ~30 m, straal 35 m), alleen vrije licenties (commonsLicense.js), thumbs 1024 px in .cache/straatref/commons/.
 */
async function commonsAlong(street, buildings) {
  const dir = path.join(OUT, 'commons');
  fs.mkdirSync(dir, { recursive: true });
  const pts = buildings.map((b) => b.centroid);
  const probes = [];
  for (const p of pts) if (!probes.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)) probes.push(p);
  const { unproject } = await import('../src/lib/mapillaryMatch.js');
  const titles = new Map();
  for (const [x, z] of probes) {
    const { lat, lon } = unproject(x, z);
    const body = await commonsApi({ action: 'query', list: 'geosearch', gscoord: `${lat}|${lon}`, gsradius: '35', gslimit: '50', gsnamespace: '6' });
    for (const g of body.query?.geosearch ?? []) titles.set(g.title, g);
  }
  const out = [];
  const list = [...titles.keys()];
  for (let i = 0; i < list.length; i += 40) {
    const body = await commonsApi({ action: 'query', titles: list.slice(i, i + 40).join('|'), prop: 'imageinfo|coordinates', iiprop: 'url|extmetadata', iiurlwidth: '1024', coprop: 'type|dim|heading', coprimary: 'all' });
    for (const pg of body.query?.pages ?? []) {
      const rec = toPhotoRecord(pg.title, pg.imageinfo?.[0], street);
      if (!rec || !/\.(jpe?g)$/i.test(rec.title)) continue;
      const co = (pg.coordinates ?? []).find((c) => c.primary) ?? pg.coordinates?.[0];
      if (!co) continue;
      const p = project(co.lat, co.lon);
      const file = path.join(dir, `${pg.pageid}.jpg`);
      if (!fs.existsSync(file)) {
        let r;
        try { r = await commonsGet(rec.fileUrl); } catch (e) { console.error(`commons ${pg.pageid}: ${e.message}`); continue; }
        fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      }
      out.push({ pageid: pg.pageid, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10, heading: Number.isFinite(co.heading) ? co.heading : null, ...rec, file: path.relative(ROOT, file) });
    }
  }
  return out;
}

/**
 * Kijkvellen: per pand zijn beelden met op elk beeld de volgnummers van de panden (labelsInImage) erop getekend,
 * 2 × 3 per vel (≈ 1400 px breed) in .cache/straatref/<slug>/sheets/. Alleen voor het bekijken (Read), nooit in het spel.
 */
function makeSheets(out, dir, city, sel) {
  const metaFile = path.join(MCACHE, 'meta-diepenring.json');
  const byId = new Map(JSON.parse(fs.readFileSync(metaFile, 'utf8')).map((r) => [r.id, r]));
  const fpIndex = createFootprintIndex(city.buildings.filter((b) => !b.landmark || true).map((b) => ({ id: String(b.id), footprint: b.footprint, height: b.height ?? 10 })));
  const sheetDir = path.join(dir, 'sheets');
  fs.rmSync(sheetDir, { recursive: true, force: true });
  fs.mkdirSync(sheetDir, { recursive: true });
  const font = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find((f) => fs.existsSync(f));
  const tiles = [], done = new Set();
  for (const b of out.buildings) {
    for (const im of b.images) {
      if (!im.cached || done.has(im.id)) continue;
      done.add(im.id);
      const rec = byId.get(im.id);
      const src = path.join(MCACHE, 'img', `${im.id}.jpg`);
      const W = 2048, H = rec ? Math.round((W * rec.h) / rec.w) : 1536;
      let labels = [];
      if (rec) {
        const cam = cameraFor(rec, sel.heights[im.id] ?? 2, W, H);
        labels = labelsInImage(out.buildings, (p) => projectToPixel(cam, p), W, H, { blocked: (bb, p) => rayBlocked(fpIndex, cam.pos, p, { excludeId: bb.id }) });
      }
      im.labels = labels.map((l) => l.order);
      const t = path.join(sheetDir, `t-${im.id}.jpg`);
      const draw = labels.flatMap((l) => ['-fill', '#ffe000', '-stroke', '#000000', '-strokewidth', '3', '-draw', `circle ${l.px},${l.py} ${l.px + 14},${l.py}`, '-stroke', 'none', '-fill', '#ffe000', '-undercolor', '#000000c0', '-annotate', `+${l.px + 18}+${l.py + 20}`, ` ${l.order} `]);
      execFileSync('magick', [src, '-resize', `${W}x`, ...(font ? ['-font', font] : []), '-pointsize', '64', ...draw, '-resize', '700x', '-quality', '82', t]);
      tiles.push({ file: t, label: `#${b.order} ${im.id} ${new Date(rec?.t ?? 0).toISOString().slice(0, 10)}` });
    }
  }
  const sheets = [];
  for (let i = 0; i < tiles.length; i += 6) {
    const f = path.join(sheetDir, `sheet-${String(i / 6 + 1).padStart(2, '0')}.jpg`);
    execFileSync('montage', [...(font ? ['-font', font] : []), '-pointsize', '20', ...tiles.slice(i, i + 6).flatMap((t) => ['-label', t.label, t.file]), '-tile', '2x3', '-geometry', '700x+4+4', '-quality', '80', f]);
    sheets.push(path.relative(ROOT, f));
  }
  for (const t of tiles) fs.rmSync(t.file);
  return sheets;
}

const COMPASS = ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW'];
const compass = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
/** Spawn vóór de gevel: 10 m naar buiten, kijkend naar de gevel (heading h: vooruit = (sin h, −cos h)). */
function spawnFor(b) {
  const f = [...b.facades].sort((p, q) => q.len - p.len)[0];
  if (!f) return null;
  const x = f.mid[0] + f.normal[0] * 10, z = f.mid[1] + f.normal[1] * 10;
  const h = Math.atan2(-f.normal[0], f.normal[1]);
  return `http://localhost:5173/?x=${x.toFixed(0)}&z=${z.toFixed(0)}&h=${h.toFixed(2)}`;
}

/**
 * Bronnenindex (docs/straatref/<slug>.md, naar leuven.site 'Street View observations'): per pand met spec het adres,
 * de gebruikte beelden (link, datum, kijkrichting), wat eraan ontleend is, wat geschat is en een spawn-URL.
 */
function writeDoc(out, spec, byId, commonsById) {
  const L = [`# Straatreferentie ${out.street}`, '', `Spec: \`public/straatref/${out.slug}.json\` · index: \`node scripts/straatref.mjs --streets "${out.street}" --doc\` · werkwijze: [docs/straatref.md](../straatref.md).`,
    `Beelden alleen als referentie (Mapillary CC BY-SA 4.0, Commons per foto); in het spel staan alleen afgeleide feiten.`, '',
    `| # | Adres (BAG-id) | Beelden (datum, kijkrichting) | Ontleend | Geschat (est) | Spawn |`, '|---|---|---|---|---|---|'];
  const esc = (t) => String(t ?? '').replace(/\|/g, '/');
  const specs = spec?.panden ?? {};
  for (const b of out.buildings) {
    const sp = specs[b.id];
    if (!sp) continue;
    const imgs = (sp.bronnen ?? []).map((src) => {
      const [kind, id] = src.split(':');
      if (kind === 'mapillary') {
        const r = byId.get(id);
        const f = [...b.facades].sort((p, q) => q.len - p.len)[0];
        const dir = r && f ? compass((Math.atan2(f.mid[0] - r.x, -(f.mid[1] - r.z)) * 180) / Math.PI) : '?';
        return `[Mapillary ${id}](https://www.mapillary.com/app/?pKey=${id}&focus=photo) (${r ? new Date(r.t).toISOString().slice(0, 10) : '?'}, kijkt ${dir})`;
      }
      if (kind === 'commons') { const c = commonsById.get(Number(id)); return c ? `[Commons: ${esc(c.title)}](${c.pageUrl}) (${esc(c.date).slice(0, 10) || '?'}, ${esc(c.author)}, ${c.license})` : `Commons ${id}`; }
      if (kind === 'rce') return `[RCE ${id}](https://monumentenregister.cultureelerfgoed.nl/monumenten/${id})`;
      return kind.toUpperCase();
    });
    const used = Object.keys(sp).filter((k) => !['adres', 'bronnen', 'est', 'details', 'maten'].includes(k) && !(sp.est ?? []).includes(k));
    L.push(`| ${b.order} | ${esc(sp.adres ?? b.address)} (\`${b.id}\`) | ${imgs.join('<br>')} | ${used.join(', ')}${sp.details?.length ? `<br>${sp.details.map(esc).join('; ')}` : ''} | ${(sp.est ?? []).join(', ') || '–'} | ${spawnFor(b) ? `[spawn](${spawnFor(b)})` : '–'} |`);
  }
  const without = out.buildings.filter((b) => !specs[b.id]);
  L.push('', `## Nog zonder spec (${without.length})`, '', without.map((b) => `${b.order} ${esc(b.address ?? b.id)}${b.images.some((i) => i.cached) ? ' (beeld)' : ''}`).join(' · '), '');
  fs.mkdirSync(path.join(ROOT, 'docs/straatref'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/straatref', `${out.slug}.md`), L.join('\n'));
}

async function main() {
  const a = args(process.argv.slice(2));
  const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  const sel = JSON.parse(fs.readFileSync(path.join(MCACHE, 'select-diepenring.json'), 'utf8'));
  const roadIndex = createRoadIndex((city.roads ?? []).filter((r) => r.group !== 'rail'));
  const forced = new Map();
  for (const [id] of selectGroteMarktBuildings(city)) forced.set(String(id), 'Grote Markt');
  const index = buildStreetIndex({ facades: sel.facades.filter((f) => inDiepenring(f.mid[0], f.mid[1])), buildings: city.buildings, roadIndex, forced });
  fs.mkdirSync(OUT, { recursive: true });
  if (a.list || !a.streets.length) {
    const sum = streetSummary(index);
    fs.writeFileSync(path.join(OUT, 'streets.json'), JSON.stringify(sum, null, 1));
    console.log(`${sum.length} straten → .cache/straatref/streets.json`);
    for (const s of sum.slice(0, 25)) console.log(`  ${s.name.padEnd(28)} ${String(s.buildings).padStart(3)} panden, ${s.withPhoto} met beeld`);
  }
  for (const name of a.streets) {
    const s = index.get(name);
    if (!s) { console.error(`Straat niet gevonden: ${name}`); continue; }
    const dir = path.join(OUT, s.slug);
    fs.mkdirSync(dir, { recursive: true });
    const ids = imagesToFetch(s, a.per);
    const facts = loadFacts(city);
    const own = city.buildings.filter((b) => s.buildings.some((e) => e.id === String(b.id)));
    const osmBy = matchPointsToBuildings(facts.osm, own, 3);
    const rceBy = matchPointsToBuildings(facts.rce, own, 4);
    const commonsFile = path.join(dir, 'commons.json'); // Commons-zoekresultaat bewaren: de API begrenst snel (429)
    const commons = a.commons ? await commonsAlong(s.name, s.buildings) : fs.existsSync(commonsFile) ? JSON.parse(fs.readFileSync(commonsFile, 'utf8')) : [];
    if (a.commons) fs.writeFileSync(commonsFile, JSON.stringify(commons));
    const dl = a.download ? await download(ids) : null;
    const have = (id) => fs.existsSync(path.join(MCACHE, 'img', `${id}.jpg`));
    const out = {
      street: s.name, slug: s.slug, generated: new Date().toISOString().slice(0, 10),
      imageDir: '.cache/mapillary/img', license: 'Mapillary CC BY-SA 4.0: alleen kijkmateriaal, nooit in het spel',
      // Commons-foto's per straat (camerapunt ≠ onderwerp): `near` = de 4 dichtstbijzijnde panden in straatvolgorde
      commons: commons.map((c) => ({ ...c, near: s.buildings.map((b) => [b.order, Math.hypot(b.centroid[0] - c.x, b.centroid[1] - c.z)]).sort((p, q) => p[1] - q[1]).slice(0, 4).map((p) => p[0]) })),
      buildings: s.buildings.map((b) => ({ ...b,
        address: addressLabel((osmBy.get(b.id) ?? []).map((n) => ({ street: n.tags['addr:street'], nr: n.tags['addr:housenumber'] }))) ?? rceBy.get(b.id)?.[0]?.naam ?? null,
        osm: (osmBy.get(b.id) ?? []).filter((n) => n.tags.name).map((n) => ({ name: n.tags.name, kind: n.tags.shop ? `shop=${n.tags.shop}` : n.tags.amenity ? `amenity=${n.tags.amenity}` : null, brand: n.tags.brand ?? null, website: n.tags.website ?? n.tags['brand:website'] ?? null })),
        rce: (rceBy.get(b.id) ?? []).map((m) => ({ nr: m.nr, naam: m.naam, omschrijving: m.omschrijving })),
        gemeentelijkMonument: facts.gemeente.has(b.id),
        images: b.facades.flatMap((f) => f.picks).sort((p, q) => q.score - p.score).slice(0, a.per).map((p) => ({ ...p, cached: have(p.id) })) })),
    };
    if (a.sheets) out.sheets = makeSheets(out, dir, city, sel);
    if (a.doc) {
      const specFile = path.join(ROOT, 'public/straatref', `${s.slug}.json`);
      const spec = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, 'utf8')) : null;
      const metaById = new Map(JSON.parse(fs.readFileSync(path.join(MCACHE, 'meta-diepenring.json'), 'utf8')).map((r) => [r.id, r]));
      const allCommons = new Map();
      for (const d of fs.readdirSync(OUT)) { const f = path.join(OUT, d, 'commons.json'); if (fs.existsSync(f)) for (const c of JSON.parse(fs.readFileSync(f, 'utf8'))) allCommons.set(c.pageid, c); }
      for (const c of commons) allCommons.set(c.pageid, c);
      writeDoc(out, spec, metaById, allCommons);
    }
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(out, null, 1));
    // concept-spec (alleen feiten uit BAG/OSM/RCE; alles wat je op het beeld ziet vul je zelf aan): skeleton.json
    const skel = { v: 1, straat: s.name, bron: 'BAG/OSM/RCE + Mapillary (CC BY-SA 4.0) en Wikimedia Commons: alleen afgeleide feiten', panden: {} };
    for (const b of out.buildings) {
      const breedte = Math.round(Math.max(...b.facades.map((f) => f.len)) * 10) / 10;
      const sp = { adres: b.address ?? undefined, maten: { breedte, goot: b.height ? Math.round(b.height * 10) / 10 : undefined, bron: 'BAG' } };
      const shop = b.osm.find((o) => o.kind);
      if (shop) sp.reclame = { tekst: shop.name, kind: shop.kind.split('=')[1] };
      sp.bronnen = [...b.images.filter((i) => i.cached).map((i) => `mapillary:${i.id}`), ...b.rce.map((r) => `rce:${r.nr}`), 'bag', ...(b.osm.length ? ['osm'] : [])];
      skel.panden[b.id] = JSON.parse(JSON.stringify(sp));
    }
    fs.writeFileSync(path.join(dir, 'skeleton.json'), JSON.stringify(skel, null, 1));
    const withImg = out.buildings.filter((b) => b.images.some((i) => i.cached)).length;
    console.log(`${s.name}: ${out.buildings.length} panden, ${withImg} met lokaal beeld${dl ? ` (${dl.fetched} gehaald, ${dl.failed} mislukt)` : ''} → .cache/straatref/${s.slug}/index.json`);
  }
}

main().catch((e) => { console.error(scrub(e.message)); process.exit(1); });
