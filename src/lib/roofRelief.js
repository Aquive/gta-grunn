// Dakreliëf-normalen voor de 3D BAG-daken (LoD 2.2): koppelt onze losse (niet-geïndexeerde) dakdriehoeken aan
// roofNormals uit leuven.site (src/lib/roofNormals.js, MIT). Puur, zonder three.
//
// Leuven middelt alle aansluitende dakvlakken; bij ons blijven nok, kil en knik scherp: hoekpunten worden alleen
// gedeeld tussen vlakken waarvan de normalen minder dan `crease` graden verschillen (standaard CREASE). Zo worden
// bijna-gelijke facetten (3D BAG splitst een dakvlak vaak in licht verschillende stukken, gebogen daken in stroken)
// één glad vlak, terwijl een zadeldak zijn nok houdt. crease ≥ 180 = Leuvens gedrag (alles middelen).
import { roofNormals, ROOF_MATERIAL } from './roofNormals.js';

export const CREASE = 30; // graden
const Q = 100; // lassen op 1 cm

/**
 * pos: Float32Array met losse driehoeken (x,y,z per hoekpunt, 9 per driehoek). Geeft een Float32Array met normalen
 * (3 per hoekpunt): gemiddeld waar roofNormals iets oplevert, anders de vlakke normaal van de driehoek.
 */
export function roofReliefNormals(pos, { crease = CREASE } = {}) {
  const nv = pos.length / 3;
  const out = new Float32Array(pos.length);
  if (!nv) return out;
  const cosC = crease >= 180 ? -2 : Math.cos((crease * Math.PI) / 180);
  // vlakke normaal per driehoek (ook als terugval)
  for (let t = 0; t < pos.length; t += 9) {
    const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2];
    const vx = pos[t + 6] - pos[t], vy = pos[t + 7] - pos[t + 1], vz = pos[t + 8] - pos[t + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (let k = 0; k < 9; k += 3) { out[t + k] = nx; out[t + k + 1] = ny; out[t + k + 2] = nz; }
  }
  // lassen: zelfde plek (1 cm) én normaal binnen de knikhoek → één index
  const index = new Uint32Array(nv);
  const buckets = new Map();
  const uniq = []; // x, y, z per uniek hoekpunt
  const seed = []; // normaal van het eerste vlak per uniek hoekpunt
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const key = Math.round(x * Q) * 4194304 + Math.round(z * Q);
    const nx = out[v * 3], ny = out[v * 3 + 1], nz = out[v * 3 + 2];
    let list = buckets.get(key), hit = -1;
    if (list) {
      for (const u of list) {
        if (Math.abs(uniq[u * 3 + 1] - y) > 1 / Q) continue;
        if (seed[u * 3] * nx + seed[u * 3 + 1] * ny + seed[u * 3 + 2] * nz < cosC) continue;
        hit = u; break;
      }
    } else buckets.set(key, (list = []));
    if (hit < 0) {
      hit = uniq.length / 3;
      uniq.push(x, y, z); seed.push(nx, ny, nz);
      list.push(hit);
    }
    index[v] = hit;
  }
  const n = uniq.length / 3;
  const position = new Float32Array(n * 4), material = new Uint8Array(n * 4);
  for (let u = 0; u < n; u++) {
    position[u * 4] = uniq[u * 3]; position[u * 4 + 1] = uniq[u * 3 + 1]; position[u * 4 + 2] = uniq[u * 3 + 2];
    material[u * 4 + 3] = ROOF_MATERIAL;
  }
  const normal = roofNormals(position, material, index);
  if (!normal) return out;
  for (let v = 0; v < nv; v++) {
    const o = index[v] * 4;
    if (!normal[o + 1]) continue; // geen dakvlak naar boven: vlakke normaal houden
    const nx = normal[o], ny = normal[o + 1], nz = normal[o + 2];
    const l = Math.hypot(nx, ny, nz);
    out[v * 3] = nx / l; out[v * 3 + 1] = ny / l; out[v * 3 + 2] = nz / l;
  }
  return out;
}
