import { chromium } from 'playwright';
import { GPU_ARGS } from '/Users/akif/boxes/other-projects/gta-grun/scripts/lib/browserArgs.mjs';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
await p.goto('http://localhost:5204/?debug=1', { timeout: 180000 });
await p.waitForFunction(()=>window.__game?.market, null, {timeout:120000});
const r = await p.evaluate(()=>{
  const g=window.__game, c=g.city, m=g.market, at=c.groundCover?.at;
  const cls=(x,z)=>{const o=at?.(x,z);return o?`${o.cls}/${o.mat}`:'-'};
  const tally=(pts)=>{const t={};for(const q of pts){const k=cls(q[0],q[1]);t[k]=(t[k]||0)+1}return t};
  const gmStalls=m.stalls.filter(s=>s.x>85&&s.z>28&&s.x<135&&s.z<118);
  return {hasAt:!!at, stalls:tally(m.stalls.map(s=>[s.x,s.z])), gm:tally(gmStalls.map(s=>[s.x,s.z])), spots:tally(m.spots), nspots:m.spots.length,
   cafe:cls(8.7,135.2), newsSpots:m.spots.filter(s=>Math.hypot(s[0]-8.7,s[1]-135.2)<15).map(s=>s.join(',')+':'+cls(...s))};
});
console.log(JSON.stringify(r,null,1));
await b.close();
