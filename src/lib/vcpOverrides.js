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
// Onderzocht en bewust NIET aangepast: zie OPEN_LEAKS in tests/vcp.test.js (Prinsenstraat -> Herestraat -> Raamstraat).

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
