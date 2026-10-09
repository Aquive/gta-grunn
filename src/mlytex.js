// Dev-vlag ?mlytex=1: toont op precies één pand een gerectificeerde Mapillary-gevelfoto (CC BY-SA 4.0, zie manifest).
// Zonder vlag of zonder .cache/mapillary/textures/manifest.json gebeurt er niets.
import * as THREE from 'three';

export async function addMlyTex(scene) {
  if (new URLSearchParams(location.search).get('mlytex') !== '1') return;
  try {
    const m = await (await fetch('/.cache/mapillary/textures/manifest.json')).json();
    const tex = await new THREE.TextureLoader().loadAsync(`/.cache/mapillary/textures/${m.pandId}.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    const [ax, az] = m.a, [bx, bz] = m.b;
    const len = Math.hypot(bx - ax, bz - az);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, m.height), new THREE.MeshLambertMaterial({ map: tex, transparent: true }));
    // Plane kijkt standaard naar +z; draai zodat hij naar de straatkant wijst (m.out = uitwaartse normaal) en zet 3 cm voor de gevel.
    const nx = m.out[0], nz = m.out[1];
    mesh.position.set((ax + bx) / 2 + nx * 0.03, m.height / 2, (az + bz) / 2 + nz * 0.03);
    mesh.rotation.y = Math.atan2(nx, nz);
    mesh.name = 'mlytex';
    scene.add(mesh);
    console.info(`mlytex: pand ${m.pandId}, foto ${m.imageId} door ${m.credit?.creator}, ${m.credit?.license}`);
  } catch (e) { console.warn('mlytex: geen texturen beschikbaar', e.message); }
}
