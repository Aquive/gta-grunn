import { chromium } from 'playwright';
import { GPU_ARGS } from '/Users/akif/boxes/other-projects/gta-grun/scripts/lib/browserArgs.mjs';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:'+(process.env.PORT||5173)+'/' + process.argv[2], { timeout: 180000 });
await p.waitForTimeout(15000); await p.keyboard.press('Space'); await p.mouse.click(640, 360); await p.waitForTimeout(5000);
await p.screenshot({ path: process.argv[3] }); await b.close();
