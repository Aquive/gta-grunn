// Straatreferentie laden (public/straatref/index.json → <slug>.json) en op de stad toepassen; zie docs/straatref.md.
// ?straatref=0 = uit (A/B-vergelijking met de generieke gevels).
// Laag 1 (lib/laag1.js, ?laag1=test|1): afgeleide specs voor panden zonder handgemaakte spec, door dezelfde pijplijn.
import { decodeStreetRefs, applyStreetRefs, signPoisWithSpecs, specEdges } from './lib/streetRef.js';
import { createRoadIndex, nearestRoadSegment } from './lib/nearestRoad.js';
import { pointInPolygon } from './lib/polygon.js';
import { distToFootprint } from './lib/streetRefIndex.js';
import { streetEdge, STREET_MAX_DIST } from './lib/streetEdge.js';
import { laag1Mode, autoSpec, inProef, ensembles } from './lib/laag1.js';
import { HERO_PANDEN } from './lib/facade3d.js';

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

/** Specs aan de panden hangen en gevelreclame-pois bijwerken; vóór de bouw van gevels, details en borden. */
export function applyStreetRefsToCity(city, specs0) {
  const l1 = addLaag1Specs(city, specs0, laag1Mode(typeof location !== 'undefined' ? location.search : ''));
  const specs = l1.specs;
  const n = applyStreetRefs(city.buildings, specs);
  if (l1.n) globalThis.__laag1 = { panden: l1.n, perStraat: l1.perStraat };
  if (!n) return { buildings: 0 };
  for (const b of city.buildings) if (b.sr?.auto && b.sr.kleur && b.ps) b.ps.l1 = 1; // laag 1: kleur zoals bedoeld, niet kalibreren
  // straatgevel (en zijgevel bij hoekpanden) één keer per spec-pand: gevels, geveltop, luifel, bouwkit en reclame delen hem
  const roadIndex = createRoadIndex(city.roads ?? []);
  let corners = 0;
  for (const b of city.buildings) {
    if (!b.sr || b.landmark || !b.footprint || b.footprint.length < 4) continue;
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
