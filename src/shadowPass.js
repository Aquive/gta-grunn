// Objecten overslaan in de schaduwpass. Met VSMShadowMap tekent three niet alleen schaduwwerpers maar ook alle
// ontvangers (receiveShadow) in de schaduwkaart. Platte lagen die óp een andere ontvanger liggen (belijning,
// fietsstroken, parkeervakmarkering, trottoirbanden van 10–15 cm) voegen daar niets toe: de grond eronder staat al in
// de kaart, op centimeters dezelfde diepte. Ze blijven gewoon schaduw ontvangen in het hoofdbeeld.

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Object3D[]} objects  worden tijdens de schaduwpass onzichtbaar gezet
 */
export function skipInShadowPass(renderer, objects) {
  const sm = renderer.shadowMap;
  const list = sm.userData?.skip ?? [];
  for (const o of objects) if (o && !list.includes(o)) list.push(o);
  if (sm.userData?.skip) return list.length;
  sm.userData = { skip: list };
  const render = sm.render.bind(sm);
  const was = [];
  sm.render = function (lights, scene, camera) {
    for (let i = 0; i < list.length; i++) { was[i] = list[i].visible; list[i].visible = false; }
    try { render(lights, scene, camera); } finally { for (let i = 0; i < list.length; i++) list[i].visible = was[i]; }
  };
  return list.length;
}

/** Namen van platte bovenlagen (meshes met deze naam, waar ook in de scène). */
export const SHADOW_PASS_SKIP = ['wegmarkering', 'fietsstroken', 'parkeervakken-markering', 'trottoirbanden'];
