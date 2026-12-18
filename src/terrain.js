import * as THREE from 'three';
import { getLiftField } from './lib/surface.js';
import { liftTriangles, slopeNormals, liftStanding } from './lib/liftGeometry.js';
import { createWaterIndex, rampGroundTriangles } from './lib/rampGround.js';
import { GROUND } from './layers.js';

/**
 * Brugopritten in de scène (lib/ramps.js levert het hoogteveld, lib/surface.js maakt het de enige grondhoogte).
 *
 * - buildRampGround: grondlap (1 draw call) over de opritten, alleen boven land (roosterpunten in het water schuiven
 *   naar de kade), met het bestratingsmateriaal van de BGT-grondlaag (baksteen/tegels), zonder BGT als het grondvlak.
 * - liftStatic: legt bestaande statische geometrie op het veld. Platte, laag-bij-de-grondse meshes (wegen, stoepen,
 *   markeringen, pleinen, groen, BGT-vlakken, de rijgrens …) worden waar nodig fijner verdeeld en per vertex
 *   opgetild; InstancedMesh-objecten (lantaarns, bomen, banken, paaltjes …) schuiven per instantie mee, ook als ze
 *   later opnieuw gezet worden (omvallende lantaarn). Wat al op surfaceY staat blijft ongemoeid.
 * - liftBuildings: panden en hun gevel-details (hoger dan 1,5 m, dus niet in liftStatic) per vertex op het veld,
 *   zonder onderverdeling: panden aan een bruggenhoofd staan op de oprit i.p.v. er ~1 m in weg te zakken.
 */

/**
 * Grondlap boven de opritten; null zonder opritten. Met `paving(x, z)` → { kind, color } (BGT-bestrating, ground.js
 * rampPaving) krijgt de lap per vertex bestratingstype (aPave), tint en wereld-uv voor het bestratingsmateriaal: geen
 * effen crèmekleurige lap naast de brug.
 */
export function buildRampGround(city, material, { paving = null } = {}) {
  const field = getLiftField();
  const zones = field.zones.filter((z) => !z.terrain); // glooiend parkmaaiveld: daar tilt liftStatic de echte grond op
  if (!zones.length) return null;
  // liftLow: de lap volgt de onderdoorgangen ook onder het dek (geen prop grond tot dekhoogte in de doorgang)
  const pos = rampGroundTriangles(zones, field.liftLow ?? field.lift, createWaterIndex(city.water ?? []), { cell: 2, y0: GROUND });
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (paving) {
    const n = pos.length / 3, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), kind = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], z = pos[i * 3 + 2], p = paving(x, z);
      col.set(p.color, i * 3); uv[i * 2] = x; uv[i * 2 + 1] = z; kind[i] = p.kind;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('aPave', new THREE.BufferAttribute(kind, 1));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.name = 'oprit-grond';
  m.receiveShadow = true;
  m.renderOrder = -1; // als het grondvlak: na de grond-uitsparing (world.js)
  m.userData.noLift = true;
  return m;
}

/** Maximale randlengte (m) van grondmeshdriehoeken langs de dekrand van een onderdoorgang. */
const DECK_EDGE_CELL = 0.3;

/** Dikte (m) van de dekplaat boven een onderdoorgang. */
const DECK_SLAB = 0.8;

/**
 * Dekplaten boven de onderdoorgangen (lib/ramps.js findUnderpasses): per dekstrook een balk onder de opgetilde
 * rijbaan, over de breedte van de uitsnede (zijkanten en onderkant zichtbaar vanuit de doorgang). Eén mesh; null
 * zonder onderdoorgangen.
 */
