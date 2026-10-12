// Kunstwerken in de openbare ruimte (OSM `tourism=artwork`): uitlezen, verrijken met Wikidata, plaatsen. Puur (geen three).

/** Soorten die we als 3D-prop tekenen; graffiti, street_art, architecture (paviljoenen), vase e.d. vallen af. */
export const ART_TYPES = Object.freeze(['statue', 'bust', 'sculpture', 'installation', 'mosaic', 'mural']);
export const PEERD_QID = 'Q2676704';

/** Eerste jaartal (4 cijfers) uit een OSM `start_date` ("1984-09-24", "~1950", "C20" → null). */
export function parseYear(s) {
  const m = /(?:^|\D)(\d{4})(?!\d)/.exec(String(s ?? ''));
  return m ? Number(m[1]) : null;
}

/** Wikidata-Q-nummer ("Q123") of null. */
const qidOf = (v) => (/^Q\d+$/.test(v ?? '') ? v : null);

/** OSM-tags → kunstwerk {type, name?, artist?, year?, qid?, material?} of null (geen kunstwerk / niet te tekenen). */
export function artworkFromTags(t) {
  if (!t || t.tourism !== 'artwork') return null;
  const raw = t.artwork_type;
  const type = raw ?? 'sculpture'; // zonder type: een los beeldhouwwerk
  if (!ART_TYPES.includes(type)) return null;
  if (!raw && !t.name && !t.artist_name && !t.material && !t.wikidata) return null; // kale punt zonder enige aanwijzing
  const a = { type };
  if (t.name) a.name = t.name;
  const artist = t.artist_name ?? t.artist;
  if (artist && artist.toLowerCase() !== 'unknown') a.artist = artist;
  const year = parseYear(t.start_date);
  if (year) a.year = year;
  const qid = qidOf(t.wikidata);
  if (qid) a.qid = qid;
  if (t.material) a.material = t.material;
  return a;
}

/** "sculptuur van Jan de Baat" → "Jan de Baat"; "beeld van W Valk aan Museumbrug in Groningen" → "W Valk". */
export function artistFromDesc(desc) {
  const m = /\bvan\s+(.+?)(?:\s+(?:aan|in|bij|op)\s|,|$)/.exec(String(desc ?? ''));
  return m ? m[1].trim() : null;
}

/**
 * Vul ontbrekende naam/kunstenaar/jaar aan uit de Wikidata-cache (`.cache/wikidata/raw.json` → items[]); OSM gaat voor.
 * @param props city.props (kind 'kunst' wordt aangevuld, rest ongemoeid), items Wikidata-items {q, nl, desc, inception}
 */
export function enrichArtworks(props, items) {
  const byQ = new Map((items ?? []).map((it) => [it.q, it]));
  let n = 0;
  for (const p of props) {
    if (p.kind !== 'kunst' || !p.qid) continue;
    const it = byQ.get(p.qid);
    if (!it) continue;
    if (!p.name && it.nl) p.name = it.nl;
    if (!p.year && it.inception) p.year = it.inception;
    if (!p.artist) { const a = artistFromDesc(it.desc); if (a) p.artist = a; }
    if (it.desc) p.desc = it.desc;
    n++;
  }
  return n;
}

/** Het Peerd van Ome Loeks (eigen silhouet): op Wikidata-nummer of naam. */
export const isPeerd = (a) => a.qid === PEERD_QID || /peerd van ome loeks/i.test(a.name ?? '');

/** Vormfamilie: 'peerd' | 'statue' | 'bust' | 'sculpture' | 'installation' | 'plate' (mosaic/mural). */
export function artShape(a) {
  if (isPeerd(a)) return 'peerd';
  return a.type === 'mosaic' || a.type === 'mural' ? 'plate' : a.type;
}

/** Materiaalkleur: 'brons' | 'steen' | 'cortenstaal' (uit OSM `material`, anders volgens soort). */
export function artMaterial(a) {
  const m = String(a.material ?? '').toLowerCase();
  if (/bronze|brons|messing|brass|copper/.test(m)) return 'brons';
  if (/stone|granit|marble|limestone|concrete|ceramic|sandstone/.test(m)) return 'steen';
  if (/steel|iron|metal|glass/.test(m)) return 'cortenstaal';
  return a.type === 'statue' || a.type === 'bust' ? 'brons' : a.type === 'installation' ? 'cortenstaal' : 'steen';
}

/** Vaste pseudo-willekeurige waarde 0..1 uit een positie (variant van abstracte vormen). */
export const artSeed = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

/**
 * Kunstwerken op een plek zetten zonder botsing met weg of pand: in een gebouw → eruit geduwd, op de rijbaan → naar de
 * wegrand; blijft het daarna op de rijbaan of in een pand, dan valt het weg. `rot`: voorkant (lokaal +z) naar de weg toe.
 * @param placer createPlacer(...) uit lib/placement.js
 */
export function placeArtworks(list, placer) {
  const out = [];
  for (const a of list) {
    let [x, z] = placer.pushOut(a.x, a.z);
    let t = placer.toRoadside(x, z);
    if (placer.onRoadway(x, z)) { [x, z] = placer.pushOut(t.x, t.z); }
    if (placer.onRoadway(x, z) || placer.footprintAt(x, z)) continue;
    t = placer.toRoadside(x, z);
    const rot = t.nx || t.nz ? Math.atan2(-t.nx, -t.nz) : (a.rot ?? 0); // voorkant (lokaal +z) naar de weg
    out.push({ ...a, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, rot: Math.round(rot * 100) / 100 });
  }
  return out;
}
