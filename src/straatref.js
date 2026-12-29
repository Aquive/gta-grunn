// Straatreferentie laden (public/straatref/index.json → <slug>.json) en op de stad toepassen; zie docs/straatref.md.
// ?straatref=0 = uit (A/B-vergelijking met de generieke gevels).
// Laag 1 (lib/laag1.js, ?laag1=test|1): afgeleide specs voor panden zonder handgemaakte spec, door dezelfde pijplijn.
import { decodeStreetRefs, applyStreetRefs, signPoisWithSpecs, specEdges } from './lib/streetRef.js';
import { createRoadIndex, nearestRoadSegment } from './lib/nearestRoad.js';
import { pointInPolygon } from './lib/polygon.js';
import { distToFootprint } from './lib/streetRefIndex.js';
import { streetEdge, streetEdges, STREET_MAX_DIST } from './lib/streetEdge.js';
import { laag1Mode, autoSpec, inProef, ensembles } from './lib/laag1.js';
import { HERO_PANDEN } from './lib/facade3d.js';
import { stijlMode, STIJL_PROEF, plotOf, kiesStijl, stijlSpec } from './lib/gevelStijl.js';
import { inDiepenring } from './lib/diepenring.js';
import { schatJaren } from './lib/gevelJaar.js';
import { achtergang } from './lib/stijlDress.js';
import { createFootprintIndex } from './lib/facadeLayout.js';
import { selectGroteMarktBuildings } from './facades-grotemarkt.js';

export async function loadStreetRefs() {
  if (new URLSearchParams(location.search).get('straatref') === '0') return new Map();
  try {
    const idx = await fetch('./straatref/index.json').then((r) => (r.ok ? r.json() : null));
    const files = await Promise.all((idx?.straten ?? []).map((s) => fetch(`./straatref/${s}.json`).then((r) => (r.ok ? r.json() : null), () => null)));
    return decodeStreetRefs(files.filter(Boolean), (m) => console.warn(m));
  } catch { return new Map(); }
}

/**
 * Laag 1: afgeleide specs (lib/laag1.js autoSpec) erbij voor ongebakken BAG-panden zonder spec; `test` = alleen de
 * proefstraten (PROEFSTRATEN), `stad` = overal. Een handgemaakte spec gaat altijd voor.
 * @returns {{specs: Map, n: number, perStraat: object}}
 */
export function addLaag1Specs(city, specs, mode) {
  if (mode === 'uit') return { specs, n: 0, perStraat: {} };
  const roadIndex = createRoadIndex(city.roads ?? []);
  const out = new Map(specs ?? []);
  const cand = [];
  for (const b of city.buildings ?? []) {
    const id = String(b.id);
    if (b.landmark || b.pand3d || b.source !== 'bag' || out.has(id) || HERO_PANDEN.has(id) || !Array.isArray(b.fc) || !(b.footprint?.length >= 4)) continue;
    const e0 = streetEdge(b.footprint, roadIndex);
    if (!e0) continue;
    const road = nearestRoadSegment(roadIndex, e0.mid[0] + e0.n[0], e0.mid[1] + e0.n[1], STREET_MAX_DIST);
    if (!road) continue;
    if (mode === 'test' && !inProef(road.name, e0.mid)) continue;
    const e = streetEdge(b.footprint, roadIndex, STREET_MAX_DIST, road.name) ?? e0; // samengevoegde zijde, zoals specEdges
    cand.push({ b, e, straat: road.name });
  }
  const blok = ensembles(cand.map((c) => c.b));
  const perStraat = {};
  let n = 0;
  for (const { b, e, straat } of cand) {
    const s = autoSpec(b, { frontage: e.length, straat, blok: blok.get(String(b.id)) });
    if (!s) continue;
    out.set(String(b.id), { ...s, straat });
    perStraat[straat] = (perStraat[straat] ?? 0) + 1;
    n++;
  }
  return { specs: out, n, perStraat };
}

const SHOP_POI = new Set(['shop', 'cafe', 'restaurant', 'bar', 'pub', 'fast_food', 'ice_cream', 'bakery']);
const HORECA_POI = new Set(['cafe', 'restaurant', 'bar', 'pub', 'fast_food']);
/** Zoveel winkels/horeca (BAG-gebruik + OSM-pois) aan een straat maken er een winkelstraat van (grn_winkelplint). */
export const SHOP_STREET_MIN = 5;

