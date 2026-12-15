import { project } from './coords.js';
import { bboxOf, pointInPolygon, distToSegment } from './polygon.js';

/**
 * Rijksmonumentenregister (RCE, CC0) → geveltypen (taak 44).
 * Volgorde = prioriteit (klokgevel boven halsgevel). Bij twijfel null: de bouwjaar-heuristiek in facades.js neemt het over.
 */
const TYPE_TABLE = [
  ['trapgevel', /\btrap(?:pen)?(?:-|\s)?(?:gevel|top)|\btrapgev|\bgetrapte?\s+(?:top|gevel|afsluiting)|\btrapvormige?\s+(?:top|gevel|afsluiting)/i],
  ['klokgevel', /\bklok(?:gevel|top)|\bklokgev|\bklokvormige?\s+(?:gevel|top|afsluiting)/i],
  ['halsgevel', /\bhals(?:gevel|top)|\bhalsgev/i],
  ['tuitgevel', /\btuit(?:gevel|top)|\btuitgev|\btuitvormige?\s+(?:gevel|top)/i],
  ['puntgevel', /\bpunt(?:gevel|top)|\bpuntgev|\bpuntvormige?\s+(?:gevel|top)/i],
  ['lijstgevel', /\blijstgevel|\blijstgev/i],
];
/** Een kroonlijst alleen zegt weinig: pas lijstgevel als de tekst over de voorgevel gaat en geen andere topgevel noemt. */
const CORNICE_RE = /\b(?:kroon|hoofd)lijst\b/i;
const FRONT_RE = /\bvoorgevel\b/i;
/** "voormalige trapgevel", "tegen de trapgevel van nr 5": niet de gevel van dit pand. */
const NOT_THIS_RE = /\b(?:voormalige?|vroegere?)\s+\w*(?:gevel|top)\b|\bvroeger\s+\w+\s+door\s+(?:een|de)\s+\w*(?:gevel|top)\b|\b(?:tegen|naast|van)\s+(?:de|het)\s+\w*(?:gevel|top)\s+van\s+(?:nr|nummer|het\s+buurpand)\b/gi;
const MATERIAL_TABLE = [
  ['zandsteen', /\bzandsteen\b|\bzandstenen\b|\bbentheimer\b/i],
  ['pleister', /\bgepleisterd|\bpleister|\bstuc(?:werk|omlijsting)?\b|\bgestucte?\b/i],
  ['natuursteen', /\bnatuursteen|\bnatuurstenen|\bhardsteen|\bhardstenen|\bmergel/i],
];
const ANKER_RE = /\bjaar(?:tal)?ankers?\b|anker(?:s)?\b[^.;]{0,40}\b1[0-9]{3}\b|\bjaartal[^.;]{0,25}anker/i;

export const GABLE_TYPES = TYPE_TABLE.map(([t]) => t);

/** Geveltype uit een RCE-omschrijving, of null. */
export function facadeTypeFrom(text) {
  if (!text) return null;
  const t = text.replace(NOT_THIS_RE, ' ');
  for (const [type, re] of TYPE_TABLE) if (re.test(t)) return type;
  return CORNICE_RE.test(t) && FRONT_RE.test(t) ? 'lijstgevel' : null;
}
/** Materiaalhint (zandsteen | pleister | natuursteen) of null. */
export function materialFrom(text) {
  if (!text) return null;
  for (const [m, re] of MATERIAL_TABLE) if (re.test(text)) return m;
  return null;
}
export const hasYearAnchors = (text) => !!text && ANKER_RE.test(text);

/** Tekst uit de HTML van een pagina op monumentenregister.cultureelerfgoed.nl/monumenten/<nr>. */
export function parseRegisterHtml(html) {
  const main = html.slice(Math.max(0, html.indexOf('<main')));
  const text = main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const iKad = lines.indexOf('Kadastrale aanduiding');
  const iOms = lines.indexOf('Omschrijving');
  const iOver = lines.indexOf('Overige gegevens');
  if (iOms < 0) return null;
  const naam = (iKad >= 0 ? lines.slice(iKad + 2, iOms)[0] : null) ?? null;
  const omschrijving = lines.slice(iOms + 1, iOver > iOms ? iOver : iOms + 2).join(' ');
  return { naam: naam ? naam.replace(/,\s*\d{4}\s?[A-Z]{2}\s+te\s+.*/, '') : null, omschrijving };
}

/** Kadastrale aanduiding ("Groningen K 3658") is geen bruikbare naam. */
export const cleanNaam = (n) => (n && !/^[A-Z][a-z]+ [A-Z]{1,2} \d+(?: [A-Z0-9]+)?$/.test(n.trim()) ? n.trim() : null);

/**
 * Koppelt monumentpunten ({nr, naam, omschrijving, lat, lon}) aan BAG-panden: punt in de footprint,
 * anders het dichtstbijzijnde pand binnen `snap` m. Zet `b.monument = {nr, naam, type?, materiaal?, ankers?}`.
 * @returns {number} aantal gekoppelde panden
 */
export function linkMonuments(buildings, monuments, { snap = 3 } = {}) {
  const cand = buildings.filter((b) => b.footprint && b.footprint.length >= 4 && !b.landmark)
    .map((b) => ({ b, box: bboxOf(b.footprint) }));
  let linked = 0;
  for (const m of monuments) {
    const p = project(m.lat, m.lon);
    let hit = null, best = snap;
    for (const { b, box } of cand) {
      if (p.x < box.minX - snap || p.x > box.maxX + snap || p.z < box.minZ - snap || p.z > box.maxZ + snap) continue;
      if (pointInPolygon([p.x, p.z], b.footprint)) { hit = b; best = -1; break; }
      for (let i = 0; i < b.footprint.length - 1; i++) {
        const d = distToSegment([p.x, p.z], b.footprint[i], b.footprint[i + 1]);
        if (d < best) { best = d; hit = b; }
      }
    }
    if (!hit || hit.monument) continue;
    const mon = { nr: m.nr };
    const naam = cleanNaam(m.naam);
    if (naam) mon.naam = naam;
    const type = facadeTypeFrom(m.omschrijving);
    if (type) mon.type = type;
    const mat = materialFrom(m.omschrijving);
    if (mat) mon.materiaal = mat;
    if (hasYearAnchors(m.omschrijving)) mon.ankers = true;
    hit.monument = mon;
    linked++;
  }
  return linked;
}
