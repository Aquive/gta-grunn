// Collector-logica voor de Mapillary Graph API (pure functies + fetch-injectie, dus testbaar zonder netwerk).
import { pointInPolygon, segmentsIntersect } from './polygon.js';

export const FIELDS = [
  'id', 'geometry', 'computed_geometry', 'compass_angle', 'computed_compass_angle', 'captured_at', 'is_pano',
  'camera_type', 'creator', 'sequence', 'thumb_1024_url', 'thumb_2048_url', 'thumb_original_url',
  'quality_score',
].join(',');
export const API = 'https://graph.mapillary.com/images';
export const PAGE_LIMIT = 2000;
export const LICENSE = 'CC BY-SA 4.0';
export const ACCEPTANCE_IDS = ['1127645781049792', '1097524710753578', '143917397661023', '1121500708363209', '1415733518785612'];

export class TokenError extends Error {}

/** Verdeel {minLon,minLat,maxLon,maxLat} in tegels van stap graden. */
export function tileBbox(b, step = 0.002) {
  const tiles = [];
  const eps = 1e-9;
  for (let lat = b.minLat; lat < b.maxLat - eps; lat += step) {
    for (let lon = b.minLon; lon < b.maxLon - eps; lon += step) {
      tiles.push({
        minLon: lon, minLat: lat,
        maxLon: Math.min(lon + step, b.maxLon), maxLat: Math.min(lat + step, b.maxLat),
      });
    }
  }
  return tiles;
}

export const bboxOfLonLat = (ring) => ({
  minLon: Math.min(...ring.map((p) => p[0])), maxLon: Math.max(...ring.map((p) => p[0])),
  minLat: Math.min(...ring.map((p) => p[1])), maxLat: Math.max(...ring.map((p) => p[1])),
});

/** Aantal rastertegels zonder eerst (mogelijk miljoenen) tegelobjecten te alloceren. */
export function tileCount(b, step = 0.002) {
  const eps = 1e-9;
  const cols = Math.max(0, Math.ceil((b.maxLon - b.minLon - eps) / step));
  const rows = Math.max(0, Math.ceil((b.maxLat - b.minLat - eps) / step));
  return cols * rows;
}

/** Raakt de tegel de polygoon (ring van [lon,lat])? */
export function tileTouchesPolygon(t, ring) {
  const c = [[t.minLon, t.minLat], [t.maxLon, t.minLat], [t.maxLon, t.maxLat], [t.minLon, t.maxLat]];
  if (c.some((p) => pointInPolygon(p, ring))) return true;
  if (ring.some((p) => p[0] >= t.minLon && p[0] <= t.maxLon && p[1] >= t.minLat && p[1] <= t.maxLat)) return true;
  for (let i = 0; i < 4; i++) for (let j = 0; j < ring.length - 1; j++) {
    if (segmentsIntersect(c[i], c[(i + 1) % 4], ring[j], ring[j + 1])) return true;
  }
  return false;
}

export const parseBbox = (s) => {
  const v = String(s).split(',').map(Number);
  if (v.length !== 4 || v.some((n) => !Number.isFinite(n)) || v[0] >= v[2] || v[1] >= v[3]) {
    throw new Error(`Ongeldige --bbox "${s}", verwacht minLon,minLat,maxLon,maxLat`);
  }
  return { minLon: v[0], minLat: v[1], maxLon: v[2], maxLat: v[3] };
};

