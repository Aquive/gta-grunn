// HDR-lucht van foto's (?beeld=2): haalt vijf CC0-HDRI's van Poly Haven (alleen de 'pure sky'-varianten, zonder grond),
// en pakt elk in als 8-bit kleur (public/sky/sky-<id>.webp, 2048×512, bovenste halfrond) plus een helderheidskaart
// (sky-<id>-hdr.webp, 512×128, lossless): hoeveel keer feller de echte lucht is dan de kleur zegt (0..8 stops).
// De zonneschijf gaat eruit (het spel heeft een eigen zon), de gloed eromheen blijft; de zon komt midden in de foto
// (u = 0,5), zodat de shader hem alleen naar de spelzon hoeft te draaien. Bronnen → public/sky/hdri.json.
//
//   node scripts/fetch-hdri.mjs            (ruwe .hdr in .cache/hdri/, niet in git; de webp's wel)
//
// Werkwijze naar Volta tools/hdri.mjs (https://github.com/jcllobet/volta, MIT, Copyright (c) 2026 jcllobet; volledige
// licentietekst in src/lib/beeld.js); `radiance()` hieronder is daaruit overgenomen.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PACK, lum } from '../src/lib/beeld.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache/hdri'), OUT = path.join(ROOT, 'public/sky');
const W = 2048, H = 512, GW = 512, GH = 128, DISC = 2.4, Q = 82, CAP = 3;
/** Onze vijf luchten: id → Poly Haven-asset. */
const SKIES = [
  { id: 'helder', ph: 'kloofendal_43d_clear_puresky', sun: true },
  { id: 'half', ph: 'kloofendal_48d_partly_cloudy_puresky', sun: true },
  { id: 'grijs', ph: 'kloofendal_overcast_puresky', sun: false },
  { id: 'avond', ph: 'qwantani_sunset_puresky', sun: true },
  { id: 'nacht', ph: 'kloppenheim_07_puresky', sun: false },
];
const UA = { 'User-Agent': 'hdri-fetch/1.0' };

async function download(ph) {
  const file = path.join(CACHE, `${ph}_2k.hdr`);
  if (fs.existsSync(file)) return file;
  const files = await (await fetch(`https://api.polyhaven.com/files/${ph}`, { headers: UA })).json();
  const url = files.hdri?.['2k']?.hdr?.url; if (!url) throw new Error(`${ph}: geen 2k-hdr`);
  const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, buf);
  return file;
}

/** Leest een Radiance-beeld (32-bit, run-length per kanaal) naar lineair licht (Volta tools/hdri.mjs). */
function radiance(file) {
  const b = fs.readFileSync(file); let at = 0; const line = () => { const e = b.indexOf(10, at), s = b.toString('latin1', at, e); at = e + 1; return s; };
  if (!line().startsWith('#?')) throw new Error(`${file}: geen Radiance-beeld`); while (line() !== '');
  const [, h, w] = line().match(/^-Y (\d+) \+X (\d+)$/).map(Number), out = new Float32Array(w * h * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (b[at] !== 2 || b[at + 1] !== 2 || (b[at + 2] << 8 | b[at + 3]) !== w) throw new Error(`${file}: rij ${y} anders gecodeerd`); at += 4;
    for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[at++]; if (n > 128) { n -= 128; row.fill(b[at++], c * w + x, c * w + x + n); } else { row.set(b.subarray(at, at + n), c * w + x); at += n; } x += n; }
    for (let x = 0; x < w; x++) { const e = row[w * 3 + x]; if (e) for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = row[c * w + x] * 2 ** (e - 136); }
  }
  const px = (x, y) => { const i = (Math.min(h - 1, Math.max(0, y)) * w + ((x % w) + w) % w) * 3; return [out[i], out[i + 1], out[i + 2]]; };
  /** Bilineair op (x, y) in pixels (x loopt rond). */
  const at2 = (x, y) => { const x0 = Math.floor(x - 0.5), y0 = Math.floor(y - 0.5), fx = x - 0.5 - x0, fy = y - 0.5 - y0, a = px(x0, y0), b2 = px(x0 + 1, y0), c = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1);
    return a.map((v, j) => (v * (1 - fx) + b2[j] * fx) * (1 - fy) + (c[j] * (1 - fx) + d[j] * fx) * fy); };
  return { w, h, px, at: at2 };
}

/** Helderste plek van de bovenste helft: [kolom, graden boven de horizon]. */
function sunOf(P) {
  let best = 0, at = [0, 45];
  for (let y = 2; y < P.h / 2 - 2; y += 1) for (let x = 0; x < P.w; x += 2) { const s = lum(P.px(x, y)); if (s > best) { best = s; at = [x + 0.5, 90 - (y + 0.5) / P.h * 180]; } }
  return at;
}
const RAD = Math.PI / 180;
const angle = (a1, e1, a2, e2) => Math.acos(Math.min(1, Math.sin(e1 * RAD) * Math.sin(e2 * RAD) + Math.cos(e1 * RAD) * Math.cos(e2 * RAD) * Math.cos((a1 - a2) * RAD))) / RAD;
const magick = (args, input) => execFileSync('magick', args, { input, maxBuffer: 1 << 28 });