/**
 * Gevelstijlen (?stijl=1|proef, lib/gevelStijl.js): per ongebakken BAG-pand zonder handgemaakte spec een stijl op
 * bouwjaar, hoogte en ligging (Diepenring), als afgeleide spec (`gs` = stijl-id) door dezelfde pijplijn als laag 1.
 * @returns {{specs: Map, n: number, perStijl: object, perStraat: object}}
 */
export function addStijlSpecs(city, specs, mode) {
  if (mode === 'uit') return { specs, n: 0, perStijl: {}, perStraat: {} };
  const roadIndex = createRoadIndex(city.roads ?? []);
  const fpIndex = createFootprintIndex(city.buildings ?? []); // achtergangen: straatgevel met een buurpand vlak ervoor
  const out = new Map(specs ?? []);
  const cand = [], shops = {};
  const plein = selectGroteMarktBuildings(city); // Grote Markt-wanden houden hun eigen pleinopbouw (facades-grotemarkt.js)
  for (const b of city.buildings ?? []) {
    const id = String(b.id);
    if (b.landmark || b.pand3d || b.source !== 'bag' || out.has(id) || HERO_PANDEN.has(id) || plein.has(b.id) || !Array.isArray(b.fc) || !(b.footprint?.length >= 4)) continue;
    const e0 = streetEdge(b.footprint, roadIndex);
    if (!e0) continue;
    const road = nearestRoadSegment(roadIndex, e0.mid[0] + e0.n[0], e0.mid[1] + e0.n[1], STREET_MAX_DIST);
    if (!road?.name) continue;
    if (mode === 'proef' && !STIJL_PROEF.includes(road.name)) continue;
    let e = streetEdge(b.footprint, roadIndex, STREET_MAX_DIST, road.name) ?? e0;
    // straatgevel aan een achtergang/steeg (buurpand < 4 m ervoor): liever een andere straatzijde
    if (achtergang(fpIndex, b, e.mid, e.n)) e = streetEdges(b.footprint, roadIndex).find((x) => x.length >= 3 && !achtergang(fpIndex, b, x.mid, x.n)) ?? e;
    cand.push({ b, e, straat: road.name, shop: null });
    if (b.use === 'winkel' || b.use === 'horeca') shops[road.name] = (shops[road.name] ?? 0) + 1;
  }
  const candById = new Map(cand.map((c) => [String(c.b.id), c]));
  for (const p of city.pois ?? []) {
    if (!SHOP_POI.has(p.kind)) continue;
    const r = nearestRoadSegment(roadIndex, p.x, p.z, 20);
    if (r?.name) shops[r.name] = (shops[r.name] ?? 0) + 0.5; // een poi telt half (vaak in een BAG-winkelpand)
    // zaak in het pand (OSM-winkel/-horeca in de footprint): alleen die panden krijgen een winkelpui (grn_winkelplint)
    const list = fpIndex.cells.get(`${Math.floor(p.x / fpIndex.cellSize)},${Math.floor(p.z / fpIndex.cellSize)}`) ?? [];
    for (const { b, box } of list) {
      if (p.x < box.minX || p.x > box.maxX || p.z < box.minZ || p.z > box.maxZ || !pointInPolygon([p.x, p.z], b.footprint)) continue;
      const c = candById.get(String(b.id));
      if (c) c.shop = HORECA_POI.has(p.kind) && c.shop !== 'winkel' ? 'horeca' : 'winkel';
      break;
    }
  }
  const blok = ensembles(cand.map((c) => c.b));
  // zichtbaar bouwjaar: BAG 1915 en renovatiejaren via de rij, de buurt, hoogte en breedte (lib/gevelJaar.js)
  const jaren = schatJaren(cand.map(({ b, e }) => {
    const c = centroid(b.footprint);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of b.footprint) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    return { id: String(b.id), year: Number.isFinite(b.bouwjaar) ? b.bouwjaar : 0, H: b.height ?? 8, W: e.length, c, box: [x0, z0, x1, z1], blok: blok.get(String(b.id)) };
  }));
  const perStijl = {}, perStraat = {};
  let n = 0;
  for (const { b, e, straat, shop } of cand) {
    const c = centroid(b.footprint);
    const use = b.use === 'winkel' || b.use === 'horeca' ? b.use : null;
    const p = plotOf(b, { frontage: e.length, street: straat, ring: inDiepenring(c[0], c[1]) ? 'in' : null, shopStreet: (shops[straat] ?? 0) >= SHOP_STREET_MIN, blok: blok.get(String(b.id)), jaar: jaren.get(String(b.id)), shop: use ?? shop ?? undefined });
    const st = kiesStijl(p);
    const s = st && stijlSpec(p, st);
    if (!s) continue;
    out.set(String(b.id), { ...s, straat, gsEdge: e }); // gsEdge: straatgevel al bekend (scheelt specEdges)
    perStijl[s.gs] = (perStijl[s.gs] ?? 0) + 1;
    if (s.gsPlint) perStijl[s.gsPlint] = (perStijl[s.gsPlint] ?? 0) + 1;
    perStraat[straat] = (perStraat[straat] ?? 0) + 1;
    n++;
  }
  return { specs: out, n, perStijl, perStraat };
}
const centroid = (fp) => { let x = 0, z = 0; for (const [a, b] of fp) { x += a; z += b; } return [x / fp.length, z / fp.length]; };

