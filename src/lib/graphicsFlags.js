// Grafische proeven (tien vlaggen, sinds 30-12 standaard aan) in één voorinstelling: ?mooi=1 = alle aan, ?mooi=0 = alle uit.
// Rangorde per onderdeel: eigen URL-vlag (?blur=0 / ?blur=1 …) > ?mooi > bewaarde menukeuze > aan.
// `resolveGraphics` is puur; src/lib/graphicsBoot.js past de uitkomst vóór alle andere modules op de URL toe, zodat de
// bestaande lezers (townLight, slijt, groundPbr, waterReflection, shadowLevels, gevelStijl, post, treeModels, beeld, renderSystem/aa) ongewijzigd
// hun eigen vlag uit location.search lezen.

/** id, URL-parameter, waarde die 'aan' betekent, menutitel-sleutel (src/strings.js: `graf.<id>`). */
export const GRAFISCH_ONDERDELEN = [
  { id: 'licht', param: 'licht', on: '2' },
  { id: 'slijt', param: 'slijt', on: '1' },
  { id: 'grond', param: 'grond', on: '2' },
  { id: 'spiegel', param: 'spiegel', on: '2' },
  { id: 'schaduw', param: 'schaduw', on: '2' },
  { id: 'stijl', param: 'stijl', on: '1' },
  { id: 'blur', param: 'blur', on: '1' },
  { id: 'bomen', param: 'bomen', on: '2' },
  { id: 'beeld', param: 'beeld', on: '2' }, // camera-curve + HDR-lucht (src/lib/beeld.js)
  { id: 'taa', param: 'aa', on: 'taa' }, // temporele anti-aliasing, MSAA uit (src/lib/taa.js)
];

/** Alle parameters die het menu bij een wijziging uit de URL haalt (zodat de bewaarde keuze weer telt). */
export const GRAFISCH_PARAMS = ['mooi', ...GRAFISCH_ONDERDELEN.map((o) => o.param)];

/**
 * @param {string} search  location.search
 * @param {Record<string, boolean>|null} stored  bewaarde menukeuze
 * @returns {{ flags: Record<string, boolean>, search: string, preset: '1'|'0'|null }}
 *   `search` = de URL-query met de aan-vlaggen erin (onaangeroerd als er niets te doen is).
 */
export function resolveGraphics(search = '', stored = null) {
  const q = new URLSearchParams(search);
  const m = q.get('mooi');
  const preset = m === '1' || m === '0' ? m : null;
  const flags = {};
  for (const o of GRAFISCH_ONDERDELEN) {
    const raw = q.get(o.param);
    if (raw !== null) flags[o.id] = raw === o.on || (o.id === 'stijl' && (raw === 'stad' || raw === 'proef'));
    else if (preset) flags[o.id] = preset === '1';
    else flags[o.id] = stored ? !!stored[o.id] : true;
    if (raw === null && flags[o.id]) q.set(o.param, o.on);
  }
  const s = q.toString();
  return { flags, search: s ? `?${s}` : '', preset };
}

/** Bewaarde keuze lezen (alleen booleans per bekend onderdeel). */
export function parseStored(json) {
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== 'object') return null;
    const out = {};
    for (const o of GRAFISCH_ONDERDELEN) out[o.id] = v[o.id] === true;
    return out;
  } catch { return null; }
}

/**
 * fps-wacht: meldt één keer (true) als de fps `secs` seconden aaneen onder `min` blijft. Frames > `gap` s (tab op
 * de achtergrond, pauze) tellen niet mee en breken de reeks. Schakelt zelf niets uit.
 */
export function createFpsWatch({ min = 40, secs = 5, gap = 0.5, window: win = 1 } = {}) {
  let last = null, acc = 0, n = 0, below = 0, done = false;
  return {
    /** now in seconden; geeft true op het moment van de melding. */
    tick(now) {
      if (done) return false;
      const dt = last == null ? 0 : now - last; last = now;
      if (dt > gap) { acc = 0; n = 0; below = 0; return false; }
      acc += dt; n++;
      if (acc < win) return false;
      const fps = n / acc; acc = 0; n = 0;
      below = fps < min ? below + win : 0;
      if (below >= secs) { done = true; return true; }
      return false;
    },
  };
}
