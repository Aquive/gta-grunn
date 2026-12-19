// Gevelbordstijlen: herkenbare tekstbenaderingen van ketens (huiskleuren, lettertype, vorm) en
// deterministische variatie voor zelfstandige zaken. Geen logo-afbeeldingen: alleen kleur, letter en vorm.
// Puur (geen DOM); signs.js tekent de stijl in de atlas.

/** Lettertype-families (alleen systeem-/webveilige fonts, elk met fallback). */
export const FONTS = {
  sans: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  grotesk: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
  condensed: '"Arial Narrow", "Helvetica Neue Condensed", "Roboto Condensed", Arial, sans-serif',
  impact: 'Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif',
  round: '"Trebuchet MS", Verdana, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  didone: 'Didot, "Bodoni 72", "Bodoni MT", "Times New Roman", Times, serif',
  slab: 'Rockwell, "Roboto Slab", "Courier New", Georgia, serif',
  script: '"Brush Script MT", "Segoe Script", "Apple Chancery", "Snell Roundhand", cursive',
  mono: '"Courier New", Courier, monospace',
};
export const SHAPES = ['rect', 'pill', 'oval', 'letters'];
export const ACCENTS = ['stripe', 'block', 'frame', 'underline'];
export const CASES = ['upper', 'lower', 'none'];
export const MOUNTS = ['flat', 'blade'];
export const MIN_H = 0.5, MAX_H = 1.2;
export const HORECA = new Set(['cafe', 'bar', 'pub', 'restaurant']);
/** Aandeel uithangborden onder horeca en oude panden. */
export const BLADE_SHARE = 0.15;
/** Panden van vóór dit jaar tellen als 'oud' (kandidaat voor een uithangbord). */
export const OLD_BEFORE = 1850;

