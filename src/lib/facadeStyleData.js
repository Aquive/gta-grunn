/**
 * public/facade-styles.json (afgeleid uit Mapillary-gevelbeelden door scripts/facade-styles.mjs; alleen getallen en
 * klassen, geen pixels) → parameters voor de procedurele gevelgenerator. Puur; de browser hangt per pand `bld.ps` op.
 *
 * Record per pand-id: w muurkleur (gemeten, hex), a accentkleur, m materiaal (brick|plaster|stone|wood|glass),
 * t toon, s steenschaal (fine|normal|coarse), g geglazuurd, c kleurzekerheid, f/fh kozijnklasse/-kleur,
 * bays/bw/fl/ar/wc raamassen, aswijdte (m), verdiepingshoogte (m), raamverhouding h/b en zekerheid,
 * shop/sc winkelpui (0/1) en zekerheid.
 */
import { hexToLab, labToHex, chroma } from './facadeStyle.js';

export const STYLE_DATA_VERSION = 1;
/** Minimale zekerheid per onderdeel; daaronder valt de generator terug op zijn eigen keuze. */
export const MIN_CONF = { color: 0.45, windows: 0.55, shop: 0.6, noShop: 0.75 };

export function encodeStyles(styles) {
  return { v: STYLE_DATA_VERSION, bron: 'afgeleid uit Mapillary-straatbeelden (CC BY-SA 4.0): alleen gemeten kleuren/klassen/maten, geen beeldmateriaal', n: Object.keys(styles).length, b: styles };
}

