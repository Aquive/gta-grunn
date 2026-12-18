// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/keyboardLayout.ts, aangepast voor GTA Grunn
// Aangepast: zonder DOM-keuzelijst en pianotoetsen; toetsen zijn al fysiek (KeyboardEvent.code), dus AZERTY verandert
// alleen de opschriften (WASD → ZQSD) en de plek van M (Semicolon). De layout wordt herkend via
// navigator.keyboard.getLayoutMap() (Chromium), met ?toetsen=azerty|qwerty en localStorage `gta-grun-toetsen` als keuze.
const KEY = 'gta-grun-toetsen';

// Walking and the secondary action already use KeyboardEvent.code. Keep
// their physical positions together.
export function layoutLabels(azerty, override = {}) {
  const movement = azerty ? 'ZQSD' : 'WASD';
  const action = azerty ? 'W' : 'Z';
  const labels = { WASD: movement, A: movement[1], W: movement[0], Z: action, ...override };
  return {
    movement,
    action,
    help: (text) => text.replace(/\b(WASD|[AWZEV]|Space)\b/g, (k) => labels[k] ?? k),
    prompt: (text) => text.replace(/\(([EZ])\)$/, (_, k) => '(' + (labels[k] ?? k) + ')'),
  };
}

/** Toetsopschriften in de H-lijst: op AZERTY staat W waar Z staat, A waar Q (en omgekeerd); WASD → ZQSD. */
export function relabel(text, azerty) {
  const swap = { W: 'Z', A: 'Q', Q: 'A', Z: 'W' };
  return azerty ? text.replace(/\b[WAQZ]\b/g, (k) => swap[k]) : text;
}

/** M (stil) zit op AZERTY op de Semicolon-toets. */
export const muteCode = (azerty, code) => code === 'KeyM' || (azerty && code === 'Semicolon');

let current = null;
/** Keuze: ?toetsen=…, dan localStorage, dan automatisch (async: getLayoutMap). Geeft { azerty } dat bijwerkt. */
export function detectLayout(search = typeof location !== 'undefined' ? location.search : '', storage = typeof localStorage !== 'undefined' ? localStorage : null, nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (current) return current;
  const state = (current = { azerty: false, source: 'standaard' });
  const q = new URLSearchParams(search).get('toetsen');
  if (q === 'azerty' || q === 'qwerty') { state.azerty = q === 'azerty'; state.source = 'url'; return state; }
  let saved = null;
  try { saved = storage?.getItem(KEY); } catch { /* geen opslag */ }
  if (saved === 'azerty' || saved === 'qwerty') { state.azerty = saved === 'azerty'; state.source = 'opgeslagen'; return state; }
  try {
    nav?.keyboard?.getLayoutMap?.().then((map) => {
      if (state.source !== 'standaard') return;
      const w = map.get('KeyW'), q2 = map.get('KeyQ');
      if (w || q2) { state.azerty = w === 'z' || q2 === 'a'; state.source = 'toetsenbord'; }
    }).catch(() => {});
  } catch { /* geen getLayoutMap */ }
  return state;
}
export function resetLayoutForTest() { current = null; }
