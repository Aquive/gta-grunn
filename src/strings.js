// UI-teksten: { nl, gn }. Taal: ?lang=gn of localStorage 'gta-groningen.lang'; standaard nl.
export const STRINGS = {
  nl: {
    'mission.go': 'Rij naar {name}',
    'mission.deliver': 'Bezorg bij {name}',
    'mission.photo': 'Fotografeer {name}',
    'mission.points': 'PUNTEN',
    'mission.avg': 'gem. {kmh} km/u',
    'mission.distance': 'afstand {m} m',
    'score': 'SCORE {n}',
    'greeting': 'Moi!',
    'mission.well': '',
    'menu.lang': 'Taal: Nederlands',
    'menu.weather': 'Regen: {state}',
    'on': 'aan', 'off': 'uit',
  },
  gn: {
    'mission.go': 'Rie noar {name}',
    'mission.deliver': 'Haalt op bie {name}',
    'mission.photo': 'Nemt foto van {name}',
    'mission.points': 'PUNTEN',
    'mission.avg': 'gem. {kmh} km/u',
    'mission.distance': 'ofstand {m} meter',
    'score': 'SCORE {n}',
    'greeting': 'Moi!',
    'menu.lang': 'Taal: Grunnegs',
    'menu.weather': 'Rain: {state}',
    'on': 'aan', 'off': 'oet',
    'mission.well': 'Goud zo!',
  },
};

export const LANG_KEY = 'gta-groningen.lang';
let lang = 'nl';

/** `?lang=gn` wint van opslag; onbekend = nl. */
export function resolveLang(search = '', stored = null) {
  const q = new URLSearchParams(search).get('lang');
  if (q && Object.hasOwn(STRINGS, q)) return q;
  return stored && Object.hasOwn(STRINGS, stored) ? stored : 'nl';
}

export function initLang(search = typeof location === 'undefined' ? '' : location.search) {
  let stored = null;
  try { stored = localStorage.getItem(LANG_KEY); } catch { /* geen opslag */ }
  lang = resolveLang(search, stored);
  return lang;
}
export const getLang = () => lang;
export function setLang(l) {
  if (!Object.hasOwn(STRINGS, l)) return;
  lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch { /* geen opslag */ }
}

/** t('mission.go', { name }) → vertaling; ontbrekende gn-sleutel valt terug op nl, onbekende sleutel op de sleutel zelf. */
export function t(key, vars = {}, l = lang) {
  const s = STRINGS[l]?.[key] ?? STRINGS.nl[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}