export function buildUnderpassDecks(material) {
  const field = getLiftField(), up = field.underpasses;
  if (!up?.decks?.length) return null;
  const geos = [];
  for (const d of up.decks) {
    const dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const ux = dx / len, uz = dz / len;
    const deckTop = d.rail && field.railLift ? field.railLift : field.lift; // spoordek (lib/railViaducts.js): het spoor ligt erop
    // alleen het stuk waar de grond eronder lager ligt dan het dek (de uitsnede), per meter bemonsterd
    let t0 = null, t1 = null;
    for (let t = 0; t <= len; t += 0.5) {
      const x = d.a[0] + ux * t, z = d.a[1] + uz * t;
      if (deckTop(x, z) - field.liftLow(x, z) > 0.3) { if (t0 === null) t0 = t; t1 = t; }
    }
    if (t0 === null) continue;
    t0 = Math.max(0, t0 - 1); t1 = Math.min(len, t1 + 1);
    const mx = d.a[0] + ux * (t0 + t1) / 2, mz = d.a[1] + uz * (t0 + t1) / 2;
    const top = GROUND + deckTop(mx, mz) - 0.02;
    const g = new THREE.BoxGeometry(t1 - t0, DECK_SLAB, d.hw * 2);
    g.rotateY(-Math.atan2(uz, ux));
    g.translate(mx, top - DECK_SLAB / 2, mz);
    geos.push(g.index ? g.toNonIndexed() : g);
    // vleugelmuren onder de dekranden: langs het talud, van de grond tot in de dekplaat. Ze dekken de smalle schuine
    // grondstrook af waar het veld van dekhoogte naar de uitsnede springt (anders groene 'vinnen'); de doorgang zelf
    // (verharding + schouder) blijft vrij.
    {
      const STEP = 0.5, THICK = 0.8, wallTop = top - 0.3;
      for (const side of [-1, 1]) {
        const off = side * d.hw;
        const at = (t, o = off) => [d.a[0] + ux * t - uz * o, d.a[1] + uz * t + ux * o];
        const low = (t) => { const [x, z] = at(t); return field.liftLow(x, z); };
        const ts = [];
        for (let t = t0; t <= t1 + 1e-6; t += STEP) ts.push(t);
        const talud = ts.map((t) => low(t) > 0.02);
        for (let i = 0; i < ts.length; i++) {
          if (!(talud[i] || talud[i - 1] || talud[i + 1])) continue; // één stap marge richting de doorgang
          const t = ts[i];
          const bottom = GROUND + Math.min(low(t - STEP / 2), low(t), low(t + STEP / 2)) - 0.2, h = wallTop - bottom;
          if (h < 0.05) continue;
          const [x, z] = at(t);
          const w = new THREE.BoxGeometry(STEP + 0.02, h, THICK);
          w.rotateY(-Math.atan2(uz, ux)); w.translate(x, bottom + h / 2, z);
          geos.push(w.toNonIndexed());
        }
      }
    }
    // leuning langs beide dekranden boven de sleuf: bovenligger, onderligger en palen (zelfde mesh, geen extra draw call)
    const yaw = -Math.atan2(uz, ux), railTop = top + 0.02;
    for (const side of [-1, 1]) {
      const off = side * (d.hw - 0.12), cx = mx - uz * off, cz = mz + ux * off;
      for (const [hy, th] of [[1.0, 0.07], [0.55, 0.05]]) {
        const r = new THREE.BoxGeometry(t1 - t0, th, 0.07);
        r.rotateY(yaw); r.translate(cx, railTop + hy, cz);
        geos.push(r.toNonIndexed());
      }
      const n = Math.max(1, Math.round((t1 - t0) / 3));
      for (let k = 0; k <= n; k++) {
        const t = t0 + (t1 - t0) * k / n, p = new THREE.BoxGeometry(0.08, 1.05, 0.08);
        p.translate(d.a[0] + ux * t - uz * off, railTop + 0.525, d.a[1] + uz * t + ux * off);
        geos.push(p.toNonIndexed());
      }
    }
  }
  if (!geos.length) return null;
  const n = geos.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nrm.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.computeBoundingSphere();
  geo.userData.lifted = true;
  const m = new THREE.Mesh(geo, material);
  m.name = 'onderdoorgang-dek';
  m.castShadow = m.receiveShadow = true;
  m.userData.noLift = true;
  return m;
}

