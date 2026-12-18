// Zoeken op de grote kaart (src/bigmap.js): straten, landmarks en Verken-plekken. Puur, getest in tests/mapSearch.test.js.

/** Kleine letters, zonder accenten en leestekens ("Sint-Jozefkerk" → "sint jozefkerk"). */
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Index uit plekken [{name, x, z, kind}] (kind: 'street' | 'landmark' | 'poi'). Dubbele namen worden samengevoegd
 * tot één plek: de eerste wint (geef Verken-plekken eerst; straten in delen worden zo één regel).
 */
export function buildPlaceIndex(places) {
  const seen = new Set(), out = [];
  for (const p of places) {
    if (!p?.name || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    const n = normalize(p.name), key = n;
    if (!n || seen.has(key)) continue;
    seen.add(key);
    out.push({ ...p, n, words: n.split(' ') });
  }
  return out;
}

const KIND_RANK = { poi: 0, landmark: 1, street: 2 };

/**
 * Zoek: elke zoekterm moet ergens in de naam staan. Score: hele naam begint ermee < een woord begint ermee < ergens
 * in de naam; daarna plekken vóór landmarks vóór straten, korte namen eerst. Hooguit `limit` resultaten.
 */
export function searchPlaces(index, query, limit = 8) {
  const q = normalize(query);
  if (!q) return [];
  const terms = q.split(' ');
  const scored = [];
  for (const p of index) {
    if (!terms.every((t) => p.n.includes(t))) continue;
    const score = p.n.startsWith(q) ? 0 : p.words.some((w) => w.startsWith(terms[0])) ? 1 : 2;
    scored.push([score, KIND_RANK[p.kind] ?? 3, p.n.length, p]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return scored.slice(0, limit).map((s) => s[3]);
}

/** Klik op het canvas: dichtbij het bestaande waypoint (px) = weghalen, anders een nieuw waypoint. */
export function waypointClick(current, clickWorld, scale, tolPx = 14) {
  if (current && Math.hypot(current.x - clickWorld[0], current.z - clickWorld[1]) * scale <= tolPx) return null;
  return { x: clickWorld[0], z: clickWorld[1] };
}
