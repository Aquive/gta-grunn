// Prioritering van panden en straten voor het nabouwen (uitleg: docs/panden-prioriteit.md).
//   node scripts/prioriteer-panden.mjs [--commons] [--no-doc]
//     → .cache/prioriteit/plakken.json  { plakken: [...], iconen: [...], straten: [...], wachtOpFoto: [...], meta }
//     → docs/panden-prioriteit.md       (tenzij --no-doc)
// --commons haalt de Commons-foto's rond de binnenstad op (geosearch-raster, 1 verzoek/s, cache in
// .cache/prioriteit/commons.json); zonder de vlag wordt de cache gebruikt (ontbreekt die: geen Commons-telling).
// Puur rekenwerk staat in src/lib/pandPrioriteit.js (getest in tests/pandPrioriteit.test.js).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { unpackCity } from '../src/lib/cityPack.js';
import { inDiepenring, DIEPENRING } from '../src/lib/diepenring.js';
import { createRoadIndex } from '../src/lib/nearestRoad.js';
import { centroid, pointInPolygon } from '../src/lib/polygon.js';
import { selectGroteMarktBuildings } from '../src/facades-grotemarkt.js';
import { matchPointsToBuildings, parseOsmNodes, addressLabel, streetSlug } from '../src/lib/streetRefIndex.js';
import { project } from '../src/lib/coords.js';
import { unproject } from '../src/lib/mapillaryMatch.js';
import {
  GEWICHT, STRAAT, MIN_BEELD_SCORE, ringArea, distToPolyline, distToPolygon, pandScore, isIcoon, heeftFoto,
  wijsStraten, isHoek, volgordeOpAs, straatScore, knipPlakken, plakSlug,
} from '../src/lib/pandPrioriteit.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.cache/prioriteit');
const MIN_OPP = 25; // m²: kleinere bouwwerken (schuurtjes, trafo's) tellen niet mee, tenzij monument
const ICOON_BUFFER = 300; // m buiten de Diepenring waarbinnen iconen (Sint-Jozef) nog meetellen
const pk = process.argv.includes('--commons');
const noDoc = process.argv.includes('--no-doc');
const r1 = (v) => Math.round(v * 10) / 10;

// ---------- Commons (geosearch-raster, gecached) ----------
const UA = 'GTA-Grunn-prioriteit/0.1 (hobbyproject; geen persoonsgegevens)';
let lastReq = 0;
async function commonsApi(params) {
  for (let attempt = 0; ; attempt++) {
    const wait = lastReq + 1000 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastReq = Date.now();
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && attempt < 5) { await new Promise((res) => setTimeout(res, (Number(r.headers.get('retry-after')) || 5 * 2 ** attempt) * 1000)); continue; }
    throw new Error(`Commons HTTP ${r.status}`);
  }
}
const FOTO_EXT = /\.(jpe?g|png|tiff?)$/i;
const GEEN_FOTO = /(plattegrond|kaart|map\b|wapen|logo|vlag|flag|diagram|schets|tekening|situatie)/i;

async function haalCommons() {
  const file = path.join(OUT, 'commons.json');
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { cells: {}, files: {} };
  if (!pk) return old;
  const xs = DIEPENRING.map((p) => p[0]), zs = DIEPENRING.map((p) => p[1]);
  const step = 85, rad = 60;
  const cells = [];
  for (let x = Math.min(...xs) - 20; x <= Math.max(...xs) + 20; x += step) for (let z = Math.min(...zs) - 20; z <= Math.max(...zs) + 20; z += step) {
    if (distToPolygon([x, z], DIEPENRING) <= 40) cells.push([Math.round(x), Math.round(z)]);
  }
  console.log(`Commons: ${cells.length} rastercellen (${cells.filter(([x, z]) => !old.cells[`${x},${z}`]).length} nog te halen)`);
  const t0 = Date.now();
  for (const [x, z] of cells) {
    const key = `${x},${z}`;
    if (old.cells[key]) continue;
    if (Date.now() - t0 > 12 * 60 * 1000) { console.warn('Commons: tijdsbudget op, rest blijft leeg (opnieuw draaien vult aan)'); break; }
    const { lat, lon } = unproject(x, z);
    try {
      const body = await commonsApi({ action: 'query', list: 'geosearch', gscoord: `${lat}|${lon}`, gsradius: String(rad), gslimit: '500', gsnamespace: '6' });
      const hits = body.query?.geosearch ?? [];
      old.cells[key] = hits.length;
      for (const h of hits) if (FOTO_EXT.test(h.title) && !GEEN_FOTO.test(h.title)) {
        const p = project(h.lat, h.lon);
        old.files[h.pageid] = { t: h.title.replace(/^File:/, ''), x: r1(p.x), z: r1(p.z) };
      }
    } catch (e) { console.warn(`Commons ${key}: ${e.message}`); }
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(old));
  console.log(`Commons: ${Object.keys(old.files).length} foto's in cache`);
  return old;
}

