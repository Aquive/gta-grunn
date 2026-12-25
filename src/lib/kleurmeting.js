// Kleurmeting voor gebakken panden (pure functies, geen three): wat een vertexkleur (hex) in het spel wordt in het
// referentielicht, en terug: welke hex hoort bij een gemeten zonfoto. Zie docs/panden.md "Kleur kiezen" en
// .superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-baksteenkleur-report.md (metingen).
//
// Model (gemeten in het spel, kleurchips met bekende albedo, scripts/meet-kleur.mjs): een muur loodrecht in de zon geeft
// in het HDR-renderdoel albedo × E (E per kanaal, zon + hemel), daarna de grade van src/post.js (belichting, AgX,
// contrast/verzadiging, warme tint). Het gebakken steenmateriaal (src/panden.js) en Lambert/generatorpanden geven
// gemiddeld hetzelfde (ΔL ≤ 0,01 OKLab), dus dit geldt voor de hele stad.
import { POST_TUNING } from './post.js';

/**
 * E = HDR-waarde / albedo voor een muur loodrecht naar de zon, onbewolkt (lineair, r/g/b).
 * - `zomer`: 23-06 12:00 (zon ~60°, kleur 1/0,92/0,78) — het referentielicht voor kleurkeuze.
 * - `schaduw`: zelfde moment, muur van de zon af (alleen blauwe hemel).
 * - `winter`: 25-12 12:00 (zon ~13°, kleur 1/0,74/0,41, belichting 1,45×): oranje strijklicht, niet om te kiezen.
 */
export const LICHT = {
  zomer: [1.28, 1.23, 1.14],
  schaduw: [0.26, 0.3, 0.34],
};

const M = [[0.842479062253094, 0.0784335999999992, 0.0792237451477643], [0.0423282422610123, 0.878468636469772, 0.0791661274605434], [0.0423756549057051, 0.0784336, 0.879142973793104]];
const I = [[1.19687900512017, -0.0980208811401368, -0.0990297440797205], [-0.0528968517574562, 1.15190312990417, -0.0989611768448433], [-0.0529716355144438, -0.0980434501171241, 1.15107367264116]];
const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** JS-tweeling van `agx()` + warme tint in de grade van src/post.js (overdag, zonder AO/bloom/vignet). Uit: sRGB 0..1. */
export function grade(lin, t = POST_TUNING) {
  let v = mul(M, lin.map((x) => x * t.expoDay)).map((x) => clamp01((Math.log2(Math.max(x, 1e-10)) + 12.47393) / 16.5));
  v = v.map((x) => { const x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232; });
  const l = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  v = v.map((x) => l + (Math.pow(Math.max(x, 0), t.contrastDay) - l) * t.satDay);
  const g = mul(I, v.map(clamp01));
  return [g[0] * 1.02, g[1] + 0.002, g[2] * 0.97 + 0.005].map(clamp01);
}

export const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linToSrgb = (c) => { c = clamp01(c); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
export const hexToSrgb = (hex) => { const h = String(hex).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
export const srgbToHex = (s) => '#' + s.map((x) => Math.round(clamp01(x) * 255).toString(16).padStart(2, '0')).join('');

/** OKLab van een lineaire kleur: { L, C, h (graden) }. */
export function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617996 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}
export const oklabHex = (hex) => oklab(hexToSrgb(hex).map(srgbToLin));

/** Eindpixel (hex) van een vlakke muur met vertexkleur `hex` in licht `E` (standaard de zomerzon, loodrecht). */
export function renderHex(hex, E = LICHT.zomer) {
  const lin = hexToSrgb(hex).map(srgbToLin);
  return srgbToHex(grade(lin.map((v, i) => v * E[i])));
}

/**
 * Terugrekenen: welke vertexkleur geeft in licht `E` de gemeten fotokleur `fotoHex` (gemiddelde van een zonbeschenen
 * muurvlak, voegen inbegrepen)? Vaste-puntiteratie per kanaal in lineair licht; geeft { hex, rest } (rest = grootste
 * afwijking in 0..255 van de teruggerenderde kleur). Te lichte/verzadigde foto's (buiten het bereik) blijven aan 0/1 hangen.
 */
export function hexUitFoto(fotoHex, E = LICHT.zomer) {
  const doel = hexToSrgb(fotoHex).map(srgbToLin);
  let a = doel.map((v, i) => clamp01(v / (E[i] * 1.6)));
  for (let it = 0; it < 60; it++) {
    const r = grade(a.map((v, i) => v * E[i])).map(srgbToLin);
    a = a.map((v, i) => clamp01(v * Math.pow(Math.max(doel[i], 1e-5) / Math.max(r[i], 1e-5), 0.7)));
  }
  const hex = srgbToHex(a.map(linToSrgb));
  const terug = hexToSrgb(renderHex(hex, E)), f = hexToSrgb(fotoHex);
  return { hex, rest: Math.round(Math.max(...terug.map((v, i) => Math.abs(v - f[i]))) * 255) };
}

/**
 * Witbalans uit een vlak dat neutraal hoort te zijn (wit kozijn, grijze stoep): factoren per kanaal (lineair) die dat
 * vlak grijs maken met behoud van zijn luminantie. Mapillary/dashcam-foto's zijn vaak koel; zonder dit meten witte
 * muren blauwgrijs. `ref` = lineair gemiddelde van het neutrale vlak.
 */
export function wbGains(ref, tint = [1, 1, 1]) {
  const lum = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
  const Y = lum(ref), T = lum(tint);
  return ref.map((c, i) => (c > 1e-6 ? (Y * tint[i]) / (T * c) : 1));
}

/**
 * Kleurzweem van een neutraal (grijs) vlak in de spelzon, lineair. Bij `--zon --wb` moet een zonbeschenen neutraal
 * vak naar díe tint, niet naar puur grijs: anders haalt hexUitFoto de zonkleur er een tweede keer af en wordt alles
 * blauwgrijs (grijs in de foto → #65686f).
 */
export const zonTint = (E = LICHT.zomer) => hexToSrgb(renderHex('#808080', E)).map(srgbToLin);

/** Wit schilderwerk zoals de bakscripts het zetten (kozijnen, lijsten): het anker van `--wit`. */
export const WIT = '#efece4';

/**
 * Belichtingsanker (fix-schaduwijk 25-12): factoren per kanaal (lineair) die een gemeten wit vlak `ref` (lineair
 * gemiddelde van een wit kozijn in hetzelfde licht als de muur) precies de kleur geven die `wit` in licht `E` in het spel
 * krijgt. Dat corrigeert witbalans én belichting van de camera in één keer. Nodig voor schaduwmuren: een camera belicht
 * een schaduwgevel naar wat er verder in beeld is, waardoor de zon/schaduw-verhouding op foto's 2,3× tot 12× is (spel
 * 4,2×). Zonder anker wordt `--schaduw` dan te licht (gevel vult het beeld) of te donker (smalle straat met zon in beeld).
 */
export function witAnker(ref, E = LICHT.schaduw, wit = WIT) {
  const doel = hexToSrgb(renderHex(wit, E)).map(srgbToLin);
  return ref.map((c, i) => (c > 1e-6 ? doel[i] / c : 1));
}

/** Hex voor het bakscript uit een muurmeting `wand` en een wit vlak `ref` in hetzelfde licht `E` (beide lineair). */
export function hexMetWit(wand, ref, E = LICHT.schaduw, wit = WIT) {
  const g = witAnker(ref, E, wit);
  return hexUitFoto(srgbToHex(wand.map((v, i) => linToSrgb(v * g[i]))), E);
}
