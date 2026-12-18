import * as THREE from 'three';
import { vehiclesV2 } from './lib/vehicleLook.js';

// Materialen voor de samengevoegde auto's (rijdend verkeer en geparkeerd, BatchedMesh met vertexkleur): lak, details, wielen.
// Nieuw uiterlijk (standaard; `?voertuigen=0` = oud): lak met blanke laklaag (clearcoat, spiegelt scene.environment = PMREM
// van de lucht), getinte ruiten glad en spiegelend (herkend aan hun vertexkleur: donker blauwig, zie GLASS_V2 in car-mesh.js),
// velgen metallic (lichte vertexkleur in de wielen-mesh), banden mat. Geen extra draw calls: alleen de shaders.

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
    new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glassAware(vc({ metalness: 0.35, roughness: 0.4 })),
    rimAware(vc({ roughness: 0.9 })),
  ];
}
