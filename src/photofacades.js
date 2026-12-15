// Echte gevelfoto's (taak 47): als public/photo-facades/index.json bestaat (gegenereerd door scripts/photo-facades.mjs,
// niet in git), krijgen die straatgevels een fototextuur uit Mapillary (CC BY-SA 4.0). Eén mesh per atlas.
// Standaard uit (letterlijke foto's ogen slecht); aan via de menuknop "Echte gevelfoto's" of ?photos=1. Dak en geveltop blijven van de generator.
import * as THREE from 'three';
import { decodeIndex } from './lib/photoIndex.js';
import { appendMapillaryCredits } from './credits.js';

const KEY = 'gta-grun.photos';
const OFFSET = 0.08; // m voor de muur: geen z-fighting, en vóór de generatordeuren (0,02 m)

export function photoFacadeBase(search = '') {
  const set = new URLSearchParams(search).get('photoSet');
  return set && /^[a-z0-9_-]+$/i.test(set) ? `photo-facades/sets/${set}/` : 'photo-facades/';
}

/** Quads per atlas -> BufferGeometry (positie, normaal, uv). */
export function photoGeometry(facades) {
  const n = facades.length;
  const pos = new Float32Array(n * 18), nrm = new Float32Array(n * 18), uv = new Float32Array(n * 12);
  facades.forEach((f, i) => {
    const [nx, nz] = f.normal, ax = f.a[0] + nx * OFFSET, az = f.a[1] + nz * OFFSET, bx = f.b[0] + nx * OFFSET, bz = f.b[1] + nz * OFFSET;
    const [u0, v0, u1, v1] = f.uv;
    // twee driehoeken: a-onder, b-onder, b-boven / a-onder, b-boven, a-boven (tegen de klok in van buitenaf)
    const P = [[ax, f.y0, az, u0, v0], [bx, f.y0, bz, u1, v0], [bx, f.top, bz, u1, v1], [ax, f.y0, az, u0, v0], [bx, f.top, bz, u1, v1], [ax, f.top, az, u0, v1]];
    P.forEach(([x, y, z, u, v], k) => {
      pos.set([x, y, z], i * 18 + k * 3); nrm.set([nx, 0, nz], i * 18 + k * 3); uv.set([u, v], i * 12 + k * 2);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

export async function addPhotoFacades(scene, menu) {
  const params = new URLSearchParams(location.search);
  if (params.get('photos') === '0') return null;
  const base = photoFacadeBase(location.search);
  let idx;
  try {
    const res = await fetch(`${base}index.json`);
    if (!res.ok) return null;
    idx = decodeIndex(await res.json());
  } catch { return null; } // geen data (of SPA-fallback): generatorgevels blijven
  const group = new THREE.Group();
  group.name = 'photo-facades';
  const loader = new THREE.TextureLoader();
  idx.atlases.forEach((file, ai) => {
    const list = idx.facades.filter((f) => f.atlas === ai);
    if (!list.length) return;
    const tex = loader.load(base + file);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(photoGeometry(list), mat);
    mesh.receiveShadow = true;
    mesh.name = `photo-facades-${ai}`;
    group.add(mesh);
  });
  scene.add(group);
  let on = params.get('photos') === '1';
  try { on ||= localStorage.getItem(KEY) === '1'; } catch { /* geen opslag */ }
  group.visible = on;
  if (menu) {
    const b = menu.addButton('Echte gevelfoto’s', () => {
      group.visible = !group.visible;
      try { localStorage.setItem(KEY, group.visible ? '1' : '0'); } catch { /* geen opslag */ }
      label();
    });
    const label = () => { b.textContent = `Echte gevelfoto’s: ${group.visible ? 'aan' : 'uit'}`; };
    label();
  }
  appendMapillaryCredits(document.querySelector('#menu .credits'), { creators: idx.creators, facades: idx.facades.length, images: idx.images.length, logo: 'mapillary-logo.svg' });
  return group;
}
