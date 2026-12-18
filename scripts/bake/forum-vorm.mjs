// Vorm van het Groninger Forum (docs/panden/forum.md): 3D BAG LoD2.2 (forum-3dbag.json) plus wat LiDAR niet ziet.
// Gedeeld door scripts/bake/forum.mjs en de meethulpjes (terugprojectie van foto's op de gevels).
//
// Overhang noordoostrand: 3D BAG trekt de wanden onder de dakrand loodrecht naar beneden. Op Commons 175308108
// (vanaf de Martinitoren) en 77136967 (straat aan de noordoostkant) helt de noordoostrand over: onderaan ligt de hoek
// ~9 m naar binnen, langs de oostkop (vlak 14). De noordgevel (vlak 65) knikt daardoor langs de diagonaal van de
// bovenhoek (noordoost) naar de onderhoek (west): het driehoekige deel ernaast helt over, de rest blijft loodrecht.
// Maat geschat uit het silhouet en de verspringende linkereinden van de glasbanden op 175308108.
import fs from 'node:fs';
import path from 'node:path';

export const LEAN = 9; // m, verschuiving van de onderste noordoosthoek langs de oostkop
const NE = [284.55, 28.05]; // noordoosthoek (wereld x, z), 3D BAG
const E = [288.73, 43.04]; // oosthoek
const len = Math.hypot(E[0] - NE[0], E[1] - NE[1]);
export const D14 = [(E[0] - NE[0]) / len, (E[1] - NE[1]) / len];

const near = (x, z, r = 1.2) => Math.hypot(x - NE[0], z - NE[1]) < r;

/** Gemaakte LoD: { footprint, surfaces } met de overhang; vlak 65 wordt twee driehoeken (65 loodrecht, 92 overhellend). */
export function forumLod(lean = LEAN) {
  const L = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'forum-3dbag.json'), 'utf8'));
  const move = (p) => (p[1] < 0.5 && near(p[0], p[2]) ? [p[0] + D14[0] * lean, p[1], p[2] + D14[1] * lean] : p);
  const surfaces = L.surfaces.map((s) => ({ ...s, p: s.p.map(move), h: s.h?.map((h) => h.map(move)) }));
  const s65 = surfaces[65];
  // p0 = bovenhoek NO, p1 = onderhoek NO (verschoven), p2 = onderhoek W, p3 = bovenhoek W
  const [p0, p1, p2, p3] = s65.p;
  surfaces[65] = { ...s65, p: [p0, p2, p3] };
  surfaces.push({ ...s65, p: [p0, p1, p2] });
  const footprint = L.footprint.map(([x, z]) => (near(x, z) ? [x + D14[0] * lean, z + D14[1] * lean] : [x, z]));
  return { bron: L.bron, footprint, surfaces };
}

/** Gevelgroepen voor de glasbanden: u = horizontaal langs de gevel vanaf `o` (wereld x, z), h = hoogte. */
export const GROEPEN = {
  noord: { o: [284.2, 28.1], b: [253.1, 40.6] }, // vlak 65: u = 0 bij de noordoosthoek, oplopend naar het westen
  zuid: { o: [222.8, 70.3], b: [253.7, 63.9] }, // vlak 72: u = 0 bij de zuidwesthoek, oplopend naar het oosten
};
export function groepFrame(g) {
  const { o, b } = GROEPEN[g];
  const l = Math.hypot(b[0] - o[0], b[1] - o[1]), d = [(b[0] - o[0]) / l, (b[1] - o[1]) / l];
  return { o, d, n: [-d[1], d[0]], uh: (p) => [(p[0] - o[0]) * d[0] + (p[2] - o[1]) * d[1], p[1]] };
}