// ---------- data laden ----------
const city = unpackCity(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/city.json'), 'utf8')));
const sel = JSON.parse(fs.readFileSync(path.join(ROOT, '.cache/mapillary/select-diepenring.json'), 'utf8'));
const wikidata = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/wikidata.json'), 'utf8')).items;
const placements = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/models/placements.json'), 'utf8')).panden;
const commons = await haalCommons();

const klaarIds = new Set();
for (const p of placements) { for (const id of p.bag ?? []) klaarIds.add(String(id)); for (const d of p.delen ?? []) if (d.bag) klaarIds.add(String(d.bag)); }

const buildings = city.buildings.filter((b) => Array.isArray(b.footprint) && b.footprint.length > 3);
const cen = new Map(buildings.map((b) => [String(b.id), centroid(b.footprint)]));
const inRing = (b) => inDiepenring(...cen.get(String(b.id)));
const nearRing = (b) => distToPolygon(cen.get(String(b.id)), DIEPENRING) <= ICOON_BUFFER;

// Landmark-footprints (hand getekend) overlappen soms een BAG-pand: het BAG-pand gaat op in de landmark (één entry, beide id's)
const opgenomen = new Map(); // landmark-id → [BAG-id's]
const isOpgenomen = new Set();
for (const L of buildings.filter((b) => b.landmark)) {
  for (const B of buildings) {
    if (B === L || B.landmark) continue;
    if (pointInPolygon(cen.get(String(B.id)), L.footprint) || pointInPolygon(cen.get(String(L.id)), B.footprint)) {
      if (!opgenomen.has(String(L.id))) opgenomen.set(String(L.id), []);
      opgenomen.get(String(L.id)).push(String(B.id)); isOpgenomen.add(String(B.id));
    }
  }
}
const bagById = new Map(buildings.map((b) => [String(b.id), b]));

// ---------- Wikidata en OSM-adressen aan panden ----------
const wdBy = new Map(); // pandId → item (hoogste gewicht)
const byRijks = new Map(buildings.filter((b) => b.monument?.nr).map((b) => [String(b.monument.nr), b]));
const pool = buildings.filter(nearRing);
const wdPunten = wikidata.filter((i) => Number.isFinite(i.x));
const wdMatch = matchPointsToBuildings(wdPunten.filter((i) => !['beeld', 'plein', 'brug', 'park'].includes(i.c)), pool, 6);
for (const [id, items] of wdMatch) wdBy.set(id, items.sort((a, b) => (b.s ?? 0) - (a.s ?? 0))[0]);
for (const i of wikidata) if (i.r && byRijks.has(String(i.r))) { const id = String(byRijks.get(String(i.r)).id); const cur = wdBy.get(id); if (!cur || (i.s ?? 0) > (cur.s ?? 0)) wdBy.set(id, i); }

const osmNodes = [];
const osmDir = path.join(ROOT, '.cache/osm');
if (fs.existsSync(osmDir)) for (const f of fs.readdirSync(osmDir).filter((n) => n.endsWith('.osm'))) osmNodes.push(...parseOsmNodes(fs.readFileSync(path.join(osmDir, f), 'utf8')));
const seenNode = new Set();
const osmPts = osmNodes.filter((n) => { const k = `${n.lat},${n.lon}`; if (seenNode.has(k)) return false; seenNode.add(k); return true; }).map((n) => ({ ...project(n.lat, n.lon), tags: n.tags }));
const ringPool = buildings.filter(inRing);
const osmBy = matchPointsToBuildings(osmPts.filter((p) => p.tags['addr:housenumber']), ringPool, 3);
const osmNaamBy = matchPointsToBuildings(osmPts.filter((p) => p.tags.name), ringPool, 3);

// ---------- wegen, water, pleinen, iconen ----------
const roadIndex = createRoadIndex((city.roads ?? []).filter((r) => r.group !== 'rail'));
const wegenPerNaam = new Map();
for (const r of city.roads) if (r.name && r.group !== 'rail') { if (!wegenPerNaam.has(r.name)) wegenPerNaam.set(r.name, []); wegenPerNaam.get(r.name).push(r); }
const pedWegen = city.roads.filter((r) => r.group === 'pedestrian');
const fietsWegen = city.roads.filter((r) => r.group === 'cycleway');
const busLijnen = city.busRoutes.map((b) => b.points);
const plazas = (city.plazas ?? []).filter((p) => p.name).flatMap((p) => (p.polygon ? [{ name: p.name, polygon: p.polygon }] : (p.polygons ?? []).map((polygon) => ({ name: p.name, polygon }))));
const wateren = city.water.map((w) => (w.line ? { line: w.line, marge: (w.width ?? 6) / 2 + 12 } : { poly: w.polygon, marge: 12 })).filter((w) => w.line || w.poly);
const bbox = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of pts) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, z); d = Math.max(d, z); } return [a, b, c, d]; };
const binnen = (p, [a, b, c, d], m) => p[0] >= a - m && p[0] <= c + m && p[1] >= b - m && p[1] <= d + m;
const mkNear = (items, geom, maxD, poly = false) => {
  const prep = items.map((it) => { const g = geom(it); return { g, bb: bbox(g) }; });
  return (p) => prep.some(({ g, bb }) => binnen(p, bb, maxD) && (poly ? distToPolygon(p, g) : distToPolyline(p, g)) <= maxD);
};
const nearPed = mkNear(pedWegen, (r) => r.points, 12);
const nearFiets = mkNear(fietsWegen, (r) => r.points, 12);
const nearBus = mkNear(busLijnen, (l) => l, 15);
const nearWater = (() => {
  const prep = wateren.map((w) => { const g = w.line ?? w.poly; return { g, bb: bbox(g), m: w.marge, poly: !!w.poly }; });
  return (p) => prep.some((w) => binnen(p, w.bb, w.m) && (w.poly ? distToPolygon(p, w.g) : distToPolyline(p, w.g)) <= w.m);
})();
const plaatsPleinen = plazas.map((p) => ({ ...p, bb: bbox(p.polygon) }));
const tegenoverPlein = (mid, normal) => {
  for (let d = 8; d <= 50; d += 6) {
    const p = [mid[0] + normal[0] * d, mid[1] + normal[1] * d];
    if (plaatsPleinen.some((pl) => binnen(p, pl.bb, 0) && distToPolygon(p, pl.polygon) === 0)) return true;
  }
  return false;
};

