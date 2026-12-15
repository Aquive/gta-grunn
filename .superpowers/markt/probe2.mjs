import { chromium } from 'playwright';
import { GPU_ARGS } from '/Users/akif/boxes/other-projects/gta-grun/scripts/lib/browserArgs.mjs';
import {writeFileSync} from 'fs';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 800, height: 450 } });
await p.goto('http://localhost:5204/?debug=1', { timeout: 180000 });
await p.waitForFunction(()=>window.__game?.market, null, {timeout:120000});
const r = await p.evaluate(()=>{
  const g=window.__game, c=g.city;
  const near=(x,z,R)=>c.buildings.filter(b=>b.footprint&&b.footprint.some(q=>Math.hypot(q[0]-x,q[1]-z)<R)).map(b=>b.footprint);
  return {
   blds: near(110,70,60).concat(near(8,135,40)),
   trees:(c.props||[]).filter(t=>/tree/i.test(t.kind||t.type||'')).slice(0,3),
   roads: c.roads.filter(r=>r.points.some(q=>Math.hypot(q[0]-100,q[1]-70)<80||Math.hypot(q[0]-8,q[1]-135)<50)).map(r=>({g:r.group,w:r.width,pw:r.paveWidth,p:r.points})),
   propKeys: Object.keys(c.props||{}).slice(0,5), props0: Array.isArray(c.props)?c.props[0]:null,
  };
});
writeFileSync('/private/tmp/claude-501/s/probe2.json', JSON.stringify(r));
console.log(r.blds.length, r.roads.length, r.propKeys, JSON.stringify(r.props0), JSON.stringify(r.trees));
await b.close();
