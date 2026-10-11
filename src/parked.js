import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carColor, trafficCarKind, createCarBatches, anchorsOf } from './traffic.js';
import { CAR_KINDS, PASSENGER_CAR_KINDS } from './car-mesh.js';
import { MODEL_DIMS, wheelFootprint } from './lib/carModels.js';
import { parkedCars, parkedColorId, parkedRing } from './lib/parking.js';
import { createGrid, queryGrid } from './lib/collision.js';
import { rectIntersectsPolygon, bboxOf } from './lib/polygon.js';
import { tuningFor } from './lib/car.js';
import { paintedPlateGeometry } from './taxi-mesh.js';
import { footprintPose } from './lib/surface.js';
import { createSegIndex } from './lib/roadDetails.js';
import { bayGrid, parkedFromBays, mergeParked, roadFlow } from './lib/parkeervakken.js';

// Geparkeerde auto's langs wegen met parking-tags: 3 BatchedMeshes (lak, details, wielen) met alle carrosserieën, uit
// dezelfde geometrie als het verkeer. Elke auto is een statische botsingsrechthoek (maten per carrosserie) in de grid.
// Dynamisch: remove(car) verbergt een auto (de speler stapt erin), add(...) parkeert een auto (de vorige auto van de
// speler). De grid-administratie doet de aanroeper (addToGrid/removeFromGrid met car.ring).

export const LOD_FAR = 75; // m: naar de verre carrosserie voorbij FAR, terug onder FAR − 10 (hysterese)
/** `?parkedlod=0` zet de verre carrosserie uit (A/B). */
function parkedLodEnabled() {
  try { return typeof location === 'undefined' || new URLSearchParams(location.search).get('parkedlod') !== '0'; } catch { return true; }
}
const SPARE = 32; // ruimte voor achtergelaten speler-auto's; daarna verdwijnt de oudste

