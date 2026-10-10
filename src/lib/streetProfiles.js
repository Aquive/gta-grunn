// Straatprofielen: kleine overridetabel per straat/plein voor wat de BGT niet weet (src/lib/groundSurface.js).
//
// De BGT bepaalt overal de vorm en de klasse (rijbaan, trottoir, fietspad, plein); het materiaal volgt uit klasse +
// fysiek voorkomen (groundSurface.materialFor). Deze tabel overschrijft dat per straatnaam (OSM-naam van de
// dichtstbijzijnde straat of het plein waarin het vlak ligt):
//   rijbaan  — materiaal voor rijbaanvlakken (BGT asfalt/rijklinker); weglaten = volgens de BGT;
//   stoep    — materiaal voor trottoir, voetgangersgebied, overige verharding en parkeervlakken;
//   fietspad — materiaal voor vrijliggende fietspaden;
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
  // Vismarkt: kinderkopjes op het plein (Mapillary 2024), klinkerrijbaan.
  Vismarkt: { rijbaan: 'rijklinker', stoep: 'kinderkopjes', vlak: true },
  // A-Kerkhof (rond de Der Aa-kerk) en Munnekeholm: rustig geel-bruin baksteen ook op de rijbaan, geen bruinrode
  // rijklinker (gebruiker 2026-10-10: "ineens rode klinkers"); het A-Kerkhof ligt op één niveau.
  Akerkhof: { rijbaan: 'baksteen', stoep: 'baksteen', vlak: true },
  Munnekeholm: { rijbaan: 'baksteen', stoep: 'baksteen' },
  // Grote Markt: visgraat over het hele plein, ook de rijbaan aan de noordzijde.
  'Grote Markt': { rijbaan: 'visgraat', stoep: 'visgraat', fietspad: 'visgraat', vlak: true },
});

/** Profiel voor een straatnaam, of null. */
export function profileFor(name) {
  return (name && Object.prototype.hasOwnProperty.call(STREET_PROFILES, name) && STREET_PROFILES[name]) || null;
}
