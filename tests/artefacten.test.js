import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// Bewakers tegen renderartefacten bij het lopen (fix-artefacten-report.md).
const SRC = join(__dirname, '..', 'src');
const files = readdirSync(SRC).filter((f) => f.endsWith('.js'));
const read = (f) => readFileSync(join(SRC, f), 'utf8');

describe('alpha-test met alpha-to-coverage', () => {
  // Ondoorzichtige materialen met alphaTest knipperen op hun randen (letters, bladeren, borden) zodra de camera beweegt.
  // Met MSAA (kwaliteit hoog) maakt alphaToCoverage die randen zacht; zonder MSAA is het gelijk aan een gewone alphaTest.
  // Uitzonderingen: transparante materialen (die mengen al) en dieptematerialen/bakpasses.
  const ALLOW = new Set(['treeImpostor.js:leafMat']);
  it('elk ondoorzichtig materiaal met alphaTest ≥ 0,1 heeft alphaToCoverage', () => {
    const missing = [];
    for (const f of files) {
      for (const line of read(f).split('\n')) {
        const m = line.match(/new THREE\.(Mesh\w+Material)\(\{([^}]*alphaTest:\s*([\d.]+)[^}]*)\}/);
        if (!m || m[1] === 'MeshDepthMaterial' || m[1] === 'MeshDistanceMaterial') continue;
        if (+m[3] < 0.1 || /transparent:\s*true/.test(m[2])) continue;
        const name = line.match(/const (\w+)\s*=/)?.[1] ?? '?';
        if (ALLOW.has(`${f}:${name}`)) continue;
        if (!/alphaToCoverage/.test(m[2])) missing.push(`${f}:${name}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
