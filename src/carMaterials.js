import * as THREE from 'three';
import { vehiclesV2 } from './lib/vehicleLook.js';
import { spiegelMode } from './lib/spiegel.js';

// Materialen voor de samengevoegde auto's (rijdend verkeer en geparkeerd, BatchedMesh met vertexkleur): lak, details, wielen.
// Nieuw uiterlijk (standaard; `?voertuigen=0` = oud): lak met blanke laklaag (clearcoat, spiegelt scene.environment = PMREM
// van de lucht), getinte ruiten glad en spiegelend (herkend aan hun vertexkleur: donker blauwig, zie GLASS_V2 in car-mesh.js),
// velgen metallic (lichte vertexkleur in de wielen-mesh), banden mat. Geen extra draw calls: alleen de shaders.

// ?spiegel=2: lak en ruiten spiegelen de echte stad via een kleine cubemap rond de speler (src/carProbe.js, naar
// Volta, MIT, Copyright (c) 2026 jcllobet). De probe vervangt de lucht-omgevingsmap waar hij iets geraakt heeft
// (alpha), met een gewicht dat van 25 naar 55 m van het probe-midden afloopt (verre auto's houden de lucht).
export const CAR_PROBE = { uProbe: { value: null }, uProbeOn: { value: 0 }, uProbePos: { value: new THREE.Vector3(1e9, 0, 0) } };
const PROBE_FRAG_HEAD = `uniform samplerCube uProbe;
uniform float uProbeOn;
uniform vec3 uProbePos;
varying vec3 vProbeW;
`;
const PROBE_FRAG = `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 if (uProbeOn > 0.0) {
   float pw = uProbeOn * (1.0 - smoothstep(25.0, 55.0, distance(vProbeW, uProbePos)));
   if (pw > 0.0) {
     vec3 rv = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
     vec4 pc = textureLod(uProbe, rv, material.roughness * 7.0);
     radiance = mix(radiance, pc.rgb * envMapIntensity, pc.a * pw);
     #ifdef USE_CLEARCOAT
       vec3 rc = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
       vec4 pcc = textureLod(uProbe, rc, material.clearcoatRoughness * 7.0);
       clearcoatRadiance = mix(clearcoatRadiance, pcc.rgb * envMapIntensity, pcc.a * pw);
     #endif
   }
 }
#endif
`;
/** Lak/ruiten lezen de probe (alleen bij ?spiegel=2; anders ongewijzigd). Ketent een bestaande patch. */
export function probeAware(mat) {
  if (spiegelMode(globalThis.location?.search ?? '') !== 2 || mat.userData.probeAware) return mat;
  mat.userData.probeAware = true;
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  const prevFn = prev?.snowUser ?? prev; // snow.js wikkelt zelf opnieuw
  mat.onBeforeCompile = function (sh, r) {
    prevFn?.call(this, sh, r);
    Object.assign(sh.uniforms, CAR_PROBE);
    sh.vertexShader = 'varying vec3 vProbeW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_ENVMAP\n vProbeW = worldPosition.xyz;\n#endif');
    sh.fragmentShader = PROBE_FRAG_HEAD + sh.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${PROBE_FRAG}`);
  };
  const base = typeof prevKey === 'function' ? () => prevKey.call(mat) : () => mat.type;
  mat.customProgramCacheKey = () => `${base()}|auto-probe`;
  return mat;
}

/** Ruiten in de detail-mesh glad maken (de rest van de details houdt het basismateriaal). */
function glassAware(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
#ifdef USE_COLOR
 { float gl = (vColor.b > vColor.r * 2.2 && vColor.b < 0.03) ? 1.0 : 0.0;
   roughnessFactor = mix(roughnessFactor, 0.04, gl); metalnessFactor = mix(metalnessFactor, 0.15, gl);
   float sh = (vColor.r + vColor.g + vColor.b) < 0.001 ? 1.0 : 0.0; // contactschaduw (zwart): mat, geen spiegeling
   roughnessFactor = mix(roughnessFactor, 1.0, sh); metalnessFactor = mix(metalnessFactor, 0.0, sh); }
#endif`);
  };
  mat.customProgramCacheKey = () => 'auto-detail-glas';
  return mat;
}
/** Velgen (lichte vertexkleur) metallic, banden mat. */
function rimAware(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
#ifdef USE_COLOR
 { float rim = smoothstep(0.05, 0.2, dot(vColor.rgb, vec3(0.3, 0.59, 0.11)));
   roughnessFactor = mix(roughnessFactor, 0.28, rim); metalnessFactor = mix(metalnessFactor, 0.75, rim); }
#endif`);
  };
  mat.customProgramCacheKey = () => 'auto-wielen-velg';
  return mat;
}

/** [lak, details, wielen] voor createCarBatches. */
export function carBatchMaterials() {
  const vc = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  if (!vehiclesV2()) return [vc({ metalness: 0.35, roughness: 0.4 }), vc({ metalness: 0.4, roughness: 0.35 }), vc({ roughness: 0.9 })];
  return [
    probeAware(new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08 })),
    probeAware(glassAware(vc({ metalness: 0.35, roughness: 0.4 }))),
    rimAware(vc({ roughness: 0.9 })),
  ];
}
