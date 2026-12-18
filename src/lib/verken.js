// Verken-menu (toets V): pure logica zonder DOM/three. Idee en opzet naar leuven.site (g-discover.ts:
// zoeken met losse woorden, verzamelbare plekken; g-postcard.ts: ansichtkaart), MIT-licentie,
// Copyright (c) 2026 Living Boston contributors. Hier opnieuw geschreven in de stijl van dit project.

/** Categorieën van landmarks, in menuvolgorde. `icon` = teken op kaart en in de lijst. */
export const CATEGORIES = [
  { id: 'kerk', label: 'Kerk/toren', icon: '✝', color: '#f5c400' },
  { id: 'museum', label: 'Museum', icon: 'M', color: '#ff9f43' },
  { id: 'plein', label: 'Plein', icon: '▦', color: '#e8dcae' },
  { id: 'park', label: 'Park', icon: '♣', color: '#5fbf6a' },
  { id: 'water', label: 'Water/brug', icon: '≈', color: '#4fb3c8' },
  { id: 'cultuur', label: 'Cultuur', icon: '♪', color: '#d07fe0' },
  { id: 'universiteit', label: 'Universiteit', icon: 'U', color: '#7fa8ff' },
  { id: 'station', label: 'Station', icon: 'S', color: '#ffd84a' },
  { id: 'uitgaan', label: 'Uitgaan', icon: '★', color: '#ff6b81' },
  { id: 'markt', label: 'Markt/winkels', icon: '€', color: '#f0c040' },
];
export const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

/** Straal (m) waarbinnen een landmark als ontdekt telt (rond het doel én rond de loopspawn). */
export const DISCOVER_RADIUS = 35;

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const r2 = (v) => Math.round(v * 100) / 100;

/** `?x=&z=&h=` van een loopspawn [x, z, h]. */
export function spawnQuery(walk) {
  return `?x=${r2(walk[0])}&z=${r2(walk[1])}&h=${r2(walk[2] ?? 0)}`;
}
/** `?campos=&look=&fov=` van een standpunt {pos:[x,h,z], look:[x,h,z], fov?}. */
export function viewQuery(view) {
  const v3 = (a) => a.map(r2).join(',');
  return `?campos=${v3(view.pos)}&look=${v3(view.look)}${view.fov ? `&fov=${r2(view.fov)}` : ''}`;
}

/** Kijkrichting h (rad, 0 = noord, met de klok mee) van (x, z) naar (tx, tz). Zelfde conventie als `?h=`. */
export const headingTo = (x, z, tx, tz) => Math.atan2(tx - x, -(tz - z));

/**
 * Controle van de landmarklijst. `inPlay(x, z)` = binnen het speelgebied. Geeft een lijst foutmeldingen (leeg = goed).
 */
export function validateLandmarks(list, { inPlay = () => true } = {}) {
  const errors = [];
  const ids = new Set();
  for (const it of list) {
    const tag = it?.id ?? '?';
    if (!it?.id || ids.has(it.id)) errors.push(`${tag}: id ontbreekt of dubbel`);
    ids.add(it?.id);
    if (!it?.name) errors.push(`${tag}: naam ontbreekt`);
    if (!CATEGORY[it?.cat]) errors.push(`${tag}: onbekende categorie ${it?.cat}`);
    if (!it?.text || it.text.length < 20 || it.text.length > 320) errors.push(`${tag}: beschrijving ontbreekt of te lang/kort`);
    if (!Array.isArray(it?.at) || !num(it.at[0]) || !num(it.at[1])) errors.push(`${tag}: doelpunt 'at' ongeldig`);
    const w = it?.walk;
    if (!Array.isArray(w) || !num(w[0]) || !num(w[1]) || !num(w[2])) errors.push(`${tag}: loopspawn ongeldig`);
    else if (!inPlay(w[0], w[1])) errors.push(`${tag}: loopspawn buiten het speelgebied`);
    const v = it?.view;
    if (!v || !Array.isArray(v.pos) || !Array.isArray(v.look) || ![...v.pos, ...v.look].every(num) || v.pos.length !== 3 || v.look.length !== 3) errors.push(`${tag}: standpunt ongeldig`);
    else {
      if (!inPlay(v.pos[0], v.pos[2])) errors.push(`${tag}: standpunt buiten het speelgebied`);
      if (v.fov != null && !(v.fov > 5 && v.fov < 120)) errors.push(`${tag}: fov ${v.fov} ongeldig`);
    }
  }
  return errors;
}

/** Alleen de items waarvan loopspawn en standpunt in het speelgebied liggen. */
export const playableLandmarks = (list, inPlay) => list.filter((it) => validateLandmarks([it], { inPlay }).length === 0);

// ---------- spawns uit tekst (docs/panden/*.md, commitberichten) ----------

const NUM = '-?\\d+(?:\\.\\d+)?';
const RE_WALK = new RegExp(`[?&]x=(${NUM})&z=(${NUM})(?:&h=(${NUM}))?`);
const RE_POSE = new RegExp(`campos=(${NUM}),(${NUM}),(${NUM})&?\\s*look=(${NUM}),(${NUM}),(${NUM})(?:&?\\s*(?:up=${NUM},${NUM},${NUM})?&?\\s*fov=(${NUM}))?`);

