// Als EERSTE import van main.js: bepaalt de negen grafische proeven (?mooi=, losse vlaggen, bewaarde menukeuze) en zet
// ze als vlaggen in de URL (history.replaceState), vóór de modules die ze uit location.search lezen. Zie graphicsFlags.js.
import { resolveGraphics, parseStored } from './graphicsFlags.js';

export const GRAFISCH_KEY = 'gta-grun.grafisch';
let stored = null;
try { stored = parseStored(localStorage.getItem(GRAFISCH_KEY)); } catch { /* geen opslag */ }
/** Gekozen stand van de negen onderdelen voor deze sessie ({ licht: bool, … }) en of de URL ze bepaalde. */
export const GRAFISCH = typeof location === 'undefined' ? { flags: {}, preset: null } : resolveGraphics(location.search, stored);
if (typeof location !== 'undefined' && GRAFISCH.search !== location.search) {
  try { history.replaceState(history.state, '', `${location.pathname}${GRAFISCH.search}${location.hash}`); } catch { /* sandbox */ }
}
