// Hulpjes voor bakescripts: BAG-footprints uit public/city.json, gevels kiezen, GLB + placements.json schrijven.
import fs from 'node:fs';
import path from 'node:path';
import { unpackCity } from '../../src/lib/cityPack.js';
import { edgePlacement, PLACEMENTS_VERSION } from '../../src/lib/panden.js';
import { writeGlb } from '../../src/lib/glb.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
let city = null;

/** BAG-pand uit de stadsdata (footprint, hoogte, bouwjaar). */
export function bagPand(id) {
  city ??= unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  const b = city.buildings.find((x) => String(x.id) === String(id));
  if (!b) throw new Error(`BAG-pand ${id} niet in public/city.json`);
  return b;
}

/**
 * Footprintzijde van pand `id` die het best past bij de punten a en b (benadering, ± 1 m): geeft de exacte
 * hoeken en de plaatsing (anker, richting, breedte) terug. Zo komen de maten uit de BAG, niet uit het script.
 */
export function gevel(id, a, b) {
  const fp = bagPand(id).footprint;
  // dichtstbijzijnde footprinthoeken bij a en b: een getrapte BAG-gevel (stukjes van cm's) wordt één rechte lijn
  const near = (p) => fp.reduce((best, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best), fp[0]);
  const s = near(a), t = near(b);
  const d = Math.hypot(s[0] - a[0], s[1] - a[1]) + Math.hypot(t[0] - b[0], t[1] - b[1]);
  if (d > 3 || s === t) throw new Error(`pand ${id}: geen gevel bij ${a} → ${b} (afwijking ${d.toFixed(1)} m)`);
  const best = { s, t };
  const pl = edgePlacement(best.s, best.t, fp);
  // links/rechts gezien vanaf de straat: a = linkerhoek (model-x = −breedte/2), b = rechterhoek
  const toRight = (best.t[0] - best.s[0]) * pl.rechts[0] + (best.t[1] - best.s[1]) * pl.rechts[1] > 0;
  return { links: toRight ? best.s : best.t, rechtsHoek: toRight ? best.t : best.s, ...pl };
}

/**
 * GLB schrijven naar public/models/<naam>.glb en de delen van dit pand in public/models/placements.json zetten
 * (andere panden blijven staan). `delen` = [{ knoop, bag, gevel }].
 */
export function save(naam, kit, delen, { bag = [], bron = '' } = {}) {
  const dir = path.join(ROOT, 'public/models');
  fs.mkdirSync(dir, { recursive: true });
  const glb = writeGlb(kit.build());
  fs.writeFileSync(path.join(dir, `${naam}.glb`), glb);
  const file = path.join(dir, 'placements.json');
  const doc = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: PLACEMENTS_VERSION, panden: [] };
  doc.panden = doc.panden.filter((p) => p.naam !== naam);
  doc.panden.push({
    naam, glb: `${naam}.glb`, bron,
    bag: [...new Set([...bag, ...delen.map((d) => d.bag)])],
    delen: delen.map((d) => ({ knoop: d.knoop, bag: d.bag, anker: d.gevel.anker, richting: d.gevel.richting, breedte: d.gevel.breedte })),
  });
  doc.panden.sort((a, b) => a.naam.localeCompare(b.naam));
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
  const s = kit.stats();
  console.log(`${naam}: ${s.tris} driehoeken, ${(glb.length / 1024).toFixed(0)} kB →`, Object.entries(s.perMaterial).map(([k, v]) => `${k} ${v}`).join(', '));
  return { bytes: glb.length, ...s };
}
