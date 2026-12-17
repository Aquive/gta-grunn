// Kunstwerken in de openbare ruimte (OSM `tourism=artwork`): uitlezen, verrijken met Wikidata, plaatsen. Puur (geen three).

/** Soorten die we als 3D-prop tekenen; graffiti, street_art, architecture (paviljoenen), vase e.d. vallen af. */
export const ART_TYPES = Object.freeze(['statue', 'bust', 'sculpture', 'installation', 'mosaic', 'mural']);
export const WALL_REACH = 3; // m: mozaïek/muurschildering binnen deze afstand van een gevel hangt aan de gevel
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

/** Beelden met een eigen silhouet: naam of Wikidata-nummer → vorm (Aletta Jacobs, Carl von Rabenhaupt, Meeuw, Veulen, Wuivend Riet, Sint-Joris). */
const SIGNATURE = [
  ['aletta', /aletta jacobs/i, null],
  ['rabenhaupt', /rabenhaupt/i, null],
  ['meeuw', /^meeuw$/i, 'Q83969202'],
  ['veulen', /^veulen$/i, 'Q2326399'],
  ['riet', /wuivend riet/i, null],
  ['joris', /sint[- ]joris/i, 'Q2037101'],
];
export function signatureShape(a) {
  for (const [shape, re, q] of SIGNATURE) if (re.test(a.name ?? '') || (q && a.qid === q)) return shape;
  return null;
}

/** Vormfamilie: 'peerd' | eigen silhouet (zie signatureShape) | 'statue' | 'bust' | 'sculpture' | 'installation' | 'plate' (mosaic/mural). */
export function artShape(a) {
  if (isPeerd(a)) return 'peerd';
  const sig = signatureShape(a);
  if (sig) return sig;
  return a.type === 'mosaic' || a.type === 'mural' ? 'plate' : a.type;
}

/** Materiaalkleur: 'brons' | 'steen' | 'cortenstaal' | 'koper' (patina) (uit OSM `material`, anders volgens soort). */
export function artMaterial(a) {
  const m = String(a.material ?? '').toLowerCase();
  if (/bronze|brons|messing|brass|copper/.test(m)) return 'brons';
  if (/stone|granit|marble|limestone|concrete|ceramic|sandstone/.test(m)) return 'steen';
  if (/steel|iron|metal|glass/.test(m)) return 'cortenstaal';
  const sig = signatureShape(a);
  if (sig === 'riet') return 'cortenstaal';
  if (sig === 'joris') return 'koper'; // bronzen Joris met groene patina
  if (sig || isPeerd(a)) return 'brons';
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
    if ((a.type === 'mosaic' || a.type === 'mural') && placer.nearestWall) { // tegen de dichtstbijzijnde gevel binnen WALL_REACH
      const w = placer.nearestWall(a.x, a.z, WALL_REACH);
      if (w) {
        const x = w.x + w.nx * 0.04, z = w.z + w.nz * 0.04;
        if (!placer.onRoadway(x, z)) {
          out.push({ ...a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, rot: Math.round(Math.atan2(w.nx, w.nz) * 100) / 100, wall: 1 });
          continue;
        }
      }
    }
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

/** Schaal van een kunstwerk: abstracte beelden en het riet volgen de OSM-`sz` (0,8..1,8 × ), de rest 1. */
export function artScale(shape, a) {
  return a.sz && (shape === 'sculpture' || shape === 'riet') ? Math.min(1.8, Math.max(0.8, a.sz / 3.5)) : 1;
}

/**
 * Botsvlak (lokaal, voor de rotatie) naar de werkelijke voet van het beeld: [halve breedte x, halve diepte z, middelpunt x, middelpunt z].
 * Maten uit lib/kunstModels.js; abstracte beelden per variant (0..2) en geschaald met `k`.
 */
export function artCollision(shape, variant = 0, k = 1) {
  const v = Math.floor(variant * 3);
  switch (shape) {
    case 'rabenhaupt': return [0.65, 0.65, 0, 0];           // plint 1,3 × 1,3
    case 'peerd': return [1.0, 2.0, 0.35, 0.3];             // plint 2 × 4, verschoven naar de man toe
    case 'joris': return [2.4, 0.7, 0, 0];                  // blok 4,8 × 1,4
    case 'riet': return [0.7 * k, 0.7 * k, 0, 0];           // voet 1,4 × 1,4 (met schaal)
    case 'veulen': return [0.55, 0.9, 0, 0];
    case 'aletta': return [0.38, 0.38, 0, 0];
    case 'meeuw': case 'bust': return [0.35, 0.35, 0, 0];
    case 'statue': return [0.48, 0.48, 0, 0];
    case 'plate': return [1.5, 0.3, 0, 0];
    case 'installation': return [1.3, 0.3, 0, 0];
    default: return v === 1 ? [0.62 * k, 0.62 * k, 0, 0] : [0.55 * k, 0.55 * k, 0, 0]; // sculpture: ring / voet
  }
}
