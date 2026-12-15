import { chromium } from 'playwright';
import { GPU_ARGS } from '/Users/akif/boxes/other-projects/gta-grun/scripts/lib/browserArgs.mjs';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
await p.goto('http://localhost:5204/?debug=1', { timeout: 180000 });
await p.waitForFunction(()=>window.__game?.market, null, {timeout:120000});
const r = await p.evaluate(()=>{
  const g=window.__game, m=g.market;
  return {stalls:m.stalls.map(s=>[+s.x.toFixed(1),+s.z.toFixed(1),+s.rot.toFixed(2)]), spots:m.spots.map(s=>s.map(v=>+v.toFixed(1))), sets:m.terraces.sets.length};
});
import {writeFileSync} from 'fs'; writeFileSync(process.argv[2], JSON.stringify(r));
console.log(r.stalls.length, r.spots.length, r.sets);
await b.close();
