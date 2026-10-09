// Bronnenlijst voor het Esc-menu. Commons-foto's worden alleen getoond als ze in het spel
// gebruikt worden (usedKeys); in deze versie is dat nog leeg.
import { formatCreditLine } from './lib/credits.js';

const STATIC_CREDITS = [
  { name: 'OpenStreetMap', text: 'Kaartdata © OpenStreetMap-bijdragers, ODbL', url: 'https://www.openstreetmap.org/copyright' },
  { name: '3D BAG', text: 'Gebouwgegevens: 3D BAG / BAG, TU Delft en Kadaster, CC BY 4.0', url: 'https://3dbag.nl/' },
  { name: 'Poly Haven', text: 'Texturen en HDRI’s: Poly Haven, CC0', url: 'https://polyhaven.com/' },
  { name: 'Kenney', text: 'Rigged spelerpersonage en animaties: Animated Characters Protagonists, CC0', url: 'https://kenney.nl/assets/animated-characters-protagonists' },
];

/** usedPhotos: array van commons.json-records die in het spel gebruikt worden. */
export function createCredits({ usedPhotos = [] } = {}) {
  const el = document.createElement('div');
  el.className = 'credits';
  el.hidden = true;
  const style = document.createElement('style');
  style.textContent = '#menu .credits { margin-top: 14px; font-size: 13px; max-height: 40vh; overflow-y: auto; } #menu .credits ul { margin: 0; padding-left: 18px; } #menu .credits li { margin: 4px 0; } #menu .credits a { color: #f5c400; } #menu .credits h3 { margin: 10px 0 4px; font-size: 14px; } #menu .credits[hidden] { display: none; }';
  el.append(style);
  const ul = document.createElement('ul');
  for (const c of STATIC_CREDITS) {
    const li = document.createElement('li');
    const a = document.createElement('a'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = c.name;
    li.append(a, ' — ' + c.text);
    ul.append(li);
  }
  el.append(ul);
  if (usedPhotos.length) {
    const h = document.createElement('h3'); h.textContent = 'Foto’s (Wikimedia Commons)';
    const pl = document.createElement('ul');
    for (const p of usedPhotos) {
      const li = document.createElement('li');
      const a = document.createElement('a'); if (/^https:/.test(p.pageUrl)) a.href = p.pageUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = p.title;
      li.append(a, ' — ' + formatCreditLine(p));
      pl.append(li);
    }
    el.append(h, pl);
  }
  return { el, toggle() { el.hidden = !el.hidden; } };
}
