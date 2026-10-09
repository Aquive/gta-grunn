import { describe, it, expect } from 'vitest';
import { isAllowedLicense, stripHtml, toPhotoRecord } from '../src/lib/commonsLicense.js';
import { parseReferenceLinks, parseCommonsUrl } from '../src/lib/referenceLinks.js';
import { readFileSync } from 'node:fs';

describe('isAllowedLicense', () => {
  it.each(['CC0', 'CC0 1.0', 'Public domain', 'PD-old-70', 'PD-self', 'CC BY 4.0', 'CC BY 2.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0 NL', 'cc-by-sa-3.0', 'CC-BY-3.0'])('toegestaan: %s', (l) => {
    expect(isAllowedLicense(l)).toBe(true);
  });
  it.each(['GFDL', 'GFDL 1.2', 'Fair use', 'CC BY-NC 4.0', 'CC BY-ND 2.0', 'All rights reserved', '', undefined, null, 'Copyrighted free use'])('geweigerd: %s', (l) => {
    expect(isAllowedLicense(l)).toBe(false);
  });
  it('samengestelde GFDL-string wordt conservatief geweigerd', () => {
    expect(isAllowedLicense('GFDL + CC BY-SA 3.0')).toBe(false);
  });
});

describe('stripHtml', () => {
  it('haalt tags en entiteiten weg', () => {
    expect(stripHtml('<a href="//x" title="User:A">Jan &amp; Piet</a>')).toBe('Jan & Piet');
  });
  it('behandelt br, spaties en numerieke entiteiten', () => {
    expect(stripHtml('A<br/>  B&#233;')).toBe('A Bé');
  });
  it('geeft lege string voor niet-strings', () => {
    expect(stripHtml(undefined)).toBe('');
  });
});

describe('toPhotoRecord', () => {
  const ii = { url: 'https://u/x.jpg', thumburl: 'https://u/t.jpg', descriptionurl: 'https://c/File:X.jpg', extmetadata: {
    LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://cc/4' }, Artist: { value: '<b>Anna</b>' }, DateTimeOriginal: { value: '2020-01-01' } } };
  it('bouwt een record', () => {
    expect(toPhotoRecord('File:X.jpg', ii, 'B01')).toMatchObject({ refId: 'B01', title: 'X.jpg', fileUrl: 'https://u/t.jpg', author: 'Anna', license: 'CC BY-SA 4.0', licenseUrl: 'https://cc/4' });
  });
  it('weigert ontbrekende licentie', () => {
    expect(toPhotoRecord('File:X.jpg', { url: 'u', extmetadata: {} }, 'B01')).toBeNull();
  });
});

describe('referentiedocument', () => {
  it('parseCommonsUrl herkent soorten', () => {
    expect(parseCommonsUrl('https://commons.wikimedia.org/wiki/Category:Grote_Markt_(Groningen)')).toEqual({ type: 'category', value: 'Category:Grote Markt (Groningen)' });
    expect(parseCommonsUrl('https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=Groningen%20Herestraat')).toEqual({ type: 'search', value: 'Groningen Herestraat' });
    expect(parseCommonsUrl('https://example.com/')).toBeNull();
  });
  it('parseert tabelrijen en losse links', () => {
    const md = '| B02 | x | y | z | [F](https://commons.wikimedia.org/wiki/Category:Oude_Boteringestraat) |\nTekst [trapgevel](https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=trapgevel%20Nederland), [k](https://commons.wikimedia.org/wiki/File:A_b.jpg).';
    const l = parseReferenceLinks(md);
    expect(l.map((x) => [x.id, x.type])).toEqual([['B02', 'category'], ['X-trapgevel', 'search'], ['X-k', 'file']]);
  });
  it('het echte document levert alle B01-B15 en S01-S08', () => {
    const l = parseReferenceLinks(readFileSync(new URL('../docs/references/gevelreferenties.md', import.meta.url), 'utf8'));
    const ids = new Set(l.map((x) => x.id));
    for (let i = 1; i <= 15; i++) expect(ids.has('B' + String(i).padStart(2, '0'))).toBe(true);
    for (let i = 1; i <= 8; i++) expect(ids.has('S' + String(i).padStart(2, '0'))).toBe(true);
    expect(l.find((x) => x.url.includes('Grote_Markt_(Groningen)')).type).toBe('category');
  });
});

import { formatCreditLine, selectUsedPhotos } from '../src/lib/credits.js';
describe('credits', () => {
  it('formatteert en selecteert alleen gebruikte foto\'s', () => {
    const c = { photos: [{ pageUrl: 'a', author: 'X', license: 'CC BY 4.0' }, { pageUrl: 'b' }] };
    expect(selectUsedPhotos(c, ['a'])).toHaveLength(1);
    expect(selectUsedPhotos(c, [])).toEqual([]);
    expect(formatCreditLine(c.photos[0])).toBe('X, CC BY 4.0');
  });
});
