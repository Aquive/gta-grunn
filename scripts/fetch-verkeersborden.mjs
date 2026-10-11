import { mkdir, writeFile, readFile, rename, access } from 'node:fs/promises';
import { createGunzip } from 'node:zlib';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

// NDW-verkeersbordendatabase (opendata.ndw.nu, actueel beeld, dagelijks bijgewerkt, ~1,97 mln borden NL, ~230 MB gz).
// Geen expliciete licentietekst bij het bestand; de gebruiker heeft akkoord gegeven voor gebruik met bronvermelding (NDW).
// Streamt het RD-GeoJSON, houdt alleen de borden binnen CITY_RD (stad + Hoogkerk-corridor) en schrijft een klein afgeleid
// bestand (.cache/verkeersborden/borden.json). build-city filtert daarna op het speelgebied. De `imageUrl`-foto's gebruiken we
// nooit in het spel (zelfde regel als Street View); de bordafbeeldingen zijn zelf getekend (src/lib/rvvDraw.js).
const URL_RD = 'https://opendata.ndw.nu/verkeersborden_actueel_beeld_rd.geojson.gz';
const UA = 'GTA-Grunn/0.1 (hobbyproject; info@aquive.nl)';
const OUT_DIR = '.cache/verkeersborden';
export const OUT = `${OUT_DIR}/borden.json`;
// Zelfde selectie als de spike (spikes/ndw-verkeersborden): Groningen + omgeving, het speelgebied valt er ruim binnen.
export const CITY_RD = { xMin: 224000, xMax: 241000, yMin: 576000, yMax: 590000 };
const SPIKE_CACHE = '.cache/spikes-data/ndw-verkeersborden/stad.json';
const inBox = (x, y, b) => x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax;

/** NDW-feature → compacte rij {x, y, code, black?, zone?, bearing, side, sub:[{type,text}]}; null zonder code of positie. */
export function reduceFeature(f) {
  const p = f.properties ?? {}, c = f.geometry?.coordinates;
  if (!c || !p.rvvCode || p.rvvCode === 'onbekend' || (p.status && p.status !== 'PLACED')) return null;
  return {
    x: Math.round(c[0] * 100) / 100, y: Math.round(c[1] * 100) / 100, code: p.rvvCode,
    ...(p.blackCode != null && p.blackCode !== '' ? { black: String(p.blackCode) } : {}),
    ...(p.zoneCode ? { zone: p.zoneCode } : {}),
    ...(Number.isFinite(p.bearing) ? { bearing: p.bearing } : {}), ...(p.side ? { side: p.side } : {}),
    ...(p.textSigns?.length ? { sub: p.textSigns.map((t) => ({ type: t.type, text: t.text ?? '' })) } : {}),
  };
}

/** Streamt de gz-GeoJSON (één regel, ~2 mln features) en houdt alleen de punten in `box`. */
export async function streamFeatures(body, box) {
  const out = []; let total = 0, buf = '', first = true;
  const SEP = '{"type":"Feature","id"';
  const handle = (s) => {
    s = s.trim().replace(/,$/, '').replace(/\]\}$/, '');
    try { const f = JSON.parse(s); total++; const [x, y] = f.geometry.coordinates; if (inBox(x, y, box)) out.push(f); } catch { /* afgekapt stuk */ }
  };
  for await (const chunk of body) {
    buf += chunk;
    if (first) { buf = buf.replace(/^\{"type":"FeatureCollection","features":\[/, ''); first = false; }
    const parts = buf.split(SEP); buf = SEP + parts.pop();
    for (const p of parts) if (p) handle(SEP + p);
  }
  handle(buf);
  return { features: out, total };
}

async function exists(f) { return access(f).then(() => true, () => false); }

async function main() {
  const head = await fetch(URL_RD, { method: 'HEAD', headers: { 'User-Agent': UA } });
  if (!head.ok) throw new Error(`HEAD ${URL_RD}: HTTP ${head.status}`);
  const lastModified = head.headers.get('last-modified');
  if (await exists(OUT)) {
    const cur = JSON.parse(await readFile(OUT, 'utf8'));
    if (cur.lastModified === lastModified) { console.log(`verkeersborden: ${cur.rows.length} borden al actueel (${lastModified})`); return; }
  }
  let features, total;
  if (await exists(SPIKE_CACHE) && JSON.parse(await readFile(SPIKE_CACHE, 'utf8')).lastModified === lastModified) {
    ({ features, total } = JSON.parse(await readFile(SPIKE_CACHE, 'utf8'))); // spike-download van dezelfde dag hergebruiken
    console.log('verkeersborden: spike-cache van dezelfde dag hergebruikt');
  } else {
    console.log('verkeersborden: download ~230 MB (eenmalig per dag)…');
    const res = await fetch(URL_RD, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(900_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const gunzip = createGunzip(); gunzip.setEncoding('utf8');
    ({ features, total } = await streamFeatures(Readable.fromWeb(res.body).pipe(gunzip), CITY_RD));
  }
  const rows = features.map(reduceFeature).filter(Boolean).filter((r) => inBox(r.x, r.y, CITY_RD));
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(`${OUT}.tmp`, JSON.stringify({ source: 'NDW verkeersbordendatabase', url: URL_RD, lastModified, totalNetherlands: total, box: CITY_RD, rows }));
  await rename(`${OUT}.tmp`, OUT);
  console.log(`verkeersborden: ${rows.length} borden in de stadsbox (van ${total} in NL) → ${OUT}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error('fetch-verkeersborden mislukt:', e.message); process.exit(1); });
