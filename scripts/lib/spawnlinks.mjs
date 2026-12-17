// Pure helpers voor scripts/verify-spawnlinks.mjs: spawn-URL's uit markdown halen, ontdubbelen, URL voor de run bouwen.

const URL_RE = /(?:https?:\/\/[\w.:-]+)?\/?\?[^\s`)"'<>|\]]*/g;

/** Alle spawn-URL's (query met numerieke x en z) in `text`; `line` is 1-gebaseerd. */
export function extractSpawnUrls(text, file = '') {
  const out = [];
  text.split('\n').forEach((lineText, i) => {
    for (const m of lineText.matchAll(URL_RE)) {
      const raw = m[0].replace(/&amp;/g, '&').replace(/[.,;:!]+$/, '');
      const query = raw.slice(raw.indexOf('?') + 1);
      const params = new URLSearchParams(query);
      const x = Number(params.get('x')), z = Number(params.get('z'));
      if (!params.has('x') || !params.has('z') || !Number.isFinite(x) || !Number.isFinite(z)) continue;
      out.push({ query, x, z, h: Number(params.get('h')) || 0, file, line: i + 1 });
    }
  });
  return out;
}

/** Ontdubbel op afgeronde x/z (hele meters) + overige parameters; de eerste bron blijft, de rest komt in `also`. */
export function dedupeSpawnUrls(items) {
  const seen = new Map();
  for (const it of items) {
    const p = new URLSearchParams(it.query);
    p.delete('x'); p.delete('z'); p.delete('h'); p.delete('fresh'); p.delete('debug');
    const rest = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&');
    const key = `${Math.round(it.x)},${Math.round(it.z)}|${rest}`;
    const prev = seen.get(key);
    if (prev) prev.also.push(`${it.file}:${it.line}`);
    else seen.set(key, { ...it, also: [] });
  }
  return [...seen.values()];
}

/** Query voor de run: debug=1 en fresh=1 erbij (geen hervatting), de rest ongemoeid. */
export function runQuery(query) {
  const p = new URLSearchParams(query);
  p.set('debug', '1'); p.set('fresh', '1');
  return p.toString();
}

/** Afstand in meters tussen gevraagde en werkelijke positie. */
export const deviation = (want, got) => Math.hypot(want.x - got.x, want.z - got.z);
