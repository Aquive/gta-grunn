// Google Street View als referentiebron bij het bakken (docs/panden.md, "Street View als bron"). Puur: geen fs/netwerk,
// geen sleutel. scripts/streetview.mjs doet de verzoeken (officiële Street View Static API) en schrijft
// .cache/streetview/<bag>/. Beelden zijn alleen kijkmateriaal: nooit in public/, het spel of git.
//
// Coördinaten: spelmeters zoals project() in src/lib/coords.js (x = oost, z = zuid). De BAG-footprints in city.json
// komen via localFrame (src/lib/rd.js) in hetzelfde stelsel, dus een panorama-lat/lng → project() ligt op de BAG.
// Kompaskoers (heading, Street View): 0 = noord, 90 = oost, met de klok mee; vooruit = (sin h, −cos h) in (x, z).

export const SV_BASE = 'https://maps.googleapis.com/maps/api/streetview';
export const SV_META = `${SV_BASE}/metadata`;
/** Beeldmaat 4:3 (zelfde verhouding als verify-pand.mjs, 1024×768). 640 is de API-grens zonder premium. */
export const SV_SIZE = { w: 640, h: 480 };
/** Camerahoogte van de Street View-auto boven de straat (m). Gangbare opgave ~2,5 m (dak-mast); trekker/rugzak lager. */
export const SV_CAM_H = 2.5;
export const SV_MAX_FOV = 120; // API-grens (horizontaal)
export const SV_MIN_FOV = 20;

const DEG = Math.PI / 180;
const r1 = (v) => Math.round(v * 10) / 10;
const norm360 = (d) => ((d % 360) + 360) % 360;
/** Hoekverschil in graden, −180..180. */
export const angleDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;

/** Kompaskoers van p naar q (spelcoördinaten [x, z]). */
export function bearing(p, q) {
  return norm360(Math.atan2(q[0] - p[0], -(q[1] - p[1])) / DEG);
}

/** Horizontale beeldhoek ↔ verticale bij beeldverhouding w/h (rechtlijnige projectie). */
export const vfovFromH = (hfov, aspect = SV_SIZE.w / SV_SIZE.h) => (2 * Math.atan(Math.tan((hfov * DEG) / 2) / aspect)) / DEG;
export const hfovFromV = (vfov, aspect = SV_SIZE.w / SV_SIZE.h) => (2 * Math.atan(Math.tan((vfov * DEG) / 2) * aspect)) / DEG;

function signedArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}

/** Open ring (zonder dubbel eindpunt) van een footprint. */
function openRing(fp) {
  const n = fp.length;
  return n > 1 && fp[0][0] === fp[n - 1][0] && fp[0][1] === fp[n - 1][1] ? fp.slice(0, -1) : fp.slice();
}

/** Randen van een footprint met lengte, midden en buitennormaal (eenheidsvector), ongeacht de omloopzin. */
export function footprintEdges(footprint) {
  const ring = openRing(footprint);
  const ccw = signedArea(ring) > 0; // in (x, z) met z naar beneden: positief = met de klok mee op de kaart
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    // buitennormaal: rechts van de looprichting bij positieve oppervlakte, anders links
    const normal = ccw ? [dz / len, -dx / len] : [-dz / len, dx / len];
    out.push({ i, a, b, len, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], normal });
  }
  return out;
}

/**
 * Straatgevels van een pand: randen ≥ minLen waar vóór het midden (1 m naar buiten) een benoemde weg ligt die er
 * ongeveer evenwijdig aan loopt (|cos| ≥ minCos) en niet achter het pand (zelfde regel als streetOfFacade in
 * streetRefIndex.js). Aangrenzende randen met dezelfde weg en een normaal binnen 25° worden één gevel (getrapte BAG).
 * `nearestRoad(x, z, maxDist)` → { name, a, b } | null (nearestRoadSegment); `occupied(x, z)` → true als het punt in een
 * ander pand ligt (gedeelde muur: overslaan).
 * @returns {[{key, road, a, b, len, mid, normal, roadDist}]} langste eerst
 */
