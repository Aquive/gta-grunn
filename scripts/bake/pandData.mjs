// Proces naar leuven.site (github.com/bart6114/leuven.site: één bake-script per pand → GLB, plaatsing, foto-vergelijking);
// MIT-licentie, Copyright (c) 2026 Living Boston contributors. Zie docs/panden.md.
// Hulpjes voor bakescripts: BAG-footprints uit public/city.json, gevels kiezen, GLB + placements.json schrijven.
import fs from 'node:fs';
import path from 'node:path';
import { unpackCity } from '../../src/lib/cityPack.js';
import { edgePlacement, PLACEMENTS_VERSION } from '../../src/lib/panden.js';
import { writeGlb } from '../../src/lib/glb.js';
import { MeshoptEncoder } from 'meshoptimizer'; // MIT; GLB's gecomprimeerd (src/lib/glb.js writeGlbCompressed)

await MeshoptEncoder.ready;

const ROOT = path.resolve(import.meta.dirname, '../..');
let city = null;

/** BAG-pand uit de stadsdata (footprint, hoogte, bouwjaar). */
export function bagPand(id) {
  city ??= unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
  let b = city.buildings.find((x) => String(x.id) === String(id));
  if (!b) { // buiten de kern: de tegels (city-w*/s*/h*.json: Hoogkerk, Paterswolde, Hereweg)
    for (const f of fs.readdirSync(path.join(ROOT, 'public')).filter((n) => /^city-[wsh]\d+\.json$/.test(n))) {
      tegels[f] ??= unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public', f), 'utf8')));
      b = tegels[f].buildings.find((x) => String(x.id) === String(id));
      if (b) break;
    }
  }
  if (!b) throw new Error(`BAG-pand ${id} niet in public/city.json of de tegels`);
  return b;
}
const tegels = {};

/** Hoogste uitsteek (m) die de uitsteek van een getrapte gevel mag krijgen: een niet-convexe BAG-footprint heeft vleugels die ver buiten de gevellijn steken (poststraat-1: 13 m). */
export const MAX_UITSTEEK = 1;

/**
 * Hoe ver steken footprinthoeken binnen de gevelbreedte buiten de rechte gevellijn uit (naar buiten, in m), gecapt op
 * MAX_UITSTEEK. `links` = linkerhoek, `pl` = { rechts, normaal, breedte } van edgePlacement.
 */
export function gevelUitsteek(fp, links, pl, max = MAX_UITSTEEK) {
  let uit = 0;
  for (const q of fp) {
    const dx = q[0] - links[0], dz = q[1] - links[1], u = dx * pl.rechts[0] + dz * pl.rechts[1];
    if (u > 0.05 && u < pl.breedte - 0.05) uit = Math.max(uit, dx * pl.normaal[0] + dz * pl.normaal[1]);
  }
  return Math.min(uit, max);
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
  const links = toRight ? best.s : best.t, rechtsHoek = toRight ? best.t : best.s;
  // getrapte gevel: hoe ver steken footprinthoeken binnen de breedte buiten de rechte lijn uit? Zo ver schuift het
  // model naar buiten (+2 cm), anders prikt de BAG-schil door de ramen heen.
  const uit = gevelUitsteek(fp, links, pl);
  const off = Math.max(uit + 0.02, 0.12); // minstens 12 cm: de schilgevel ligt niet overal precies op de BAG-lijn
  const anker = [pl.anker[0] + pl.normaal[0] * off, pl.anker[1] + pl.normaal[1] * off];
  return { links, rechtsHoek, ...pl, anker, uit: off };
}

/**
 * GLB schrijven naar public/models/<naam>.glb en de delen van dit pand in public/models/placements.json zetten
 * (andere panden blijven staan). `delen` = [{ knoop, bag, gevel }]. De GLB is gecomprimeerd (meshopt + quantize,
 * ~5× kleiner; src/lib/glb.js leest oude en nieuwe); `GLB_RAW=1` schrijft hem ongecomprimeerd (debuggen).
 */
export function save(naam, kit, delen, { bag = [], bron = '', dakKleur = null, append = false } = {}) {
  const dir = path.join(ROOT, 'public/models');
  fs.mkdirSync(dir, { recursive: true });
  const glb = writeGlb(kit.build(), process.env.GLB_RAW === '1' ? {} : { encoder: MeshoptEncoder });
  fs.writeFileSync(path.join(dir, `${naam}.glb`), glb);
  const file = path.join(dir, 'placements.json');
  const doc = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: PLACEMENTS_VERSION, panden: [] };
  // append: bestaande plaats behouden (of achteraan zetten) en niet hersorteren, zodat parallelle agents geen volgorde-conflicten krijgen
  const at = doc.panden.findIndex((p) => p.naam === naam);
  if (!append || at < 0) doc.panden = doc.panden.filter((p) => p.naam !== naam);
  const entry = {
    naam, glb: `${naam}.glb`, bron, ...(dakKleur ? { dakKleur } : {}),
    bag: [...new Set([...bag, ...delen.map((d) => d.bag)])],
    delen: delen.map((d) => ({ knoop: d.knoop, bag: d.bag, anker: d.gevel.anker, richting: d.gevel.richting, breedte: d.gevel.breedte, ...(d.schil !== undefined ? { schil: d.schil } : {}) })),
  };
  if (append && at >= 0) doc.panden[at] = entry; else doc.panden.push(entry);
  if (!append) doc.panden.sort((a, b) => a.naam.localeCompare(b.naam));
  fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
  const s = kit.stats();
  console.log(`${naam}: ${s.tris} driehoeken, ${(glb.length / 1024).toFixed(0)} kB →`, Object.entries(s.perMaterial).map(([k, v]) => `${k} ${v}`).join(', '));
  return { bytes: glb.length, ...s };
}