// iconen als punten voor "nabijheid": landmarks, Grote Markt, Vismarkt, Stationsplein, station, Noorderplantsoen
const iconPunten = [];
for (const b of buildings) if (b.landmark) iconPunten.push(cen.get(String(b.id)));
for (const naam of ['Grote Markt', 'Vismarkt', 'Stationsplein']) { const p = plazas.find((x) => x.name === naam); if (p) iconPunten.push(centroid(p.polygon)); }
for (const i of wikidata) if (/^(station Groningen|Noorderplantsoen|Martinikerk|Sint-Jozefkerk)$/.test(i.n)) iconPunten.push([i.x, i.z]);
const iconNabij = (p) => { let m = 0; for (const q of iconPunten) m = Math.max(m, 1 - Math.hypot(p[0] - q[0], p[1] - q[1]) / 250); return Math.max(0, m); };

// ---------- gevels, straten ----------
const ringFacades = sel.facades.filter((f) => inDiepenring(f.mid[0], f.mid[1]));
const forced = new Map();
for (const [id] of selectGroteMarktBuildings(city)) forced.set(String(id), 'Grote Markt');
const straatVan = wijsStraten(ringFacades, { roadIndex, plazas, forced });
const facadesBy = new Map();
for (const f of sel.facades) { const id = String(f.id); if (!facadesBy.has(id)) facadesBy.set(id, []); facadesBy.get(id).push(f); }

// Mapillary: unieke beelden met voldoende score per pand
const metaBeelden = JSON.parse(fs.readFileSync(path.join(ROOT, '.cache/mapillary/meta-diepenring.json'), 'utf8')).map((r) => ({ id: String(r.id), x: r.x, z: r.z }));
const mGrid = new Map();
for (const r of metaBeelden) { const k = `${Math.floor(r.x / 60)},${Math.floor(r.z / 60)}`; if (!mGrid.has(k)) mGrid.set(k, []); mGrid.get(k).push(r); }
/** Beelden dichtbij (geen gevelselectie, bv. landmarks): alle beelden binnen 45 m van de footprint (grove schatting). */
const beeldenDichtbij = (b) => {
  const [cx, cz] = cen.get(String(b.id));
  const out = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const r of mGrid.get(`${Math.floor(cx / 60) + i},${Math.floor(cz / 60) + j}`) ?? []) if (distToPolygon([r.x, r.z], b.footprint) <= 45) out.push(r.id);
  return out;
};
const mapillaryBy = (b) => {
  const id = String(b.id);
  const fs_ = facadesBy.get(id);
  if (!fs_) return new Set(beeldenDichtbij(b));
  return new Set(fs_.flatMap((f) => f.picks.filter((p) => p.score >= MIN_BEELD_SCORE).map((p) => p.id)));
};

// Commons-foto's per pand
const cGrid = new Map();
for (const [pid, f] of Object.entries(commons.files)) { const k = `${Math.floor(f.x / 50)},${Math.floor(f.z / 50)}`; if (!cGrid.has(k)) cGrid.set(k, []); cGrid.get(k).push({ pid, ...f }); }
const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/**
 * Commons-foto's bij een pand. Sterk (telt als bruikbare foto): ≤ 8 m van de footprint, of ≤ 40 m én de bestandsnaam
 * noemt de straat van het pand ("Groningen Herestraat 12.JPG"). De camera staat meestal aan de overkant van de straat,
 * dus alleen "dichtbij" is te zwak: dan zou bijna elk pand in het centrum een foto hebben.
 */
const commonsBij = (b, straat) => {
  const [cx, cz] = cen.get(String(b.id));
  const sn = straat ? norm(straat) : null;
  const n = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of cGrid.get(`${Math.floor(cx / 50) + i},${Math.floor(cz / 50) + j}`) ?? []) {
    const d = distToPolygon([f.x, f.z], b.footprint);
    if (d <= 8 || (d <= 40 && sn && norm(f.t).includes(sn))) n.push(f.pid);
  }
  return n;
};