const tmp = new THREE.Matrix4();

/** Instanties (lantaarns, banken …) staan onder een dek van een onderdoorgang op maaiveld, niet op het dek. */
const lowLift = (field) => (x, z) => (field.twoLevel(x, z) ? field.liftLow(x, z) : field.lift(x, z));

/** Laat de instanties van `mesh` het veld volgen: nu en bij elke latere setMatrixAt. */
function liftInstances(mesh, lift, hide) {
  if (mesh.userData.lifted) return 0;
  mesh.userData.lifted = true;
  const set = mesh.setMatrixAt.bind(mesh);
  // De bewerking staat ook als filter in userData: cellCull vervangt setMatrixAt en past dezelfde filters toe.
  const filter = (mat) => {
    const e = mat.elements;
    if (hide && hide(e[12], e[14])) e.fill(0, 0, 11);
    e[13] += lift(e[12], e[14]);
    return mat;
  };
  (mesh.userData.matrixFilters ||= []).push(filter);
  mesh.setMatrixAt = (i, m) => { set(i, filter(tmp.copy(m))); };
  let n = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, tmp);
    const e = tmp.elements;
    if (hide && hide(e[12], e[14])) { e.fill(0, 0, 11); set(i, tmp); n++; continue; } // in de sleuf: weg
    const dy = lift(e[12], e[14]);
    if (!dy) continue;
    e[13] += dy;
    set(i, tmp);
    n++;
  }
  if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere?.(); mesh.computeBoundingBox?.(); }
  return n;
}

/**
 * Til de vertices van een gewone mesh op (met onderverdeling binnen de zones).
 *
 * Ontwerpkeuze: de geometrie wordt IN PLACE aangepast. Het BufferGeometry-object en de BufferAttribute-objecten
 * (position/uv/color/...) blijven dezelfde instanties; alleen hun array/count worden vervangen en de index vervalt.
 * Code die een verwijzing naar de geometrie of een attribuut bewaart (atlassen, kleurupdates, setTargets) blijft zo
 * naar het juiste object wijzen. Wat in-place NIET kan oplossen: code die per-vertexindexen of offsets bewaart
 * (bv. abri-posters: `start` per quad), want onderverdelen verandert het aantal vertices. Zulke meshes markeren zich
 * met `geometry.userData.lifted = true` (of `mesh.userData.noLift`) en worden overgeslagen.
 */
function liftMesh(mesh, field, maxEdge) {
  const target = mesh.geometry;
  if (target.userData?.lifted) return 0;
  const geo = target.index ? target.toNonIndexed() : target;
  const pos = geo.attributes.position;
  if (!pos || pos.itemSize !== 3) return 0;
  const attrs = {};
  for (const [name, a] of Object.entries(geo.attributes)) {
    if (name === 'position' || a.isInterleavedBufferAttribute) continue;
    attrs[name] = { array: a.array, itemSize: a.itemSize, normalized: a.normalized, ctor: a.array.constructor };
  }
  // onderdoorgangen (world.js zet userData.liftLow): onder het dek blijft de strook op maaiveld
  const fn = mesh.userData.liftRail && field.railLift ? field.railLift : mesh.userData.liftLow && field.liftLow ? field.liftLow : field.lift; // spoor: lib/railViaducts.js
  const res = liftTriangles(pos.array, attrs, fn, field.touches, maxEdge, field.deckEdge ? { test: field.deckEdge, edge: DECK_EDGE_CELL } : null, { grid: !!mesh.userData.liftGrid });
  if (!res.changed) return 0;
  const swap = (name, array) => {
    const a = target.attributes[name];
    a.array = array;
    a.count = array.length / a.itemSize;
    a.needsUpdate = true;
  };
  target.setIndex(null);
  swap('position', res.pos);
  for (const [name, a] of Object.entries(res.attrs)) {
    const src = attrs[name];
    swap(name, src.ctor === Float32Array ? a.array : src.ctor.from(a.array, (v) => (Number.isInteger(v) ? v : Math.round(v))));
  }
  if (target.attributes.normal) slopeNormals(target.attributes.position.array, target.attributes.normal.array);
  target.userData.lifted = true;
  target.drawRange.start = 0; target.drawRange.count = Infinity;
  target.computeBoundingSphere();
  target.computeBoundingBox();
  target.dispose(); // GPU-buffers vrijgeven; bij de volgende render worden ze op de nieuwe grootte opnieuw aangemaakt
  if (geo !== target) geo.dispose();
  return 1;
}