/** Bewaar CDN-URL's naast id (ze verlopen), plus licentie/creator/datum voor naamsvermelding. */
export function normalizeRecord(raw) {
  const g = raw.computed_geometry ?? raw.geometry;
  return {
    id: String(raw.id),
    geometry: raw.geometry ?? null,
    computed_geometry: raw.computed_geometry ?? null,
    compass_angle: raw.compass_angle ?? null,
    computed_compass_angle: raw.computed_compass_angle ?? null,
    captured_at: raw.captured_at ?? null,
    is_pano: !!raw.is_pano,
    camera_type: raw.camera_type ?? null,
    creator: raw.creator ? { id: String(raw.creator.id ?? ''), username: raw.creator.username ?? null } : null,
    sequence: raw.sequence ?? null,
    thumb_1024_url: raw.thumb_1024_url ?? null,
    thumb_2048_url: raw.thumb_2048_url ?? null,
    thumb_original_url: raw.thumb_original_url ?? null,
    quality_score: Number.isFinite(raw.quality_score) ? raw.quality_score : null,
    lon: g?.coordinates?.[0] ?? null,
    lat: g?.coordinates?.[1] ?? null,
    license: LICENSE,
    source: `https://www.mapillary.com/app/?pKey=${raw.id}`,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Eén request met timeout en 3 retries bij 429/5xx/netwerkfouten. Token gaat in een header, nooit in de URL. */
export async function request(url, { token, fetchFn = fetch, retries = 3, timeoutMs = 20000, backoffMs = 500, throttle = async () => {} } = {}) {
  let last;
  for (let attempt = 0; attempt <= retries; attempt++) {
    await throttle();
    try {
      const res = await fetchFn(url, { headers: { Authorization: `OAuth ${token}` }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status >= 500) last = new Error(`HTTP ${res.status}`);
      else {
        const body = await res.json().catch(() => null);
        if (body?.error?.code === 190 || res.status === 401) {
          throw new TokenError('Mapillary weigert het token (code 190: ongeldig of verlopen). Maak een Client Token aan op https://www.mapillary.com/dashboard/developers en zet MAPILLARY_ACCESS_TOKEN=MLY|... in .env.local.');
        }
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} ${body?.error?.message ?? ''}`.trim()), { fatal: true });
        return body;
      }
    } catch (e) {
      if (e instanceof TokenError || e.fatal) throw e;
      last = e;
    }
    await sleep(backoffMs * 2 ** attempt);
  }
  throw new Error(`Mislukt na ${retries} retries: ${last?.message ?? last}`);
}

/** Haal een tegel op en volg paging.next. Bij een volle pagina zonder next wordt de tegel in vieren gesplitst. */
export async function fetchTile(tile, opts, depth = 0) {
  const b = [tile.minLon, tile.minLat, tile.maxLon, tile.maxLat].map((v) => v.toFixed(6)).join(',');
  let url = `${API}?fields=${FIELDS}&bbox=${b}&limit=${PAGE_LIMIT}`;
  const out = [];
  let pages = 0;
  while (url && pages < 50) {
    const body = await request(url, opts);
    out.push(...(body.data ?? []));
    url = body.paging?.next ?? null;
    pages++;
  }
  // Eén volle pagina zonder vervolg betekent mogelijk afgekapte data: tegel splitsen.
  if (out.length >= PAGE_LIMIT && pages === 1 && depth < 4) {
    const mx = (tile.minLon + tile.maxLon) / 2, my = (tile.minLat + tile.maxLat) / 2;
    const subs = [
      { ...tile, maxLon: mx, maxLat: my }, { ...tile, minLon: mx, maxLat: my },
      { ...tile, maxLon: mx, minLat: my }, { ...tile, minLon: mx, minLat: my },
    ];
    const res = [];
    for (const s of subs) res.push(...await fetchTile(s, opts, depth + 1));
    return res;
  }
  return out;
}

/**
 * NB: de Graph API geeft bij grote tegels STILLE deelresultaten (gemeten: 0,002 graden gaf 2758 beelden, 0,001 gaf 4778,
 * 0,0005 gaf 4991 voor hetzelfde gebied; bij 0,002 misten de 5 acceptatiebeelden). Daarom is de standaardtegel 0,0005.
 * Verzamel alle tegels, ontdubbel op id, filter optioneel op polygoon (ring van [lon,lat]). */
export async function collect({ bbox, polygon = null, step = 0.0005, opts, onTile = () => {}, maxTiles = 1500, concurrency = 4 }) {
  const estimated = tileCount(bbox, step);
  // Zonder polygoon is dit exact. Met polygoon mag de precieze filtering nog reduceren, maar een bbox die ordes
  // groter is dan de limiet wordt vooraf geweigerd om geheugenuitputting door tileBbox te voorkomen.
  if ((!polygon && estimated > maxTiles) || (polygon && estimated > maxTiles * 10)) {
    throw new Error(`Te groot gebied: circa ${estimated} tegels (max ${maxTiles}). Verklein de bbox of geef --max-tiles.`);
  }
  let tiles = tileBbox(bbox, step);
  if (polygon) tiles = tiles.filter((t) => tileTouchesPolygon(t, polygon));
  if (tiles.length > maxTiles) throw new Error(`Te groot gebied: ${tiles.length} tegels (max ${maxTiles}). Verklein de bbox of geef --max-tiles.`);
  const byId = new Map();
  let done = 0, next = 0;
  // Beperkte parallelle uitvoering (latency domineert); de gedeelde throttle in opts houdt het request-tempo laag.
  const worker = async () => {
    while (next < tiles.length) {
      const t = tiles[next++];
      const raws = await fetchTile(t, opts);
      for (const r of raws) if (!byId.has(String(r.id))) byId.set(String(r.id), normalizeRecord(r));
      onTile(++done, tiles.length, byId.size);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, tiles.length) }, worker));
  let images = [...byId.values()];
  if (polygon) images = images.filter((im) => im.lon != null && pointInPolygon([im.lon, im.lat], polygon));
  images.sort((a, b) => a.id.localeCompare(b.id));
  return images;
}

/** Acceptatiecheck: welke verwachte id's ontbreken? */
export const missingIds = (images, expected = ACCEPTANCE_IDS) => {
  const have = new Set(images.map((i) => String(i.id)));
  return expected.filter((id) => !have.has(id));
};

export function coverageStats(images) {
  const dates = images.map((i) => i.captured_at).filter(Boolean).sort((a, b) => a - b);
  return {
    count: images.length,
    from: dates.length ? new Date(dates[0]).toISOString().slice(0, 10) : null,
    to: dates.length ? new Date(dates.at(-1)).toISOString().slice(0, 10) : null,
    panoPct: images.length ? Math.round((1000 * images.filter((i) => i.is_pano).length) / images.length) / 10 : 0,
    creators: new Set(images.map((i) => i.creator?.id ?? i.creator?.username)).size,
  };
}
