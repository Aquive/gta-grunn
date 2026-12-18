// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/guide.ts (de wandelroutes langs plekken), aangepast voor GTA Grunn
// Wandelroutes langs landmarks uit het Verken-menu (lib/verkenLandmarks.js). Een route is een rij landmark-id's;
// de looproute tussen twee stops zoekt lib/walkingRoute.js op het botsraster, vanaf waar je op dat moment staat.
// Aangepast: Groningse plekken; de eerste stop is waar je naartoe loopt (geen vaste startplek).

export const WANDELROUTES = [
  {
    id: 'binnenstad', name: 'Binnenstad-rondje',
    text: 'Van de Grote Markt langs de Martinikerk en het Prinsenhof naar het Forum en de Poelestraat.',
    stops: ['grotemarkt', 'martinikerk', 'prinsenhof', 'forum', 'poelestraat'],
  },
  {
    id: 'universiteit', name: 'Studentenstad',
    text: 'Door de Oude Boteringestraat langs het Academiegebouw en de bibliotheek naar het Harmoniecomplex.',
    stops: ['oudeboteringestraat', 'academiegebouw', 'ub', 'harmonie'],
  },
  {
    id: 'water', name: 'Langs het water',
    text: 'Van de Vismarkt langs de Korenbeurs en de Hoge der A naar de Noorderhaven.',
    stops: ['vismarkt', 'korenbeurs', 'hogedera', 'noorderhaven'],
  },
  {
    id: 'winkelen', name: 'Winkelstraten',
    text: 'Van de Herestraat via de Folkingestraat naar het Gedempte Zuiderdiep.',
    stops: ['herestraat', 'folkingestraat', 'zuiderdiep'],
  },
  {
    id: 'station', name: 'Station naar museum',
    text: 'Van het Hoofdstation en het Peerd van Ome Loeks naar het Groninger Museum.',
    stops: ['station', 'peerd', 'museum'],
  },
];

/** Stops van een route als doelen {id, name, x, z}: de loopspawn van het landmark (een straatpunt), niet het gebouw. */
export function tourStops(tour, landmarks) {
  const byId = new Map(landmarks.map((l) => [l.id, l]));
  return tour.stops.map((id) => byId.get(id)).filter(Boolean).map((l) => ({ id: l.id, name: l.name, x: l.walk[0], z: l.walk[1] }));
}

/** Alleen de routes waarvan nog minstens twee stops in het speelgebied liggen. */
export function playableTours(tours, landmarks) {
  return tours.map((t) => ({ ...t, stops: tourStops(t, landmarks) })).filter((t) => t.stops.length >= 2);
}

/** Totale rechte afstand (m) langs de stops: een indicatie voor de lijst. */
export function tourLength(stops) {
  let m = 0;
  for (let i = 1; i < stops.length; i++) m += Math.hypot(stops[i].x - stops[i - 1].x, stops[i].z - stops[i - 1].z);
  return Math.round(m);
}
