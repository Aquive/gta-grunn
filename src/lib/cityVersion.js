// Versieteller van de stadsdata (pure, geen three.js). Load-caches die afgeleid zijn van `city` of van een van zijn
// lijsten (roads, buildings, props, plazas, ...) bewaren het tijdstip `cityEpoch()` waarop ze rekenden en rekenen
// opnieuw zodra het verschilt. `mergeCityTiles` (lib/cityTiles.js) verhoogt de teller bij elke tegel die erbij komt;
// wie later tegels weghaalt of lijsten in-place wijzigt (fase B: streaming) roept zelf `invalidateCityCaches()` aan.
// Een lengtecheck alleen is niet genoeg: tegel eruit + andere tegel erin kan dezelfde lengte geven.
// Overzicht van alle caches en wat ze nodig hebben: .superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-loadcache-report.md.
let epoch = 0;

/** Huidige versie van de stadsdata (begint op 0, alleen stijgend). */
export const cityEpoch = () => epoch;

/** Stadsdata gewijzigd (tegel erbij/eraf, lijst in-place bewerkt): alle load-caches rekenen bij hun volgende aanroep opnieuw. */
export function invalidateCityCaches() {
  return ++epoch;
}
