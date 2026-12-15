import { chromium } from 'playwright';
import { GPU_ARGS } from '../scripts/lib/browserArgs.mjs';
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:5173/' + process.argv[2], { timeout: 180000 }); await p.waitForTimeout(20000); await p.mouse.click(640,360); await p.keyboard.down('w'); await p.waitForTimeout(800); await p.keyboard.up('w'); await p.waitForTimeout(4000);
await p.screenshot({ path: process.argv[3], timeout: 180000 }); await b.close();