/** Eerste loopspawn `?x=&z=[&h=]` in een tekst → [x, z, h] of null. */
export function walkFromText(text) {
  const m = RE_WALK.exec(String(text ?? ''));
  return m ? [+m[1], +m[2], m[3] != null ? +m[3] : 0] : null;
}
/** Eerste camerastandpunt `campos=…&look=…[&fov=]` (ook de verify-poseregels `campos=… look=… fov=`) → view of null. */
export function viewFromText(text) {
  const m = RE_POSE.exec(String(text ?? ''));
  if (!m) return null;
  return { pos: [+m[1], +m[2], +m[3]], look: [+m[4], +m[5], +m[6]], fov: m[7] != null ? +m[7] : 60 };
}

/**
 * Standpunt en loopspawn uit een pand-document (docs/panden/<pand>.md): regels met "Spawn" gaan voor,
 * anders de eerste verify-pose (`1 foto:… campos=… look=… fov=`). Titel = eerste kop.
 */
export function parsePandDoc(md) {
  const text = String(md ?? '');
  const lines = text.split('\n');
  const spawnLines = lines.filter((l) => /spawn/i.test(l)).join('\n');
  const title = (/^#\s+(.+)$/m.exec(text)?.[1] ?? '').trim();
  const intro = lines.find((l, i) => i > 0 && l.trim() && !l.startsWith('#') && !l.startsWith('|'))?.trim() ?? '';
  return {
    title,
    intro,
    walk: walkFromText(spawnLines),
    view: viewFromText(spawnLines) ?? viewFromText(text),
  };
}

const TECH = /\b(dsm|lidar|ahn|bag|commons|mapillary|foto|maten|maat|assen|afmeting|hoogtes?|indeling|verdeling|ritme|silhouet|globaal|volgorde|cm|px|lod|script|glb|model|afmetingen|frontaal|schuin|rijen|per vlak|van boven|alle kanten|dakvorm)\b|[\/`±=]|\.mjs|\.md/i;
/**
 * Korte spelerszin uit een pand-document: de zichtbare details uit de "Gezien"-regel (zonder technische termen,
 * bestandsnamen of maten), anders een nette standaardzin.
 */
export function pandPlayerText(md) {
  const text = String(md ?? '');
  const m = /\*\*Gezien[^*]*:\*\*([\s\S]*?)(?=\*\*|\n\s*\n|$)/i.exec(text);
  const parts = [];
  if (m) {
    const flat = m[1].replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ');
    for (const raw of flat.split(/[,;]/)) {
      const p = raw.replace(/[\s.:\-–]+$/, '').replace(/^de\s+/i, '').trim();
      if (p.length < 4 || p.length > 60 || TECH.test(p) || /\d/.test(p)) continue;
      if (!parts.includes(p)) parts.push(p);
      if (parts.length === 3) break;
    }
  }
  if (!parts.length) return "Nagebouwd naar foto's als eigen 3D-model, met de echte gevel, kleuren en details.";
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} en ${parts[parts.length - 1]}`;
  return `Nagebouwd naar foto's, met onder meer ${list}.`;
}

const prettyName = (naam) => naam.replace(/^gm-/, 'Grote Markt ').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Leesbare titel: "# Korenbeurs Groningen (Vismarkt)" → "Korenbeurs Groningen (Vismarkt)"; zonder kop de pandnaam. */
const TITLE_FIX = { noorderplantsoen: 'Paviljoen en Muziekkoepel (Noorderplantsoen)' };
const cleanTitle = (t, naam) => TITLE_FIX[naam] ?? (t ? t.replace(/[`*_]/g, '').replace(/\s+—.*$/, '').replace(/\s*\((?:gm-[a-z0-9-]+)\)/, '').replace(/,\s*rijksmonument\s+\d+/, '').slice(0, 70) : prettyName(naam));

/**
 * Elk gebakken pand uit placements.json als verbetering. `docs` = { 'docs/panden/x.md': tekst }, `dates` = { naam: 'YYYY-MM-DD' }.
 * Panden zonder spawn of standpunt vallen terug op een standpunt vóór het eerste anker (richting = gevelnormaal).
 */
export function pandItems(placements, docs = {}, dates = {}) {
  const out = [];
  const list = placements?.panden ?? [];
  list.forEach((p, i) => {
    if (!p?.naam) return;
    const info = parsePandDoc(docs[p.bron] ?? '');
    let { walk, view } = info;
    if (!walk && !view) {
      const d = p.delen?.[0];
      if (!d?.anker) return;
      const a = ((d.richting ?? 0) * Math.PI) / 180, dist = 14;
      const x = d.anker[0] + Math.sin(a) * dist, z = d.anker[1] - Math.cos(a) * dist;
      view = { pos: [r2(x), 1.7, r2(z)], look: [d.anker[0], 6, d.anker[1]], fov: 60 };
    }
    if (!walk && view) walk = [view.pos[0], view.pos[2], r2(headingTo(view.pos[0], view.pos[2], view.look[0], view.look[2]))];
    out.push({
      id: `pand:${p.naam}`, kind: 'pand', title: cleanTitle(info.title, p.naam), date: dates[p.naam] ?? null, order: i,
      text: pandPlayerText(docs[p.bron]),
      walk, view, source: p.bron ?? null,
    });
  });
  return out;
}

/** Changelog-regels (public/changelog.json) met een spawn in de tekst of in het veld `spawn` (uit de commitbody). */
export function changelogItems(changelog) {
  const out = [];
  for (const day of changelog?.days ?? []) {
    for (const e of day.entries ?? []) {
      const src = `${e.spawn ?? ''} ${e.text ?? ''}`;
      const walk = walkFromText(src), view = viewFromText(src);
      if (!walk && !view) continue;
      const title = e.text.replace(/\s*\(?[?&][a-z]+=.*$/i, '').slice(0, 90);
      const plain = e.text.replace(/\([^)]*\)/g, '').replace(/`[^`]*`|\S*[\/][^\s,]*|\S+\.(?:js|mjs|md|json)\b/g, '').replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim();
      out.push({ id: `log:${e.hash}`, kind: 'systeem', title, date: e.date, text: plain.charAt(0).toUpperCase() + plain.slice(1), walk, view, source: 'changelog' });
    }
  }
  return out;
}

/** Handmatige lijst normaliseren (src/data/verbeteringen.js). */
export function manualItems(list) {
  return (list ?? []).map((it, i) => ({ kind: 'systeem', order: i, ...it, id: `hand:${it.id}` }));
}

/** Alles samen: ontdubbeld op id, filter 'alles' | 'pand' | 'systeem', nieuwste eerst (zonder datum achteraan, daarbinnen later in de bron eerst). */
export function mergeImprovements(groups, filter = 'alles') {
  const seen = new Set(), all = [];
  for (const it of groups.flat()) {
    if (!it || seen.has(it.id)) continue;
    seen.add(it.id);
    if (filter !== 'alles' && it.kind !== filter) continue;
    all.push(it);
  }
  return all.sort((a, b) => {
    if (a.date !== b.date) return !a.date ? 1 : !b.date ? -1 : a.date < b.date ? 1 : -1;
    return (b.order ?? 0) - (a.order ?? 0);
  });
}

// ---------- ontdekken ----------

/** Gelezen set ontdekte ids uit opslag (string JSON-lijst). */
export function loadDiscovered(raw) {
  try { const a = JSON.parse(raw); return new Set(Array.isArray(a) ? a.filter((s) => typeof s === 'string') : []); } catch { return new Set(); }
}
export const saveDiscovered = (set) => JSON.stringify([...set].sort());

/**
 * Nieuw ontdekte landmarks rond (x, z): binnen `radius` van het doelpunt of de loopspawn. Wijzigt `set` en geeft de
 * nieuwe items terug (meestal 0 of 1).
 */
export function discoverAt(set, list, x, z, radius = DISCOVER_RADIUS) {
  const found = [];
  const r2v = radius * radius;
  for (const it of list) {
    if (set.has(it.id)) continue;
    const near = (p) => p && (p[0] - x) ** 2 + (p[1] - z) ** 2 <= r2v;
    if (near(it.at) || near(it.walk)) { set.add(it.id); found.push(it); }
  }
  return found;
}

/** "12/30 ontdekt"-teller: alleen ids die in de lijst staan tellen mee. */
export function discoveredCount(set, list) {
  let n = 0;
  for (const it of list) if (set.has(it.id)) n++;
  return { n, total: list.length };
}

// ---------- zoeken (naar leuven g-discover: losse woorden, accenten weg) ----------

export const fold = (text) => String(text ?? '').normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Filterfunctie: elk woord van de zoekvraag moet voorkomen (samengestelde woorden mogen los geschreven). */
export function matcher(query) {
  const words = fold(query).split(' ').filter(Boolean);
  return (label) => {
    const hay = fold(label).replaceAll(' ', '');
    return words.every((w) => hay.includes(w));
  };
}

// ---------- ansichtkaart ----------

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
/** "18 december 2026" (datum = Date of {y, m, d} met m 1-based). */
export function formatDateNl(d) {
  if (d instanceof Date) return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return `${d.d} ${MONTHS[d.m - 1]} ${d.y}`;
}

/** Plaatsnaam voor de kaart: dichtstbijzijnde landmark binnen `maxDist` m, anders de straat, anders "Groningen". */
export function placeName(list, x, z, street = null, maxDist = 90) {
  let best = null, bd = maxDist * maxDist;
  for (const it of list) {
    const d = (it.at[0] - x) ** 2 + (it.at[1] - z) ** 2;
    if (d < bd) { bd = d; best = it; }
  }
  return best?.name ?? street ?? 'Groningen';
}

/** Galerij in localStorage: nieuwste voorop, hooguit `max` kaarten. */
export function addToGallery(list, card, max = 12) {
  return [card, ...(Array.isArray(list) ? list : [])].slice(0, max);
}
