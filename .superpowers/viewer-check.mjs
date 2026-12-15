import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage(); const errs=[];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5173/tools/mapillary-viewer.html?demo=1'); await p.waitForTimeout(1500);
console.log(await p.textContent('#stats'), 'errors:', errs);
await b.close();
