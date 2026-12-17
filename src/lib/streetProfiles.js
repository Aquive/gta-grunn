// Straatprofielen: kleine overridetabel per straat/plein voor wat de BGT niet weet (src/lib/groundSurface.js).
//
// De BGT bepaalt overal de vorm en de klasse (rijbaan, trottoir, fietspad, plein); het materiaal volgt uit klasse +
// fysiek voorkomen (groundSurface.materialFor). Deze tabel overschrijft dat per straatnaam (OSM-naam van de
// dichtstbijzijnde straat of het plein waarin het vlak ligt):
//   rijbaan  — materiaal voor rijbaanvlakken (BGT asfalt/rijklinker); weglaten = volgens de BGT;
//   stoep    — materiaal voor trottoir, voetgangersgebied, overige verharding en parkeervlakken;
//   fietspad — materiaal voor vrijliggende fietspaden;
//   (rijbaan 'rijklinker90' / 'keperGeel90' = keperverband 90° gedraaid: rug van de visgraat dwars op de rijrichting)
//   vlak     — true: geen trottoirbanden/goot (straat of plein ligt op één niveau, bv. voetgangersgebied).
// Materiaalsleutels: zie groundSurface.SURFACE_MATERIALS.
// Bronnen: BGT (PDOK, profiel per straat gecontroleerd met scripts/ground-mix.mjs --street), Street View/Mapillary
// alleen als kleurreferentie.

export const STREET_PROFILES = Object.freeze({
  // Asfaltrijbaan (BGT: asfalt, ~3,5 m) tussen brede trottoirs van geel-bruine gebakken klinkers in halfsteensverband,
  // met blauwgrijze band en goot. OSM (access=no) maakte er ten onrechte een winkelstraat van.
  Oosterstraat: { rijbaan: 'asfalt', stoep: 'baksteen' },
  // BGT: rijbaan gebakken klinkers, trottoirs gebakken klinkers → klinkerrijbaan, bakstenen stoep, met banden.
  Brugstraat: { rijbaan: 'rijklinker', stoep: 'baksteen' },
  // Winkelstraten (voetgangersgebied): gele winkelklinker met blauwgrijze banden van gevel tot gevel. Het zuidelijke
  // stuk van de Herestraat (bus) heeft in de BGT een asfaltrijbaan; die blijft (rijbaan weggelaten = BGT).
  Herestraat: { stoep: 'winkel', vlak: true },
  Folkingestraat: { rijbaan: 'winkel', stoep: 'winkel', vlak: true },
  Zwanestraat: { rijbaan: 'winkel', stoep: 'winkel', vlak: true },
  // Vismarkt: kinderkopjes op het plein (Mapillary 2024), in boogverband (bestrating=1), klinkerrijbaan.
  Vismarkt: { rijbaan: 'rijklinker', stoep: 'kinderkopjesWaaier', vlak: true },
  // A-Kerkhof (rond de Der Aa-kerk) en Munnekeholm: rustig geel-bruin baksteen ook op de rijbaan, geen bruinrode
  // rijklinker (gebruiker 2026-10-10: "ineens rode klinkers"); het A-Kerkhof ligt op één niveau.
  // Straatbeeld/ter plaatse: het A-Kerkhof ligt vol gebakken klinkers in keperverband (OSM zegt ten onrechte paving_stones);
  // de rijbaan wordt daarom geel-bruine keper (HANDMATIGE OVERRIDE, niet uit data). Rond de Der Aa-kerk zelf ligt natuursteen
  // (hardsteen): dat is een klein vlak zonder eigen BGT-klasse en blijft baksteen.
  Akerkhof: { rijbaan: 'keperGeel', stoep: 'baksteen', vlak: true },
  Munnekeholm: { rijbaan: 'baksteen', stoep: 'baksteen' },
  // Keienstraten in de binnenstad: rijbaan van kinderkopjes/keien (stoep blijft gebakken klinker, met banden en goot).
  // Bron per straat: OSM surface=sett/cobblestone op de rijbaan én BGT-rijbaan met fysiek voorkomen 'sierbestrating'
  // (Martinikerkhof 1471 m², Hoge der A 1287 m², Turftorenstraat 694 m², Broerstraat 644 m²). A-Kerkhof: OSM
  // paving_stones en BGT gebakken klinkers → geen keien, houdt baksteen (zie hieronder).
  Martinikerkhof: { rijbaan: 'kinderkopjes' },
  'Hoge der A': { rijbaan: 'kinderkopjes' },
  Turftorenstraat: { rijbaan: 'kinderkopjes' },
  Broerstraat: { rijbaan: 'kinderkopjes' },
  // Straten langs de diepenring houden hun tegels (binnen de ring is anders alles baksteen). BGT-trottoir:
  // Turfsingel 3056 m² tegels + 723 betonstraatstenen + 1033 open verharding tegenover 112 gebakken klinkers;
  // Noorderhaven 2326 m² tegels + 1206 sierbestrating. Westerhaven (gebakken klinkers) en Gedempte Zuiderdiep
  // (gebakken klinkers, 9313 m²) blijven baksteen.
  Turfsingel: { stoep: 'tegel' },
  Noorderhaven: { stoep: 'tegel' },
  // Grote Markt: visgraat over het hele plein, ook de rijbaan aan de noordzijde.
  'Grote Markt': { rijbaan: 'visgraat', stoep: 'visgraat', fietspad: 'visgraat', vlak: true },
});

/** Profiel voor een straatnaam, of null. */
export function profileFor(name) {
  return (name && Object.prototype.hasOwnProperty.call(STREET_PROFILES, name) && STREET_PROFILES[name]) || null;
}