/** Kleine letters, accenten weg (é→e, ø→o, ö→o), '&' en leestekens → spatie, spaties samengevoegd. */
export function normalizeName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** FNV-1a 32-bit. */
export function hashName(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** Deterministisch getal in [0,1) voor (naam, doel). */
export function unit(name, salt) {
  let h = hashName(`${salt}|${name}`);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d); h ^= h >>> 15; h = Math.imul(h, 0x846ca68b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const pick = (arr, name, salt) => arr[Math.floor(unit(name, salt) * arr.length)];

// ---------------------------------------------------------------------------------------------
// Ketens. `match`: genormaliseerde namen; een naam past als hij gelijk is of ermee begint (+ spatie),
// dus 'Albert Heijn XL' en 'AH to go' vallen onder Albert Heijn, maar 'Albert Hoogeveen' niet.
// Stijl-velden zie resolveStyle; ontbrekende velden krijgen standaardwaarden.
const B = (name, match, style) => ({ name, match: match.map(normalizeName), style });

export const BRANDS = [
  // supermarkt, drogist, warenhuis
  B('Albert Heijn', ['albert heijn', 'ah', 'ah to go', 'ah xl'], { bg: '#ffffff', fg: '#00a0e2', font: 'round', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'block', color: '#00a0e2', fg: '#ffffff', letter: 'ah' }, height: 0.9 }),
  B('Jumbo', ['jumbo'], { bg: '#ffd200', fg: '#111111', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', height: 1.0 }),
  B('HEMA', ['hema'], { bg: '#e30613', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.04, shape: 'rect', height: 0.9 }),
  B('Kruidvat', ['kruidvat'], { bg: '#e2001a', fg: '#ffffff', font: 'round', weight: 700, caps: 'none', shape: 'rect', height: 0.9 }),
  B('Etos', ['etos'], { bg: '#ffffff', fg: '#262a5c', font: 'serif', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'underline', color: '#262a5c' }, height: 0.8 }), // foto's Vismarkt 33, Herestraat 20
  B('Action', ['action'], { bg: '#00509e', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', accent: { type: 'stripe', color: '#e30613' }, height: 1.0 }),
  B('Blokker', ['blokker'], { bg: '#e4572a', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.06, shape: 'rect', height: 0.9 }), // foto Herestraat 59
  B('Zeeman', ['zeeman'], { bg: '#004f9f', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'lower', shape: 'rect', height: 0.9 }),
  B('Xenos', ['xenos'], { bg: '#2a2a2a', fg: '#ffffff', font: 'sans', weight: 700, caps: 'upper', tracking: 0.12, shape: 'rect', height: 0.7 }),
  B('Holland & Barrett', ['holland barrett'], { bg: '#004d40', fg: '#ffffff', font: 'serif', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'frame', color: '#ffffff' }, height: 0.8 }),
  B('Gall & Gall', ['gall gall'], { bg: '#5b1a2c', fg: '#f2e6c9', font: 'serif', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'frame', color: '#c9a45c' }, height: 0.8 }),
  B('Douglas', ['douglas'], { bg: '#ffffff', fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.18, shape: 'rect', accent: { type: 'stripe', color: '#9bdcd2' }, height: 0.7 }),
  B('ICI PARIS XL', ['ici paris xl', 'ici paris'], { bg: '#111111', fg: '#ffffff', font: 'didone', weight: 400, caps: 'upper', tracking: 0.12, shape: 'rect', height: 0.7 }),
  B('Rituals', ['rituals'], { bg: '#262626', fg: '#c9a96e', font: 'serif', weight: 400, caps: 'upper', tracking: 0.3, shape: 'rect', height: 0.6 }),
  B('KIKO Milano', ['kiko milano', 'kiko'], { bg: null, fg: '#111111', font: 'sans', weight: 400, caps: 'upper', tracking: 0.25, shape: 'letters', height: 0.6 }),
  // mode
  B('Zara', ['zara'], { bg: null, fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.02, shape: 'letters', height: 1.1 }),
  B('H&M', ['h m'], { bg: null, fg: '#e50010', font: 'script', weight: 700, caps: 'none', shape: 'letters', height: 1.1 }),
  B('C&A', ['c a'], { bg: '#0b4ea2', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', accent: { type: 'stripe', color: '#e30613' }, height: 1.0 }),
  B('Bershka', ['bershka'], { bg: null, fg: '#111111', font: 'sans', weight: 700, caps: 'upper', tracking: 0.1, shape: 'letters', height: 0.8 }),
  B('Pull & Bear', ['pull bear'], { bg: null, fg: '#1a1a1a', font: 'sans', weight: 700, caps: 'upper', tracking: 0.08, shape: 'letters', height: 0.7 }),
  B('Stradivarius', ['stradivarius'], { bg: '#ffffff', fg: '#111111', font: 'didone', weight: 400, caps: 'none', shape: 'rect', height: 0.7 }),
  B('Mango', ['mango'], { bg: null, fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.2, shape: 'letters', height: 0.8 }),
  B('Guess', ['guess'], { bg: '#111111', fg: '#ffffff', font: 'serif', weight: 700, caps: 'upper', tracking: 0.05, shape: 'oval', height: 0.9 }),
  B('Superdry', ['superdry'], { bg: '#111111', fg: '#f26722', font: 'impact', weight: 400, caps: 'upper', tracking: 0.04, shape: 'rect', height: 0.7 }),
  B('G-Star Raw', ['g star raw', 'g star'], { bg: '#111111', fg: '#ffffff', font: 'condensed', weight: 700, caps: 'upper', tracking: 0.1, shape: 'rect', height: 0.7 }),
  B('Tommy Hilfiger', ['tommy hilfiger'], { bg: '#ffffff', fg: '#0b1c3d', font: 'sans', weight: 700, caps: 'upper', tracking: 0.08, shape: 'rect', accent: { type: 'block', color: '#0b1c3d', fg: '#ffffff', letter: '', stripe: '#cc0c2f' }, height: 0.7 }),
  B("Levi's", ['levi s', 'levis'], { bg: '#c41230', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'none', shape: 'pill', height: 0.8 }),
  B('Jack & Jones', ['jack jones'], { bg: '#111111', fg: '#ffffff', font: 'slab', weight: 700, caps: 'upper', tracking: 0.08, shape: 'rect', height: 0.7 }),
  B('ONLY', ['only', 'only sons'], { bg: null, fg: '#111111', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.15, shape: 'letters', height: 0.9 }),
  B('Vero Moda', ['vero moda'], { bg: null, fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.25, shape: 'letters', height: 0.7 }),
  B('VILA', ['vila'], { bg: '#ffffff', fg: '#111111', font: 'serif', weight: 400, caps: 'upper', tracking: 0.35, shape: 'rect', height: 0.6 }),
  B('America Today', ['america today'], { bg: '#14284b', fg: '#ffffff', font: 'condensed', weight: 700, caps: 'upper', tracking: 0.06, shape: 'rect', accent: { type: 'stripe', color: '#c8102e' }, height: 0.8 }),
  B('New Yorker', ['new yorker'], { bg: '#111111', fg: '#ffffff', font: 'condensed', weight: 700, caps: 'upper', tracking: 0.1, shape: 'rect', height: 0.7 }),
  B('Hunkemöller', ['hunkemoller'], { bg: '#111111', fg: '#f3c3d5', font: 'didone', weight: 400, caps: 'upper', tracking: 0.12, shape: 'rect', height: 0.7 }),
  B('Calzedonia', ['calzedonia'], { bg: null, fg: '#1a1a1a', font: 'didone', weight: 400, caps: 'upper', tracking: 0.12, shape: 'letters', height: 0.7 }),
  B('Intimissimi', ['intimissimi'], { bg: '#ffffff', fg: '#1a1a1a', font: 'serif', weight: 400, caps: 'none', shape: 'rect', height: 0.6 }),
  B('Sissy-Boy', ['sissy boy'], { bg: '#f4efe6', fg: '#222222', font: 'serif', weight: 400, caps: 'lower', tracking: 0.04, shape: 'rect', height: 0.7 }),
  B('Claudia Sträter', ['claudia strater'], { bg: null, fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.15, shape: 'letters', height: 0.6 }),
  B('TK Maxx', ['tk maxx'], { bg: '#ffffff', fg: '#d6001c', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.9 }),
  B('Jeans Centre', ['jeans centre'], { bg: '#1f3a68', fg: '#ffffff', font: 'condensed', weight: 700, caps: 'upper', shape: 'rect', height: 0.8 }),
  B('PME Legend', ['pme legend'], { bg: '#111111', fg: '#d9c28f', font: 'slab', weight: 700, caps: 'upper', tracking: 0.08, shape: 'rect', height: 0.7 }),
  B('Normal', ['normal'], { bg: '#e30613', fg: '#ffffff', font: 'round', weight: 700, caps: 'lower', shape: 'rect', height: 1.0 }),
  // schoenen en sport
  B('JD Sports', ['jd sports', 'jd'], { bg: '#111111', fg: '#ffffff', font: 'impact', weight: 400, caps: 'upper', shape: 'rect', accent: { type: 'block', color: '#ffffff', fg: '#111111', letter: 'JD' }, height: 0.9 }),
  B('Foot Locker', ['foot locker'], { bg: '#111111', fg: '#ffffff', font: 'condensed', weight: 700, caps: 'upper', shape: 'rect', accent: { type: 'frame', color: '#ffffff' }, height: 0.8 }),
  B('Omoda', ['omoda'], { bg: '#111111', fg: '#ffffff', font: 'sans', weight: 400, caps: 'upper', tracking: 0.3, shape: 'rect', height: 0.7 }),
  B('Manfield', ['manfield'], { bg: '#111111', fg: '#ffffff', font: 'serif', weight: 400, caps: 'upper', tracking: 0.2, shape: 'rect', height: 0.6 }),
  B('Ecco', ['ecco'], { bg: '#111111', fg: '#ffffff', font: 'sans', weight: 700, caps: 'upper', tracking: 0.2, shape: 'rect', height: 0.6 }),
  B('Skechers', ['skechers'], { bg: '#0033a0', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.8 }),
  B('Snipes', ['snipes'], { bg: '#111111', fg: '#ffffff', font: 'impact', weight: 400, caps: 'upper', tracking: 0.04, shape: 'rect', height: 0.8 }),
  B('Bever', ['bever'], { bg: '#00513c', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', accent: { type: 'stripe', color: '#f28c00' }, height: 0.8 }),
  B('vanHaren', ['vanharen', 'van haren'], { bg: '#ffffff', fg: '#e2001a', font: 'round', weight: 700, caps: 'lower', shape: 'rect', height: 0.8 }),
  // optiek, sieraden, wonen, telecom
  B('Hans Anders', ['hans anders'], { bg: '#ffffff', fg: '#e94e0f', font: 'round', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'stripe', color: '#e94e0f' }, height: 0.8 }),
  B('Pearle', ['pearle'], { bg: '#00205b', fg: '#ffffff', font: 'serif', weight: 700, caps: 'none', shape: 'rect', height: 0.8 }),
  B('Specsavers', ['specsavers'], { bg: '#00843d', fg: '#ffffff', font: 'round', weight: 700, caps: 'none', shape: 'oval', height: 0.9 }),
  B('GrandOptical', ['grandoptical', 'grand optical'], { bg: '#ffffff', fg: '#0b2a5b', font: 'didone', weight: 400, caps: 'upper', tracking: 0.1, shape: 'rect', height: 0.6 }),
  B('Pandora', ['pandora'], { bg: '#ffffff', fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.3, shape: 'rect', height: 0.6 }),
  B('Swarovski', ['swarovski'], { bg: '#111111', fg: '#ffffff', font: 'sans', weight: 400, caps: 'upper', tracking: 0.3, shape: 'rect', height: 0.6 }),
  B('Lucardi', ['lucardi'], { bg: '#1b2a4a', fg: '#ffffff', font: 'serif', weight: 400, caps: 'upper', tracking: 0.15, shape: 'rect', height: 0.6 }),
  B('Lovisa', ['lovisa'], { bg: null, fg: '#111111', font: 'didone', weight: 400, caps: 'upper', tracking: 0.25, shape: 'letters', height: 0.6 }),
  B('My Jewellery', ['my jewellery'], { bg: '#f6e7e1', fg: '#111111', font: 'serif', weight: 400, caps: 'upper', tracking: 0.12, shape: 'rect', height: 0.6 }),
  B('Dille & Kamille', ['dille kamille'], { bg: '#f3efe4', fg: '#35573a', font: 'serif', weight: 400, caps: 'lower', shape: 'rect', height: 0.7 }),
  B('Søstrene Grene', ['sostrene grene'], { bg: '#f3ece0', fg: '#1a1a1a', font: 'serif', weight: 400, caps: 'none', shape: 'rect', accent: { type: 'frame', color: '#1a1a1a' }, height: 0.8 }),
  B('Flying Tiger Copenhagen', ['flying tiger copenhagen', 'flying tiger'], { bg: '#ffffff', fg: '#1d2a4d', font: 'condensed', weight: 700, caps: 'upper', tracking: 0.04, shape: 'rect', height: 0.8 }),
  B('Intertoys', ['intertoys'], { bg: '#e30613', fg: '#ffe500', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', height: 0.9 }),
  B('Pipoos', ['pipoos'], { bg: '#e5007d', fg: '#ffffff', font: 'round', weight: 700, caps: 'lower', shape: 'pill', height: 0.8 }),
  B('KPN', ['kpn'], { bg: '#ffffff', fg: '#009900', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', accent: { type: 'stripe', color: '#009900' }, height: 0.8 }),
  B('Vodafone', ['vodafone'], { bg: '#e60000', fg: '#ffffff', font: 'round', weight: 700, caps: 'lower', shape: 'rect', height: 0.8 }),
  B('Odido', ['odido'], { bg: '#26214c', fg: '#ffffff', font: 'round', weight: 700, caps: 'lower', shape: 'pill', height: 0.8 }),
  B('Belsimpel', ['belsimpel'], { bg: '#00a6e0', fg: '#ffffff', font: 'round', weight: 700, caps: 'none', shape: 'rect', height: 0.8 }),
  B('ANWB', ['anwb'], { bg: '#ffcc00', fg: '#003082', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.8 }),
  B('TUI', ['tui'], { bg: '#ffffff', fg: '#092a5e', font: 'round', weight: 700, caps: 'upper', shape: 'rect', accent: { type: 'underline', color: '#d40e14' }, height: 0.8 }),
  B('VVV', ['vvv'], { bg: '#004b93', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', accent: { type: 'stripe', color: '#ffffff' }, height: 0.8 }),
  // banken
  B('ABN AMRO', ['abn amro'], { bg: '#00857a', fg: '#ffffff', font: 'sans', weight: 700, caps: 'upper', tracking: 0.05, shape: 'rect', accent: { type: 'block', color: '#ffd200', fg: '#00857a', letter: '' }, height: 0.8 }),
  B('Rabobank', ['rabobank'], { bg: '#ffffff', fg: '#000099', font: 'sans', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'block', color: '#fd6400', fg: '#ffffff', letter: '' }, height: 0.8 }),
  B('ING', ['ing'], { bg: '#ff6200', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.8 }),
  // horeca-ketens
  B('Bagels & Beans', ['bagels beans'], { bg: '#4a2e1d', fg: '#f3e2c0', font: 'round', weight: 700, caps: 'none', shape: 'oval', height: 1.0 }),
  B('Simon Lévelt', ['simon levelt'], { bg: '#6b1d24', fg: '#e8c97a', font: 'serif', weight: 400, caps: 'upper', tracking: 0.08, shape: 'rect', accent: { type: 'frame', color: '#e8c97a' }, height: 0.8 }),
  B('La Place', ['la place'], { bg: '#e3051b', fg: '#ffffff', font: 'script', weight: 700, caps: 'none', shape: 'rect', height: 0.9 }),
  B('Starbucks', ['starbucks'], { bg: '#00704a', fg: '#ffffff', font: 'sans', weight: 700, caps: 'upper', tracking: 0.08, shape: 'pill', height: 0.8 }),
  B("McDonald's", ['mcdonald s', 'mcdonalds'], { bg: '#da291c', fg: '#ffffff', font: 'round', weight: 700, caps: 'none', shape: 'rect', accent: { type: 'block', color: '#da291c', fg: '#ffc72c', letter: 'M' }, height: 1.0 }),
  B('Burger King', ['burger king'], { bg: '#f5ebdc', fg: '#d62300', font: 'grotesk', weight: 900, caps: 'upper', shape: 'oval', height: 1.0 }),
  B('Subway', ['subway'], { bg: '#00833e', fg: '#ffc600', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.8 }),
  B('FEBO', ['febo'], { bg: '#d8232a', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.6 }), // foto Vismarkt 1 (2020): rode lichtbak, witte letters
  B("Dunkin'", ['dunkin', 'dunkin donuts'], { bg: '#ffffff', fg: '#ff671f', font: 'grotesk', weight: 900, caps: 'none', shape: 'pill', accent: { type: 'underline', color: '#da1884' }, height: 0.8 }),
  B('Backwerk', ['backwerk'], { bg: '#ffffff', fg: '#e2001a', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', accent: { type: 'stripe', color: '#e2001a' }, height: 0.8 }),
  B('Jamin', ['jamin'], { bg: '#e4002b', fg: '#ffffff', font: 'round', weight: 700, caps: 'lower', shape: 'pill', height: 0.8 }),
  B('Happy Italy', ['happy italy'], { bg: '#009246', fg: '#ffffff', font: 'round', weight: 700, caps: 'upper', shape: 'rect', accent: { type: 'stripe', color: '#ce2b37' }, height: 0.9 }),
  B('Wakuli', ['wakuli'], { bg: '#f2e8d8', fg: '#1a1a1a', font: 'sans', weight: 700, caps: 'upper', tracking: 0.2, shape: 'rect', height: 0.6 }),
  B('Hoppe', ['hoppe'], { bg: '#1a1a1a', fg: '#d4af37', font: 'serif', weight: 700, caps: 'upper', tracking: 0.12, shape: 'rect', accent: { type: 'frame', color: '#d4af37' }, height: 0.8, mount: 'blade' }),
  B('Hooghoudt', ['hooghoudt'], { bg: '#f2ece2', fg: '#3f9a74', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.02, shape: 'rect', accent: { type: 'frame', color: '#c97a55' }, height: 0.8 }), // dakletters Grote Markt (Mapillary 2021): groen met koperen schild
  B('Yasumi', ['yasumi'], { bg: null, fg: '#e3191f', font: 'slab', weight: 700, caps: 'upper', shape: 'letters', height: 0.7 }), // Vismarkt 54 (Mapillary 2020)
  B('Blue Tomato', ['blue tomato'], { bg: '#111111', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'lower', shape: 'rect', accent: { type: 'block', color: '#1f63c6', fg: '#1f63c6', letter: '' }, height: 0.7 }), // Vismarkt 29 (Mapillary 2024)
  B('StadsGarderobe', ['stadsgarderobe'], { bg: null, fg: '#e8742a', font: 'grotesk', weight: 900, caps: 'none', shape: 'letters', height: 0.6 }), // Poelestraat 8 (Mapillary 2018)
  B('Actief Werkt!', ['actief werkt'], { bg: '#1c2340', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.6 }), // Herestraat 90 (Mapillary 2020)
  // Ketens van de gebakken panden (scripts/bake/*, echte namen 2026-12-19): zelfde kleuren als de gebakken borden.
  B('Rolex', ['rolex'], { bg: '#1f5a3a', fg: '#e3b23c', font: 'serif', weight: 700, caps: 'upper', tracking: 0.12, shape: 'rect', height: 0.7 }),
  B('Schaap en Citroen', ['schaap en citroen', 'schaap citroen'], { bg: '#1f5a3a', fg: '#ffffff', font: 'serif', weight: 400, caps: 'upper', tracking: 0.15, shape: 'rect', height: 0.7 }),
  B('Sidestep', ['sidestep'], { bg: null, fg: '#d8262f', font: 'grotesk', weight: 900, caps: 'upper', shape: 'letters', height: 0.7 }),
  B("Chasin'", ['chasin'], { bg: null, fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.08, shape: 'letters', height: 0.7 }),
  B('Steps', ['steps'], { bg: null, fg: '#d8262f', font: 'sans', weight: 700, caps: 'none', shape: 'letters', height: 0.7 }),
  B('The Sting', ['the sting', 'lady sting'], { bg: null, fg: '#1a1a1a', font: 'grotesk', weight: 900, caps: 'upper', tracking: 0.1, shape: 'letters', accent: { type: 'underline', color: '#d8262f' }, height: 0.7 }),
  B('New Cvltr', ['new cvltr', 'new cultr'], { bg: null, fg: '#1a1a1a', font: 'sans', weight: 700, caps: 'upper', tracking: 0.2, shape: 'letters', height: 0.6 }),
  B('Pieces', ['pieces'], { bg: null, fg: '#1a1a1a', font: 'sans', weight: 400, caps: 'none', tracking: 0.05, shape: 'letters', height: 0.6 }),
  B('The Body Shop', ['the body shop', 'body shop'], { bg: '#00543c', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.7 }),
  B("Domino's", ['domino s', 'dominos'], { bg: '#006491', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', accent: { type: 'block', color: '#e31837' }, height: 0.8 }),
  B('Multivlaai', ['multivlaai', 'multi vlaai'], { bg: '#f4ead8', fg: '#7a1f1f', font: 'slab', weight: 700, caps: 'upper', shape: 'rect', height: 0.7 }),
  B('Wagamama', ['wagamama'], { bg: null, fg: '#1a1a1a', font: 'sans', weight: 400, caps: 'none', tracking: 0.05, shape: 'letters', height: 0.6 }),
  B('Basic-Fit', ['basic fit'], { bg: '#ff7900', fg: '#ffffff', font: 'grotesk', weight: 900, caps: 'upper', shape: 'rect', height: 0.8 }),
  B('Scotch & Soda', ['scotch soda', 'scotch and soda'], { bg: null, fg: '#1a1a1a', font: 'serif', weight: 400, caps: 'upper', tracking: 0.2, shape: 'letters', height: 0.6 }),
  B('Scapino', ['scapino'], { bg: null, fg: '#d9a21b', font: 'grotesk', weight: 900, caps: 'upper', shape: 'letters', accent: { type: 'block', color: '#c8102e' }, height: 0.7 }),
  B('Schuurman Schoenen', ['schuurman schoenen', 'schuurman'], { bg: null, fg: '#4b5056', font: 'sans', weight: 700, caps: 'upper', tracking: 0.1, shape: 'letters', height: 0.6 }),
  B('WE', ['we fashion', 'we men', 'we women'], { bg: null, fg: '#1a1a1a', font: 'grotesk', weight: 900, caps: 'upper', shape: 'letters', height: 0.7 }),
  B('megaSun', ['megasun', 'mega sun'], { bg: '#ffd400', fg: '#1a1a1a', font: 'grotesk', weight: 900, caps: 'none', shape: 'rect', height: 0.8 }),
];

/** Het merk dat bij deze naam hoort, of null. Langste passende match wint. */
export function matchBrand(name) {
  const n = normalizeName(name);
  if (!n) return null;
  let best = null, bestLen = -1;
  for (const b of BRANDS) {
    for (const m of b.match) {
      if ((n === m || n.startsWith(m + ' ')) && m.length > bestLen) { best = b; bestLen = m.length; }
    }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// Variatie voor zelfstandige zaken.
const PALETTES = {
  horeca: [
    { bg: '#1f4d36', fg: '#d9b860' }, { bg: '#6e1423', fg: '#f3e9d2' }, { bg: '#111111', fg: '#d4af37' },
    { bg: '#2c1a10', fg: '#f0d9a7' }, { bg: '#0f2e4a', fg: '#e8d8b0' }, { bg: '#f3e9d2', fg: '#6e1423' },
    { bg: '#2f3d2b', fg: '#f5ecd2' }, { bg: '#4a1c2c', fg: '#e3c46f' },
  ],
  fast: [
    { bg: '#c1121f', fg: '#ffffff' }, { bg: '#ffcc00', fg: '#b3001b' }, { bg: '#f26b1d', fg: '#ffffff' },
    { bg: '#1b7a3a', fg: '#ffffff' }, { bg: '#111111', fg: '#ffcc00' }, { bg: '#ffffff', fg: '#c1121f' },
  ],
  mode: [
    { bg: '#111111', fg: '#ffffff' }, { bg: '#ffffff', fg: '#111111' }, { bg: '#f2efe9', fg: '#1a1a1a' },
    { bg: '#2b2b2b', fg: '#e8e2d6' }, { bg: '#e9e4dc', fg: '#3a3a3a' },
  ],
  overig: [
    { bg: '#1d3557', fg: '#ffffff' }, { bg: '#2a9d8f', fg: '#ffffff' }, { bg: '#e76f51', fg: '#ffffff' },
    { bg: '#264653', fg: '#e9c46a' }, { bg: '#ffffff', fg: '#1d3557' }, { bg: '#7b2cbf', fg: '#ffffff' },
    { bg: '#f4a261', fg: '#2b2d42' }, { bg: '#3d405b', fg: '#f2cc8f' }, { bg: '#0b6e4f', fg: '#ffffff' },
    { bg: '#b5179e', fg: '#ffffff' }, { bg: '#f1faee', fg: '#e63946' }, { bg: '#023e8a', fg: '#ffd166' },
  ],
  formeel: [{ bg: '#4b5563', fg: '#ffffff' }, { bg: '#1f2937', fg: '#e5e7eb' }, { bg: '#0f3d3e', fg: '#ffffff' }],
  cultuur: [{ bg: '#2b2d42', fg: '#ffffff' }, { bg: '#111111', fg: '#e63946' }, { bg: '#5a189a', fg: '#ffd166' }],
};
const FONT_SETS = {
  horeca: ['serif', 'serif', 'script', 'slab', 'didone', 'round', 'condensed', 'sans'],
  fast: ['grotesk', 'impact', 'round', 'condensed', 'sans', 'slab'],
  mode: ['didone', 'sans', 'condensed', 'serif', 'sans', 'grotesk'],
  overig: ['sans', 'round', 'serif', 'condensed', 'slab', 'grotesk', 'script', 'mono'],
  formeel: ['sans', 'serif'],
  cultuur: ['didone', 'impact', 'serif'],
};
const SHAPE_SETS = {
  horeca: ['rect', 'rect', 'rect', 'letters', 'oval', 'pill'],
  fast: ['rect', 'rect', 'pill', 'oval'],
  mode: ['letters', 'letters', 'rect', 'rect'],
  overig: ['rect', 'rect', 'pill', 'letters', 'oval'],
  formeel: ['rect'],
  cultuur: ['rect', 'letters'],
};
const ACCENT_SETS = {
  horeca: [null, null, 'frame', 'frame', 'underline'],
  fast: [null, 'stripe', 'stripe', 'underline'],
  mode: [null, null, null, 'underline'],
  overig: [null, null, 'stripe', 'frame', 'underline', 'block'],
  formeel: [null, 'stripe'],
  cultuur: [null, 'frame'],
};
const MODE_WORDS = /\b(fashion|mode|jeans|denim|boutique|kleding|cleding|wear|vintage|kostuum|jurken|lingerie|shoes|schoen|schoenen|sneakers|store|concept|leather|looks|style|styles|outlet|tall|men|mannen|gents|dress|catwalk|label)\b/;

/** Groep voor palet en lettertype: 'horeca' | 'fast' | 'mode' | 'overig' | 'formeel' | 'cultuur'. */
export function styleGroup(name, kind) {
  if (HORECA.has(kind)) return 'horeca';
  if (kind === 'fast_food') return 'fast';
  if (kind === 'bank' || kind === 'pharmacy') return 'formeel';
  if (kind === 'cinema' || kind === 'theatre') return 'cultuur';
  return MODE_WORDS.test(normalizeName(name)) ? 'mode' : 'overig';
}

const DEFAULTS = { font: 'sans', weight: 700, caps: 'none', tracking: 0, shape: 'rect', accent: null, height: 0.8, mount: 'flat' };

/**
 * Uithangbord? ~15 % van horeca en oude panden (deterministisch op naam); ketens alleen als hun stijl dat zegt.
 */
export function signMount(name, kind, bouwjaar, brand = matchBrand(name)) {
  if (brand) return brand.style.mount ?? 'flat';
  const eligible = HORECA.has(kind) || (bouwjaar != null && bouwjaar < OLD_BEFORE);
  return eligible && unit(name, 'mount') < BLADE_SHARE ? 'blade' : 'flat';
}

/**
 * Volledige bordstijl voor een POI.
 * @returns {{brand: string|null, bg: string|null, fg: string, font: string, fontFamily: string, weight: number,
 *   caps: 'upper'|'lower'|'none', tracking: number, shape: string, accent: null|{type,color,fg?,letter?},
 *   height: number, mount: 'flat'|'blade'}}
 */
export function resolveStyle(name, kind, bouwjaar) {
  const brand = matchBrand(name);
  let s;
  if (brand) {
    s = { ...DEFAULTS, ...brand.style, brand: brand.name };
  } else {
    const g = styleGroup(name, kind);
    const pal = pick(PALETTES[g], name, 'pal');
    const shape = pick(SHAPE_SETS[g], name, 'shape');
    const font = pick(FONT_SETS[g], name, 'font');
    const accentType = shape === 'letters' ? (unit(name, 'acc') < 0.3 ? 'underline' : null) : pick(ACCENT_SETS[g], name, 'acc');
    const len = [...String(name)].length;
    const caps = font === 'script' ? 'none' : (unit(name, 'caps') < (g === 'mode' ? 0.7 : 0.45) ? 'upper' : 'none');
    s = {
      ...DEFAULTS,
      brand: null,
      bg: shape === 'letters' ? null : pal.bg,
      // losse letters: de tekstkleur van het palet, of de achtergrondkleur als die donker genoeg is
      fg: shape === 'letters' ? (luminance(pal.bg) < 0.35 && luminance(pal.fg) > 0.6 ? pal.bg : (luminance(pal.fg) > 0.6 ? '#1a1a1a' : pal.fg)) : pal.fg,
      font,
      weight: font === 'impact' || font === 'script' ? 400 : (unit(name, 'w') < 0.6 ? 700 : 400),
      caps,
      tracking: caps === 'upper' ? Math.round(unit(name, 'tr') * 4) * 0.05 : 0,
      shape: shape === 'oval' && len > 14 ? 'pill' : shape,
      accent: accentType ? { type: accentType, color: accentType === 'block' ? pal.fg : pal.fg } : null,
      height: (10 + Math.round(unit(name, 'h') * 14)) / 20, // 0,50 .. 1,20 m in stappen van 5 cm
    };
    if (s.accent?.type === 'block') s.accent = { type: 'block', color: pal.fg, fg: pal.bg, letter: initialOf(name) };
  }
  s.mount = signMount(name, kind, bouwjaar, brand);
  if (s.mount === 'blade') { s.height = Math.min(Math.max(s.height, 0.6), 0.9); if (s.shape === 'letters') s.shape = 'rect'; if (!s.bg) s.bg = '#1a1a1a'; }
  s.fontFamily = FONTS[s.font] ?? FONTS.sans;
  return s;
}

/** Eerste letter (hoofdletter) van het eerste woord dat geen lidwoord is. */
export function initialOf(name) {
  const words = String(name).split(/\s+/).filter((w) => !/^(de|het|'t|the|la|le|el|il)$/i.test(w));
  const ch = [...(words[0] ?? name)].find((c) => /\p{L}|\d/u.test(c)) ?? '?';
  return ch.toUpperCase();
}

/** Relatieve helderheid 0..1 van '#rrggbb'. */
export function luminance(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

/** Tekst met hoofdletterinstelling toegepast. */
export function applyCase(text, caps) {
  if (caps === 'upper') return text.toUpperCase();
  if (caps === 'lower') return text.toLowerCase();
  return text;
}

// ---------------------------------------------------------------------------------------------
// Maat. `textEm` = tekstbreedte / lettergrootte (gemeten in de canvas, incl. spatiëring).
/** Lettergrootte als fractie van de bordhoogte. */
export const TEXT_FRAC = { rect: 0.58, pill: 0.56, oval: 0.48, letters: 0.82 };
/** Horizontale marge (× hoogte) per vorm, plus de breedte van een blokje. */
export function signPadding(style) {
  const base = { rect: 0.6, pill: 0.9, oval: 1.2, letters: 0.1 }[style.shape] ?? 0.6;
  return base + (style.accent?.type === 'block' ? 1.0 : 0);
}
export const BLADE_MAX_W = 1.4, BLADE_MIN_W = 0.7;

/**
 * Bordmaat in meters: hoogte uit de stijl, breedte volgt de tekst en blijft binnen de gevel
 * (≤ 8 m en ≤ 90 % van de gevelzijde; uithangbord 0,7..1,4 m).
 */
export function signSize(style, textEm, edgeLen) {
  const h = style.height;
  const natural = textEm * h * (TEXT_FRAC[style.shape] ?? 0.58) + signPadding(style) * h;
  if (style.mount === 'blade') return { w: Math.min(Math.max(natural, BLADE_MIN_W), BLADE_MAX_W), h };
  const maxW = Math.min(8, 0.9 * edgeLen);
  const minW = Math.min(style.shape === 'letters' ? 0.8 : 1.6 + h, maxW);
  return { w: Math.min(Math.max(natural, minW), maxW), h };
}
