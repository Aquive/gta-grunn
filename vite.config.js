import { defineConfig } from 'vite';
import { execFile } from 'node:child_process';
import { watch } from 'node:fs';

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

export default defineConfig({
  base: './',
  plugins: process.env.VITEST ? [] : [changelogOnCommit()],
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
