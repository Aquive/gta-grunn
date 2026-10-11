import * as THREE from 'three';
import { MARKING, layerMaterial } from './layers.js';
import { bayMarkings, roadPointNear } from './lib/parkeervakken.js';
import { isRaised } from './lib/groundSurface.js';
import { createSegIndex } from './lib/roadDetails.js';

// Vakmarkering van de gemeente-parkeervakken (city.parkingBays, lib/parkeervakken.js): witte/gele lijnen, blauwe
// invalidenvakken met symbool en groene laadpaalvakken met bliksem. Eén mesh (vertexkleuren; elke mesh kost hier 2
// draw calls): het gekleurde vlak ligt FILL_Y, lijnen en symbolen LINE_Y boven de wegmarkering (MARKING). De groep hoort bij de wegdetails, dus
// terrain.js liftStatic legt ze op opritten. Op een verhoogde stoep (BGT-laag SIDEWALK) geen markering: die ligt eronder.

const FILL_Y = MARKING + 0.003, LINE_Y = MARKING + 0.008; // mm-lagen binnen de MARKING-laag, boven de gewone wegmarkering

function geometry(sets) {
  const tris = [], colors = [], ys = [];
  for (const [set, y] of sets) for (let i = 0; i < set.tris.length; i++) { tris.push(set.tris[i]); colors.push(set.colors[i]); ys.push(y); }
  const v = new Float32Array(tris.length * 9), c = new Float32Array(tris.length * 9), n = new Float32Array(tris.length * 9);
  const col = new Map();
  tris.forEach((t, i) => {
    let rgb = col.get(colors[i]);
    if (!rgb) { const k = new THREE.Color(colors[i]); rgb = [k.r, k.g, k.b]; col.set(colors[i], rgb); }
    t.forEach(([x, z], k) => { v.set([x, ys[i], z], i * 9 + k * 3); c.set(rgb, i * 9 + k * 3); n[i * 9 + k * 3 + 1] = 1; });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** @returns {THREE.Group|null} */
export function buildParkingBays(city) {
  const bays = city.parkingBays;
  if (!bays?.length) return null;
  const cover = city.ground?.length ? city.groundCover ?? null : null;
  const { line, fill } = bayMarkings(bays, cover ? (x, z) => !isRaised(cover.at(x, z)) : () => true, city.roads?.length ? roadPointNear(createSegIndex(city.roads)) : null);
  if (!fill.tris.length && !line.tris.length) return null;
  const group = new THREE.Group();
  group.name = 'parkeervakken';
  const mesh = new THREE.Mesh(geometry([[fill, FILL_Y], [line, LINE_Y]]), layerMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'MARKING', 1));
  mesh.name = 'parkeervakken-markering';
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