// POI's per pand
const poiBy = matchPointsToBuildings(city.pois.map((p) => ({ x: p.x, z: p.z, p })), ringPool, 3);

// ---------- kenmerken en score per pand ----------
const HORECA = new Set(['restaurant', 'cafe', 'bar', 'fast_food', 'pub']);
const panden = [];
function maakPand(b) {
  const id = String(b.id);
  const extra = opgenomen.get(id) ?? [];
  const wd = wdBy.get(id) ?? extra.map((e) => wdBy.get(e)).find(Boolean) ?? null;
  const st = straatVan.get(id) ?? extra.map((e) => straatVan.get(e)).filter(Boolean).sort((a, b2) => b2.len - a.len)[0] ?? null;
  const c = cen.get(id);
  const area = ringArea(b.footprint);
  const mon = b.monument ?? extra.map((e) => bagById.get(e).monument).find(Boolean) ?? null;
  const rijks = !!(mon && !mon.gemeentelijk);
  const gem = !!mon?.gemeentelijk;
  const pois = (poiBy.get(id) ?? []).map((m) => m.p);
  const gevels = st?.gevels ?? [];
  const voor = gevels.slice().sort((a, b2) => b2.len - a.len)[0] ?? null;
  const voorPunt = voor ? [voor.mid[0] + voor.normal[0] * 2, voor.mid[1] + voor.normal[1] * 2] : c;
  const adres = addressLabel((osmBy.get(id) ?? []).map((n) => ({ street: n.tags['addr:street'], nr: n.tags['addr:housenumber'] }))) ?? null;
  const osmNaam = (osmNaamBy.get(id) ?? [])[0]?.tags.name ?? null;
  const mm = mapillaryBy(b);
  for (const e of extra) for (const m of mapillaryBy(bagById.get(e))) mm.add(m);
  const cc = commonsBij(b, st?.straat);
  const f = {
    id, landmark: !!b.landmark, rijks, gemeentelijk: gem, naam: !!(b.name || osmNaam || wd || mon?.naam), bouwjaar: b.bouwjaar ?? wd?.y ?? null, wd: wd ? { s: wd.s, c: wd.c } : null,
    winkels: pois.filter((p) => p.kind === 'shop').length, horeca: pois.filter((p) => HORECA.has(p.kind)).length,
    breedte: voor?.len ?? 0, hoogte: b.height ?? 0, hoek: isHoek(gevels),
    aanPlein: !!st?.plein, tegenoverPlein: !st?.plein && voor ? tegenoverPlein(voor.mid, voor.normal) : false,
    aanWater: nearWater(voorPunt), voetgangers: nearPed(voorPunt), bus: nearBus(voorPunt), fiets: nearFiets(voorPunt),
    iconen: iconNabij(c), mapillary: mm.size, commons: cc.length + (wd?.i ? 1 : 0),
  };
  const { score, delen } = pandScore(f);
  const weergave = b.name ?? wd?.n ?? mon?.naam ?? osmNaam ?? adres ?? id;
  return {
    id, ids: [id, ...extra], beelden: [...mm], straat: st?.straat ?? null, plein: !!st?.plein, c, area, score, delen, f, klaar: [id, ...extra].some((i) => klaarIds.has(i)), icoon: isIcoon(f),
    foto: heeftFoto(f), naam: weergave, adres: adres ?? mon?.naam ?? null, landmark: b.landmark ?? null,
    monument: rijks ? `rijks${mon.nr ? ' ' + mon.nr : ''}` : gem ? 'gemeentelijk' : null, bouwjaar: f.bouwjaar, opp: Math.round(area),
  };
}
for (const b of buildings) {
  if (!nearRing(b) || isOpgenomen.has(String(b.id))) continue;
  const ring = inRing(b);
  const area = ringArea(b.footprint);
  const bijzonder = b.monument || b.landmark;
  if (!ring) { // buiten de ring alleen mogelijke iconen
    const p = maakPand(b);
    if (p.icoon) panden.push({ ...p, buitenRing: true });
    continue;
  }
  if (area < MIN_OPP && !bijzonder) continue;
  panden.push(maakPand(b));
}
console.log(`${panden.length} panden gescoord (${panden.filter((p) => !p.buitenRing).length} in de Diepenring)`);

// ---------- straten ----------
const metStraat = panden.filter((p) => p.straat && !p.buitenRing);
const geenStraat = panden.filter((p) => !p.straat && !p.buitenRing);
const perStraat = new Map();
for (const p of metStraat) { if (!perStraat.has(p.straat)) perStraat.set(p.straat, []); perStraat.get(p.straat).push(p); }