/** Gebakken panden (b.pand3d) terug naar hun eigen fc/ps zonder stijlspec; vóór buildWorld. Geeft het aantal. */
export function restoreBakedStijl(buildings) {
  let n = 0;
  for (const b of buildings ?? []) {
    if (!b.gsOrig) continue;
    if (b.pand3d && b.sr?.gs) {
      b.fc = b.gsOrig.fc; b.ps = b.gsOrig.ps;
      delete b.sr; delete b.srEdge; delete b.srSide;
      n++;
    }
    delete b.gsOrig;
  }
  return n;
}

/** Specs aan de panden hangen en gevelreclame-pois bijwerken; vóór de bouw van gevels, details en borden. */
export function applyStreetRefsToCity(city, specs0) {
  const search = typeof location !== 'undefined' ? location.search : '';
  // gevelstijlen (?stijl=1) gaan vóór laag 1: eerst de stijlen, laag 1 vult alleen nog aan wat geen stijl kreeg
  const st = addStijlSpecs(city, specs0, stijlMode(search));
  if (st.n || stijlMode(search) !== 'uit') globalThis.__stijl = { ...(globalThis.__stijl ?? {}), panden: st.n, perStijl: st.perStijl, perStraat: st.perStraat };
  const l1 = addLaag1Specs(city, st.specs, laag1Mode(search));
  const specs = l1.specs;
  // gevelstijl: oorspronkelijke fc/ps bewaren; gebakken panden (b.pand3d, pas ná deze stap gemarkeerd) krijgen ze in
  // world.js buildWorld terug (restoreBakedStijl), zodat een gebakken pand onaangetast blijft
  if (st.n) for (const b of city.buildings) if (specs.get(String(b.id))?.gs) b.gsOrig = { fc: b.fc, ps: b.ps };
  const n = applyStreetRefs(city.buildings, specs);
  if (l1.n) globalThis.__laag1 = { panden: l1.n, perStraat: l1.perStraat };
  if (!n) return { buildings: 0 };
  for (const b of city.buildings) if (b.sr?.auto && b.sr.kleur && b.ps) b.ps.l1 = 1; // laag 1: kleur zoals bedoeld, niet kalibreren
  // straatgevel (en zijgevel bij hoekpanden) één keer per spec-pand: gevels, geveltop, luifel, bouwkit en reclame delen hem
  const roadIndex = createRoadIndex(city.roads ?? []);
  let corners = 0;
  for (const b of city.buildings) {
    if (!b.sr || b.landmark || !b.footprint || b.footprint.length < 4) continue;
    if (b.sr.gsEdge) { b.srEdge = b.sr.gsEdge; b.srSide = null; continue; } // gevelstijl: zelfde zijde als specEdges, geen hoekpand-zijgevel
    const { voor, zij } = specEdges(b, roadIndex);
    b.srEdge = voor;
    b.srSide = zij;
    if (zij) corners++;
  }
  const inside = (b, x, z) => pointInPolygon([x, z], b.footprint) || distToFootprint([x, z], b.footprint) < 2;
  const r = signPoisWithSpecs(city.pois ?? [], city.buildings.filter((b) => b.sr), inside);
  city.pois = r.pois;
  return { buildings: n, signsAdded: r.added, signsLinked: r.linked, corners, laag1: l1.n };
}
