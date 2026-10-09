import * as THREE from 'three';
import { GULL_COUNT, gullCenters, gullPosition, gullFrame } from './lib/gulls.js';

/** Twee vleugelstanden als canvas-textuur: 0 = vleugels omhoog, 1 = omlaag. */
function wingTexture(frame) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 32;
  const g = c.getContext('2d');
  g.strokeStyle = '#f4f4f4'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
  const tip = frame === 0 ? 5 : 27;
  g.beginPath(); g.moveTo(4, tip); g.quadraticCurveTo(20, frame === 0 ? 12 : 20, 32, 17); g.quadraticCurveTo(44, frame === 0 ? 12 : 20, 60, tip); g.stroke();
  g.fillStyle = '#d9d9d9'; g.beginPath(); g.ellipse(32, 17, 4, 3, 0, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 12 meeuwen (Sprites, 2 vleugelframes op 4 Hz) in 2 kringen van 40 m boven de Diepenring op 25 m, 6 m/s. */
export function createSeagulls(city) {
  const group = new THREE.Group();
  const mats = [0, 1].map((f) => new THREE.SpriteMaterial({ map: wingTexture(f), transparent: true, depthWrite: false }));
  const centers = gullCenters(city.water);
  const sprites = [];
  for (let i = 0; i < GULL_COUNT; i++) {
    const s = new THREE.Sprite(mats[0]);
    s.scale.set(3.2, 1.6, 1);
    sprites.push(s); group.add(s);
  }
  let t = 0;
  function place() {
    sprites.forEach((s, i) => {
      const p = gullPosition(i, t, centers);
      s.position.set(p.x, p.y, p.z);
      s.material = mats[gullFrame(i, t)];
    });
  }
  place();
  return { group, update(dt) { t += Math.max(0, dt); place(); } };
}