const straten = [];
for (const [naam, lijst] of perStraat) {
  const wegen = wegenPerNaam.get(naam) ?? [];
  const pleinStraat = plazas.some((z) => z.name === naam);
  const lengte = wegen.reduce((s, r) => { let l = 0; for (let i = 1; i < r.points.length; i++) l += Math.hypot(r.points[i][0] - r.points[i - 1][0], r.points[i][1] - r.points[i - 1][1]); return s + l; }, 0);
  const pedLengte = wegen.filter((r) => r.group === 'pedestrian').reduce((s, r) => { let l = 0; for (let i = 1; i < r.points.length; i++) l += Math.hypot(r.points[i][0] - r.points[i - 1][0], r.points[i][1] - r.points[i - 1][1]); return s + l; }, 0);
  const winkels = lijst.reduce((s, p) => s + p.f.winkels, 0);
  const horeca = lijst.reduce((s, p) => s + p.f.horeca, 0);
  const kenmerk = {
    plein: pleinStraat,
    gracht: lijst.filter((p) => p.f.aanWater).length >= Math.max(4, lijst.length * 0.35),
    voetgangers: !pleinStraat && lengte > 0 && pedLengte / lengte >= 0.5,
    winkel: winkels >= 8 && winkels / Math.max(1, lijst.length) >= 0.18,
  };
  const bakbaar = lijst.filter((p) => !p.klaar && !p.icoon && p.foto);
  const score = straatScore(bakbaar.map((p) => p.score), kenmerk);
  straten.push({ naam, slug: plakSlug(naam), kenmerk, lijst, bakbaar, score, winkels, horeca, lengte: Math.round(lengte), pedLengte: Math.round(pedLengte) });
}
straten.sort((a, b) => b.score - a.score || b.lijst.length - a.lijst.length || a.naam.localeCompare(b.naam));

// ---------- plakken ----------
const plakken = [];
const slugTeller = new Map();
let volgorde = 0;
straten.forEach((s, rang) => {
  s.rang = rang + 1;
  if (!s.bakbaar.length) return;
  const pos = volgordeOpAs(s.bakbaar.map((p) => p.c), wegenPerNaam.get(s.naam)?.map((r) => r.points) ?? [], { plein: s.kenmerk.plein });
  const geordend = s.bakbaar.map((p, i) => ({ p, t: pos[i] })).sort((a, b) => a.t - b.t || a.p.id.localeCompare(b.p.id)).map((x) => x.p);
  const basis = (s.slug || 'straat').slice(0, 24);
  const gebruikt = slugTeller.get(basis) ?? 0;
  slugTeller.set(basis, gebruikt + 1);
  const sl = gebruikt ? `${basis}${gebruikt + 1}` : basis;
  knipPlakken(geordend).forEach((groep, i) => {
    volgorde++;
    const mm = new Set(), cc = new Set();
    for (const p of groep) { for (const m of p.beelden) mm.add(m); }
    plakken.push({
      naam: `p-${sl}-${i + 1}`, straat: s.naam, straatRang: s.rang, volgorde,
      bag: groep.map((p) => p.id), adressen: groep.map((p) => p.adres ?? p.naam),
      score: r1(groep.reduce((t, p) => t + p.score, 0)), max: r1(Math.max(...groep.map((p) => p.score))),
      fotos: { mapillary: mm.size, commons: groep.reduce((t, p) => t + p.f.commons, 0) },
    });
    s.plakken = (s.plakken ?? 0) + 1;
  });
});

const iconen = panden.filter((p) => p.icoon && !p.klaar).sort((a, b) => b.score - a.score).map((p) => ({
  bag: p.ids, naam: p.naam, adres: p.adres, straat: p.straat, buitenRing: !!p.buitenRing, score: p.score, landmark: p.landmark, monument: p.monument,
  foto: p.foto, fotos: { mapillary: p.f.mapillary, commons: p.f.commons },
}));
const wachtOpFoto = panden.filter((p) => !p.klaar && !p.icoon && !p.foto && !p.buitenRing && p.straat).sort((a, b) => b.score - a.score).map((p) => ({ bag: p.id, naam: p.naam, straat: p.straat, score: p.score, monument: p.monument }));

const meta = {
  gemaakt: new Date().toISOString().slice(0, 10), panden: metStraat.length, zonderStraat: geenStraat.length, klaar: panden.filter((p) => p.klaar).length,
  bakbaar: straten.reduce((s, x) => s + x.bakbaar.length, 0), wachtOpFoto: wachtOpFoto.length, plakken: plakken.length,
  plakkenMetFoto: plakken.length,
  // plakken die er zouden zijn als de panden zonder foto ook een foto hadden (per straat afgerond)
  plakkenZonderFoto: straten.reduce((s, x) => s + knipPlakken(x.lijst.filter((p) => !p.klaar && !p.icoon && !p.foto)).length, 0), commonsFotos: Object.keys(commons.files).length, gewicht: GEWICHT, straat: STRAAT, minBeeldScore: MIN_BEELD_SCORE,
};
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'plakken.json'), JSON.stringify({
  meta, plakken, iconen,
  straten: straten.map((s) => ({ rang: s.rang, naam: s.naam, panden: s.lijst.length, bakbaar: s.bakbaar.length, score: s.score, kenmerk: s.kenmerk, plakken: s.plakken ?? 0 })),
  wachtOpFoto,
}, null, 1));
console.log(`${plakken.length} plakken in ${straten.filter((s) => s.plakken).length} straten, ${iconen.length} iconen, ${wachtOpFoto.length} panden wachten op foto`);

