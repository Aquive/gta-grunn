/**
 * Bruglaag gemeente Groningen (WFS Bruggen_gemeente_Groningen, CC BY 4.0) → koppeling aan de brugstukken van city.bridges (pure logica).
 * Een rij heeft NAAM, SOORT_KUNSTWERK (Vaste/Beweegbare brug), SUBSOORT (Basculebrug, Draaibrug, Ophaalbrug, Klapbrug, Hefbrug,
 * Duikerbrug) en DOORVAARTHOOGTE_BOVEN (m; 0/leeg = onbekend). Het spel heeft per brug meerdere stukken (weg + fietspad + voetpad):
 * alle stukken binnen MATCH_RADIUS die niet bij een nabijere gemeentebrug horen krijgen `bt`/`gn`/`dh`, het dichtstbijzijnde stuk
 * ook `p: 1` (het stuk dat het infokaartje draagt).
 *   gn naam (weggelaten zonder naam), bt: 'b' bascule, 'd' draai, 'o' ophaal, 'k' klap, 'h' hef, 'v' vast, dh doorvaarthoogte (m, weggelaten zonder).
 */
export const MATCH_RADIUS = 25;
/** Het primaire stuk moet dichter dan dit (m) bij het gemeentepunt liggen, anders is er geen brug in het spel. */
export const PRIMARY_RADIUS = 14;

const KIND = { basculebrug: 'b', draaibrug: 'd', ophaalbrug: 'o', klapbrug: 'k', hefbrug: 'h' };
export const BRIDGE_KIND_NL = { b: 'basculebrug', d: 'draaibrug', o: 'ophaalbrug', k: 'klapbrug', h: 'hefbrug', v: 'vaste brug' };

export function bridgeKind(row) {
  return KIND[String(row.SUBSOORT ?? '').toLowerCase()] ?? 'v';
}

/** Afstand van punt tot de hartlijn van een brugstuk (langs de weg ± length/2). */
export function distToBridge(x, z, br) {
  const dx = x - br.x, dz = z - br.z, c = Math.cos(br.rot), s = Math.sin(br.rot);
  const along = dx * c + dz * s, across = -dx * s + dz * c;
  const a = Math.max(0, Math.abs(along) - br.length / 2);
  return Math.hypot(a, across);
}

/** Koppelt de gemeentebruggen (ruwe rijen) aan `bridges` (wordt gewijzigd). Geeft { matched, unmatched, pieces }. */
export function matchBridges(rows, project, bridges) {
  const pts = rows.map((r) => {
    const lat = Number(r.lat), lon = Number(r.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const p = project(lat, lon), dh = Number(r.DOORVAARTHOOGTE_BOVEN);
    return { x: p.x, z: p.z, gn: String(r.NAAM ?? '').trim(), bt: bridgeKind(r), dh: dh > 0 ? Math.round(dh * 100) / 100 : null };
  }).filter(Boolean);
  // elk brugstuk hoort bij het dichtstbijzijnde gemeentepunt binnen MATCH_RADIUS
  const owner = new Map();
  bridges.forEach((br, bi) => {
    let best = -1, bd = MATCH_RADIUS;
    pts.forEach((p, pi) => { const d = distToBridge(p.x, p.z, br); if (d < bd) { bd = d; best = pi; } });
    if (best >= 0) owner.set(bi, { pi: best, d: bd });
  });
  let matched = 0;
  pts.forEach((p, pi) => {
    const mine = [...owner].filter(([, o]) => o.pi === pi).sort((a, b) => a[1].d - b[1].d);
    if (!mine.length || mine[0][1].d > PRIMARY_RADIUS) return;
    matched++;
    mine.forEach(([bi], k) => {
      const br = bridges[bi];
      if (p.gn) br.gn = p.gn;
      br.bt = p.bt;
      if (p.dh) br.dh = p.dh;
      if (k === 0) br.p = 1;
    });
  });
  return { matched, unmatched: pts.length - matched, pieces: owner.size };
}
