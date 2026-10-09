import { project } from './coords.js';

// Schreutelkorst-benadering WGS84 → RD (EPSG:28992), nauwkeurig tot ±0,5 m.
const Rp = [[0,1,190094.945],[1,1,-11832.228],[2,1,-114.221],[0,3,-32.391],[1,0,-0.705],[3,1,-2.340],[1,3,-0.608],[0,2,-0.008],[2,3,0.148]];
const Rq = [[1,0,309056.544],[0,2,3638.893],[2,0,73.077],[1,2,-157.984],[3,0,59.788],[0,1,0.433],[2,2,-6.439],[1,1,-0.032],[0,4,0.092],[1,4,-0.054]];

export function toRD(lat, lon) {
  const dphi = 0.36 * (lat - 52.15517440), dlam = 0.36 * (lon - 5.38720621);
  let x = 155000, y = 463000;
  for (const [p, q, c] of Rp) x += c * dphi ** p * dlam ** q;
  for (const [p, q, c] of Rq) y += c * dphi ** p * dlam ** q;
  return { x, y };
}

/**
 * Lokaal assenstelsel rond `origin` dat samenvalt met `project()` (OSM-meters).
 * Een kale aftrek (X = rdX − ox, Z = −(rdY − oy)) klopt hier niet: het RD-grid staat in Groningen
 * ~0,94° gedraaid t.o.v. het ware noorden (≈ 9 m verschuiving op 550 m) en schaalt ~0,3% anders.
 * Daarom een lineaire afbeelding (Jacobiaan van toRD rond origin, geïnverteerd, gevolgd door project).
 */
export function localFrame(origin) {
  const o = toRD(origin.lat, origin.lon);
  const h = 0.002;
  const n1 = toRD(origin.lat + h, origin.lon), n0 = toRD(origin.lat - h, origin.lon);
  const e1 = toRD(origin.lat, origin.lon + h), e0 = toRD(origin.lat, origin.lon - h);
  // J = d(rd)/d(lat, lon)
  const a = (n1.x - n0.x) / (2 * h), b = (e1.x - e0.x) / (2 * h);
  const c = (n1.y - n0.y) / (2 * h), d = (e1.y - e0.y) / (2 * h);
  const det = a * d - b * c;
  const pn = project(origin.lat + 1, origin.lon, origin), pe = project(origin.lat, origin.lon + 1, origin);
  return {
    x: o.x,
    y: o.y,
    toLocal(rx, ry) {
      const dx = rx - o.x, dy = ry - o.y;
      const dlat = (d * dx - b * dy) / det, dlon = (-c * dx + a * dy) / det;
      return [dlon * pe.x + dlat * pn.x, dlon * pe.z + dlat * pn.z];
    },
  };
}
