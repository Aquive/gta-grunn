export const ORIGIN = { lat: 53.2194, lon: 6.5665 };
export const BBOX = { minLon: 6.5560, minLat: 53.2130, maxLon: 6.5760, maxLat: 53.2240 };

const R = 6371000;
const DEG = Math.PI / 180;

/** Equirectangular projectie rond ORIGIN. x = oost, z = zuid (noorden is -z). */
export function project(lat, lon, origin = ORIGIN) {
  const x = (lon - origin.lon) * DEG * R * Math.cos(origin.lat * DEG);
  const z = -(lat - origin.lat) * DEG * R;
  return { x, z };
}