/** JSON → Map id → record; onbekende versie of kapotte invoer → lege Map. */
export function decodeStyles(o) {
  const out = new Map();
  if (!o || o.v !== STYLE_DATA_VERSION || typeof o.b !== 'object' || !o.b) return out;
  for (const [id, r] of Object.entries(o.b)) if (r && /^#[0-9a-f]{6}$/i.test(r.w ?? '')) out.set(id, r);
  return out;
}

/** Hang de records aan de panden (bld.ps); geeft het aantal gekoppelde panden. */
export function applyFacadeStyles(buildings, styles) {
  let n = 0;
  for (const b of buildings) { const r = styles.get(String(b.id)); if (r) { b.ps = r; n++; } }
  return n;
}

/**
 * Gemeten fotokleur → speelkleur. Straatbeelden zijn door schaduw, compressie en witbalans donkerder en fletser
 * dan de gevel 'overdag bedoeld' (zoals facadePalette hem definieert): L iets omhoog, warme verzadiging iets omhoog,
 * koele (blauwe) zweem omlaag.
 */
export function calibrateWall(hex, { gainL = 1.12, liftL = 4, gainC = 1.2, coolC = 0.5, maxL = 93 } = {}) {
  const [L, a, b] = hexToLab(hex);
  // koele (blauwe) zweem is bijna altijd luchtreflectie of schaduw, geen gevelkleur: dempen i.p.v. versterken
  const cool = b < 0 && (a < 0 || b < -Math.abs(a));
  const g = cool ? coolC : L > 72 ? 1 : gainC; // lichte gevels (pleister) niet verzadigen: crème wordt anders roze
  return labToHex([Math.min(maxL, L * gainL + liftL), a * g, b * g]);
}

/** Muurbucket in de generator: alleen echte baksteen krijgt de voegentextuur; de rest is glad (pleister-bucket). */
export const BUCKET = { brick: 'brick', plaster: 'plaster', stone: 'plaster', wood: 'plaster', glass: 'plaster', painted: 'plaster', concrete: 'plaster' };

/** Gevelkeuze (zoals facadePalette.facadeChoice) uit het fotorecord, of null bij te weinig kleurzekerheid. */
export function photoFacadeChoice(ps) {
  if (!ps || !(ps.c >= MIN_CONF.color)) return null;
  // laag 1 (lib/laag1.js) en straatref-specs (lib/streetRef.js psWithSpec, sr): kleur is al 'zoals overdag bedoeld'
  // (docs/straatref.md); kalibreren maakte ze ~12 % lichter en ~20 % roder. Alleen gemeten Mapillary-kleur kalibreren.
  if (ps.l1 || ps.sr) return { material: BUCKET[ps.m] ?? 'brick', category: 'photo', index: 0, hex: ps.w, source: 'photo' };
  let hex = calibrateWall(ps.w);
  if (ps.m === 'brick') hex = warmBrick(hex);
  return { material: BUCKET[ps.m] ?? 'brick', category: 'photo', index: 0, hex, source: 'photo' };
}

/**
 * Baksteen in de schaduw komt in straatbeelden als grijs of paarsgrijs terug; gebakken steen is nooit kleurloos.
 * Minimale verzadiging (C ≥ 9) met een toon tussen paarsbruin en geel (25–95°), helderheid blijft.
 */
export function warmBrick(hex, { minC = 9 } = {}) {
  const [L, a, b] = hexToLab(hex);
  const C = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  const hh = h > 95 && h < 200 ? 95 : h >= 200 || h < 25 ? 25 : h;
  const c = Math.max(minC, C);
  if (hh === h && c === C) return hex;
  return labToHex([L, c * Math.cos((hh * Math.PI) / 180), c * Math.sin((hh * Math.PI) / 180)]);
}

/** Kozijnkleur per klasse (sRGB-hex); 'colour' (grijs/onduidelijk) houdt de stijlkleur van de atlas. */
export const FRAME_COLORS = { white: '#f2efe8', cream: '#e8dec4', green: '#2f4a3a', dark: '#2b2c2f', brown: '#5a3b2a' };
export function frameHex(ps) { return (ps && ps.c >= 0.3 && (FRAME_COLORS[ps.f] ?? (/^#[0-9a-f]{6}$/i.test(ps.f ?? '') ? ps.f : null))) || null; } // straatref: ook '#rrggbb'

/** Lijst-/accentkleur voor kroonlijsten: alleen een lichte accentkleur (wit/crème/natuursteen) telt. */
export function accentHex(ps) {
  if (!ps?.a || !(ps.c >= MIN_CONF.color)) return null;
  const lab = hexToLab(ps.a);
  if (lab[0] <= 66 || chroma(lab) >= 25) return null;
  return ps.sa ? ps.a : calibrateWall(ps.a, { gainC: 1 }); // sa = accent uit een straatref-spec: al zoals bedoeld
}

/** Steenschaal als vermenigvuldiger van de baksteentextuurmaat, en als code (0 normaal, 1 fijn, 2 grof) voor de shader. */
export const SCALE_CODE = { normal: 0, fine: 1, coarse: 2 };
export const SCALE_FACTOR = [1, 0.8, 1.3];
export const scaleCode = (ps) => (ps?.m === 'brick' ? SCALE_CODE[ps.s] ?? 0 : 0);

/**
 * Indeling-overrides voor layoutPlane: aswijdte en verdiepingshoogte bij voldoende raamzekerheid (en plausibele maten),
 * winkelpui ja/nee bij voldoende puizekerheid (null = generator beslist).
 */
export function photoLayout(ps) {
  const out = { bayW: null, floorH: null, shop: null };
  if (!ps || !(ps.c >= 0.3)) return out; // onbetrouwbare crop (bv. twee panden in beeld): niets overnemen
  if (ps.wc >= MIN_CONF.windows) {
    if (ps.bw >= 1.2 && ps.bw <= 5) out.bayW = ps.bw;
    if (ps.fl >= 2.6 && ps.fl <= 5) out.floorH = ps.fl;
  }
  if (ps.shop === 1 && ps.sc >= MIN_CONF.shop) out.shop = true;
  else if (ps.shop === 0 && ps.sc >= MIN_CONF.noShop) out.shop = false;
  return out;
}

/** Beganegrondtype (0 = G01 woning, 1 = G02 historische pui, 2 = G03 moderne pui, …) bijgesteld met de fotopui. */
export function groundWithPhoto(g, style, shop) {
  if (shop === true && g === 0) return Number(style.slice(1)) <= 5 ? 1 : 2;
  if (shop === false && g >= 1 && g <= 3) return 0;
  return g;
}