// ---------- gezond-verstandcontrole ----------
const alle = panden.filter((p) => !p.buitenRing).sort((a, b) => b.score - a.score);
const pandRang = new Map(alle.map((p, i) => [p.id, i + 1]));
const zoek = (re) => panden.filter((p) => re.test(`${p.naam} ${p.adres ?? ''} ${p.landmark ?? ''}`));
const controle = [];
const check = (label, lijst) => {
  if (!lijst.length) { controle.push(`${label}: NIET GEVONDEN`); return; }
  for (const p of lijst.slice(0, 4)) {
    const s = straten.find((x) => x.naam === p.straat);
    controle.push(`${label}: ${p.naam} (${p.id}) score ${p.score}, pandrang ${pandRang.get(p.id) ?? '-'}/${alle.length}, straat ${p.straat ?? '-'} (rang ${s?.rang ?? '-'}), icoon ${p.icoon ? 'ja' : 'nee'}, foto ${p.foto ? 'ja' : 'nee'}${p.klaar ? ', KLAAR' : ''}`);
  }
};
check('Prinsenhof', panden.filter((p) => p.landmark === 'prinsenhof'));
check('Academiegebouw', panden.filter((p) => p.landmark === 'academiegebouw'));
check('Sint-Jozefkathedraal', panden.filter((p) => p.f.wd && p.f.wd.s === 15));
check('Pepergasthuis', [...wdBy].filter(([, i]) => i.n === 'Pepergasthuis').map(([id]) => panden.find((p) => p.id === id)).filter(Boolean));
check('Ossenmarkt 5', [...wdBy].filter(([, i]) => i.r === '18611').map(([id]) => panden.find((p) => p.id === id)).filter(Boolean));
const boteringe = panden.filter((p) => p.straat === 'Oude Boteringestraat' && p.monument && !p.buitenRing).sort((a, b) => b.score - a.score);
controle.push(`Oude Boteringestraat: ${boteringe.length} monumenten, beste pandrangen ${boteringe.slice(0, 6).map((p) => pandRang.get(p.id)).join(', ')}`);
const noorder = panden.filter((p) => p.straat === 'Noorderhaven' && p.monument && !p.buitenRing).sort((a, b) => b.score - a.score);
controle.push(`Noorderhaven: ${noorder.length} monumenten, beste pandrangen ${noorder.slice(0, 6).map((p) => pandRang.get(p.id)).join(', ')}`);
console.log('\n' + controle.join('\n'));
if (process.argv.includes('--top')) for (const p of alle.slice(0, 70)) console.log(`  ${String(pandRang.get(p.id)).padStart(3)} ${String(p.score).padStart(5)} ${p.naam.slice(0, 40).padEnd(40)} ${(p.straat ?? '-').padEnd(24)} ${Object.entries(p.delen).map(([k, v]) => k[0] + Math.round(v)).join(' ')} ${p.foto ? 'F' : '-'}${p.klaar ? 'K' : ''}`);
console.log('\nTop-20 straten:');
for (const s of straten.slice(0, 20)) console.log(`  ${String(s.rang).padStart(3)} ${s.naam.padEnd(28)} score ${String(s.score).padStart(6)}  ${s.lijst.length} panden, ${s.bakbaar.length} bakbaar  ${Object.entries(s.kenmerk).filter(([, v]) => v).map(([k]) => k).join('+')}`);

