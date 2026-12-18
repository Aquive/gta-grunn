import * as THREE from 'three';
import { MASS, markSoft } from './lib/softHit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPlacer } from './lib/placement.js';
import { placeArtworks, artShape, artMaterial, artSeed, artScale, artCollision } from './lib/kunstwerken.js';
import { artGeometry, ART_COLOURS } from './lib/kunstModels.js';
import { surfaceY } from './lib/surface.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

/**
 * Kunstwerken (city.props kind 'kunst', OSM tourism=artwork) als procedurele beelden: twee statische samengevoegde meshes
 * (metaal = brons/cortenstaal, mat = steen/platen) = +2 draw calls. Op surfaceY, niet op de rijbaan of in een pand.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], items: object[], counts: object}}
 */
export function buildKunst(city) {
  const group = new THREE.Group();
  group.name = 'kunstwerken';
  const list = (city.props ?? []).filter((p) => p.kind === 'kunst');
  const placer = createPlacer(city.roads ?? [], city.buildings ?? []);
  const items = placeArtworks(list, placer);
  const collisionPolygons = [];
  const base = new Map(); // vorm|materiaal|variant → basisgeometrie
  const buckets = { metaal: [], mat: [] };
  const sq = (x, z, [hx, hz, ox, oz], th) => { // rechthoek (halve maten, middelpunt lokaal verschoven) gedraaid om y
    const c = Math.cos(th), s = Math.sin(th);
    const pts = [[-hx + ox, -hz + oz], [hx + ox, -hz + oz], [hx + ox, hz + oz], [-hx + ox, hz + oz], [-hx + ox, -hz + oz]];
    return pts.map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
  };
  for (const a of items) {
    let shape = artShape(a);
    const mat = artMaterial(a);
    if (shape === 'plate' && a.wall) shape = 'wallplate';
    const variant = shape === 'sculpture' || shape === 'plate' || shape === 'wallplate' ? Math.floor(artSeed(a.x, a.z) * 3) / 3 + 0.01 : 0;
    const key = `${shape}|${mat}|${variant}`;
    if (!base.has(key)) base.set(key, artGeometry(shape, { sokkel: ART_COLOURS.sokkel, beeld: shape === 'plate' || shape === 'wallplate' ? ART_COLOURS.sokkel : ART_COLOURS[mat] }, variant));
    const y = surfaceY(a.x, a.z);
    a.y = y;
    const g = base.get(key).clone().applyMatrix4(M.compose(V.set(a.x, y, a.z), Q.setFromAxisAngle(Y, a.rot ?? 0), S.setScalar(artScale(shape, a))));
    buckets[mat === 'steen' || shape === 'plate' || shape === 'wallplate' ? 'mat' : 'metaal'].push(g);
    if (shape === 'wallplate') continue; // hangt aan de gevel: geen eigen botsvlak
    collisionPolygons.push(markSoft(sq(a.x, a.z, artCollision(shape, variant, artScale(shape, a)), a.rot ?? 0), MASS.kunst, { shock: true, kind: 'kunst' })); // omrijden: erdoor met een schok (lib/softHit.js)
  }
  const mk = (name, geos, material) => {
    if (!geos.length) return;
    const mesh = new THREE.Mesh(mergeGeometries(geos), material);
    mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.geometry.userData.lifted = true; // staat al op surfaceY
    group.add(mesh);
  };
  mk('kunst-metaal', buckets.metaal, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 }));
  mk('kunst-steen', buckets.mat, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02 }));
  return { group, collisionPolygons, items, counts: { kunst: items.length, dropped: list.length - items.length } };
}
