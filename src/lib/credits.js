/** Eén regel naamsvermelding voor een commons.json-record. */
export function formatCreditLine(p) {
  return `${p.author || 'onbekend'}, ${p.license || ''}`.replace(/,\s*$/, '');
}

/** Selecteer records uit commons.json waarvan de pagina-URL in `usedPageUrls` staat. */
export function selectUsedPhotos(commons, usedPageUrls) {
  const used = new Set(usedPageUrls);
  const seen = new Set();
  return (commons?.photos || []).filter((p) => used.has(p.pageUrl) && !seen.has(p.pageUrl) && seen.add(p.pageUrl));
}
