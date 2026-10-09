import * as THREE from 'three';
import { plinthFactor } from './lib/shading.js';

/**
 * Gevelvoet: vermenigvuldigt het `color`-attribuut (per-pand wallTint) met plinthFactor(y): 0,78 onderaan → 1 op 1,5 m.
 * Geen extra geometrie; zonder bestaand color-attribuut wordt het een grijs attribuut.
 */
export function addPlinthColors(geo) {
  const pos = geo.attributes.position;
  let col = geo.attributes.color;
  if (!col) { col = new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3); geo.setAttribute('color', col); }
  for (let i = 0; i < pos.count; i++) {
    const f = plinthFactor(pos.getY(i));
    col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
  }
  return geo;
}
