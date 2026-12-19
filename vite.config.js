import { defineConfig } from 'vite';
import { execFile } from 'node:child_process';
import { watch, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { noteLine, addToInbox } from './src/lib/devNotes.js';
import { pandenIndexPlugin } from './scripts/lib/pandenIndexPlugin.mjs';

// Houdt public/changelog.json bij tijdens `npm run dev`: na elke commit/merge (HEAD-wijziging
// in .git) wordt de generator opnieuw gedraaid, zodat "Wat is nieuw" altijd actueel is.
function changelogOnCommit() {
  return {
    name: 'changelog-on-commit',
    apply: 'serve',
    configureServer() {
      let timer = null;
      const run = () => { clearTimeout(timer); timer = setTimeout(() => execFile('node', ['scripts/build-changelog.mjs'], () => {}), 500); };
      try { watch('.git', { recursive: false }, (_, f) => { if (f === 'HEAD' || f === 'ORIG_HEAD' || f === 'logs') run(); }); } catch { /* geen git */ }
      try { watch('.git/logs', { recursive: false }, run); } catch { /* geen logs */ }
      run();
    },
  };
}

// Meldtoets F8 in het spel (src/devNotes.js): POST /__note → regel in de Inbox van docs/backlog.md + foto in
// .superpowers/notes/. Alleen de dev-server; schrijft alleen deze twee plekken.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const LOCAL_URL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/\?[\w=&%.:-]*$/;
function notesEndpoint() {
  return {
    name: 'dev-notes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__note', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        // alleen het spel zelf: same-origin localhost + JSON (dwingt een CORS-preflight af voor andere sites)
        const origin = req.headers.origin;
        if ((origin && !LOCAL_ORIGIN.test(origin)) || !String(req.headers['content-type'] ?? '').startsWith('application/json')) {
          res.statusCode = 403; res.end(); return;
        }
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 8e6) req.destroy(); });
        req.on('end', () => {
          try {
            const n = JSON.parse(body);
            const d = new Date(), pad = (v) => String(v).padStart(2, '0');
            const at = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
            let photo = null;
            const img = typeof n.png === 'string' ? Buffer.from(n.png, 'base64') : null;
            if (img && img[0] === 0xff && img[1] === 0xd8) { // alleen JPEG
              mkdirSync('.superpowers/notes', { recursive: true });
              photo = `.superpowers/notes/${at.replace(/[ :]/g, '-')}-${pad(d.getSeconds())}.jpg`;
              writeFileSync(photo, img);
            }
            const file = 'docs/backlog.md';
            writeFileSync(file, addToInbox(readFileSync(file, 'utf8'), noteLine({ text: String(n.text ?? '').slice(0, 2000), url: LOCAL_URL.test(String(n.url ?? '')) ? String(n.url).slice(0, 300) : '(geen url)', at, photo, foot: !!n.foot })));
            res.statusCode = 200; res.end('ok');
          } catch (e) { res.statusCode = 400; res.end(String(e.message)); }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: process.env.VITEST ? [] : [changelogOnCommit(), notesEndpoint(), pandenIndexPlugin()], // panden-index.json uit de GLB's (lib/pandenIndex.js)
  // dynamisch geladen loaders vooraf optimaliseren (anders 504 'Outdated Optimize Dep' bij de eerste vlucht; src/paraglider.js)
  optimizeDeps: { include: ['three/addons/loaders/GLTFLoader.js', 'three/addons/loaders/FBXLoader.js'] },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Zware echte-kaart-tests duren onder machinebelasting (parallelle agents, load > 50) 10-20x langer dan los;
    // de standaard 5 s gaf dan wisselende time-outs. Ruime marge, geen asserts verzwakt.
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
