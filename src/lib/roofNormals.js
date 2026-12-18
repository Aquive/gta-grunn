// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/roofNormals.ts, aangepast voor GTA Grunn
// Letterlijke port (TS → JS). Bij ons zijn de posities Float32 in meters (stride 4, vierde waarde ongebruikt) in plaats
// van Int16; de rekenregels zijn dezelfde. Aansluiting op de 3D BAG-daken: src/lib/roofRelief.js.

/** Area-weighted lighting normals for ordinary surveyed roofs. The bake splits
 * eaves from walls, so vertical facades never contribute to a roof vertex. */
export function roofNormals(position, material, index) {
  let sums;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 4, b = index[i + 1] * 4, c = index[i + 2] * 4;
    if (material[a + 3] !== 32) continue;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
    const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (ny <= 0) continue;
    sums ??= new Float32Array(position.length);
    for (let j = i; j < i + 3; j++) {
      const offset = index[j] * 4;
      sums[offset] += nx;
      sums[offset + 1] += ny;
      sums[offset + 2] += nz;
    }
  }
  if (!sums) return;
  // Four signed bytes keep each attribute aligned in WebGL's backend formats.
  const normal = new Int8Array(position.length);
  for (let i = 0; i < sums.length; i += 4) {
    if (!sums[i + 1]) continue;
    const scale = 127 / Math.hypot(sums[i], sums[i + 1], sums[i + 2]);
    normal[i] = Math.round(sums[i] * scale);
    normal[i + 1] = Math.round(sums[i + 1] * scale);
    normal[i + 2] = Math.round(sums[i + 2] * scale);
  }
  return normal;
}

/** Materiaalcode van een gewoon (gemeten) dakvlak in leuven.site; roofNormals middelt alleen deze driehoeken. */
export const ROOF_MATERIAL = 32;
