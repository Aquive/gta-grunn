/*
 * Zichtbaar bouwjaar voor de gevelstijlen (?stijl=1): het BAG-jaar is niet altijd het jaar van de gevel die je ziet.
 * - BAG 1915 is in Groningen een verzamelwaarde ("vóór 1915, onbekend").
 * - Een renovatie- of herbouwjaar (1960–1995) geeft in een negentiende-eeuwse buurt systeembouw aan een rijtje smalle,
 *   lage huizen.
 * Hier wordt het jaar verbeterd met de buren in de rij (een rij gelijke smalle panden is meestal één bouwperiode), met
 * de buurt (mediaan van de bekende jaren in de omgeving) en met hoogte en gevelbreedte. Waar het onzeker blijft, wint
 * een oudere, neutrale stijl (`neutraal`: geen speklagen, geen erker) boven systeembouw.
 *
 * Puur: geen three, geen DOM. Aangeroepen in src/straatref.js (addStijlSpecs), gebruikt in lib/gevelStijl.js (plotOf).
 */

/** BAG-verzamelwaarde "vóór 1915, onbekend". */
export const BAG_ONBEKEND = 1915;
/** Straal (m) en minimum aantal bekende jaren voor de buurt. */
export const BUURT_R = 80, BUURT_MIN = 6;
/** Jaren waarin een BAG-jaar in een oude buurt vaak een herbouw- of renovatiejaar is (kleinschalige stadsvernieuwing). */
export const HERBOUW = [1960, 1995];
/** Kleinschalig: lager dan dit (m) en smaller dan dit (m gevel): een rijtjeshuis, geen flat. */
export const KLEIN_H = 9.5, KLEIN_W = 8;
/** Oude bebouwing = vóór dit jaar. Een buurt telt als oud als minstens `OUD_AANDEEL` van de bekende jaren oud is. */
export const OUDE_BUURT = 1940, OUD_AANDEEL = 0.15;

const known = (y) => y > 0 && y !== BAG_ONBEKEND;
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * @param {{id: string, year: number, H: number, W: number, c: [number, number], box: [number, number, number, number], blok?: string}[]} items
 *   year = BAG-bouwjaar (0 = onbekend), H = hoogte, W = gevelbreedte, c = middelpunt, box = omhullende [x0, z0, x1, z1].
 * @returns {Map<string, {year: number, old: boolean, neutraal: boolean, bron: 'bag'|'rij'|'buurt'|'onbekend', buurt: number|null}>}
 *   buurt = mediaan van de bekende jaren rondom (zonder het eigen bouwblok); alleen berekend voor lage, smalle panden
 *   uit HERBOUW, anders null.
 */
export function schatJaren(items, { R = BUURT_R, minBuurt = BUURT_MIN, cell = 40 } = {}) {
  const grid = new Map();
  const key = (i, j) => `${i},${j}`;
  for (const it of items) {
    const k = key(Math.floor(it.c[0] / cell), Math.floor(it.c[1] / cell));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(it);
  }
  const near = (x, z, r) => {
    const out = [];
    for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((z - r) / cell); j <= Math.floor((z + r) / cell); j++) {
      for (const o of grid.get(key(i, j)) ?? []) if (Math.hypot(o.c[0] - x, o.c[1] - z) <= r) out.push(o);
    }
    return out;
  };
  // buurt: mediaan van de bekende jaren rondom, zonder het eigen bouwblok (een rij bepaalt zijn eigen buurt niet)
  // oud: mediaan van de oude jaren als er genoeg oude bebouwing staat (Oosterpoort: 1/3 oud tussen stadsvernieuwing)
  const buurtOf = (it) => {
    const ys = near(it.c[0], it.c[1], R).filter((o) => o !== it && (!it.blok || o.blok !== it.blok) && known(o.year)).map((o) => o.year);
    if (ys.length < minBuurt) return { buurt: null, oud: null };
    const oud = ys.filter((y) => y < OUDE_BUURT);
    return { buurt: median(ys), oud: oud.length >= Math.max(3, OUD_AANDEEL * ys.length) ? median(oud) : null };
  };
  // buren in de rij: raakt de omhullende (0,5 m marge), ongeveer even hoog en even breed
  const touch = (a, b, pad = 0.5) => !(a.box[0] > b.box[2] + pad || a.box[2] < b.box[0] - pad || a.box[1] > b.box[3] + pad || a.box[3] < b.box[1] - pad);
  const burenOf = (it) => near(it.c[0], it.c[1], 30).filter((o) => o !== it && touch(it, o) && Math.abs(o.H - it.H) <= 1.5 && Math.max(o.W, it.W) / Math.max(0.1, Math.min(o.W, it.W)) <= 1.6);

  const out = new Map();
  for (const it of items) {
    const y = it.year;
    const res = { year: known(y) ? y : 0, old: y === BAG_ONBEKEND, neutraal: false, bron: known(y) ? 'bag' : 'onbekend', buurt: null };
    const rij = burenOf(it).filter((o) => known(o.year)).map((o) => o.year);
    const rijM = rij.length ? median(rij) : null;
    const rijEens = rij.length && Math.max(...rij) - Math.min(...rij) <= 6;
    if (y === BAG_ONBEKEND) {
      // onbekend-oud: een bekende buur in de rij van vóór 1940 geeft de bouwperiode
      if (rijM != null && rijEens && rijM < 1940) Object.assign(res, { year: Math.round(rijM), old: false, bron: 'rij' });
    } else if (known(y) && y >= 1940 && rij.length >= 2 && rijEens && rijM < y - 15) {
      // één afwijker in een gelijke rij oudere panden: renovatiejaar, de rij geeft de bouwperiode
      Object.assign(res, { year: Math.round(rijM), bron: 'rij', neutraal: true });
    } else if (known(y) && y >= HERBOUW[0] && y <= HERBOUW[1] && it.H < KLEIN_H && it.W < KLEIN_W) {
      // laag, smal, tussen oude bebouwing: geen systeembouw maar de oude periode van de buurt, neutraal uitgevoerd
      const { buurt, oud } = buurtOf(it); // alleen hier nodig (scheelt de buurtvraag voor alle andere panden)
      res.buurt = buurt;
      if (oud != null) Object.assign(res, { year: Math.round(Math.max(1860, oud)), bron: 'buurt', neutraal: true });
    }
    out.set(it.id, res);
  }
  // een bouwblok (zelfde BAG-jaar, aaneen) houdt één bouwperiode: het meest gekozen geschatte jaar wint
  const perBlok = new Map();
  for (const it of items) if (it.blok) { if (!perBlok.has(it.blok)) perBlok.set(it.blok, []); perBlok.get(it.blok).push(it); }
  for (const leden of perBlok.values()) {
    if (leden.length < 2) continue;
    const rs = leden.map((it) => out.get(it.id));
    const geschat = rs.filter((r) => r.bron === 'rij' || r.bron === 'buurt');
    if (!geschat.length) continue;
    if (geschat.length * 2 < rs.length) {
      // minderheid geschat op de buurt: het blok houdt zijn BAG-jaar
      leden.forEach((it, i) => { if (rs[i].bron === 'buurt') Object.assign(rs[i], { year: it.year, bron: 'bag', neutraal: false }); });
      continue;
    }
    const year = Math.round(median(geschat.map((r) => r.year)));
    const neutraal = geschat.some((r) => r.neutraal);
    for (const r of rs) Object.assign(r, { year, old: false, neutraal, bron: geschat[0].bron });
  }
  return out;
}
