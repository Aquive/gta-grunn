// Vrije spawnplek: een spawn-URL (of dev-stand) die in een gebouw, op een prop of vlak bij een geparkeerde/rijdende
// auto uitkomt, schuift naar de dichtstbijzijnde vrije plek. Anders duwt de botsing de auto de eerste frames weg en
// klemt de volgcamera (lib/camClip.js) in de gevel of tegen een autodak (bv. ?x=-10&z=69 op de Grote Markt).
// Pure logica; main.js geeft de wereld mee (statische botsing, auto's in de buurt).

/**
 * @param {{x:number,z:number,heading:number}} spawn
 * @param {{ blocked(x,z,heading):boolean, others?: {x:number,z:number}[], clearR?: number, behind?: (x,z,heading)=>boolean,
 *   backDist?: number, maxR?: number, step?: number }} o
 *   `blocked`: staat de auto daar tegen een statisch botsvlak; `others`: auto's (geparkeerd/verkeer) die ≥ `clearR` m
 *   van de plek moeten blijven; `behind`: is het punt `backDist` m achter de auto vrij (ruimte voor de camera) — voorkeur,
 *   geen eis. Geeft {x,z,moved} terug (heading blijft).
 */
export function findFreeSpawn(spawn, { blocked, others = [], clearR = 6, behind = null, backDist = 8, maxR = 60, step = 1.5 }) {
  const { x, z, heading } = spawn;
  const ok = (px, pz) => !blocked(px, pz, heading) && !others.some((o) => (o.x - px) ** 2 + (o.z - pz) ** 2 < clearR * clearR);
  const camOk = (px, pz) => !behind || behind(px - Math.sin(heading) * backDist, pz + Math.cos(heading) * backDist, heading);
  if (ok(x, z) && camOk(x, z)) return { x, z, moved: false };
  let fallback = null, fallbackR = 0;
  for (let r = step; r <= maxR; r += step) {
    if (fallback && r > fallbackR + 6) break; // geen camera-ruimte binnen 6 m van de dichtstbijzijnde vrije plek: neem die
    const n = Math.max(8, Math.round((2 * Math.PI * r) / step));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!ok(px, pz)) continue;
      if (camOk(px, pz)) return { x: px, z: pz, moved: true };
      if (!fallback) { fallback = { x: px, z: pz, moved: true }; fallbackR = r; }
    }
  }
  return fallback ?? { x, z, moved: false };
}
