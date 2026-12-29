// PBR-grondscans (?grond=2, src/groundPbr.js) van Poly Haven (CC0) → public/textures/grond/<naam>/{colour,normal,orm}.webp
//   node scripts/fetch-ground-pbr.mjs [naam ...]
// Ruwe 1k-JPG's (diffuse, nor_gl, rough, ao, displacement) komen in .cache/ground-pbr/<id>/ (niet in git); de webp's
// (1024², CC0) wel. orm.webp = R occlusie, G ruwheid, B hoogte (genormaliseerd 0–1; géén metalness, grond is nooit
// metaal). Daarna drukt het script de lineaire gemiddelde kleur per scan af: die staat in src/lib/groundPbr.js (`mean`)
// zodat de vertexkleur (tint = doelkleur / gemiddelde) dezelfde herkenbare kleuren geeft als de procedurele texturen.
// Opzet naar Volta (tools/art/textures.mjs, MIT): CC0-scans van Poly Haven/ambientCG, ingepakt als colour/normal/orm.
// Vereist ImageMagick (`magick`) met webp-ondersteuning.
import { mkdir, writeFile, access, rename, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { PBR_SCANS } from '../src/lib/groundPbr.js';

const UA = 'gta-grun-texture-fetch';
const CACHE = '.cache/ground-pbr';
const OUT = 'public/textures/grond';
const SIZE = 1024;
const MAPS = { colour: 'Diffuse', normal: 'nor_gl', rough: 'Rough', ao: 'AO', height: 'Displacement' };

const exists = (f) => access(f).then(() => true, () => false);
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} voor ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Haalt de 1k-JPG's van een scan naar .cache (eigen map per scan; .part tot alles binnen is). */
async function fetchScan(id) {
  const dir = `${CACHE}/${id}`;
  if (await exists(dir)) return dir;
  const part = `${dir}.part`;
  await rm(part, { recursive: true, force: true });
  await mkdir(part, { recursive: true });
  const files = JSON.parse(await get(`https://api.polyhaven.com/files/${id}`));
  for (const [kind, key] of Object.entries(MAPS)) {
    const f = files[key]?.['1k']?.jpg ?? files[key]?.['1k']?.png;
    if (!f) { if (kind === 'colour' || kind === 'normal') throw new Error(`${id}: geen 1k ${key}`); continue; }
    const ext = f.url.endsWith('.png') ? 'png' : 'jpg';
    await writeFile(`${part}/${kind}.${ext}`, await get(f.url));
  }
  await rename(part, dir);
  return dir;
}

const src = async (dir, kind) => ((await exists(`${dir}/${kind}.jpg`)) ? `${dir}/${kind}.jpg` : (await exists(`${dir}/${kind}.png`)) ? `${dir}/${kind}.png` : null);
const magick = (args) => execFileSync('magick', args, { encoding: 'utf8' });

async function pack(name, scan) {
  const dir = await fetchScan(scan.id);
  const out = `${OUT}/${name}`;
  await mkdir(out, { recursive: true });
  const sq = ['-resize', `${SIZE}x${SIZE}!`, '-strip'];
  magick([await src(dir, 'colour'), ...sq, '-quality', '80', `${out}/colour.webp`]);
  magick([await src(dir, 'normal'), ...sq, '-quality', '82', `${out}/normal.webp`]);
  const grey = async (kind, fill) => {
    const f = await src(dir, kind);
    return f ? ['(', f, ...sq, '-colorspace', 'Gray', ...(kind === 'height' ? ['-normalize'] : []), ')'] : ['(', '-size', `${SIZE}x${SIZE}`, `xc:gray(${fill}%)`, ')'];
  };
  magick([...(await grey('ao', 100)), ...(await grey('rough', 80)), ...(await grey('height', 50)), '-set', 'colorspace', 'sRGB', '-combine', '-quality', '80', `${out}/orm.webp`]);
  // lineaire gemiddelde kleur (de shader rekent in lineair licht)
  const mean = magick([await src(dir, 'colour'), '-colorspace', 'RGB', '-resize', '1x1!', '-format', '%[fx:r] %[fx:g] %[fx:b]', 'info:']).trim().split(/\s+/).map((v) => +(+v).toFixed(4));
  console.log(`${name} (${scan.id}): mean [${mean.join(', ')}]`);
}

const only = process.argv.slice(2);
for (const [name, scan] of Object.entries(PBR_SCANS)) if (!only.length || only.includes(name)) await pack(name, scan);
