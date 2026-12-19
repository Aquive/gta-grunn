import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { signedArea2 } from './lib/polygon.js';
import { cityEpoch } from './lib/cityVersion.js';

/** Afstand van punt tot de dichtstbijzijnde wegsegment-polylijn; geeft ook de segmentrichting. */
function nearestSegment(px, pz, roads) {
  let best = { d: Infinity, dx: 1, dz: 0 };
  for (const r of roads) {
    const pts = r.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      if (!l2) continue;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
      const d = Math.hypot(px - ax - t * dx, pz - az - t * dz);
      if (d < best.d) best = { d, dx: dx / Math.sqrt(l2), dz: dz / Math.sqrt(l2) };
    }
  }
  return best;
}

/**
 * Zijden van een footprint die binnen `maxDist` van een weg met naam `name` liggen (midden van de zijde) en
 * er ongeveer evenwijdig aan lopen. Elke zijde: {ax, az, bx, bz, len, nx, nz} met (nx, nz) = buitennormaal.
 */
// wegen per naam, eenmalig per wegenlijst (streetSides wordt per pand aangeroepen, ~ duizenden keren);
// opnieuw als de lijst groeit of na een tegelwissel (cityEpoch: ook bij in-place vervangen met gelijke lengte)
const namedMemo = new WeakMap();
function roadsNamed(roads, name) {
  let m = namedMemo.get(roads);
  if (!m || m.n !== roads.length || m.epoch !== cityEpoch()) namedMemo.set(roads, (m = { n: roads.length, epoch: cityEpoch(), byName: new Map() }));
  let named = m.byName.get(name);
  if (!named) m.byName.set(name, (named = roads.filter((r) => r.name === name)));
  return named;
}

export function streetSides(ring, roads, name, { maxDist = 6, minLen = 3 } = {}) {
  const named = roadsNamed(roads, name);
  if (!named.length) return [];
  const sgn = signedArea2(ring) >= 0 ? 1 : -1;
  const out = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < minLen) continue;
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    const near = nearestSegment((ax + bx) / 2, (az + bz) / 2, named);
    if (near.d > maxDist || Math.abs(ux * near.dx + uz * near.dz) < 0.7) continue;
    out.push({ ax, az, bx, bz, len, nx: uz * sgn, nz: -ux * sgn });
  }
  return out;
}

/** Matrix met lokale +z = buitennormaal, lokale x langs de gevel, oorsprong op (x, y, z). */
function frame(side, x, y, z, off = 0) {
  const { nx, nz } = side;
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(nz, 0, -nx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz));
  m.setPosition(x + nx * off, y, z + nz * off);
  return m;
}
/** Zelfde, maar lokale +x = buitennormaal (voor halve cilinders die naar buiten bollen). */
function frameBulge(side, x, y, z) {
  const { nx, nz } = side;
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(nx, 0, nz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-nz, 0, nx));
  m.setPosition(x, y, z);
  return m;
}
const toNonIndexed = (geo) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  return g;
};

/** Maten van de zwarte Herestraat-luifel (m): hoogte van het midden van de plaat, dikte, diepte. */
export const HERESTRAAT_AWNING = { y: 3.4, thick: 0.1, depth: 1.2 };

/** Herestraat-puien (winkelpui + luifel) en Waagstraat-erkers (halve cilinders met zandsteenbanden) per BAG-pand. */
export function buildStreetStyles(city) {
  const group = new THREE.Group();
  const parts = { glass: [], awning: [], bay: [], band: [] };
  const add = (key, geo, matrix) => parts[key].push(toNonIndexed(geo).applyMatrix4(matrix));

  for (const b of city.buildings) {
    if (b.landmark) continue;
    const gebakken = !!b.pand3d; // gebakken pand (Waagstraatcomplex): geen generator-erkers
    // panden met een straatreferentie-spec (b.sr) krijgen hun pui uit de gevelgenerator en hun luifel uit de spec
    for (const s of b.sr ? [] : streetSides(b.footprint, city.roads, 'Herestraat')) {
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
      if (s.len - 0.6 < 1) continue;
      add('glass', new THREE.PlaneGeometry(s.len - 0.6, 3.2), frame(s, mx, 1.7, mz, 0.05));
      add('awning', new THREE.BoxGeometry(s.len - 0.4, HERESTRAAT_AWNING.thick, HERESTRAAT_AWNING.depth), frame(s, mx, HERESTRAAT_AWNING.y, mz, HERESTRAAT_AWNING.depth / 2));
    }
    for (const s of gebakken ? [] : streetSides(b.footprint, city.roads, 'Waagstraat', { maxDist: 8, minLen: 5 })) {
      const h = Math.max(4, b.height ?? 9);
      const n = Math.max(1, Math.round(s.len / 8));
      const ux = (s.bx - s.ax) / s.len, uz = (s.bz - s.az) / s.len;
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * s.len;
        const x = s.ax + ux * t, z = s.az + uz * t;
        add('bay', new THREE.CylinderGeometry(1.6, 1.6, h - 1, 12, 1, false, 0, Math.PI), frameBulge(s, x, 0.5 + (h - 1) / 2, z));
        for (const y of [1.0, h - 0.3]) add('band', new THREE.CylinderGeometry(1.75, 1.75, 0.3, 12, 1, false, 0, Math.PI), frameBulge(s, x, y, z));
      }
    }
  }
  const mats = {
    glass: new THREE.MeshStandardMaterial({ color: '#1b2a3a', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }),
    awning: new THREE.MeshLambertMaterial({ color: '#2c2c2c' }),
    bay: new THREE.MeshLambertMaterial({ color: '#a04a3a', side: THREE.DoubleSide }),
    band: new THREE.MeshLambertMaterial({ color: '#d9cfb8', side: THREE.DoubleSide }),
  };
  for (const [key, geos] of Object.entries(parts)) {
    if (!geos.length) continue;
    const m = new THREE.Mesh(mergeGeometries(geos, false), mats[key]);
    m.castShadow = key !== 'glass';
    group.add(m);
  }
  return group;
}
