// Kleurchips in de gebakken-pandenpijplijn vs Lambert/Standard, eigen camera hoog boven de stad (geen schaduw/AO-occlusie).
// Gebruik (via browserlock): node scripts/meet-kleur.mjs <poort> "?debug=1&x=120&z=125&time=12:00&clock=0&date=2026-06-23&wolken=0&sneeuw=0&kerstmarkt=0" <uit.json>
// Uitvoer: per chip alle pixels van het binnenste 70 % (zon en schaduw) + een -zon.png. Analyse: zie fix-baksteenkleur-report.md.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { GPU_ARGS } from './lib/browserArgs.mjs';
const [port, query, out] = process.argv.slice(2);
const CHIPS = { b8e: '#8e4530', bac: '#ac543b', b654: '#654339', grijs: '#808080', ak: '#563830', mt: '#968874' };
const b = await chromium.launch({ args: GPU_ARGS });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 200)); });
await p.goto(`http://localhost:${port}/${query}`, { timeout: 180000 });
await p.waitForTimeout(20000);
await p.mouse.click(640, 360); await p.keyboard.press('w');
await p.waitForFunction(() => window.__game?.camera && window.__post && window.__game.scene.userData.lucht, null, { timeout: 240000 });
await p.waitForTimeout(5000);
const res = await p.evaluate(async (CHIPS) => {
  const src = await (await fetch('/src/panden.js')).text();
  const url = src.match(/from\s+["']([^"']*three[^"']*)["']/)[1];
  const THREE = await import(url);
  const { pandMaterials } = await import('/src/panden.js');
  const { scene, renderer } = window.__game;
  const steen = pandMaterials().steen;
  const names = Object.keys(CHIPS);
  const L = scene.userData.lucht;
  const sd = L.sunDir;
  const az = new THREE.Vector3(sd.x ?? sd[0], 0, sd.z ?? sd[2]).normalize();
  const C0 = new THREE.Vector3(120, 90, 125);
  const kinds = ['lambert', 'std', 'steenVer', 'steenDicht'];
  const orients = { zon: az.clone(), schaduw: az.clone().negate() };
  const results = {};
  const cv = renderer.domElement;
  const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const x2 = c2.getContext('2d', { willReadFrequently: true });
  const S = 1.0, D = 1.1, DIST = 7;
  const shots = {};
  for (const [oname, n] of Object.entries(orients)) {
    const grp = new THREE.Group(); scene.add(grp);
    const up0 = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up0, n).normalize();
    const up = new THREE.Vector3().crossVectors(n, right).normalize();
    const cam = new THREE.PerspectiveCamera(50, cv.width / cv.height, 0.1, 2000);
    cam.position.copy(C0).addScaledVector(n, DIST); cam.up.copy(up); cam.lookAt(C0); cam.updateMatrixWorld();
    const chips = [];
    kinds.forEach((kind, ri) => names.forEach((nm, ci) => {
      const c = new THREE.Color(CHIPS[nm]); // lineair
      const g = new THREE.PlaneGeometry(S, S); const nv = g.attributes.position.count;
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: nv }, () => [c.r, c.g, c.b]).flat(), 3));
      let m;
      if (kind === 'lambert') m = new THREE.MeshLambertMaterial({ vertexColors: true });
      else if (kind === 'std') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
      else {
        m = steen;
        g.setAttribute('aRM', new THREE.Float32BufferAttribute(Array.from({ length: nv }, () => [0.92, 0, 1]).flat(), 3));
        const pos = g.attributes.position, k = kind === 'steenVer' ? 30 : 1; // Ver: patroon uitgefaded (gemiddelde)
        g.setAttribute('aFac', new THREE.Float32BufferAttribute(Array.from({ length: nv }, (_, i) => [(pos.getX(i) + ci * 3) * k, (pos.getY(i) + 5) * k]).flat(), 2));
      }
      const mesh = new THREE.Mesh(g, m);
      mesh.position.copy(C0).addScaledVector(right, (ci - (names.length - 1) / 2) * D).addScaledVector(up, (1.5 - ri) * D);
      mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n));
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
      grp.add(mesh); chips.push({ nm, kind, mesh });
    }));
    for (let i = 0; i < 4; i++) { window.__post.render(scene, cam, { night: 0, time: 0, fog: scene.fog }); await new Promise((r) => setTimeout(r, 300)); }
    window.__post.render(scene, cam, { night: 0, time: 0, fog: scene.fog });
    x2.drawImage(cv, 0, 0);
    const rt = window.__post.target;
    const outL = [];
    const half = Math.round((S * 0.35) / (2 * DIST * Math.tan(25 * Math.PI / 180)) * cv.height); // binnenste 70 %
    for (const ch of chips) {
      const v = ch.mesh.position.clone().project(cam);
      const fx = (v.x + 1) / 2, fy = (1 - v.y) / 2;
      const px = Math.round(fx * cv.width), py = Math.round(fy * cv.height);
      const d = x2.getImageData(px - half, py - half, 2 * half, 2 * half).data;
      const pix = [];
      for (let i = 0; i < d.length; i += 4) pix.push([d[i], d[i + 1], d[i + 2]]);
      let hdr = null;
      if (rt && !rt.samples) {
        const rx = Math.round(fx * rt.width), ry = Math.round((1 - fy) * rt.height);
        const buf = new Uint16Array(4 * 25);
        renderer.readRenderTargetPixels(rt, rx - 2, ry - 2, 5, 5, buf);
        hdr = [0, 0, 0]; for (let i = 0; i < buf.length; i += 4) for (let k = 0; k < 3; k++) hdr[k] += THREE.DataUtils.fromHalfFloat(buf[i + k]) / 25;
      }
      outL.push({ n: ch.nm, kind: ch.kind, hex: CHIPS[ch.nm], pix, hdr });
    }
    results[oname] = outL;
    shots[oname] = c2.toDataURL('image/png');
    scene.remove(grp);
  }
  window.__shots = shots;
  return { results, sun: L?.light, sunDir: [sd.x, sd.y, sd.z], adapt: L?.sky?.adapt, gain: L?.gain, hours: scene.userData.dayHours, date: scene.userData.sunDay?.date };
}, CHIPS);
const shots = await p.evaluate(() => window.__shots);
writeFileSync(out.replace(/\.json$/, '-zon.png'), Buffer.from(shots.zon.split(',')[1], 'base64'));
writeFileSync(out, JSON.stringify(res));
await b.close();