export function streetFacades(footprint, nearestRoad, { minLen = 2.5, maxDist = 20, minCos = 0.6, occupied = null } = {}) {
  const edges = footprintEdges(footprint);
  const hits = edges.map((e) => {
    const px = e.mid[0] + e.normal[0], pz = e.mid[1] + e.normal[1];
    if (occupied && occupied(px, pz)) return null;
    const seg = nearestRoad(px, pz, maxDist);
    if (!seg?.name) return null;
    const sx = seg.b[0] - seg.a[0], sz = seg.b[1] - seg.a[1];
    const ex = e.b[0] - e.a[0], ez = e.b[1] - e.a[1];
    const cos = Math.abs(ex * sx + ez * sz) / ((e.len * Math.hypot(sx, sz)) || 1);
    const foot = closestOnSegment(e.mid, seg.a, seg.b);
    const out = (foot[0] - e.mid[0]) * e.normal[0] + (foot[1] - e.mid[1]) * e.normal[1];
    if (cos < minCos || out <= 0.5) return null;
    return { road: seg.name, roadDist: out };
  });
  // aaneengesloten randen samenvoegen
  // korte trapjes (< 1,5 m) tussen twee straatranden breken de gevel niet
  const groups = [];
  let open = false;
  for (let k = 0; k < edges.length; k++) {
    const h = hits[k];
    if (!h) { if (edges[k].len >= 1.5) open = false; continue; }
    const last = groups[groups.length - 1];
    const prevEdge = last && last.edges[last.edges.length - 1];
    if (open && last.road === h.road && dot(prevEdge.normal, edges[k].normal) > Math.cos(25 * DEG)) {
      last.edges.push(edges[k]); last.roadDist.push(h.roadDist);
    } else groups.push({ road: h.road, edges: [edges[k]], roadDist: [h.roadDist] });
    open = true;
  }
  // ring rond: eerste en laatste groep kunnen één gevel zijn
  if (groups.length > 1) {
    const f = groups[0], l = groups[groups.length - 1];
    const ringLen = openRing(footprint).length;
    if (f.road === l.road && f.edges[0].i === 0 && l.edges[l.edges.length - 1].i === ringLen - 1 && dot(f.edges[0].normal, l.edges[l.edges.length - 1].normal) > Math.cos(25 * DEG)) {
      l.edges.push(...f.edges); l.roadDist.push(...f.roadDist); groups.shift();
    }
  }
  return groups.map((g) => {
    const a = g.edges[0].a, b = g.edges[g.edges.length - 1].b;
    const lenSum = g.edges.reduce((s, e) => s + e.len, 0);
    let nx = 0, nz = 0;
    for (const e of g.edges) { nx += e.normal[0] * e.len; nz += e.normal[1] * e.len; }
    const nl = Math.hypot(nx, nz) || 1;
    return {
      key: `${g.edges[0].i}-${g.edges[g.edges.length - 1].i}`, road: g.road, a, b, len: r1(Math.hypot(b[0] - a[0], b[1] - a[1])), edgeLen: r1(lenSum),
      mid: [r1((a[0] + b[0]) / 2), r1((a[1] + b[1]) / 2)], normal: [round3(nx / nl), round3(nz / nl)],
      roadDist: r1(g.roadDist.reduce((s, d) => s + d, 0) / g.roadDist.length),
    };
  }).filter((f) => f.len >= minLen).sort((p, q) => q.len - p.len);
}

const round3 = (v) => Math.round(v * 1000) / 1000;
const dot = (p, q) => p[0] * q[0] + p[1] * q[1];
function closestOnSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0;
  return [a[0] + t * dx, a[1] + t * dz];
}

/**
 * Vraagpunten op straat vóór een gevel: recht ervoor op clamp(roadDist, minDist, maxDist) (Street View-auto's rijden
 * op de weg-as), plus met `schuin` twee standpunten ±`skew`° gedraaid om het gevelmidden. De metadata-zoekopdracht
 * (radius) vindt van daaruit het dichtstbijzijnde panorama.
 * @returns {[{tag: 'recht'|'links'|'rechts', x, z}]}
 */