export function buildParkedCars(city, collisionPolygons, carMeshFactory, roadAt = null) {
  const grid = createGrid(collisionPolygons, 50);
  // omhullende-test vooraf: zonder overlap van de bboxen kan rectIntersectsPolygon nooit true zijn (zelfde uitkomst, veel sneller)
  const boxes = new WeakMap();
  const boxOf = (poly) => { let b = boxes.get(poly); if (!b) { b = bboxOf(poly); boxes.set(poly, b); } return b; };
  const blocked = (ring) => {
    const rect = ring.slice(0, 4), rb = bboxOf(rect);
    return queryGrid(grid, ring).some((poly) => {
      const pb = boxOf(poly);
      if (pb.minX > rb.maxX || pb.maxX < rb.minX || pb.minZ > rb.maxZ || pb.maxZ < rb.minZ) return false;
      return rectIntersectsPolygon(rect, poly);
    });
  };
  const size = (id) => MODEL_DIMS[trafficCarKind(id)];
  const roadCars = parkedCars(city.roads, {
    blocked,
    size,
    roadAt, // BGT-rijbaan: auto's langs de trottoirband, nooit half op de stoep (lib/carriageway.js)
  });
  // Echte parkeervakken (gemeente-WFS, city.parkingBays): daar staan auto's in de vakken (soms leeg), de oude
  // straatrandplaatsing vervalt binnen de vakken; buiten de dekking blijft die staan.
  const bays = city.parkingBays ?? [];
  const raw = bays.length
    ? mergeParked(roadCars, parkedFromBays(bays, { blocked, size, ringOf: parkedRing, flowDir: roadFlow(createSegIndex(city.roads)) }), bayGrid(bays))
    : roadCars;
  const group = new THREE.Group();
  group.name = 'geparkeerd';

  const vc = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  // gele kentekens op het bumpervlak van elke carrosserie, in de detail-mesh (geen extra draw call)
  const withPlates = (kind, cg) => {
    cg.detail.computeBoundingBox();
    const z = PASSENGER_CAR_KINDS.includes(kind) ? anchorsOf(kind).rear + 0.012 : cg.detail.boundingBox.max.z + 0.005;
    const plate = paintedPlateGeometry('#f2c318', z);
    if (PASSENGER_CAR_KINDS.includes(kind)) plate.translate(0, anchorsOf(kind).plateDy, 0);
    return mergeGeometries([cg.detail, plate]);
  };
  const lodOn = parkedLodEnabled();
  const batches = createCarBatches(carMeshFactory, CAR_KINDS, raw.length + SPARE,
    [vc({ metalness: 0.35, roughness: 0.4 }), vc({ metalness: 0.4, roughness: 0.35 }), vc({ roughness: 0.9 })], withPlates, lodOn);
  batches.forEach(({ mesh }, i) => { mesh.name ||= `geparkeerd-${i}`; mesh.perObjectFrustumCulled = true; group.add(mesh); });

  const m4 = new THREE.Matrix4(), color = new THREE.Color(), euler = new THREE.Euler();
  const place = (car) => {
    const W = wheelFootprint(car.kind); // banden op het maaiveld: halve wielbasis en spoorbreedte per carrosserie (WHEEL_SPEC)
    const f = footprintPose(car.x, car.z, car.heading, W.hl, W.hw);
    m4.makeRotationFromEuler(euler.set(f.pitch, -car.heading, f.roll, 'YXZ')); // half op de stoep: schuin, zoals echt
    m4.setPosition(car.x, f.y, car.z);
    car.instances = batches.map(({ mesh, ids }) => {
      const id = mesh.addInstance(ids[car.kind]);
      mesh.setMatrixAt(id, m4);
      return id;
    });
    batches[0].mesh.setColorAt(car.instances[0], color.set(car.color));
  };

  // LOD: voorbij LOD_FAR m (terug onder FAR − 10 m) per instance de eenvoudige carrosserie (lib/carLod.js), zelfde batch
  const setLod = (car, on) => {
    car.lod = on;
    batches.forEach(({ mesh, ids, lodIds }, i) => mesh.setGeometryIdAt(car.instances[i], (on ? lodIds : ids)[car.kind]));
  };
  let lodNear = 0;
  const farM = (() => { try { const v = Number(new URLSearchParams(location.search).get('parkedlodfar')); return v > 0 ? v : LOD_FAR; } catch { return LOD_FAR; } })(); // dev: ?parkedlodfar=<m>
  /** Zet auto's op afstand van (x, z) op de verre of volle carrosserie; goedkoop genoeg om elke paar frames aan te roepen. */
  function updateLod(x, z) {
    if (!lodOn) return 0;
    let changed = 0, near = 0;
    const far2 = farM * farM, near2 = (farM - 10) ** 2 * (farM > 10 ? 1 : 0);
    for (const car of cars) {
      if (!car.instances) continue;
      const dx = car.x - x, dz = car.z - z, d2 = dx * dx + dz * dz;
      if (car.lod ? d2 < near2 : d2 > far2) { setLod(car, !car.lod); changed++; }
      if (!car.lod) near++;
    }
    lodNear = near;
    return changed;
  }

  const cars = raw.map((c) => {
    const kind = trafficCarKind(c.id);
    return { ...c, kind, color: carColor(parkedColorId(c.id), kind), parked: true };
  });
  cars.forEach(place);
  const added = [];

  /** Verbergt een geparkeerde auto (instance weg); de botsingsrechthoek haalt de aanroeper uit de grid. */
  function remove(car) {
    if (!car.instances) return;
    batches.forEach(({ mesh }, i) => mesh.deleteInstance(car.instances[i]));
    car.instances = null;
    const i = cars.indexOf(car);
    if (i >= 0) cars.splice(i, 1);
    const j = added.indexOf(car);
    if (j >= 0) added.splice(j, 1);
  }

  /** Parkeert een auto (kind/kleur) op (x, z, heading). Geeft { car, evicted } terug (evicted: oudste die plaats maakte). */
  function add({ x, z, heading, kind, color: paint }) {
    let evicted = null;
    if (added.length >= SPARE) { evicted = added[0]; remove(evicted); }
    const T = tuningFor(kind);
    const car = { id: -1, x, z, heading, kind, color: paint, ring: parkedRing(x, z, heading, T.length, T.width), parked: true };
    place(car);
    cars.push(car);
    added.push(car);
    return { car, evicted };
  }

  /** Geparkeerde auto's waarvan het midden binnen r m van (x, z) ligt. */
  function near(x, z, r = 6) {
    return cars.filter((c) => Math.abs(c.x - x) <= r && Math.abs(c.z - z) <= r && Math.hypot(c.x - x, c.z - z) <= r);
  }

  return { group, updateLod, get lodNear() { return lodNear; }, collisionPolygons: cars.map((c) => c.ring), get count() { return cars.length; }, cars, remove, add, near };
}