fs.mkdirSync(OUT, { recursive: true });
const manifest = [];
for (const s of SKIES) {
  const info = await (await fetch(`https://api.polyhaven.com/info/${s.ph}`, { headers: UA })).json();
  const P = radiance(await download(s.ph));
  const [col, sunEl] = s.sun ? sunOf(P) : [0, 45];
  // bemonsteren: uitvoerpixel → (azimut t.o.v. de zon, hoogte) → bronpixel; schijf weg (rand-gemiddelde)
  const sample = (a, e) => P.at(col + a / 360 * P.w, (90 - e) / 180 * P.h);
  let rim = null;
  if (s.sun) { let n = 0; rim = [0, 0, 0]; for (let k = 0; k < 96; k++) { const t = k / 96 * 2 * Math.PI, r = DISC + 0.8; const c = sample(Math.cos(t) * r / Math.max(Math.cos(sunEl * RAD), 0.2), sunEl + Math.sin(t) * r); rim = rim.map((v, j) => v + c[j]); n++; } rim = rim.map((v) => v / n); }
  const img = new Float32Array(W * H * 3);
  let sum = 0, wsum = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = ((x + 0.5) / W - 0.5) * 360, e = 90 - (y + 0.5) / H * 90;
    let c = sample(a, e);
    if (rim) { const off = angle(a, e, 0, sunEl); if (off < DISC) { const k = Math.min(1, (DISC - off) / 0.6); c = c.map((v, j) => Math.min(v, v + (rim[j] - v) * k)); } }
    const i = (y * W + x) * 3; img[i] = c[0]; img[i + 1] = c[1]; img[i + 2] = c[2];
    const wgt = Math.cos(e * RAD), off = rim ? angle(a, e, 0, sunEl) : 90;
    if (off > 30) { sum += lum(c) * wgt; wsum += wgt; }
  }
  // schalen: gemiddelde (zonder de zon-omgeving) = 0,5; zonder zon (grijs, nacht) de felste plekken (maan, lampen)
  // afvlakken tot CAP × het gemiddelde: het spel heeft een eigen maan
  const scale = 0.5 / (sum / wsum);
  for (let i = 0; i < img.length; i += 3) {
    let k = scale; if (!s.sun) { const l = lum([img[i], img[i + 1], img[i + 2]]) * scale; if (l > CAP * 0.5) k *= CAP * 0.5 / l; }
    img[i] *= k; img[i + 1] *= k; img[i + 2] *= k;
  }
  // helderheidskaart op lage resolutie: per blok het felste deel, één ring uitgebreid (bilineair nooit te laag)
  const bx = W / GW, by = H / GH, gLo = new Float32Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let top = 0; for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) { const k = ((y * by + j) * W + x * bx + i) * 3; top = Math.max(top, img[k], img[k + 1], img[k + 2]); }
    gLo[y * GW + x] = top > PACK.S ? Math.min(255, Math.ceil(Math.log2(top / PACK.S) / PACK.STOPS * 255)) : 0;
  }
  const g8 = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const yy = Math.min(GH - 1, Math.max(0, y + j)), xx = (x + i + GW) % GW; m = Math.max(m, gLo[yy * GW + xx]); }
    g8[y * GW + x] = m;
  }
  // kleur coderen met de bilineair opgeschaalde helderheid (zoals de GPU hem leest)
  const gAt = (u, v) => { const fx = u * GW - 0.5, fy = Math.min(GH - 1, Math.max(0, v * GH - 0.5)), x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const G = (xx, yy) => g8[Math.min(GH - 1, yy) * GW + ((xx % GW) + GW) % GW];
    return (G(x0, y0) * (1 - tx) + G(x0 + 1, y0) * tx) * (1 - ty) + (G(x0, y0 + 1) * (1 - tx) + G(x0 + 1, y0 + 1) * tx) * ty; };
  const rgb8 = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = PACK.S * 2 ** (gAt((x + 0.5) / W, (y + 0.5) / H) / 255 * PACK.STOPS), i = (y * W + x) * 3;
    for (let j = 0; j < 3; j++) rgb8[i + j] = Math.round(Math.sqrt(Math.min(1, Math.max(0, img[i + j] / k))) * 255);
  }
  const cf = path.join(OUT, `sky-${s.id}.webp`), gf = path.join(OUT, `sky-${s.id}-hdr.webp`);
  magick(['-size', `${W}x${H}`, '-depth', '8', 'rgb:-', '-quality', String(Q), '-define', 'webp:method=6', cf], rgb8);
  magick(['-size', `${GW}x${GH}`, '-depth', '8', 'gray:-', '-define', 'webp:lossless=true', gf], Buffer.from(g8));
  const authors = Object.keys(info.authors ?? {}).join(' en ');
  manifest.push({ id: s.id, name: info.name, by: authors, licence: 'CC0', url: `https://polyhaven.com/a/${s.ph}`, sunEl: +sunEl.toFixed(1), sun: s.sun, mean: 0.5 });
  console.log(`${s.id}: ${info.name} (${authors}); zon ${s.sun ? sunEl.toFixed(1) + '°' : '-'}; ${(fs.statSync(cf).size / 1024).toFixed(0)} + ${(fs.statSync(gf).size / 1024).toFixed(0)} KB`);
}
fs.writeFileSync(path.join(OUT, 'hdri.json'), JSON.stringify(manifest, null, 1) + '\n');