export function queryPoints(facade, { minDist = 8, maxDist = 15, schuin = false, skew = 25 } = {}) {
  const d = Math.max(minDist, Math.min(maxDist, facade.roadDist ?? minDist));
  const at = (deg) => {
    const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    const n = [facade.normal[0] * c - facade.normal[1] * s, facade.normal[0] * s + facade.normal[1] * c];
    const dd = d / Math.max(Math.cos(deg * DEG), 0.5); // schuin: verder weg zodat de afstand tot de straatas gelijk blijft
    return { x: r1(facade.mid[0] + n[0] * dd), z: r1(facade.mid[1] + n[1] * dd) };
  };
  const out = [{ tag: 'recht', ...at(0) }];
  if (schuin) out.push({ tag: 'links', ...at(skew) }, { tag: 'rechts', ...at(-skew) }); // links/rechts gezien vanaf de straat, kijkend naar de gevel
  return out;
}

/**
 * Kijkrichting en beeldhoek vanaf panorama `pano` ([x, z]) op een gevel met hoogte `height` (m): heading recht op het
 * gevelmidden, horizontale fov zodat beide gevelhoeken (+ marge) én de hoogte passen, pitch omhoog voor hoge panden.
 * Geeft ook afstand en hoek tot de gevelnormaal (0 = frontaal; > 40° = schuin, minder bruikbaar).
 */
export function shotParams(pano, facade, height, { camH = SV_CAM_H, margin = 1.15, size = SV_SIZE } = {}) {
  const aspect = size.w / size.h;
  const heading = bearing(pano, facade.mid);
  const half = Math.max(Math.abs(angleDiff(bearing(pano, facade.a), heading)), Math.abs(angleDiff(bearing(pano, facade.b), heading)));
  const dist = Math.hypot(facade.mid[0] - pano[0], facade.mid[1] - pano[1]);
  // loodrechte afstand tot het gevelvlak (voor de hoogte)
  const perp = Math.max(1, (pano[0] - facade.mid[0]) * facade.normal[0] + (pano[1] - facade.mid[1]) * facade.normal[1]);
  const h = Math.max(height ?? 10, 3);
  const up = Math.atan((h + 0.5 - camH) / perp) / DEG, down = Math.atan(camH / perp) / DEG;
  const vNeed = (up + down) * margin;
  let fov = Math.max(2 * half * margin, hfovFromV(vNeed, aspect));
  fov = Math.min(SV_MAX_FOV, Math.max(SV_MIN_FOV, fov));
  const vfov = vfovFromH(fov, aspect);
  // pitch: midden van de gevelhoogte, maar de voet blijft in beeld (onderrand ≤ −down)
  let pitch = (up - down) / 2;
  pitch = Math.min(pitch, vfov / 2 - down);
  pitch = Math.max(-10, Math.min(45, pitch));
  // hoek tussen kijklijn en gevelnormaal (camera → gevel tegen de normaal in)
  const toCam = [pano[0] - facade.mid[0], pano[1] - facade.mid[1]];
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(toCam, facade.normal) / (Math.hypot(...toCam) || 1)))) / DEG;
  return { heading: Math.round(heading), pitch: Math.round(pitch), fov: Math.round(fov), vfov: r1(vfov), dist: r1(dist), angle: Math.round(angle), cropped: 2 * half * margin > SV_MAX_FOV || vNeed > vfov + 0.5 };
}

/** Bruikbaar als bakreferentie: dichtbij en niet te schuin (zelfde drempels als de Mapillary-keuze). */
export const usable = (s, { maxDist = 25, maxAngle = 40 } = {}) => s.dist <= maxDist && s.angle <= maxAngle;

/**
 * `foto:`-standpunt voor docs/panden/<pand>.md (verify-pand.mjs): campos op camH boven de grond, look 10 m verder
 * langs heading/pitch (h telt vanaf dezelfde grondhoogte), fov = VERTICALE beeldhoek (camPose.js).
 */