/**
 * Leg alle statische grondobjecten onder `root` op het oprit-veld.
 * opts.maxHeight: gewone meshes alleen als hun geometrie niet hoger reikt dan dit (m; gebouwen vallen af).
 */
export function liftStatic(root, { maxHeight = 1.5, minY = -0.5, maxEdge = 2 } = {}) {
  const field = getLiftField();
  const stats = { meshes: 0, instanced: 0, instances: 0 };
  if (!field.zones.length || !root) return stats;
  root.updateMatrixWorld?.(true);
  root.traverse((o) => {
    if (o.userData?.noLift) return;
    if (o.isInstancedMesh) {
      const n = liftInstances(o, lowLift(field), field.inSleuf);
      if (n) { stats.instanced++; stats.instances += n; }
      return;
    }
    if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh) return;
    // alleen meshes zonder eigen transformatie (wereldcoördinaten in de geometrie)
    if (!o.matrixWorld.equals(IDENTITY)) return;
    const geo = o.geometry;
    if (!geo?.attributes?.position || geo.groups?.length || Array.isArray(o.material)) return;
    if (Object.values(geo.attributes).some((a) => a.isInterleavedBufferAttribute)) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (bb.max.y > maxHeight || bb.min.y < minY) return;
    if (!field.touches(bb.min.x, bb.max.x, bb.min.z, bb.max.z)) return; // geen driehoek kan een oprit-zone raken
    stats.meshes += liftMesh(o, field, maxEdge);
  });
  return stats;
}
const IDENTITY = new THREE.Matrix4();

/**
 * Panden en wat aan hun gevels hangt op het oprit-veld (lib/liftGeometry.js liftStanding). `tallOnly`: alleen
 * meshes/lijnen hoger dan `flatMax` (in `world` zijn de platte meshes al door liftStatic opgetild, met onderverdeling).
 * InstancedMesh: per instantie (zoals liftStatic). Alleen geometrie in wereldcoördinaten; alles wat al surfaceY leest
 * (verkeer, mensen, rosse buurt) hoort hier niet in.
 */
export function liftBuildings(root, { tallOnly = false, flatMax = 1.5 } = {}) {
  const field = getLiftField();
  const stats = { meshes: 0, vertices: 0, instances: 0 };
  if (!field.zones.length || !root) return stats;
  root.updateMatrixWorld?.(true);
  root.traverse((o) => {
    if (o.userData?.noLift) return;
    if (o.isInstancedMesh) { stats.instances += liftInstances(o, field.lift); return; }
    if (!(o.isMesh || o.isLineSegments) || o.isSkinnedMesh || o.isBatchedMesh) return;
    if (!o.matrixWorld.equals(IDENTITY)) return;
    const geo = o.geometry, pos = geo?.attributes?.position;
    if (!pos || pos.isInterleavedBufferAttribute || pos.itemSize !== 3 || geo.userData?.lifted) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (tallOnly && bb.max.y <= flatMax) return;
    if (!field.touches(bb.min.x, bb.max.x, bb.min.z, bb.max.z)) return;
    const n = liftStanding(pos.array, field.lift);
    geo.userData.lifted = true;
    if (!n) return;
    pos.needsUpdate = true;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    stats.meshes++; stats.vertices += n;
  });
  return stats;
}
