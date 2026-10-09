export const ORIGIN = { lat: 53.2194, lon: 6.5665 };
// Zuidrand 350 m (0,00315°) onder de Diepenring: Hoofdstation, Groninger Museum; oostrand 0,002° verder
// zodat De Oosterpoort (tot x ≈ 706 m) binnen de kaart valt.
export const BBOX = { minLon: 6.5560, minLat: 53.20985, maxLon: 6.5780, maxLat: 53.2240 };

const R = 6371000;
const DEG = Math.PI / 180;

/** Equirectangular projectie rond ORIGIN. x = oost, z = zuid (noorden is -z). */
export function project(lat, lon, origin = ORIGIN) {
  const x = (lon - origin.lon) * DEG * R * Math.cos(origin.lat * DEG);
  const z = -(lat - origin.lat) * DEG * R;
  return { x, z };
}