export function standpunt(n, file, pano, s, { camH = SV_CAM_H } = {}) {
  const d = 10, h = s.heading * DEG, p = s.pitch * DEG;
  const look = [pano[0] + Math.sin(h) * Math.cos(p) * d, camH + Math.sin(p) * d, pano[1] - Math.cos(h) * Math.cos(p) * d];
  return `${n} foto:${file} campos=${r1(pano[0])},${camH},${r1(pano[1])} look=${look.map(r1).join(',')} fov=${s.vfov}`;
}

/** Metadata-URL (gratis endpoint). `key` alleen meegeven bij het echte verzoek; voor weergave `redact`. */
export function metadataUrl({ lat, lng, radius = 20, source = 'outdoor' }, key) {
  return `${SV_META}?${new URLSearchParams({ location: `${lat.toFixed(7)},${lng.toFixed(7)}`, radius: String(radius), source, key: key ?? '***' })}`;
}

/** Beeld-URL op een vast panorama (pano-id: geen nieuwe zoekslag), 640×480, foutcode i.p.v. grijs plaatje. */
export function imageUrl({ pano, heading, pitch, fov, size = SV_SIZE }, key) {
  return `${SV_BASE}?${new URLSearchParams({ size: `${size.w}x${size.h}`, pano, heading: String(heading), pitch: String(pitch), fov: String(fov), return_error_code: 'true', key: key ?? '***' })}`;
}

/** Sleutel uit een URL of foutmelding halen (nooit loggen). */
export const redact = (s, key) => {
  let t = String(s).replace(/([?&]key=)[^&\s"]+/g, '$1***');
  if (key) t = t.split(key).join('***');
  return t;
};

/** Openbare link naar het panorama (bronvermelding in docs/panden/*.md, naar leuven.site). */
export const panoLink = ({ pano, heading, pitch, fov }) =>
  `https://www.google.com/maps/@?api=1&map_action=pano&pano=${encodeURIComponent(pano)}&heading=${heading}&pitch=${pitch}&fov=${fov}`;

/** Cachebestandsnaam per panorama + kijkrichting. */
export const imageFile = ({ pano, heading, pitch, fov }) => `${String(pano).replace(/[^A-Za-z0-9_-]/g, '_')}_h${heading}_p${pitch}_f${fov}.jpg`;

/** Cachesleutel van een metadata-vraag (≈ 1 m raster). */
export const metaKey = ({ lat, lng, radius = 20, source = 'outdoor' }) => `${lat.toFixed(5)}_${lng.toFixed(5)}_r${radius}_${source}`;

/** Metadata-antwoord → { ok, pano, date, lat, lng, copyright, status }. */
export function parseMetadata(body) {
  if (!body || body.status !== 'OK' || !body.pano_id || !body.location) return { ok: false, status: body?.status ?? 'LEEG', error: body?.error_message ?? null };
  return { ok: true, status: 'OK', pano: body.pano_id, date: body.date ?? null, lat: body.location.lat, lng: body.location.lng, copyright: body.copyright ?? null };
}

/** Fatale statussen: stoppen in plaats van doorgaan met de volgende (sleutel/quotum). */
export const FATAL_STATUS = new Set(['REQUEST_DENIED', 'OVER_QUERY_LIMIT', 'INVALID_REQUEST']);

/** Teller met harde limiet: `take()` gooit zodra de limiet bereikt is. */
export function budget(max) {
  let used = 0;
  return {
    get used() { return used; },
    get left() { return Math.max(0, max - used); },
    max,
    take() { if (used >= max) throw new Error(`limiet bereikt (${max} verzoeken); verhoog met --max als het echt nodig is`); used++; },
  };
}

/** Bronregel voor de pand-doc (Markdown). */
export function bronRegel(shot) {
  return `Google Street View, panorama \`${shot.pano}\` (${shot.date ?? 'datum ?'}, kijkt ${compass(shot.heading)} ${shot.heading}°, pitch ${shot.pitch}°, fov ${shot.fov}°): [link](${panoLink(shot)}) — alleen referentie, beeld niet in het spel`;
}

const COMPASS = ['N', 'NO', 'O', 'ZO', 'Z', 'ZW', 'W', 'NW'];
export const compass = (deg) => COMPASS[Math.round(norm360(deg) / 45) % 8];
