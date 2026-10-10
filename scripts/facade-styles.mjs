// Stijlparameters per pand uit de Mapillary-gevelbeelden (taak 47-vervolg): in plaats van de foto op het pand te
// plakken meten we muurkleur, accentkleur, materiaal, steenschaal, raamritme, winkelpui en kozijnkleur
// (src/lib/facadeStyle.js) en schrijven alleen die afgeleide getallen/klassen naar public/facade-styles.json (wel in git).
//   node scripts/facade-styles.mjs [--area diepenring] [--limit n]
// De rechtgetrokken crops worden lokaal gecachet (.cache/mapillary/style-crops/<area>/, gitignored, nooit publiceren);
// een tweede run analyseert alleen opnieuw (snel), handig bij het bijstellen van src/lib/facadeStyle.js.
// Vereist de cache van scripts/photo-facades.mjs (.cache/mapillary: meta-, select-<area>.json, img/, det/).
// Hergebruikt de projectie/uitlijning/fusie van photo-facades-build.mjs, maar laat ook gevels met één bron toe:
// voor kleur en ritme is een losse foto genoeg (we tonen hem niet).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CACHE, loadCity } from './photo-facades.mjs';
import { processFacade } from './photo-facades-build.mjs';
import { createFootprintIndex, createTreeIndex } from '../src/lib/photoVisibility.js';
import { GATE } from '../src/lib/photoQuality.js';
import { analyzeFacade, styleRecord, mergeRecords } from '../src/lib/facadeStyle.js';
import { encodeStyles } from '../src/lib/facadeStyleData.js';

function args(argv) {
  const a = { area: 'diepenring', limit: Infinity };
  for (let i = 0; i < argv.length; i++) { const k = argv[i].replace(/^--/, ''); a[k] = k === 'limit' ? Number(argv[++i]) : argv[++i]; }
  return a;
}

/** Crop-cache: kop [W, H, ppm·100, top·100] (Int32) + RGBA + geldigheid (1 byte/px). */
function writeCrop(file, { rgba, valid, W, H, ppm, top }) {
  const head = Buffer.from(new Int32Array([W, H, Math.round(ppm * 100), Math.round(top * 100)]).buffer);
  fs.writeFileSync(file, Buffer.concat([head, Buffer.from(rgba.buffer, rgba.byteOffset, W * H * 4), Buffer.from(valid.buffer, valid.byteOffset, W * H)]));
}
function readCrop(file) {
  const b = fs.readFileSync(file);
  const [W, H, p, t] = new Int32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 16));
  return { W, H, ppm: p / 100, top: t / 100, rgba: new Uint8Array(b.buffer, b.byteOffset + 16, W * H * 4), valid: new Uint8Array(b.buffer, b.byteOffset + 16 + W * H * 4, W * H) };
}

async function main() {
  const a = args(process.argv.slice(2));
  const sel = JSON.parse(fs.readFileSync(path.join(CACHE, `select-${a.area}.json`), 'utf8'));
  const recs = JSON.parse(fs.readFileSync(path.join(CACHE, `meta-${a.area}.json`), 'utf8'));
  const cropDir = path.join(CACHE, 'style-crops', a.area); fs.mkdirSync(cropDir, { recursive: true });
  const rejFile = path.join(cropDir, 'afgewezen.json');
  const rejected = fs.existsSync(rejFile) ? JSON.parse(fs.readFileSync(rejFile, 'utf8')) : {};
  const perKey = {};
  const { city } = loadCity();
  const recById = new Map(recs.map((r) => [r.id, r]));
  const index = createFootprintIndex(city.buildings);
  const trees = createTreeIndex(city.props.filter((p) => p.kind === 'tree'));
  // voor kleur en ritme volstaat minder: één bron, lagere dekking en iets zwakkere uitlijning dan voor een getoonde foto
  const gate = { ...GATE, minSources: 1, minCover: 0.5, plinthMinCover: 0.2, minAxis: 0.2, minPartialHeight: 3, minPartialFrac: 0.3 };
  const list = sel.facades.filter((f) => f.picks.length).sort((p, q) => Math.floor(p.mid[1] / 60) - Math.floor(q.mid[1] / 60) || p.mid[0] - q.mid[0] || p.key.localeCompare(q.key)).slice(0, a.limit);
  const reasons = {};
  const t0 = Date.now();
  for (let k = 0; k < list.length; k++) {
    const f = list[k];
    const cropFile = path.join(cropDir, `${f.key.replace(':', '_')}.crop`);
    let crop = null, reason = rejected[f.key] ?? null;
    if (fs.existsSync(cropFile)) crop = readCrop(cropFile);
    else if (!reason) {
      try {
        const r = processFacade(f, recById, sel.heights, index, trees, gate);
        if (r.ok) { crop = { rgba: r.rgba, valid: r.valid, W: r.W, H: r.H, ppm: r.ppm, top: r.top ?? f.y1 }; writeCrop(cropFile, crop); }
        else reason = rejected[f.key] = r.reason;
      } catch (e) { reason = 'fout'; console.error(`\n${f.key}: ${e.message}`); }
    }
    let rec = null;
    if (crop) {
      rec = styleRecord(analyzeFacade(crop));
      if (rec) rec._area = Math.round(f.len * crop.top);
      reason = rec ? 'ok' : 'geen-muur';
    }
    reasons[reason] = (reasons[reason] ?? 0) + 1;
    perKey[f.key] = rec;
    if (k % 20 === 0 || k === list.length - 1) {
      process.stdout.write(`\rstijl: ${k + 1}/${list.length}, ${((Date.now() - t0) / 1000).toFixed(0)} s   `);
      fs.writeFileSync(rejFile, JSON.stringify(rejected));
    }
  }
  console.log();
  fs.writeFileSync(rejFile, JSON.stringify(rejected));
  // per pand samenvoegen
  const byId = new Map();
  for (const [key, rec] of Object.entries(perKey)) {
    if (!rec) continue;
    const id = key.slice(0, key.lastIndexOf(':'));
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(rec);
  }
  const styles = {};
  for (const [id, l] of [...byId].sort((p, q) => p[0].localeCompare(q[0]))) { const m = mergeRecords(l); if (m) styles[id] = m; }
  const out = encodeStyles(styles);
  const file = path.join(ROOT, 'public/facade-styles.json');
  fs.writeFileSync(file, JSON.stringify(out));
  const n = Object.keys(styles).length;
  const count = (fn) => Object.values(styles).reduce((acc, s) => { const v = fn(s); acc[v] = (acc[v] ?? 0) + 1; return acc; }, {});
  console.log(`stijl: ${n} panden (${Object.values(perKey).filter(Boolean).length} gevels); redenen ${JSON.stringify(reasons)}`);
  console.log(`materiaal ${JSON.stringify(count((s) => `${s.m}/${s.t}`))}`);
  console.log(`kozijn ${JSON.stringify(count((s) => s.f ?? '-'))}, pui ${JSON.stringify(count((s) => s.shop))}, ritme ${Object.values(styles).filter((s) => s.wc >= 0.5).length}`);
  console.log(`-> ${path.relative(ROOT, file)} (${fs.statSync(file).size} bytes)`);
}

await main();
