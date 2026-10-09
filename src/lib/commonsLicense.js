// Licentiecheck en HTML-opschoning voor Wikimedia Commons-metadata (pure functies).

const ALLOWED = [
  /^cc0(\b|[-\s]|$)/,
  /^cc[-\s]?zero\b/,
  /^public domain\b/,
  /^pd([-\s]|$)/,
  /^cc[-\s]by[-\s]sa(\b|$)/,
  /^cc[-\s]by(\b|$)/,
];

/** Is deze licentienaam (extmetadata LicenseShortName / UsageTerms) toegestaan? */
export function isAllowedLicense(name) {
  if (typeof name !== 'string') return false;
  const s = name.trim().toLowerCase();
  if (!s) return false;
  // niet-vrije combinaties en niet-commerciële/no-derivs varianten nooit toestaan
  if (/\b(nc|nd)\b|non-?commercial|no-?deriv|fair use|all rights reserved|copyrighted/.test(s)) return false;
  // alleen strings die met een toegestane licentie beginnen; GFDL(-only) of samengesteld valt af
  return ALLOWED.some((re) => re.test(s));
}

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ' };

/** Strip HTML uit een auteursveld tot platte tekst. */
export function stripHtml(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m])
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

const val = (m, k) => (m && m[k] && typeof m[k].value === 'string' ? m[k].value : '');

/**
 * Zet een imageinfo-record om naar opslagformaat, of null als de licentie niet mag.
 * `title` is de paginatitel ("File:..."), `ii` het eerste imageinfo-element.
 */
export function toPhotoRecord(title, ii, refId) {
  if (!ii) return null;
  const m = ii.extmetadata || {};
  const license = val(m, 'LicenseShortName') || val(m, 'UsageTerms');
  if (!isAllowedLicense(license)) return null;
  return {
    refId,
    title: String(title).replace(/^File:/, ''),
    fileUrl: ii.thumburl || ii.url,
    originalUrl: ii.url,
    pageUrl: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(String(title).replace(/ /g, '_'))}`,
    author: stripHtml(val(m, 'Artist')) || 'onbekend',
    license: license.trim(),
    licenseUrl: val(m, 'LicenseUrl'),
    date: stripHtml(val(m, 'DateTimeOriginal')) || val(m, 'DateTime') || '',
  };
}
