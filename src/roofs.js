import * as THREE from 'three';
import { BUILDINGS_FORMAT } from './lib/bag.js';
import { ROOF_COLORS, roofIndex } from './materials.js';
import { plinthFactor, roofShade, liftRoofRgb } from './lib/shading.js';

const tmp = new THREE.Color();

/**
 * Dakdriehoeken per helling-emmer (0 = steil, 1 = plat) met vertex colors: `roofColor` (luchtfoto-hex)
 * of, zonder, de helling-kleur uit ROOF_COLORS; steile vlakken ×0,85. ranges: [start, count, roofColor?].
 * Geeft per emmer een BufferGeometry of null. De bijbehorende materialen moeten vertexColors aan hebben (zie enableVertexColors).
 */
export function roofGeometriesColored(positions, ranges, buckets = 2, scale = BUILDINGS_FORMAT.scale) {
  let total = 0;
  for (const [, count] of ranges) total += count;
  const out = Array.from({ length: buckets }, () => ({ pos: new Float32Array(total), col: new Float32Array(total), n: 0 }));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [start, count, hex] of ranges) {
    for (let t = 0; t < count; t += 9) {
      a.set(positions[start + t] * scale, positions[start + t + 1] * scale, positions[start + t + 2] * scale);
      b.set(positions[start + t + 3] * scale, positions[start + t + 4] * scale, positions[start + t + 5] * scale);
      c.set(positions[start + t + 6] * scale, positions[start + t + 7] * scale, positions[start + t + 8] * scale);
      const ny = c.clone().sub(b).cross(a.clone().sub(b)).normalize().y;
      const i = roofIndex(ny), bk = out[i];
      tmp.set(hex ?? ROOF_COLORS[i]); // sRGB-hex -> lineaire werkruimte
      let rgb = [tmp.r, tmp.g, tmp.b];
      if (hex) rgb = liftRoofRgb(rgb);
      const shade = roofShade(i === 0);
      for (let k = 0; k < 3; k++) {
        const o = bk.n + k * 3;
        bk.pos[o] = [a, b, c][k].x; bk.pos[o + 1] = [a, b, c][k].y; bk.pos[o + 2] = [a, b, c][k].z;
        bk.col[o] = rgb[0] * shade; bk.col[o + 1] = rgb[1] * shade; bk.col[o + 2] = rgb[2] * shade;
      }
      bk.n += 9;
    }
  }
  return out.map((bk) => {
    if (!bk.n) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(bk.pos.slice(0, bk.n), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(bk.col.slice(0, bk.n), 3));
    geo.computeVertexNormals();
    return geo;
  });
}

const bagClones = new Map();
function cloneWithVertexColors(mat, whiteBase) {
  let c = bagClones.get(mat);
  if (!c) {
    c = mat.clone(); // de gedeelde singletons in materials.js blijven ongemoeid
    c.vertexColors = true;
    if (whiteBase) c.color.set('#ffffff');
    bagClones.set(mat, c);
  }
  return c;
}
/** Muurmateriaal (era) met vertex colors voor de gevelvoet; basiskleur blijft. */
export const bagWallMaterial = (mat) => cloneWithVertexColors(mat, false);
/** Dakmateriaal waarvan de vertex colors de kleur bepalen (basiskleur wit). */
export const bagRoofMaterial = (mat) => cloneWithVertexColors(mat, true);
/** Klonen met emissive ramen: moeten mee met de daycycle (main.js voegt ze toe aan getLitMaterials). */
export const getBagLitMaterials = () => [...bagClones.entries()].filter(([, c]) => c.emissiveMap).map(([, c]) => c);

/** Gevelvoet: voegt een `color`-attribuut toe (grijs 0,78 → 1 over de onderste 1,5 m, uit y). Geometrie blijft ongewijzigd. */
export function addPlinthColors(geo) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) col.fill(plinthFactor(pos.getY(i)), i * 3, i * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
