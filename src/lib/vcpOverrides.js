// VCP-overrides (pure): correcties op de OSM-toegang waar data aantoonbaar ontbreekt of een bekende VCP-knip in OSM
// als gewone weg staat. Wordt in scripts/build-city.mjs na het inlezen van de wegen toegepast.
// Elke regel: { name, near: [x, z], tol?, access, accessBack?, reason, source }.
//   De weg wordt gevonden op straatnaam + een punt van de weg binnen `tol` m (default 15) van `near`
//   (way-id's in city.json zijn volgnummers en niet stabiel tussen builds; naam + coördinaat wel).
//   access/accessBack: 'all' | 'dest' | 'psv' | 'bus' | 'taxi' | 'none' (zie access.js). Zonder accessBack
//   geldt `access` voor beide richtingen.
// Regel: alleen toevoegen met een concrete bron (OSM-wijzigingsset, gemeentelijk besluit, eigen waarneming op
// straat). Bij twijfel NIET aanpassen maar rapporteren (zie fix-vcp-report.md, "Open lekken").
//
// Afslagverboden die in OSM ontbreken staan in VCP_TURN_OVERRIDES (zelfde formaat als city.turnRestrictions,
// zie turnRestrictions.js), gevonden op straatnaam + knooppunt.

export const VCP_OVERRIDES = [];

/** Past de overrides toe op `roads` (muteert); geeft het aantal gewijzigde wegen terug. Een regel zonder treffer gooit. */
export function applyVcpOverrides(roads, table = VCP_OVERRIDES) {
  let changed = 0;
  for (const o of table) {
    const tol = o.tol ?? 15;
    const hits = roads.filter((r) => r.name === o.name && r.group === 'road'
      && r.points.some((p) => Math.hypot(p[0] - o.near[0], p[1] - o.near[1]) <= tol));
    if (!hits.length) throw new Error(`VCP-override zonder treffer: ${o.name} bij ${o.near}`);
    for (const r of hits) {
      r.access = o.access;
      if (o.accessBack && o.accessBack !== o.access) r.accessBack = o.accessBack; else delete r.accessBack;
      if (r.oneway) delete r.accessBack;
      changed++;
    }
  }
  return changed;
}

/**
 * Afslagverboden die de VCP-sectorgrens afdwingen waar OSM geen restriction-relatie heeft.
 * { name, at: [x, z] knooppunt, from: straatnaam, to: straatnaam, type: 'no' | 'only', cls?, reason, source }
 */
export const VCP_TURN_OVERRIDES = [
  {
    name: 'Prinsenstraat -> Raamstraat', at: [166, 561.6], from: 'Prinsenstraat', to: 'Raamstraat', type: 'no',
    reason: 'Herestraat is hier de sectorgrens ZO|ZW: rechtdoor Prinsenstraat -> Raamstraat zou van sector naar sector gaan zonder de Diepenring. '
      + 'Uit de Prinsenstraat mag je alleen de Herestraat in (zuid naar de Herebinnensingel; noord is bus/taxi).',
    source: 'Verkeerscirculatieplan Groningen (sectoren via de Diepenring); melding gebruiker 2026-10-10 dat deze route in het echt niet kan',
  },
];

/** Buurpunt van `at` op weg r: richting de weg in (side 'from': het punt ervóór) of eruit ('to': het punt erna). */
function neighbour(r, at, side) {
  const i = r.points.findIndex((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.6);
  if (i < 0) return null;
  const n = r.points.length;
  if (side === 'from') return i > 0 ? r.points[i - 1] : r.oneway ? null : r.points[1];
  return i < n - 1 ? r.points[i + 1] : r.oneway ? null : r.points[n - 2];
}

/** Voegt de afslagverboden toe aan `list` (muteert). Een regel zonder treffer gooit (geen stille mislukking). */
export function applyVcpTurnOverrides(roads, list, table = VCP_TURN_OVERRIDES) {
  for (const o of table) {
    const find = (name, side) => roads.filter((r) => r.name === name && r.group === 'road').map((r) => neighbour(r, o.at, side)).find(Boolean);
    const from = find(o.from, 'from'), to = find(o.to, 'to');
    if (!from || !to) throw new Error(`VCP-afslagverbod zonder treffer: ${o.name}`);
    const rec = { at: o.at, from, to, type: o.type, vcp: o.name };
    if (o.cls) rec.cls = o.cls;
    list.push(rec);
  }
  return table.length;
}
