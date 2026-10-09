// CC0-materialen van Poly Haven (https://polyhaven.com, licentie CC0) → public/textures/<id>.jpg.
// Per id de 1k diffuse-JPG; die zijn 300 KB–1 MB, dus her-encodeerd naar 512² (≤ 150 KB) met `sips` (macOS)
// of ImageMagick. Zonder encoder blijft het origineel staan (waarschuwing). Bestaande bestanden = cache.
import { mkdir, writeFile, access, stat, rename, unlink } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const UA = 'gta-grun/0.1 (hackathon project)';
const OUT = 'public/textures';
const MAX_BYTES = 150_000;
/** id → rol; materials.js kent dezelfde ids (TEXTURES). Gecontroleerd via api.polyhaven.com/assets?t=textures. */
export const TEXTURE_IDS = {
  brick_wall_02: 'rode baksteen',
  brick_4: 'bruine baksteen',
  cobblestone_floor_08: 'kinderkopjes',
  roof_tiles_14: 'dakpannen',
  plastered_wall_04: 'pleister',
};

const exists = (f) => access(f).then(() => true, () => false);
const has = (cmd) => { try { execFileSync('which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; } };

async function json(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} voor ${url}`);
  return res.json();
}

/** Her-encodeer naar ≤ 150 KB; false zonder encoder. Waarschuwt als zelfs de kleinste stap te groot blijft. */
async function shrink(src, dst) {
  let size = Infinity;
  for (const [px, q] of [[512, 75], [512, 60], [384, 60]]) {
    try {
      if (has('sips')) {
        execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(q), '-Z', String(px), src, '--out', dst], { stdio: 'ignore' });
      } else if (has('magick') || has('convert')) {
        execFileSync(has('magick') ? 'magick' : 'convert', [src, '-resize', `${px}x${px}`, '-strip', '-quality', String(q), dst]);
      } else return false;
    } catch (e) {
      await unlink(dst).catch(() => {});
      throw e;
    }
    size = (await stat(dst)).size;
    if (size <= MAX_BYTES) return true;
  }
  console.warn(`${dst}: ${size} B blijft boven ${MAX_BYTES} B`);
  return true;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  for (const [id, role] of Object.entries(TEXTURE_IDS)) {
    const file = `${OUT}/${id}.jpg`;
    if (await exists(file)) { console.log(`${id}: uit cache (${(await stat(file)).size} B)`); continue; }
    const files = await json(`https://api.polyhaven.com/files/${id}`);
    const diff = (files.Diffuse ?? files.diff ?? files.Color)?.['1k']?.jpg;
    if (!diff) { console.warn(`${id}: geen 1k diffuse-jpg; kies een vergelijkbare id via https://api.polyhaven.com/assets?t=textures`); continue; }
    const res = await fetch(diff.url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status} voor ${diff.url}`);
    const raw = `${file}.orig.jpg`;
    await writeFile(raw, new Uint8Array(await res.arrayBuffer()));
    if (await shrink(raw, `${file}.tmp.jpg`)) { await rename(`${file}.tmp.jpg`, file); await unlink(raw); }
    else { console.warn(`${id}: geen sips/ImageMagick; origineel van ${diff.size} B blijft staan`); await rename(raw, file); }
    console.log(`${id} (${role}): ${(await stat(file)).size} B ← ${diff.url}`);
  }
}

main().catch((e) => { console.error('fetch-textures mislukt (de renderer valt terug op procedurele texturen):', e.message); process.exit(1); });
