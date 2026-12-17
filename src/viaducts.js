import * as THREE from 'three';
import { getLiftField } from './lib/surface.js';
import { GROUND } from './layers.js';
import {
  railViaductsFor, viaductAbutments, viaductParapets, viaductGroundWalls, viaductCollision, VIADUCT_SLAB,
} from './lib/railViaducts.js';

/**
 * Spoorviaducten in de scène (lib/railViaducts.js; het hoogteveld zit in lib/ramps.js, dekplaten, vleugelmuren,
 * leuningen en plafondlampen komen uit terrain.js buildUnderpassDecks en props.js). Hier: landhoofden onder de dekken,
 * pijlers (Emmaviaduct), betonnen borstweringen langs de hoge opritten en keermuren langs de ventwegen. Eén mesh
 * (+1 draw call), staat al in wereldcoördinaten op het veld (noLift). Botsvlakken met hoogteband (lib/collision.js).
 * @returns {{ group: THREE.Group, collisionPolygons: number[][][], stats: object }}
 */
export function buildViaducts(city) {
  const group = new THREE.Group();
  group.name = 'spoorviaducten';
  const viaducts = railViaductsFor(city);
  const stats = { abutments: 0, piers: 0, parapets: 0, walls: 0 };
  if (!viaducts.length) return { group, collisionPolygons: [], stats };
  const field = getLiftField(), lift = field.lift;
  const geos = [];
  const box = (w, h, d, x, y, z, rotY = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    return g.toNonIndexed();
  };

  // landhoofden: muur langs de rand van de uitsparing, van onder het maaiveld tot de onderkant van de dekplaat
  for (const ab of viaductAbutments(viaducts, field.rawLift)) { // rawLift: dekhoogte, ook op een (doorzichtig) spoordek
    const bottom = GROUND - 0.3, h = GROUND + ab.top - bottom;
    geos.push(box(ab.length, h, ab.thick, ab.x, bottom + h / 2, ab.z, -ab.rot));
    // lijst bovenop (iets breder), oogt als oplegging van het dek
    geos.push(box(ab.length, 0.25, ab.thick + 0.3, ab.x, GROUND + ab.top - 0.125, ab.z, -ab.rot));
    stats.abutments++;
  }
  // pijlers: rond (8-hoek) met een kesp onder het dek
  for (const v of viaducts) {
    for (const [x, z] of v.piers ?? []) {
      const top = GROUND + lift(x, z) - VIADUCT_SLAB + 0.02, bottom = GROUND + field.liftLow(x, z) - 0.2, h = top - bottom;
      if (h < 1) continue;
      const c = new THREE.CylinderGeometry(0.55, 0.6, h - 0.5, 8);
      c.translate(x, bottom + (h - 0.5) / 2, z);
      geos.push(c.toNonIndexed());
      geos.push(box(1.6, 0.5, 2.2, x, top - 0.25, z));
      stats.piers++;
    }
  }
  // borstweringen: betonnen wand 0,3 × 1,0 m langs de randen van de hoge oprit, de helling volgend (niet op een
  // dekstrook: daar staat de leuning van terrain.js)
  const decks = field.underpasses?.decks ?? [];
  const onDeckStrip = (x, z) => decks.some((d) => d.viaduct && distSeg(d, x, z) <= d.hw + 0.5);
  for (const v of viaducts) {
    for (const p of viaductParapets(v)) {
      const mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
      if (onDeckStrip(mx, mz)) continue;
      geos.push(slantedWall(p.a, p.b, GROUND + p.a[2] - 0.4, GROUND + p.b[2] - 0.4, GROUND + p.a[2] + 1.0, GROUND + p.b[2] + 1.0, 0.15));
      stats.parapets++;
    }
  }
  // keermuren langs de ventwegen: van de ventweg tot net boven de oprit erachter
  for (const w of viaductGroundWalls(viaducts, field.rawLift)) {
    const off = 0.25, a = [w.a[0] + w.n[0] * off, w.a[1] + w.n[1] * off], b = [w.b[0] + w.n[0] * off, w.b[1] + w.n[1] * off];
    geos.push(slantedWall(a, b, GROUND - 0.3, GROUND - 0.3, GROUND + w.top[0] + 0.9, GROUND + w.top[1] + 0.9, 0.25));
    stats.walls++;
  }

  if (geos.length) {
    let n = 0;
    for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
    let o = 0;
    for (const g of geos) {
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count; g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.computeBoundingSphere();
    geo.userData.lifted = true;
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#a29d93' }));
    mesh.name = 'spoorviaducten';
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.noLift = true;
    group.add(mesh);
  }
  group.userData.noLift = true;
  return { group, collisionPolygons: viaductCollision(viaducts, field.rawLift), stats };
}

function distSeg(it, x, z) {
  const dx = it.b[0] - it.a[0], dz = it.b[1] - it.a[1], l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((x - it.a[0]) * dx + (z - it.a[1]) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(x - it.a[0] - dx * t, z - it.a[1] - dz * t);
}

/**
 * Wand van a naar b ([x, z]) met dikte 2·ht: onderkant ya0→yb0, bovenkant ya1→yb1 (schuin, volgt de helling). Niet
 * geïndexeerd, met normalen per vlak.
 */
function slantedWall(a, b, ya0, yb0, ya1, yb1, ht) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * ht, nz = (b[0] - a[0]) / l * ht;
  // hoekpunten: 0..3 onder (a-, a+, b+, b-), 4..7 boven
  const P = [
    [a[0] - nx, ya0, a[1] - nz], [a[0] + nx, ya0, a[1] + nz], [b[0] + nx, yb0, b[1] + nz], [b[0] - nx, yb0, b[1] - nz],
    [a[0] - nx, ya1, a[1] - nz], [a[0] + nx, ya1, a[1] + nz], [b[0] + nx, yb1, b[1] + nz], [b[0] - nx, yb1, b[1] - nz],
  ];
  const quads = [[4, 5, 6, 7], [0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const pos = [];
  for (const [i, j, k, m] of quads) pos.push(...P[i], ...P[j], ...P[k], ...P[i], ...P[k], ...P[m]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // winding onafhankelijk: draai normalen naar buiten (weg van het midden)
  const cx = (a[0] + b[0]) / 2, cy = (ya0 + yb0 + ya1 + yb1) / 4, cz = (a[1] + b[1]) / 2;
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let t = 0; t < p.length; t += 9) {
    const fx = (p[t] + p[t + 3] + p[t + 6]) / 3 - cx, fy = (p[t + 1] + p[t + 4] + p[t + 7]) / 3 - cy, fz = (p[t + 2] + p[t + 5] + p[t + 8]) / 3 - cz;
    if (fx * n[t] + fy * n[t + 1] + fz * n[t + 2] < 0) {
      for (let k = 0; k < 9; k += 3) { n[t + k] *= -1; n[t + k + 1] *= -1; n[t + k + 2] *= -1; }
      // ook de volgorde omdraaien zodat de voorkant buiten zit
      for (let c = 0; c < 3; c++) { const tmp = p[t + 3 + c]; p[t + 3 + c] = p[t + 6 + c]; p[t + 6 + c] = tmp; }
    }
  }
  return g;
}
