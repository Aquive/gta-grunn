// Vite-plugin: public/models/panden-index.json (lib/pandenIndex.js) wordt niet in de repo bewaard maar uit de GLB's
// afgeleid, zodat hij nooit achterloopt op een opnieuw gebakken pand en parallelle bakagents geen mergeconflicten
// krijgen. Dev: middleware op /models/panden-index.json (per GLB gecachet op mtime + grootte). Build: als bestand in
// dist/models. Ook los te draaien: `node scripts/lib/pandenIndexPlugin.mjs` schrijft de index naar stdout.
import fs from 'node:fs';
import path from 'node:path';
import { readGlb } from '../../src/lib/glb.js';
import { indexEntry, INDEX_VERSION } from '../../src/lib/pandenIndex.js';

const cache = new Map(); // bestand → { key, entry }

/** Index van alle GLB's die placements.json noemt, in `dir` (public/models). */
export function buildPandenIndex(dir) {
  const file = path.join(dir, 'placements.json');
  const doc = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { panden: [] };
  const glbs = {};
  for (const name of [...new Set((doc.panden ?? []).map((p) => p.glb).filter(Boolean))].sort()) {
    const f = path.join(dir, name);
    let st;
    try { st = fs.statSync(f); } catch { continue; }
    const key = `${st.mtimeMs}:${st.size}`;
    let c = cache.get(f);
    if (c?.key !== key) {
      try { c = { key, entry: indexEntry(readGlb(fs.readFileSync(f)), st.size) }; } catch (e) { console.warn('[panden-index]', name, e.message); continue; }
      cache.set(f, c);
    }
    glbs[name] = c.entry;
  }
  return { v: INDEX_VERSION, glbs };
}

export function pandenIndexPlugin({ dir = 'public/models' } = {}) {
  let outDir = 'dist';
  return {
    name: 'panden-index',
    configResolved(cfg) { outDir = cfg.build.outDir; dir = path.resolve(cfg.root, dir); },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!/\/models\/panden-index\.json(\?|$)/.test(req.url ?? '')) return next();
        try {
          const body = JSON.stringify(buildPandenIndex(dir));
          res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-cache');
          res.end(body);
        } catch (e) { res.statusCode = 500; res.end(String(e.message)); }
      });
    },
    writeBundle(opts) {
      const out = path.join(opts.dir ?? outDir, 'models');
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, 'panden-index.json'), JSON.stringify(buildPandenIndex(dir)));
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.stdout.write(JSON.stringify(buildPandenIndex(path.resolve(import.meta.dirname, '../../public/models'))));
}
