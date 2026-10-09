// Haalt Commons-links uit docs/references/gevelreferenties.md.

const LINK = /\[([^\]]+)\]\((https:\/\/commons\.wikimedia\.org\/wiki\/[^\s]*?\)?)\)(?=[\s,.;|]|$)/g;

/** Classificeer één Commons-URL: {type:'category'|'search'|'file', value}, anders null. */
export function parseCommonsUrl(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.hostname !== 'commons.wikimedia.org') return null;
  const path = decodeURIComponent(u.pathname);
  if (path === '/wiki/Special:MediaSearch') {
    const q = u.searchParams.get('search');
    return q ? { type: 'search', value: q } : null;
  }
  if (path.startsWith('/wiki/Category:')) return { type: 'category', value: path.slice('/wiki/'.length).replace(/_/g, ' ') };
  if (path.startsWith('/wiki/File:')) return { type: 'file', value: path.slice('/wiki/'.length).replace(/_/g, ' ') };
  return null;
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Geeft [{id, label, type, value, url}]. Tabelrijen beginnend met B##/S## krijgen die code;
 * overige links krijgen "X-<slug van linktekst>". Dubbele (id, url) worden samengevoegd.
 */
export function parseReferenceLinks(markdown) {
  const out = [];
  const seen = new Set();
  for (const line of markdown.split('\n')) {
    const row = /^\|\s*([BS]\d{2})\s*\|/.exec(line);
    for (const m of line.matchAll(LINK)) {
      const parsed = parseCommonsUrl(m[2]);
      if (!parsed) continue;
      const id = row ? row[1] : `X-${slug(m[1])}`;
      const key = `${id}|${m[2]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id, label: m[1], ...parsed, url: m[2] });
    }
  }
  return out;
}
