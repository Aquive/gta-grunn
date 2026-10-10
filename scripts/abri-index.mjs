// Genereert public/abri/index.json uit de posterbestanden in public/abri/ (jpg/png/webp). Gebruik: npm run abri:index
import { readdir, writeFile } from 'node:fs/promises';
import { manifestFromFiles } from '../src/lib/abriPosters.js';

const dir = new URL('../public/abri/', import.meta.url);
const files = await readdir(dir).catch(() => []);
const manifest = manifestFromFiles(files);
await writeFile(new URL('index.json', dir), JSON.stringify(manifest, null, 2) + '\n');
console.log(`public/abri/index.json: ${manifest.posters.length} poster(s)${manifest.posters.length ? ': ' + manifest.posters.join(', ') : ''}`);
