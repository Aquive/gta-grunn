import * as THREE from 'three';
import { patchVegLight, SEASON_UNIFORMS } from './materials.js';
import { placeTufts, TUFT } from './lib/tufts.js';
import { groundLowY } from './lib/surface.js';

/**
 * 3D-grasplukjes, bloemetjes en riet vlak rond de camera (lib/tufts.js strooit ze volgens het grondmasker).
 * Eén InstancedMesh (1 draw call; onzichtbaar als er niets te strooien valt, zoals midden in de binnenstad).
 * Opnieuw gestrooid als de camera > STEP m verschoven is; plukjes zijn per wereldcel vast, dus niets verspringt.
 * Normalen recht omhoog: de sprietjes worden belicht als de grond eronder en vallen daardoor niet uit de toon.
 */
const RADIUS = 42, STEP = 5, MAX = 6000;
const GRASS_TONES = ['#5f8d3f', '#6c9a47', '#557f37', '#7a9f4c'];
const FLOWER_TONES = ['#f3efe2', '#f3efe2', '#e9cb35', '#e9cb35', '#c9a3d8'];
const REED = '#93995a';

/** Pluk van 7 sprietjes (hoogte 1 = ~0,32 m bij schaal 1) + een bloemhoofdje (aHead = 1) bovenop het middelste. */
function tuftGeometry() {
  const pos = [], shade = [], head = [];
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.7;
    const lean = 0.06 + 0.05 * ((i * 37) % 5) / 5, h = 0.24 + 0.1 * ((i * 53) % 7) / 7;
    const bx = Math.cos(a) * 0.05, bz = Math.sin(a) * 0.05;
    const px = -Math.sin(a) * 0.018, pz = Math.cos(a) * 0.018;
    const tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz);
    shade.push(0.55, 0.55, 1.15);
    head.push(0, 0, 0);
  }
  // bloemhoofdje: klein ruitje (twee driehoeken, beide kanten) op 0,3 m
  const y = 0.3, r = 0.045;
  const hv = [[r, y, 0], [0, y, r], [-r, y, 0], [0, y, -r]];
  for (const [p, q, s] of [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]]) {
    pos.push(...hv[p], ...hv[q], ...hv[s]);
    shade.push(1, 1, 1); head.push(1, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const n = pos.length / 3;
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(shade.flatMap((s) => [s, s, s]), 3));
  g.setAttribute('aHead', new THREE.Float32BufferAttribute(head, 1));
  return g;
}

function tuftMaterial() {
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHead;\nattribute float aTuftKind;')
      // hoofdje alleen bij bloemen; anders weggevouwen naar de voet
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aHead > 0.5 && abs(aTuftKind - 1.0) > 0.5) transformed = vec3(0.0);')
      // bloem: stengels groen, hoofdje in de instancekleur
      .replace('#include <color_vertex>', '#include <color_vertex>\nif (abs(aTuftKind - 1.0) < 0.5 && aHead < 0.5) vColor.rgb = color.rgb * vec3(0.11, 0.2, 0.05);');
    patchVegLight(sh); // 's nachts gedimd zoals het gras eronder
    sh.uniforms.uGrassTint = SEASON_UNIFORMS.uGrassTint; // seizoenstint zoals het gras
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uGrassTint;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uGrassTint;');
  };
  mat.customProgramCacheKey = () => 'tufts';
  return mat;
}

/**
 * @param groundMask  world.userData.groundMask (grass.js createGroundMask)
 * @returns {{mesh: THREE.InstancedMesh, update(x, z): void}|null}
 */
export function createTufts(groundMask) {
  if (!groundMask?.cpu) return null;
  const geo = tuftGeometry();
  const kind = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
  geo.setAttribute('aTuftKind', kind);
  const mesh = new THREE.InstancedMesh(geo, tuftMaterial(), MAX);
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false; // alles ligt binnen RADIUS van de camera
  mesh.receiveShadow = true;
  mesh.name = 'grasplukjes';
  mesh.userData.shadowLod = true; // schuift mee met de camera: geen reden om de statische schaduwkaart te hertekenen (shadowCache.js)
  mesh.setColorAt(0, new THREE.Color('#6c9a47')); // instanceColor vóór de eerste compilatie
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  const grass = GRASS_TONES.map((h) => new THREE.Color(h)), flowers = FLOWER_TONES.map((h) => new THREE.Color(h)), reed = new THREE.Color(REED);
  let lastX = Infinity, lastZ = Infinity;
  return {
    mesh,
    update(x, z) {
      if (Math.hypot(x - lastX, z - lastZ) < STEP) return;
      lastX = x; lastZ = z;
      const list = placeTufts(groundMask.cpu, x, z, RADIUS, { max: MAX });
      list.forEach((t, i) => {
        Q.setFromAxisAngle(Y, t.r);
        const tall = t.v === TUFT.reed ? 3.4 : t.v === TUFT.flower ? 1.1 : 1;
        const wide = t.v === TUFT.reed ? 0.9 : 1.3;
        M.compose(V.set(t.x, groundLowY(t.x, t.z), t.z), Q, S.set(t.s * wide, t.s * tall, t.s * wide));
        mesh.setMatrixAt(i, M);
        if (t.v === TUFT.flower) c.copy(flowers[Math.floor(t.t * 97) % flowers.length]);
        else if (t.v === TUFT.reed) c.copy(reed).multiplyScalar(0.85 + 0.3 * t.t);
        else c.copy(grass[Math.floor(t.t * 4)]).multiplyScalar(0.9 + 0.2 * ((t.t * 13) % 1));
        mesh.setColorAt(i, c);
        kind.array[i] = t.v;
      });
      mesh.count = list.length;
      mesh.visible = list.length > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      kind.needsUpdate = true;
    },
  };
}