// ---------- document ----------
if (!noDoc) {
  const kenTekst = (k) => Object.entries(k).filter(([, v]) => v).map(([n]) => ({ plein: 'plein', gracht: 'gracht', voetgangers: 'voetgangersstraat', winkel: 'winkelstraat' }[n])).join(', ') || '–';
  const waarom = (s) => {
    const top = s.bakbaar.slice().sort((a, b) => b.score - a.score);
    const mon = s.lijst.filter((p) => p.monument).length;
    const bits = [];
    if (mon) bits.push(`${mon} monument${mon > 1 ? 'en' : ''}`);
    const k = kenTekst(s.kenmerk); if (k !== '–') bits.push(k);
    if (top.length) bits.push(`top-${Math.min(STRAAT.topN, top.length)} = ${r1(top.slice(0, STRAAT.topN).reduce((t, p) => t + p.score, 0))}`);
    return bits.join('; ') || '–';
  };
  const esc = (t) => String(t ?? '').replace(/\|/g, '/');
  const L = [];
  L.push('# Prioriteit: welke panden en straten eerst nabouwen', '',
    `Gemaakt door \`node scripts/prioriteer-panden.mjs\` (pure scorelogica: \`src/lib/pandPrioriteit.js\`, test: \`tests/pandPrioriteit.test.js\`). Peildatum ${meta.gemaakt}. Uitvoer voor de wachtrij: \`.cache/prioriteit/plakken.json\` (gitignored, opnieuw te maken).`, '',
    `**Stand:** ${meta.panden} panden binnen de Diepenring met straat (${meta.zonderStraat} zonder straat, ${meta.klaar} al klaar in \`placements.json\`), ${meta.bakbaar} bakbaar (met foto), ${meta.wachtOpFoto} wachten op foto, **${meta.plakken} plakken met foto** (+ ~${meta.plakkenZonderFoto} plakken zodra de foto's er zijn) in ${straten.filter((s) => s.plakken).length} straten, ${iconen.length} iconen op een aparte lijst.`, '',
    '## Werkwijze: per straat afwerken', '',
    '1. Elk pand krijgt een **pandscore** (hieronder). Panden die al in `placements.json` staan zijn klaar en tellen niet mee.',
    '2. Elk pand hoort bij **één straat**: de straat (of het plein) van zijn langste gevel, de voorgevel. Pleingevels wegen 1,25× zodat een hoekpand aan een plein bij het plein hoort. Pleinen tellen als straat.',
    `3. De **straatscore** = som van de top-${STRAAT.topN} pandscores van de nog te bakken panden (zodat lange straten niet vanzelf winnen) + bonus: plein +${STRAAT.plein}, gracht/singel/haven +${STRAAT.gracht}, voetgangersstraat +${STRAAT.voetgangers}, winkelstraat +${STRAAT.winkel}. Alleen panden mét foto tellen mee: wat niet gebakken kan worden, drijft de straat niet omhoog.`,
    `4. Straten worden op straatscore gesorteerd. Binnen een straat gaan **alle** bakbare panden (geen schuurtjes < ${MIN_OPP} m²) in **straatvolgorde** (booglengte langs de wegen met die naam; pleinen rondom het midden) in **plakken van ~${STRAAT.plakGrootte} buren** (naam \`p-<straat>-<n>\`). Pas als de hele straat klaar is volgt de volgende.`,
    '5. **Iconen** (landmarks, Wikidata-gewicht ≥ 8, rijksmonumentale kerken/poorten/musea) staan niet in de plakken maar op de aparte lijst `iconen`; ook die net buiten de ring (≤ 300 m, bv. Sint-Jozefkathedraal) komen daar op. Losse topmonumenten in een laag scorende straat komen dus niet naar voren.',
    '6. **Zonder foto** (geen Mapillary-beeld met selectiescore ≥ ' + MIN_BEELD_SCORE + ' en geen sterke Commons-foto: ≤ 8 m, of ≤ 40 m met de straatnaam in de bestandsnaam, of de Wikidata-afbeelding): niet in de wachtrij, wel in `wachtOpFoto` en in de tellingen hieronder.', '',
    '## Pandscore (punten)', '',
    '| Onderdeel | Regel |', '|---|---|',
    `| Monument | landmark +${GEWICHT.landmark}; rijksmonument +${GEWICHT.rijks}; gemeentelijk monument +${GEWICHT.gemeentelijk} |`,
    `| Cultuur | Wikidata-item +${GEWICHT.wikidata} + ${GEWICHT.wikidataPerS}×gewicht (max ${GEWICHT.wikidataMax}); bouwjaar ≤ 1700 +${GEWICHT.jaar1700}, ≤ 1850 +${GEWICHT.jaar1850}, ≤ 1940 +${GEWICHT.jaar1940}; naam (BAG/OSM/Wikidata/monument) +${GEWICHT.naam} |`,
    `| Winkels/horeca | per winkel +${GEWICHT.winkelPerPoi}, per horecazaak +${GEWICHT.horecaPerPoi} (max ${GEWICHT.poiMax}) |`,
    `| Zichtbaarheid | aan een plein +${GEWICHT.aanPlein} (tegenover een plein, ≤ 50 m voor de gevel: +${GEWICHT.tegenoverPlein}); hoek +${GEWICHT.hoek}; aan een gracht/kade +${GEWICHT.aanWater}; gevelbreedte (6 m → 0, tot +${GEWICHT.breedteMax}); hoogte (8 m → 0, tot +${GEWICHT.hoogteMax}) |`,
    `| Drukte | aan een voetgangersstraat +${GEWICHT.voetgangers}; buslijn ≤ 15 m +${GEWICHT.bus}; fietsroute ≤ 12 m +${GEWICHT.fiets}; nabijheid iconen (Grote Markt, Vismarkt, Martinitoren/-kerk, Forum, Prinsenhof, Academiegebouw, station, Noorderplantsoen, ...) tot +${GEWICHT.iconen} (lineair tot 250 m) |`,
    `| Foto | per Mapillary-beeld +${GEWICHT.fotoPerBeeld} (max ${GEWICHT.fotoMax}); Commons dichtbij +${GEWICHT.commons} |`, '',
    'De bijdrage per onderdeel staat per pand in de code (`pandScore().delen`). De gewichten staan in `GEWICHT` en `STRAAT` bovenin `src/lib/pandPrioriteit.js`; daar stel je ze bij.', '',
    '## Gezond-verstandcontrole', '',
    'Doel: Prinsenhof, Academiegebouw, Sint-Jozefkathedraal, Pepergasthuis, de Oude Boteringestraat-monumenten, Ossenmarkt 5 en de Noorderhaven-pakhuizen moeten hoog eindigen (pandrang = plek van ~3000 panden; straatrang = plek van ~175 straten). Uitkomst (door het script berekend):', '', '```', ...controle, '```', '',
    'Wat is bijgesteld na de eerste ronde, en waarom:', '',
    '- **Landmark + BAG-pand** (Prinsenhof, Academiegebouw, Forum) kwamen dubbel in de lijst. Een BAG-pand waarvan het zwaartepunt in de landmark-footprint ligt (of andersom) gaat nu op in de landmark (één entry met beide id\'s); een landmark met rijksstatus telt het monumentpunt niet dubbel (zwaarste + ' + GEWICHT.landmarkRijks + ').',
    '- **Landmarks hebben geen gevelselectie** (geen Mapillary-picks): voor hen telt het aantal beelden ≤ 45 m van de footprint (grove schatting). Sint-Jozefkathedraal ligt ± 140 m buiten de Diepenring-polygoon; daarom de buffer van ' + ICOON_BUFFER + ' m voor iconen.',
    '- **Commons te mild**: alle foto\'s ≤ 25 m gaven bijna elk centrumpand "een foto" (3/4 bakbaar). Nu telt alleen ≤ 8 m of ≤ 40 m met de straatnaam in de bestandsnaam, plus de Wikidata-afbeelding (Ossenmarkt 5 heeft er een).',
    '- **Plein** = straatnaam komt overeen met een benoemd plein uit `city.plazas` (de pleingevel-test alleen gaf Vismarkt/Ossenmarkt geen pleinbonus omdat daar een weg met die naam voor ligt).',
    '- Noorderhaven en Oude Boteringestraat hebben veel monumenten maar geen plein-, winkel- of iconenpunten; hun beste panden staan op pandrang ~50–125 en de straten in de top 15. Dat is bewust: het zijn lange, gelijkmatige monumentenstraten, geen toppanden.', '', '## Straten op volgorde', '',
    '| # | Straat | Panden | Bakbaar (met foto) | Wacht op foto | Score | Plakken | Waarom | Belangrijkste panden |', '|---|---|---|---|---|---|---|---|---|');
  for (const s of straten) {
    const top = s.bakbaar.slice().sort((a, b) => b.score - a.score).slice(0, 3).map((p) => `${esc(p.naam)} (${p.score})`).join('; ');
    const wacht = s.lijst.filter((p) => !p.klaar && !p.icoon && !p.foto).length;
    L.push(`| ${s.rang} | ${esc(s.naam)} | ${s.lijst.length} | ${s.bakbaar.length} | ${wacht} | ${s.score} | ${s.plakken ?? 0} | ${esc(waarom(s))} | ${top || '–'} |`);
  }
  L.push('', '## Belangrijkste panden per straat (top 40 straten)', '');
  for (const s of straten.slice(0, 40)) {
    const top = s.lijst.filter((p) => !p.klaar).sort((a, b) => b.score - a.score).slice(0, 6);
    L.push(`### ${s.rang}. ${s.naam} (score ${s.score})`, '', ...top.map((p) => `- ${esc(p.naam)}${p.adres && p.adres !== p.naam ? ` — ${esc(p.adres)}` : ''}: ${p.score}${p.monument ? `, ${p.monument}` : ''}${p.icoon ? ', icoon' : ''}${p.foto ? '' : ', wacht op foto'} (\`${p.id}\`)`), '');
  }
  L.push('## Iconen (aparte lijst)', '', '| Pand | Straat | Score | Foto |', '|---|---|---|---|', ...iconen.slice(0, 40).map((i) => `| ${esc(i.naam)}${i.buitenRing ? ' (buiten ring)' : ''} | ${esc(i.straat ?? '–')} | ${i.score} | ${i.foto ? `${i.fotos.mapillary} Mapillary, ${i.fotos.commons} Commons` : 'wacht op foto'} |`), '',
    '## Beperkingen', '',
    '- Commons-foto\'s zijn op locatie van de camera gekoppeld (≤ 8 m van het pand, of ≤ 40 m met de straatnaam in de bestandsnaam), niet op onderwerp; ze tellen als "er is waarschijnlijk iets te zien", niet als bewijs dat het pand erop staat. Check de foto altijd voor je bouwt.',
    '- Straatnaam komt van de dichtstbijzijnde weg voor de gevel (`streetOfFacade`); panden zonder gevel met straat (binnenterreinen) staan niet in de plakken.',
    '- De wachtrij is een voorstel: de wekelijkse ijking gebeurt via de gewichten in `src/lib/pandPrioriteit.js`.', '');
  fs.writeFileSync(path.join(ROOT, 'docs/panden-prioriteit.md'), L.join('\n'));
  console.log('docs/panden-prioriteit.md geschreven');
}
