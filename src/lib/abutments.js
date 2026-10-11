// Landhoofden en brugplaat per brug (pure functies, geen three).
// OSM mapt een brug vaak in losse stukken (rijbaan, stoepen, fietspaden, en langs de as nog eens opgeknipt: Herebrug
// 7 stukken). Per stuk een plaat en twee landhoofden op ±(L/2 − 2) gaf blokken midden in het water en dubbele,
// overlappende platen. Hier: per groep (lib/ramps.js groupBridges) één plaat over de hele omhullende en landhoofden
// precies waar de hartlijn van de brug de oever kruist (overgang land ↔ water), met een pijler midden in lange
// overspanningen. Groepen met niet-evenwijdige stukken (kruising op een brug) vallen terug op het oude per-stuk-model.

import { groupBridges } from './ramps.js';

const PARALLEL = 0.2; // max. |sin(Δrot)| tussen stukken van één groep (≈ 11°)
const STEP = 0.25; // bemonstering langs de hartlijn (m)

/**
 * Per brug: { members: [i], rot, slab: { x, z, len, wid }, shores: [{ x, z, a, dir }], piers: [{ x, z, a }],
 * width, s0, s1 } of { members, fallback: true }. a = positie langs de as, dir = +1 als het land aan de +a-kant
 * ligt (de muur kijkt dan naar −a, het water in). inWater(x, z) → bool.
 */
export function bridgeSupports(bridges, inWater, { pierSpan = 16 } = {}) {
  const group = groupBridges(bridges);
  const byGroup = new Map();
  group.forEach((g, i) => (byGroup.get(g) ?? byGroup.set(g, []).get(g)).push(i));
  const out = [];
  for (const members of byGroup.values()) {
    const main = members.reduce((b, i) => (bridges[i].length * bridges[i].width > bridges[b].length * bridges[b].width ? i : b), members[0]);
    const rot = bridges[main].rot, c = Math.cos(rot), s = Math.sin(rot);
    if (members.some((i) => Math.abs(Math.sin(bridges[i].rot - rot)) > PARALLEL)) { out.push({ members, fallback: true }); continue; }
    const ox = bridges[main].x, oz = bridges[main].z;
    let a0 = Infinity, a1 = -Infinity, s0 = Infinity, s1 = -Infinity;
    for (const i of members) {
      const br = bridges[i], bc = Math.cos(br.rot), bs = Math.sin(br.rot);
      for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const x = br.x + (u * br.length / 2) * bc - (v * br.width / 2) * bs, z = br.z + (u * br.length / 2) * bs + (v * br.width / 2) * bc;
        const a = (x - ox) * c + (z - oz) * s, b = -(x - ox) * s + (z - oz) * c;
        a0 = Math.min(a0, a); a1 = Math.max(a1, a); s0 = Math.min(s0, b); s1 = Math.max(s1, b);
      }
    }
    const sm = (s0 + s1) / 2;
    const at = (a, b = sm) => [ox + a * c - b * s, oz + a * s + b * c];
    // overgangen land ↔ water langs de hartlijn (en twee evenwijdige lijnen: smalle kribben/steigers niet meetellen)
    const wet = (a) => { let n = 0; for (const b of [sm, s0 + 0.3, s1 - 0.3]) if (inWater(...at(a, b))) n++; return n >= 2; };
    const shores = [], wetRuns = [];
    let prev = wet(a0), runStart = prev ? a0 : null;
    for (let a = a0 + STEP; a <= a1 + 1e-9; a += STEP) {
      const w = wet(a);
      if (w !== prev) {
        const t = a - STEP / 2;
        shores.push({ a: t, dir: w ? -1 : 1 }); // water begint (land aan de −a-kant) of houdt op (land aan de +a-kant)
        if (w) runStart = t; else if (runStart !== null) { wetRuns.push([runStart, t]); runStart = null; }
      }
      prev = w;
    }
    if (!shores.length) { out.push({ members, fallback: true }); continue; }
    const piers = wetRuns.filter(([p, q]) => q - p > pierSpan).map(([p, q]) => ({ a: (p + q) / 2 }));
    const [sx, sz] = at((a0 + a1) / 2);
    out.push({
      members, rot, s0, s1, width: s1 - s0,
      slab: { x: sx, z: sz, len: a1 - a0, wid: s1 - s0 },
      shores: shores.map((h) => { const [x, z] = at(h.a); return { ...h, x, z }; }),
      piers: piers.map((p) => { const [x, z] = at(p.a); return { ...p, x, z }; }),
      at,
    });
  }
  return out;
}
