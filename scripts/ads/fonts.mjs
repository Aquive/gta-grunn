// Fonts voor de reclameposters (scripts/build-ads.mjs): alleen OFL-1.1 (Google Fonts, GitHub google/fonts).
// Ze worden gedownload naar .cache/fonts/ (gitignored); de gerenderde webp's bevatten ze alleen als bitmap.
import { mkdir, writeFile, access } from 'node:fs/promises';

const RAW = 'https://raw.githubusercontent.com/google/fonts/main/ofl';
/** family = CSS-naam; weight/stretch = bereik van het (variabele) font. Credits: src/credits.js en README.md. */
export const FONTS = Object.freeze([
  { family: 'Anton', file: 'Anton-Regular.ttf', dir: 'anton', role: 'condensed display (PTT, GrunnFit, KEI, Eierbal Express)' },
  { family: 'Archivo', file: 'Archivo[wdth,wght].ttf', dir: 'archivo', weight: '100 900', stretch: '62% 125%', role: 'grotesk sans (bodytekst, Fiets \'m D\'r In)' },
  { family: 'Playfair Display', file: 'PlayfairDisplay[wght].ttf', dir: 'playfairdisplay', weight: '400 900', role: 'serif (KamerKrap, Ome Loeks, Eierbal Festival)' },
  { family: 'Space Grotesk', file: 'SpaceGrotesk[wght].ttf', dir: 'spacegrotesk', weight: '300 700', role: 'tech sans (EemPay, Privacy+, AI Academy, Noordelijk Licht)' },
  { family: 'Public Sans', file: 'PublicSans[wght].ttf', dir: 'publicsans', weight: '100 900', role: 'overheidssans (Gemeente Grunn)' },
  { family: 'Caveat Brush', file: 'CaveatBrush-Regular.ttf', dir: 'caveatbrush', role: 'markerhandschrift (Fiets Vermist, oproepen)' },
  { family: 'Courier Prime', file: 'CourierPrime-Regular.ttf', dir: 'courierprime', role: 'typemachine (afscheurstrookjes, oproepen)' },
]);

export const fontUrl = (f) => `${RAW}/${f.dir}/${encodeURIComponent(f.file)}`;

/** Download ontbrekende fonts naar `dir` (absolute map); geeft [{...font, path}] terug. */
export async function ensureFonts(dir) {
  await mkdir(dir, { recursive: true });
  const out = [];
  for (const f of FONTS) {
    const path = `${dir}/${f.file}`;
    try { await access(path); } catch {
      const r = await fetch(fontUrl(f));
      if (!r.ok) throw new Error(`font ${f.family}: HTTP ${r.status} (${fontUrl(f)})`);
      await writeFile(path, Buffer.from(await r.arrayBuffer()));
      console.log(`font gedownload: ${f.family}`);
    }
    out.push({ ...f, path });
  }
  return out;
}

/** @font-face-regels met file://-paden (de render-pagina is zelf een file://-pagina). */
export function fontFaceCss(fonts) {
  return fonts.map((f) => `@font-face{font-family:'${f.family}';src:url('file://${encodeURI(f.path).replace(/\[/g, '%5B').replace(/\]/g, '%5D')}');${f.weight ? `font-weight:${f.weight};` : ''}${f.stretch ? `font-stretch:${f.stretch};` : ''}}`).join('\n');
}
